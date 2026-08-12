import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { Layout } from './components/Layout';
import { Landing } from './components/Landing';
import { ApartmentForm } from './components/ApartmentForm';
import { HeatingDetailsForm, type Co2Answer } from './components/HeatingDetailsForm';
import { CostForm, type FormPosition } from './components/CostForm';
import { ResultsDashboard } from './components/ResultsDashboard';
import { PdfUpload } from './components/PdfUpload';
import { runChecks } from './engine/runChecks';
import { validateInput, calculateMonths } from './engine/validate';
import { einwendungsfrist } from './engine/dates';
import { summarize } from './engine/summarize';
import { BENCHMARKS } from './engine/benchmarks';
import { generateLetter } from './letter/generateLetter';
import {
  isUnlocked, rememberUnlock, getUnlockedSessionId, reconcileUnlock, verifyStripeReturn,
  purgeLegacyDeviceUnlocks,
  type UnlockStatus,
} from './payment/client';
import { reportKey } from './payment/reportKey';
import {
  savePendingCheck, loadPendingCheck, clearPendingCheck,
  savePendingVerifySessionId, clearPendingVerifySessionId,
  type FormSnapshot,
} from './state/persist';
import { preferExisting } from './state/preferExisting';
import type { ExtractedStatement } from './pdf/parseStatementText';
import { de } from './i18n/de';
import { track, scoreBucket } from './analytics/track';
import type { UserInput, CheckResult, ValidationError } from './engine/types';
import { Loader2 } from 'lucide-react';

type View = 'landing' | 'form' | 'results';

/** URL paths per view: enables back-button navigation and funnel tracking in Vercel Analytics. */
const VIEW_PATHS: Record<View, string> = {
  landing: '/',
  form: '/check',
  results: '/ergebnis',
};

function viewFromPath(pathname: string): View {
  if (pathname === '/check') return 'form';
  if (pathname === '/ergebnis') return 'results';
  return 'landing';
}

function buildInitialPositions(): FormPosition[] {
  return BENCHMARKS.map(b => ({
    id: b.id,
    category: b.category,
    customLabel: '',
    amount: '',
    enabled: false,
  }));
}

