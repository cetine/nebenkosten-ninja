export type BenchmarkEntry = {
  id: string;
  category: string;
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
};

export type CheckStatus = 'ok' | 'warning' | 'alert';

export type CheckResult = {
  category: string;
  status: CheckStatus;
  message: string;
  details?: string;
  legalRef?: string;
  actualPerSqm?: number;
  annualizedPerSqm?: number;
  benchmarkPerSqm?: number;
};

export type ValidationError = {
  field: string;
  message: string;
};

export type Rule = (input: UserInput, benchmarks: BenchmarkEntry[]) => CheckResult[];
