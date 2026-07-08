import type { UserInput, ValidationError } from './types';
import { parseDate } from './dates';
import { de } from '../i18n/de';

export function calculateMonths(start: string, end: string): number {
  const s = parseDate(start);
  const e = parseDate(end);
  if (!s || !e || e <= s) return 0;
  const yearDiff = e.getFullYear() - s.getFullYear();
  const monthDiff = e.getMonth() - s.getMonth();
  return yearDiff * 12 + monthDiff + (e.getDate() >= s.getDate() ? 1 : 0);
}

export function validateInput(input: UserInput): ValidationError[] {
  const errors: ValidationError[] = [];

  if (input.apartmentSizeSqm <= 0 || input.apartmentSizeSqm > 1000) {
    errors.push({ field: 'apartmentSizeSqm', message: de.validation.sizeSqmRequired });
  }

  if (input.persons < 1 || input.persons > 20) {
    errors.push({ field: 'persons', message: de.validation.personsRequired });
  }

  const startDate = parseDate(input.billingPeriodStart);
  const endDate = parseDate(input.billingPeriodEnd);

  if (!startDate) {
    errors.push({ field: 'billingPeriodStart', message: de.validation.billingStartRequired });
  }

  if (!endDate || (startDate && endDate <= startDate)) {
    errors.push({ field: 'billingPeriodEnd', message: de.validation.billingEndRequired });
  }

  if (input.receivedDate && !parseDate(input.receivedDate)) {
    errors.push({ field: 'receivedDate', message: de.validation.receivedDateInvalid });
  }

  if (input.nachzahlungEur !== undefined && (input.nachzahlungEur < 0 || input.nachzahlungEur > 100000)) {
    errors.push({ field: 'nachzahlungEur', message: de.validation.nachzahlungInvalid });
  }

  if (
    input.heatingConsumptionSharePercent !== undefined
    && (input.heatingConsumptionSharePercent < 0 || input.heatingConsumptionSharePercent > 100)
  ) {
    errors.push({ field: 'heatingConsumptionSharePercent', message: de.validation.heatingShareInvalid });
  }

  if (input.positions.length === 0) {
    errors.push({ field: 'positions', message: de.validation.positionsRequired });
  }

  input.positions.forEach((pos) => {
    if (pos.amount <= 0 || pos.amount > 100000) {
      errors.push({ field: `position.${pos.id}.amount`, message: de.validation.amountRequired });
    }
    if (pos.category === '_custom' && !pos.customLabel?.trim()) {
      errors.push({ field: `position.${pos.id}.customLabel`, message: de.validation.customLabelRequired });
    }
  });

  return errors;
}