function formatDateToDDMMYYYY(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

function isoFromDDMMYYYY(ddmmyyyy: string): string {
  const parts = ddmmyyyy.split('.');
  if (parts.length !== 3) return '';
  const [d, m, y] = parts;
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

let customCounter = 0;

/**
 * Merges extracted positions (regex parser or AI re-extraction) into the form
 * state: known categories are enabled + filled, unknown ones become custom
 * rows. Custom rows already present (same label) are not duplicated.
 */
function mergeStatementIntoPositions(prev: FormPosition[], statement: ExtractedStatement): FormPosition[] {
  const next = prev.map(p => {
    const extracted = statement.positions.find(e => e.category === p.category);
    return extracted
      ? { ...p, enabled: true, amount: String(extracted.amount) }
      : p;
  });
  const customs = statement.positions
    .filter(e => e.category === '_custom')
    .filter(e => !prev.some(p =>
      p.category === '_custom'
      && p.customLabel.trim().toLowerCase() === (e.customLabel ?? '').trim().toLowerCase()
    ))
    .map(e => {
      customCounter++;
      return {
        id: `custom_${customCounter}`,
        category: '_custom',
        customLabel: e.customLabel ?? '',
        amount: String(e.amount),
        enabled: true,
      };
    });
  return [...next, ...customs];
}

function App() {
  const [view, setView] = useState<View>(() => {
    // Deep links: /check opens the form directly; /ergebnis without state falls back to landing.
    const initial = viewFromPath(window.location.pathname);
    return initial === 'results' ? 'landing' : initial;
  });
  const [sizeSqm, setSizeSqm] = useState('');
  const [persons, setPersons] = useState('2');
  const [billingStart, setBillingStart] = useState('');
  const [billingEnd, setBillingEnd] = useState('');
  const [receivedDate, setReceivedDate] = useState('');
  const [nachzahlung, setNachzahlung] = useState('');
  const [heatingShare, setHeatingShare] = useState('');
  const [co2Split, setCo2Split] = useState<Co2Answer | ''>('');
  const [statementText, setStatementText] = useState('');
  const [positions, setPositions] = useState<FormPosition[]>(buildInitialPositions);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [results, setResults] = useState<CheckResult[]>([]);
  const [lastInput, setLastInput] = useState<UserInput | null>(null);
  const [billingMonths, setBillingMonths] = useState(12);
  // Per-document entitlement: `unlocked` reflects whether the CURRENTLY shown
  // report was paid for (bound to its fingerprint), not a global "has ever paid"
  // flag. It starts false because no report is open at mount; runAnalysis then
  // derives it from the paid-report store for each analysed bill.
  const [unlocked, setUnlockedState] = useState(false);
  const [verifying, setVerifying] = useState(false);
  // True when a local unlock claim exists but the server could NOT confirm or
  // deny it (network/server error) — the claim is left in storage, and the UI
  // must say so instead of showing the Paywall as if nothing was ever paid
  // (BEFUND 1: a failed re-verification must never look like "you haven't paid").
  const [unlockUnverifiable, setUnlockUnverifiable] = useState(false);
  /** Outcome of a post-Stripe-return verification. Distinguishes a real denial
   *  from an inconclusive call, and covers the case where the pre-redirect form
   *  snapshot did not survive the redirect (BEFUND 3a/3b). */
  type PayState = null | 'denied' | 'unclear' | 'unclearNoSnapshot' | 'confirmedNoSnapshot';
  const [payState, setPayState] = useState<PayState>(null);
  // Set only in the rare case a payment is confirmed but the form snapshot was
  // lost across the redirect: grants the next analysed report a one-time unlock.
  const pendingSessionRef = useRef<string | null>(null);
  // Set by the calendar empty-state's "Zugangsdatum nachtragen" action: after
  // switching to the form view, focus + scroll to the Zugangsdatum field
  // instead of leaving the user to find it in a long Prüfbogen (BEFUND 5).
  const [jumpToReceivedDate, setJumpToReceivedDate] = useState(false);

  const handleToggle = useCallback((id: string) => {
    setPositions(prev => prev.map(p => p.id === id ? { ...p, enabled: !p.enabled } : p));
  }, []);

  const handleAmountChange = useCallback((id: string, amount: string) => {
    setPositions(prev => prev.map(p => p.id === id ? { ...p, amount } : p));
  }, []);

  const handleCustomLabelChange = useCallback((id: string, label: string) => {
    setPositions(prev => prev.map(p => p.id === id ? { ...p, customLabel: label } : p));
  }, []);

  const handleAddCustom = useCallback(() => {
    customCounter++;
    setPositions(prev => [...prev, {
      id: `custom_${customCounter}`,
      category: '_custom',
      customLabel: '',
      amount: '',
      enabled: true,
    }]);
  }, []);

  const handleRemoveCustom = useCallback((id: string) => {
    setPositions(prev => prev.filter(p => p.id !== id));
  }, []);

  const buildInput = useCallback((state: {
    sizeSqm: string; persons: string; billingStart: string; billingEnd: string;
    receivedDate: string; nachzahlung: string; positions: FormPosition[];
    heatingShare?: string; co2Split?: Co2Answer | '';
  }): UserInput => {
    const startFormatted = formatDateToDDMMYYYY(state.billingStart);
    const endFormatted = formatDateToDDMMYYYY(state.billingEnd);
    const enabledPositions = state.positions.filter(p => p.enabled || p.category === '_custom');

    return {
      positions: enabledPositions.map(p => ({
        id: p.id,
        category: p.category,
        customLabel: p.customLabel || undefined,
        amount: parseFloat(p.amount) || 0,
      })),
      apartmentSizeSqm: parseFloat(state.sizeSqm) || 0,
      persons: parseInt(state.persons) || 0,
      billingPeriodStart: startFormatted,
      billingPeriodEnd: endFormatted,
      billingPeriodMonths: calculateMonths(startFormatted, endFormatted),
      receivedDate: state.receivedDate ? formatDateToDDMMYYYY(state.receivedDate) : undefined,
      nachzahlungEur: state.nachzahlung ? parseFloat(state.nachzahlung) : undefined,
      heatingConsumptionSharePercent: state.heatingShare ? parseFloat(state.heatingShare) : undefined,
      co2SplitShown: state.co2Split || undefined,
    };
  }, []);

  /** Reflects a resolved unlock status in state: 'unknown' is locked but NOT
   *  the same as "not purchased" (BEFUND 1) — see unlockUnverifiable above. */
  const applyUnlockStatus = useCallback((status: UnlockStatus) => {
    setUnlockedState(status === 'confirmed');
    setUnlockUnverifiable(status === 'unknown');
  }, []);

  /**
   * Re-verifies an unlock claim from THIS session against the server before revealing
   * anything. Es gibt keinen Rueckfall auf eine aeltere Fingerabdruck-Formel mehr: Ansprueche
   * leben nur noch so lange wie der Tab, koennen also keinen Formelwechsel ueberdauern.
   */
  const verifyExistingUnlock = useCallback((input: UserInput) => {
    const key = reportKey(input);
    setUnlockedState(false);
    setUnlockUnverifiable(false);
    setVerifying(true);
    reconcileUnlock(key).then(applyUnlockStatus).finally(() => setVerifying(false));
  }, [applyUnlockStatus]);

  const runAnalysis = useCallback((input: UserInput, options?: { track?: boolean; keepUnlock?: boolean }): boolean => {
    const validationErrors = validateInput(input);
    setErrors(validationErrors);
    if (validationErrors.length > 0) return false;

    const checkResults = runChecks(input);
    setResults(checkResults);
    setLastInput(input);
    setBillingMonths(input.billingPeriodMonths);
    setView('results');

    // Resolve the per-document unlock for the report just produced.
    const key = reportKey(input);
    if (options?.keepUnlock) {
      // A refinement of the already-unlocked report (AI re-extraction only runs
      // for a paid report): keep it unlocked and remember the refined figures so
      // the report stays free on later re-analysis.
      const sessionId = getUnlockedSessionId();
      if (sessionId) rememberUnlock(key, sessionId);
      setUnlockedState(true);
    } else if (pendingSessionRef.current) {
      // Payment was confirmed but the snapshot was lost: bind that one-time
      // grant to this report now.
      rememberUnlock(key, pendingSessionRef.current);
      pendingSessionRef.current = null;
      setUnlockedState(true);
    } else if (isUnlocked(key)) {
      // In dieser Sitzung wurde fuer genau diese Abrechnung bezahlt. Trotzdem beim Server
      // rueckfragen (bezahlte Stripe-Session, an DIESEN reportKey gebunden), bevor irgendetwas
      // sichtbar wird - ein von Hand gesetzter Eintrag oder eine Zahlung fuer eine andere
      // Abrechnung darf diese hier nicht freischalten.
      verifyExistingUnlock(input);
    } else {
      // A freshly analysed, never-paid bill.
      setUnlockedState(false);
      setUnlockUnverifiable(false);
    }

    // Skip the funnel event on the post-Stripe restore: the results were already
    // counted when the user first saw them and the visit_id survives the redirect,
    // so re-counting here would double the results_shown step and deflate the
    // results_shown -> purchase_completed conversion this feature measures.
    if (options?.track !== false) {
      const resultSummary = summarize(checkResults);
      track('results_shown', {
        positions: input.positions.length,
        score: scoreBucket(resultSummary.score),
        findings: resultSummary.alertCount + resultSummary.warningCount,
        page: '/ergebnis',
      });
    }
    return true;
  }, [verifyExistingUnlock]);

  // Freischaltungen aus der Zeit der geraetedauerhaften Speicherung liegen sonst unbegrenzt
  // auf fremden Geraeten, ohne je wieder gelesen zu werden. Einmal pro Seitenaufruf, billig.
  useEffect(() => {
    purgeLegacyDeviceUnlocks();
  }, []);

  // Restore form + results after returning from the Stripe redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    const canceled = params.get('canceled');
    if (!sessionId && !canceled) return;

    window.history.replaceState({}, '', window.location.pathname);

    const snapshot = loadPendingCheck();
    if (snapshot) {
      setSizeSqm(snapshot.sizeSqm);
      setPersons(snapshot.persons);
      setBillingStart(snapshot.billingStart);
      setBillingEnd(snapshot.billingEnd);
      setReceivedDate(snapshot.receivedDate);
      setNachzahlung(snapshot.nachzahlung);
      setHeatingShare(snapshot.heatingShare ?? '');
      setCo2Split(snapshot.co2Split ?? '');
      setStatementText(snapshot.statementText ?? '');
      setPositions(snapshot.positions);
      runAnalysis(buildInput(snapshot), { track: false });
    }

    if (!sessionId) return;
    // Keep the session id until the verification is DEFINITIVE. The URL is
    // stripped above, so without this a single inconclusive call (offline, 5xx)
    // would lose the only handle a retry could use — BEFUND 3(a).
    savePendingVerifySessionId(sessionId);
    setVerifying(true);
    // The restored snapshot IS the bill the user paid for: bind the unlock to
    // that report's fingerprint so only this bill is freed, not future uploads.
    const paidKey = snapshot ? reportKey(buildInput(snapshot)) : null;
    verifyStripeReturn(sessionId)
      .then(({ status, reportKey: paidFor }) => {
        if (status === 'unknown') {
          // Not a denial — the server never gave a verdict. Say so, keep the
          // session id, and let the customer try again instead of telling her
          // the payment failed.
          setPayState(snapshot ? 'unclear' : 'unclearNoSnapshot');
          return;
        }
        clearPendingVerifySessionId();
        if (status === 'denied') {
          setPayState('denied');
          return;
        }
        // The session must be bound to the bill we're restoring (legacy sessions
        // created before per-report binding carry no reportKey and are accepted).
        if (paidKey && paidFor && paidFor !== paidKey) {
          setPayState('denied');
          return;
        }
        clearPendingCheck();
        if (paidKey) {
          rememberUnlock(paidKey, sessionId);
          setUnlockedState(true);
        } else {
          // Snapshot lost across the redirect (iOS tab recycling, in-app
          // browsers): grant the next analysed report a one-time unlock, and
          // tell her what happened rather than dropping her on the landing
          // page after a payment — BEFUND 3(b).
          pendingSessionRef.current = sessionId;
          setPayState('confirmedNoSnapshot');
        }
        track('purchase_completed');
      })
      .catch(() => setPayState(snapshot ? 'unclear' : 'unclearNoSnapshot'))
      .finally(() => setVerifying(false));
  }, [buildInput, runAnalysis]);

  const makeSnapshot = (): FormSnapshot => ({
    sizeSqm, persons, billingStart, billingEnd, receivedDate, nachzahlung,
    heatingShare, co2Split, positions,
    statementText: statementText || undefined,
  });

  const handlePdfExtracted = useCallback((statement: ExtractedStatement) => {
    setPositions(prev => mergeStatementIntoPositions(prev, statement));
    if (statement.sizeSqm) setSizeSqm(String(statement.sizeSqm));
    if (statement.periodStart) setBillingStart(isoFromDDMMYYYY(statement.periodStart));
    if (statement.periodEnd) setBillingEnd(isoFromDDMMYYYY(statement.periodEnd));
    if (statement.nachzahlungEur) setNachzahlung(String(statement.nachzahlungEur));
    // Existing user input wins: this extraction runs asynchronously and can
    // resolve after the user already typed the Zugangsdatum by hand (the
    // "KI-Erkennung nachträglich" flow) — a model's guess must never silently
    // replace a human-entered date that a legal deadline depends on (BEFUND 9).
    if (statement.receivedDate) {
      const extracted = isoFromDDMMYYYY(statement.receivedDate);
      setReceivedDate(prev => preferExisting(prev, extracted));
    }
    if (statement.rawText) setStatementText(statement.rawText);
  }, []);

  /** AI re-extraction (paid tier): merge the found positions and re-run the check. */
  const handleAiApply = useCallback((statement: ExtractedStatement) => {
    const nextPositions = mergeStatementIntoPositions(positions, statement);
    const nextSize = preferExisting(sizeSqm, statement.sizeSqm ? String(statement.sizeSqm) : '');
    const nextStart = preferExisting(billingStart, statement.periodStart ? isoFromDDMMYYYY(statement.periodStart) : '');
    const nextEnd = preferExisting(billingEnd, statement.periodEnd ? isoFromDDMMYYYY(statement.periodEnd) : '');
    const nextNachzahlung = preferExisting(nachzahlung, statement.nachzahlungEur ? String(statement.nachzahlungEur) : '');
    const nextReceivedDate = preferExisting(receivedDate, statement.receivedDate ? isoFromDDMMYYYY(statement.receivedDate) : '');
    setPositions(nextPositions);
    setSizeSqm(nextSize);
    setBillingStart(nextStart);
    setBillingEnd(nextEnd);
    setNachzahlung(nextNachzahlung);
    setReceivedDate(nextReceivedDate);
    runAnalysis(buildInput({
      sizeSqm: nextSize, persons, billingStart: nextStart, billingEnd: nextEnd,
      receivedDate: nextReceivedDate, nachzahlung: nextNachzahlung, heatingShare, co2Split,
      positions: nextPositions,
    }), { keepUnlock: true });
  }, [positions, sizeSqm, billingStart, billingEnd, nachzahlung, persons, receivedDate, heatingShare, co2Split, buildInput, runAnalysis]);

  const handleSubmit = () => {
    runAnalysis(buildInput({
      sizeSqm, persons, billingStart, billingEnd, receivedDate, nachzahlung,
      heatingShare, co2Split, positions,
    }));
  };

  const handleReset = () => {
    setView('form');
    setSizeSqm('');
    setPersons('2');
    setBillingStart('');
    setBillingEnd('');
    setReceivedDate('');
    setNachzahlung('');
    setHeatingShare('');
    setCo2Split('');
    setPositions(buildInitialPositions());
    setErrors([]);
    setResults([]);
    setLastInput(null);
    setPayState(null);
    // Starting over means a new (possibly different) bill: lock until it is
    // either recognised as already paid for or purchased.
    setUnlockedState(false);
    setUnlockUnverifiable(false);
  };

  /** Retries a re-verification that previously came back 'unknown' (BEFUND 1) —
   *  offered instead of the Paywall so a network hiccup never looks like a
   *  reason to pay again. */
  const handleRetryVerification = useCallback(() => {
    if (lastInput) verifyExistingUnlock(lastInput);
  }, [lastInput, verifyExistingUnlock]);

  // Keep the URL in sync with the current view (virtual routes for analytics + back button)
  useEffect(() => {
    if (window.location.pathname !== VIEW_PATHS[view]) {
      window.history.pushState({ view }, '', VIEW_PATHS[view]);
    }
  }, [view]);

  // "Sprung ins Feld" (BEFUND 5): once the form view has actually rendered,
  // move focus (and scroll) to the Zugangsdatum input. Focus is what
  // screen readers announce, so it doubles as the accessible signal that the
  // jump happened — scrollIntoView alone would be silent for AT users.
  useEffect(() => {
    if (view !== 'form' || !jumpToReceivedDate) return;
    const field = document.getElementById('received-date');
    field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field?.focus({ preventScroll: true });
    setJumpToReceivedDate(false);
  }, [view, jumpToReceivedDate]);

  useEffect(() => {
    const onPopState = () => {
      const target = viewFromPath(window.location.pathname);
      if (target === 'results' && results.length === 0) {
        window.history.replaceState({}, '', VIEW_PATHS.landing);
        setView('landing');
        return;
      }
      setView(target);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [results.length]);

  const summary = useMemo(() => summarize(results), [results]);
  // The Widerspruchsbrief is the paid deliverable: do not materialise it until
  // the report is unlocked, so it never sits in client memory before payment.
  // (The check itself stays fully client-side; only this artifact is deferred.)
  const letterText = useMemo(
    () => (unlocked && lastInput ? generateLetter(lastInput, results) : ''),
    [unlocked, lastInput, results]
  );
  // Fingerprint of the report on screen: binds the checkout to this exact bill.
  const currentReportKey = useMemo(() => (lastInput ? reportKey(lastInput) : ''), [lastInput]);
  const frist = useMemo(() => einwendungsfrist(lastInput?.receivedDate), [lastInput]);

  return (
    <Layout>
      {/* Rendered outside the view switch on purpose: when the form snapshot is
          lost across the Stripe redirect there is no report to show, so the view
          falls back to 'landing'. Someone who just paid must not land on the
          marketing page without a word about her payment (BEFUND 3b). */}
      {payState && (
        <div
          role="status"
          className={`rounded-input p-4 mb-5 text-sm font-body border ${
            payState === 'confirmedNoSnapshot'
              ? 'bg-surface border-green/30 text-ink'
              : 'bg-surface border-alert/30 text-alert'
          }`}
        >
          <p>
            {payState === 'denied' && de.paywall.error}
            {payState === 'unclear' && de.paymentReturn.unclear}
            {payState === 'unclearNoSnapshot' && de.paymentReturn.unclearNoSnapshot}
            {payState === 'confirmedNoSnapshot' && de.paymentReturn.confirmedNoSnapshot}
          </p>
          {(payState === 'confirmedNoSnapshot' || payState === 'unclearNoSnapshot') && (
            <button
              type="button"
              onClick={() => { setPayState(null); setView('form'); }}
              className="mt-3 font-mono text-[11px] uppercase tracking-[0.08em] underline decoration-line underline-offset-2 hover:text-ink transition-colors duration-150"
            >
              {de.paymentReturn.action}
            </button>
          )}
        </div>
      )}

      {view === 'landing' && <Landing onStart={() => { track('check_started'); setView('form'); }} />}

      {view === 'form' && (
        <div>
          <PdfUpload onExtracted={handlePdfExtracted} />
          <ApartmentForm
            sizeSqm={sizeSqm}
            persons={persons}
            billingStart={billingStart}
            billingEnd={billingEnd}
            receivedDate={receivedDate}
            nachzahlung={nachzahlung}
            onSizeSqmChange={setSizeSqm}
            onPersonsChange={setPersons}
            onBillingStartChange={setBillingStart}
            onBillingEndChange={setBillingEnd}
            onReceivedDateChange={setReceivedDate}
            onNachzahlungChange={setNachzahlung}
            errors={errors}
          />
          <CostForm
            positions={positions}
            onToggle={handleToggle}
            onAmountChange={handleAmountChange}
            onCustomLabelChange={handleCustomLabelChange}
            onAddCustom={handleAddCustom}
            onRemoveCustom={handleRemoveCustom}
            errors={errors}
          />
          {positions.some(p => p.enabled && (p.category === 'Heizkosten' || p.category === 'Warmwasser')) && (
            <HeatingDetailsForm
              heatingShare={heatingShare}
              co2Split={co2Split}
              onHeatingShareChange={setHeatingShare}
              onCo2SplitChange={setCo2Split}
              errors={errors}
            />
          )}
          <button
            onClick={handleSubmit}
            className="w-full bg-green text-white py-4 rounded-btn font-heading font-bold text-lg whitespace-nowrap hover:bg-green-deep active:translate-y-px transition-[background-color] duration-150 ease-out cursor-pointer"
          >
            {de.form.submitButton}
          </button>
        </div>
      )}

      {view === 'results' && (
        <>
          {verifying && (
            <div className="flex items-center justify-center gap-2 bg-surface border border-line rounded-input p-4 mb-5 text-sm text-green font-body">
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              {de.paywall.verifying}
            </div>
          )}
          <ResultsDashboard
            results={results}
            summary={summary}
            billingPeriodMonths={billingMonths}
            einwendungsfrist={frist ?? undefined}
            unlocked={unlocked}
            verifying={verifying}
            unlockUnverifiable={unlockUnverifiable}
            onRetryVerification={handleRetryVerification}
            reportKey={currentReportKey}
            letterText={letterText}
            input={lastInput ?? undefined}
            statementText={statementText || undefined}
            onAiApply={handleAiApply}
            onBeforeRedirect={() => savePendingCheck(makeSnapshot())}
            onReset={handleReset}
            onEditInput={() => { setJumpToReceivedDate(true); setView('form'); }}
          />
        </>
      )}
    </Layout>
  );
}

export default App;
