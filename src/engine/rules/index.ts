import type { Rule } from '../types';
import { perSqmCheck } from './perSqmCheck';
import { totalCheck } from './totalCheck';
import { billingPeriodCheck } from './billingPeriod';
import { nonAllocatableCheck } from './nonAllocatable';
import { missingCategoriesCheck } from './missingCategories';
import { sonstigeCheck } from './sonstigeCheck';

export const ALL_RULES: Rule[] = [
  perSqmCheck,
  totalCheck,
  billingPeriodCheck,
  nonAllocatableCheck,
  missingCategoriesCheck,
  sonstigeCheck,
];
