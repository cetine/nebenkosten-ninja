import { useState, useCallback } from 'react';
import { Layout } from './components/Layout';
import { ApartmentForm } from './components/ApartmentForm';
import { CostForm, type FormPosition } from './components/CostForm';
import { ResultsDashboard } from './components/ResultsDashboard';
import { runChecks } from './engine/runChecks';
import { validateInput, calculateMonths } from './engine/validate';
import { BENCHMARKS } from './engine/benchmarks';
import { de } from './i18n/de';
import type { UserInput, CheckResult, ValidationError } from './engine/types';
import { Monitor, Euro, UserX, ArrowRight } from 'lucide-react';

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

let customCounter = 0;

function App() {
  const [view, setView] = useState<View>('landing');
  const [sizeSqm, setSizeSqm] = useState('');
  const [persons, setPersons] = useState('2');
  const [billingStart, setBillingStart] = useState('');
  const [billingEnd, setBillingEnd] = useState('');
  const [positions, setPositions] = useState<FormPosition[]>(buildInitialPositions);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [results, setResults] = useState<CheckResult[]>([]);
  const [billingMonths, setBillingMonths] = useState(12);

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

  const handleSubmit = () => {
    const startFormatted = formatDateToDDMMYYYY(billingStart);
    const endFormatted = formatDateToDDMMYYYY(billingEnd);
    const months = calculateMonths(startFormatted, endFormatted);

    const enabledPositions = positions.filter(p => p.enabled || p.category === '_custom');

    const input: UserInput = {
      positions: enabledPositions.map(p => ({
        id: p.id,
        category: p.category,
        customLabel: p.customLabel || undefined,
        amount: parseFloat(p.amount) || 0,
      })),
      apartmentSizeSqm: parseFloat(sizeSqm) || 0,
      persons: parseInt(persons) || 0,
      billingPeriodStart: startFormatted,
      billingPeriodEnd: endFormatted,
      billingPeriodMonths: months,
    };

    const validationErrors = validateInput(input);
    setErrors(validationErrors);

    if (validationErrors.length > 0) return;

    const checkResults = runChecks(input);
    setResults(checkResults);
    setBillingMonths(months);
    setView('results');
  };

  const handleReset = () => {
    setView('form');
    setSizeSqm('');
    setPersons('2');
    setBillingStart('');
    setBillingEnd('');
    setPositions(buildInitialPositions());
    setErrors([]);
    setResults([]);
  };

  return (
    <Layout>
      {view === 'landing' && (
        <div className="py-16 sm:py-24">
          <div className="max-w-lg mx-auto text-center">
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight leading-tight mb-4">
              Stimmt deine Neben&shy;kosten&shy;abrechnung?
            </h2>
            <p className="text-base sm:text-lg text-stone-500 font-body leading-relaxed mb-10">
              {de.app.heroText}
            </p>
            <button
              onClick={() => setView('form')}
              className="group inline-flex items-center gap-2.5 bg-teal-700 text-white px-7 py-3.5 rounded-xl font-heading font-semibold text-base hover:bg-teal-800 active:scale-[0.98] transition-all duration-200 cursor-pointer shadow-md shadow-teal-700/20"
            >
              {de.app.ctaButton}
              <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform duration-200" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-14">
            {[
              { icon: Monitor, label: 'Lokal im Browser' },
              { icon: Euro, label: 'Komplett kostenlos' },
              { icon: UserX, label: 'Kein Login noetig' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-stone-200/80 shadow-sm text-sm text-stone-600 font-body">
                <Icon size={15} className="text-teal-600 flex-shrink-0" />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'form' && (
        <div>
          <ApartmentForm
            sizeSqm={sizeSqm}
            persons={persons}
            billingStart={billingStart}
            billingEnd={billingEnd}
            onSizeSqmChange={setSizeSqm}
            onPersonsChange={setPersons}
            onBillingStartChange={setBillingStart}
            onBillingEndChange={setBillingEnd}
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
            className="w-full bg-teal-700 text-white px-6 py-3.5 rounded-xl font-heading font-semibold text-base hover:bg-teal-800 active:scale-[0.98] transition-all duration-200 cursor-pointer shadow-md shadow-teal-700/20"
          >
            {de.form.submitButton}
          </button>
        </div>
      )}

      {view === 'results' && (
        <ResultsDashboard
          results={results}
          billingPeriodMonths={billingMonths}
          onReset={handleReset}
        />
      )}
    </Layout>
  );
}

export default App;
