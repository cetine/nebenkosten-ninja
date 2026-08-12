/**
 * Build-Zeit-Prerendering der Startseite.
 *
 * Laeuft nach `vite build`: baut src/entry-server.tsx als SSR-Bundle, rendert die
 * Landing-Ansicht einmal zu HTML und legt das Ergebnis in <div id="root"> von
 * dist/index.html ab. src/main.tsx hydriert das vorhandene Markup, statt es zu ersetzen.
 *
 * Der Effekt ist fuer zwei verschiedene Gruppen einer:
 *   - AI-Crawler (GPTBot, ClaudeBot, PerplexityBot) fuehren kein JavaScript aus und sahen
 *     die Startseite bisher leer.
 *   - Googlebot rendert zwar, aber erst in einem zweiten Durchgang; das faellt weg.
 * Fuer echte Nutzer verkuerzt es zusaetzlich die Zeit bis zum ersten sichtbaren Inhalt.
 *
 * Run: automatisch als Teil von `npm run build`.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SSR_OUT = join(ROOT, '.prerender');
const INDEX_HTML = join(ROOT, 'dist', 'index.html');
const ROOT_DIV = '<div id="root"></div>';

/** Belege dafuer, dass wirklich die Startseite gerendert wurde und nicht eine leere Huelle.
 *  Bricht den Build ab, statt eine stumme Regression auszuliefern. */
const PFLICHTINHALT = [
  'Jede zweite Abrechnung ist falsch',
  'Komplett-Report',
  'Betriebskostenspiegel',
];
const MIN_ZEICHEN = 3000;

if (!existsSync(INDEX_HTML)) {
  throw new Error('dist/index.html fehlt — prerender.mjs laeuft nach `vite build`, nicht davor.');
}

execFileSync(
  'npx',
  ['vite', 'build', '--ssr', 'src/entry-server.tsx', '--outDir', '.prerender', '--logLevel', 'warn'],
  { cwd: ROOT, stdio: 'inherit' },
);

const { render } = await import(pathToFileURL(join(SSR_OUT, 'entry-server.js')).href);
const markup = render();

for (const pflicht of PFLICHTINHALT) {
  if (!markup.includes(pflicht)) {
    throw new Error(
      `Prerender-Ergebnis enthaelt "${pflicht}" nicht. Vermutlich hat sich Landing.tsx geaendert ` +
      'oder src/entry-server.tsx rendert nicht mehr die Startseite.',
    );
  }
}

const sichtbar = markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
if (sichtbar.length < MIN_ZEICHEN) {
  throw new Error(`Prerender-Ergebnis hat nur ${sichtbar.length} Zeichen sichtbaren Text (erwartet: > ${MIN_ZEICHEN}).`);
}

const html = readFileSync(INDEX_HTML, 'utf8');
if (!html.includes(ROOT_DIV)) {
  throw new Error(`dist/index.html enthaelt "${ROOT_DIV}" nicht — Einhaengepunkt fuer das Prerendering fehlt.`);
}
writeFileSync(INDEX_HTML, html.replace(ROOT_DIV, `<div id="root">${markup}</div>`));

rmSync(SSR_OUT, { recursive: true, force: true });
console.log(`Prerendered / — ${sichtbar.length} Zeichen sichtbarer Text im ausgelieferten HTML (vorher 641).`);
