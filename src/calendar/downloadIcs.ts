/**
 * Startet den Download einer iCalendar-Datei.
 *
 * Gegenüber dem älteren Muster in LetterView gehärtet: Der Anker wird ans DOM
 * gehängt (Firefox ignoriert click() auf losgelösten Elementen) und die
 * Object-URL erst im nächsten Tick freigegeben (Safari bricht den Download
 * sonst ab).
 */
export function downloadIcs(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
