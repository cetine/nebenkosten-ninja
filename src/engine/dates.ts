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

/** Ende der 12-Monats-Einwendungsfrist des Mieters (§556 Abs. 3 S. 5–6 BGB). */
export type Einwendungsfrist = { date: Date; label: string };

/**
 * Einzige Quelle des Fristdatums. Liefert Datum UND Anzeigeform, damit
 * Konsumenten den deutschen String nie zurückparsen müssen.
 * @param receivedDate Zugang der Abrechnung im Format TT.MM.JJJJ
 */
export function einwendungsfrist(receivedDate: string | undefined): Einwendungsfrist | null {
  if (!receivedDate) return null;
  const received = parseDate(receivedDate);
  if (!received) return null;
  const date = addMonths(received, 12);
  return {
    date,
    label: date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }),
  };
}

/**
 * True once the Einwendungsfrist has fully elapsed relative to `now`. The
 * deadline DAY itself still counts as within the frist ("bis zum X") — it
 * only expires the day after. `now` is a parameter (not read internally) so
 * this stays a pure, deterministic function that's testable without faking
 * the system clock.
 */
export function isEinwendungsfristAbgelaufen(frist: Einwendungsfrist, now: Date): boolean {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return today.getTime() > frist.date.getTime();
}
