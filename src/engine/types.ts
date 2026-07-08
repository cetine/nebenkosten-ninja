export type BenchmarkEntry = {
  id: string;
  category: string;
  /** EUR per m² per MONTH (Betriebskostenspiegel values are monthly) */
  avgPerSqm: number;
  medianPerSqm: number;
  warningThreshold: number;
  alertThreshold: number;
  legalRef?: string;
  description: string;
};

export type CostPosition = {
  id: string;
  category: string;
  customLabel?: string;
  amount: number;
  allocationKey?: 'sqm' | 'persons' | 'units';
};

export type UserInput = {
  positions: CostPosition[];
  apartmentSizeSqm: number;
  persons: number;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  billingPeriodMonths: number;
  /** Date the statement reached the tenant (DD.MM.YYYY), optional — enables §556 deadline check */
  receivedDate?: string;
  /** Nachzahlung demanded by the landlord in EUR, optional — quantifies deadline finding */
  nachzahlungEur?: number;
  /** Share of heating/hot-water costs billed by consumption in %, optional — enables HeizkostenV §7 check */
  heatingConsumptionSharePercent?: number;
  /** Whether the statement shows the CO₂ cost split (CO2KostAufG), optional */
  co2SplitShown?: 'yes' | 'no' | 'unknown';
};

export type CheckStatus = 'ok' | 'warning' | 'alert';

export type CheckResult = {
  ruleId: string;
  category: string;
  status: CheckStatus;
  message: string;
  details?: string;
  legalRef?: string;
  /** EUR per m² per month */
  actualPerSqm?: number;
  annualizedPerSqm?: number;
  benchmarkPerSqm?: number;
  /** Estimated EUR the tenant could save/contest for this finding (per billing period) */
  savingPotentialEur?: number;
};

export type ValidationError = {
  field: string;
  message: string;
};

export type Rule = (input: UserInput, benchmarks: BenchmarkEntry[]) => CheckResult[];

export type ResultSummary = {
  /** 0–100, higher = healthier statement */
  score: number;
  alertCount: number;
  warningCount: number;
  okCount: number;
  /** Sum of saving potentials across findings, EUR per billing period */
  totalSavingPotentialEur: number;
  /** The single most valuable finding (teaser for the free tier) */
  topFinding?: CheckResult;
};
