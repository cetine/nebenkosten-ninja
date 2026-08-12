import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { Layout } from './components/Layout';
import { Landing } from './components/Landing';

/**
 * Server-Einstiegspunkt fuer das Build-Zeit-Prerendering der Startseite
 * (scripts/prerender.mjs, laeuft nach `vite build`).
 *
 * Warum ueberhaupt: Das ausgelieferte index.html enthielt 641 Zeichen sichtbaren Text — den
 * noscript-Block. Googlebot rendert JavaScript und sah die Seite trotzdem, aber mit einer
 * Verzoegerung von im Median rund zehn Sekunden; GPTBot, ClaudeBot und PerplexityBot fuehren
 * kein JavaScript aus und sahen die Startseite dauerhaft leer. Ausgerechnet die Seite, fuer
 * die robots.txt und llms.txt gezielt gebaut wurden.
 *
 * Warum die echte Komponente statt eines handgeschriebenen Textblocks: Ein zweiter, parallel
 * gepflegter Startseitentext ist genau die Konstruktion, die schon einmal dazu gefuehrt hat,
 * dass dieselbe Aussage an 15 Stellen mit zwei verschiedenen Quellen stand. Hier gibt es nur
 * eine Quelle — Landing.tsx.
 *
 * Muss DOM-gleich zu dem sein, was App.tsx bei view === 'landing' rendert, sonst schlaegt die
 * Hydration fehl. Das ist heute der Fall: payState ist initial null, die Zweige fuer 'form'
 * und 'results' sind false, und PromoPopup liefert vor dem ersten Scroll null. Aendert sich
 * der Landing-Zweig in App.tsx, muss diese Datei mitziehen — der Prerender-Schritt prueft
 * deshalb, dass das Ergebnis die H1 enthaelt, und bricht sonst den Build ab.
 */
export function render(): string {
  return renderToString(
    <StrictMode>
      <Layout>
        <Landing onStart={() => {}} />
      </Layout>
    </StrictMode>,
  );
}
