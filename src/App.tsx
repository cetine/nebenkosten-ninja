import { useState, useCallback, useEffect, useMemo } from 'react';
import { Layout } from './components/Layout';
import { Landing } from './components/Landing';
import { ApartmentForm } from './components/ApartmentForm';
import { CostForm, type FormPosition } from './components/CostForm';
import { ResultsDashboard } from './components/ResultsDashboard';
import { PdfUpload } from './components/PdfUpload';
import { runChecks } from './engine/runChecks';
import { validateInput, calculateMonths } from './engine/validate';
import { summarize } from './engine/summarize';
import { BENCHMARKS } from './engine/benchmarks';
import { generateLetter } from './letter/generateLetter';
import { isUnlocked, setUnlocked, verifyPayment } from './payment/client';
import { savePendingCheck, loadPendingCheck, clearPendingCheck, type FormSnapshot } from './state/persist';
import type { ExtractedStatement } from './pdf/parseStatementText';
import { de } from './i18n/de';
import type { UserInput, CheckResult, ValidationError } from './engine/types';
import { Loader2 } from 'lucide-react';

type View = 'landing' | 'form' | 'results';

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

function App() {
  const [view, setView] = useState<View>('landing');
  const [sizeSqm, setSizeSqm] = useState('');
  const [persons, setPersons] = useState('2');
  const [billingStart, setBillingStart] = useState('');
  const [billingEnd, setBillingEnd] = useState('');
  const [receivedDate, setReceivedDate] = useState('');
  const [nachzahlung, setNachzahlung] = useState('');
  const [positions, setPositions] = useState<FormPosition[]>(buildInitialPositions);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [results, setResults] = useState<CheckResult[]>([]);
  const [lastInput, setLastInput] = useState<UserInput | null>(null);
  const [billingMonths, setBillingMonths] = useState(12);
  const [unlocked, setUnlockedState] = useState(isUnlocked());
  const [verifying, setVerifying] = useState(false);
  const [payError, setPayError] = useState(false);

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
    };
  }, []);

  const runAnalysis = useCallback((input: UserInput): boolean => {
    const validationErrors = validateInput(input);
    setErrors(validationErrors);
    if (validationErrors.length > 0) return false;

    setResults(runChecks(input));
    setLastInput(input);
    setBillingMonths(input.billingPeriodMonths);
    setView('results');
    return true;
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
      setPositions(snapshot.positions);
      runAnalysis(buildInput(snapshot));
    }

    if (!sessionId) return;
    clearPendingCheck();
    setVerifying(true);
    verifyPayment(sessionId)
      .then(paid => {
        if (paid) {
          setUnlocked(sessionId);
          setUnlockedState(true);
        } else {
          setPayError(true);
        }
      })
      .catch(() => setPayError(true))
      .finally(() => setVerifying(false));
  }, [buildInput, runAnalysis]);

  const makeSnapshot = (): FormSnapshot => ({
    sizeSqm, persons, billingStart, billingEnd, receivedDate, nachzahlung, positions,
  });

  const handlePdfExtracted = useCallback((statement: ExtractedStatement) => {
    setPositions(prev => {
      const next = prev.map(p => {
        const extracted = statement.positions.find(e => e.category === p.category);
        return extracted
          ? { ...p, enabled: true, amount: String(extracted.amount) }
          : p;
      });
      const customs = statement.positions
        .filter(e => e.category === '_custom')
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
    });
    if (statement.sizeSqm) setSizeSqm(String(statement.sizeSqm));
    if (statement.periodStart) setBillingStart(isoFromDDMMYYYY(statement.periodStart));
    if (statement.periodEnd) setBillingEnd(isoFromDDMMYYYY(statement.periodEnd));
    if (statement.nachzahlungEur) setNachzahlung(String(statement.nachzahlungEur));
  }, []);

  const handleSubmit = () => {
    runAnalysis(buildInput({ sizeSqm, persons, billingStart, billingEnd, receivedDate, nachzahlung, positions }));
  };

  const handleReset = () => {
    setView('form');
    setSizeSqm('');
    setPersons('2');
    setBillingStart('');
    setBillingEnd('');
    setReceivedDate('');
    setNachzahlung('');
    setPositions(buildInitialPositions());
    setErrors([]);
    setResults([]);
    setLastInput(null);
    setPayError(false);
  };

  const summary = useMemo(() => summarize(results), [results]);
  const letterText = useMemo(
    () => (lastInput ? generateLetter(lastInput, results) : ''),
    [lastInput, results]
  );

  return (
    <Layout>
      {view === 'landing' && <Landing onStart={() => setView('form')} />}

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
          <button
            onClick={handleSubmit}
            className="w-full bg-[#0d7a4f] text-white py-4 rounded-2xl font-heading font-bold text-lg hover:bg-[#0a6943] active:scale-[0.98] transition-all duration-200 cursor-pointer shadow-lg shadow-[#0d7a4f]/20"
          >
            {de.form.submitButton}
          </button>
        </div>
      )}

      {view === 'results' && (
        <>
          {verifying && (
            <div className="flex items-center justify-center gap-2 bg-[#0d7a4f]/5 border border-[#0d7a4f]/20 rounded-2xl p-4 mb-5 text-sm text-[#0d7a4f] font-body">
              <Loader2 size={15} className="animate-spin" />
              {de.paywall.verifying}
            </div>
          )}
          {payError && (
            <div className="bg-[#c23b4b]/5 border border-[#c23b4b]/20 rounded-2xl p-4 mb-5 text-sm text-[#c23b4b] font-body">
              {de.paywall.error}
            </div>
          )}
          <ResultsDashboard
            results={results}
            summary={summary}
            billingPeriodMonths={billingMonths}
            unlocked={unlocked}
            letterText={letterText}
            onBeforeRedirect={() => savePendingCheck(makeSnapshot())}
            onReset={handleReset}
          />
        </>
      )}
    </Layout>
  );
}

export default App;
