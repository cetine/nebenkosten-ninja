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
import { BarChart3, Scale, Shield, Clock, UserX, Flag, ArrowRight } from 'lucide-react';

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
        <div className="relative overflow-hidden py-20 sm:py-28 lg:py-36">
          {/* Animated gradient blur circles */}
          <div
            className="absolute pointer-events-none w-[500px] h-[500px] rounded-full blur-3xl animate-pulse"
            style={{ background: '#0071e3', opacity: 0.05, top: '-100px', left: '-100px' }}
          />
          <div
            className="absolute pointer-events-none w-[400px] h-[400px] rounded-full blur-3xl animate-pulse"
            style={{ background: '#a855f7', opacity: 0.04, top: '100px', right: '-80px' }}
          />
          <div
            className="absolute pointer-events-none w-[350px] h-[350px] rounded-full blur-3xl animate-pulse"
            style={{ background: '#f97316', opacity: 0.03, bottom: '-50px', left: '30%' }}
          />

          <div className="relative max-w-2xl mx-auto text-center">
            <h2 className="font-heading text-5xl sm:text-6xl lg:text-7xl font-semibold text-[#1d1d1f] tracking-tight leading-tight mb-5">
              Stimmt deine Neben&shy;kosten&shy;abrechnung?
            </h2>
            <p className="text-lg sm:text-xl text-[#86868b] font-body leading-relaxed mb-8">
              {de.app.heroText}
            </p>

            {/* Feature pills */}
            <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
              {[
                { icon: BarChart3, label: 'Benchmark-Vergleich', color: '#0071e3' },
                { icon: Scale, label: 'BetrKV-Konform', color: '#34c759' },
                { icon: Shield, label: 'DSGVO-konform', color: '#a855f7' },
              ].map(({ icon: Icon, label, color }) => (
                <div
                  key={label}
                  className="flex items-center gap-2.5 bg-[#f5f5f7] rounded-full px-4 py-2 text-sm font-medium text-[#1d1d1f]"
                >
                  <div
                    className="flex items-center justify-center w-6 h-6 rounded-full"
                    style={{ backgroundColor: `${color}1a` }}
                  >
                    <Icon size={13} style={{ color }} />
                  </div>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setView('form')}
              className="group inline-flex items-center gap-2.5 bg-[#0071e3] text-white px-8 py-4 rounded-2xl font-heading font-semibold text-lg hover:bg-[#0077ed] active:scale-[0.98] transition-all duration-200 cursor-pointer shadow-lg shadow-[#0071e3]/20"
            >
              {de.app.ctaButton}
              <ArrowRight size={20} className="group-hover:translate-x-0.5 transition-transform duration-200" />
            </button>
          </div>

          {/* Trust indicators */}
          <div className="relative flex flex-wrap items-center justify-center gap-5 sm:gap-6 mt-14">
            {[
              { icon: Clock, label: '< 30 Sekunden' },
              { icon: UserX, label: 'Keine Registrierung' },
              { icon: Flag, label: 'Made in Germany' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-sm text-[#86868b] font-body">
                <Icon size={15} className="flex-shrink-0" />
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
            className="w-full bg-[#0071e3] text-white py-4 rounded-2xl font-heading font-semibold text-lg hover:bg-[#0077ed] active:scale-[0.98] transition-all duration-200 cursor-pointer shadow-lg shadow-[#0071e3]/20"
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
