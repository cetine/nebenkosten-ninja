import type { Rule } from '../types';
import { perSqmCheck } from './perSqmCheck';
import { totalCheck } from './totalCheck';
import { billingPeriodCheck } from './billingPeriod';
import { nonAllocatableCheck } from './nonAllocatable';
import { missingCategoriesCheck } from './missingCategories';
import { sonstigeCheck } from './sonstigeCheck';
import { deadlineCheck } from './deadlineCheck';
import { kabelCheck } from './kabelCheck';
import { heizkostenCheck } from './heizkostenCheck';
import { co2Check } from './co2Check';

export const ALL_RULES: Rule[] = [
  perSqmCheck,
  totalCheck,
  billingPeriodCheck,
  nonAllocatableCheck,
  missingCategoriesCheck,
  sonstigeCheck,
  deadlineCheck,
  kabelCheck,
  heizkostenCheck,
  co2Check,
];
