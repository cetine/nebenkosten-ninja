export function parseDate(ddmmyyyy: string): Date | null {
  const parts = ddmmyyyy.split('.');
  if (parts.length !== 3) return null;
  const [day, month, year] = parts.map(Number);
  if (!day || !month || !year) return null;
  const d = new Date(year, month - 1, day);
  if (d.getDate() !== day || d.getMonth() !== month - 1) return null;
  return d;
}

/**
 * Addiert Monate und klemmt dabei auf das Monatsende des Zielmonats, statt
 * überzurollen: 29.02. + 12 Monate ergibt den 28.02., nicht den 01.03.
 * Bei einer Ausschlussfrist wäre ein still verschobener Tag ein echter Fehler.
 */
export function addMonths(date: Date, months: number): Date {
  const day = date.getDate();
  const result = new Date(date.getTime());
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDayOfTargetMonth = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDayOfTargetMonth));
  return result;
}
