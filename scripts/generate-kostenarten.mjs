/**
 * Generates the programmatic /ratgeber/<kostenart> pages (one per BetrKV cost type)
 * from scripts/kostenarten-data.ts, using the shared visual shell in
 * docs/seo/template.html, and rewrites public/sitemap.xml.
 *
 * Run: npm run generate:seo   (re-run after changing data or template)
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KOSTENARTEN } from './kostenarten-data.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE_URL = 'https://nebenkosten-ninja.vercel.app';
const OUT_DIR = join(ROOT, 'public', 'ratgeber');

const PILLAR_SLUGS = [
  'nebenkostenabrechnung-pruefen',
  'nebenkostenabrechnung-frist',
  'nicht-umlagefaehige-nebenkosten',
  'nebenkosten-pro-qm',
  'widerspruch-nebenkostenabrechnung',
];

const template = readFileSync(join(ROOT, 'docs', 'seo', 'template.html'), 'utf8');

const eur = (n) => n.toFixed(2).replace('.', ',');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const li = (items) => items.map((i) => `<li>${i}</li>`).join('\n        ');

function buildFaq(k) {
  const heightAnswer = k.faqHeightAnswer
    ?? `Der Betriebskostenspiegel des Deutschen Mieterbunds (Abrechnungsjahr 2024) weist im Bundesschnitt ${eur(k.avgPerSqm)} €/m²/Monat aus. Liegt Ihr Wert mehr als etwa 30 % darüber, lohnt eine genauere Prüfung – regionale Unterschiede sind aber möglich.`;
  return [
    { q: `Wie hoch dürfen ${k.name} sein?`, a: heightAnswer },
    {
      q: `Sind ${k.name} umlagefähig?`,
      a: `Die laufenden Betriebskosten grundsätzlich ja (${k.legalRef}) – zum Beispiel ${k.umlagefaehig[0].charAt(0).toLowerCase() + k.umlagefaehig[0].slice(1)}. Nicht umlagefähig sind dagegen unter anderem: ${k.nichtUmlagefaehig[0].charAt(0).toLowerCase() + k.nichtUmlagefaehig[0].slice(1)}.`,
    },
    {
      q: 'Was kann ich tun, wenn die Position zu hoch wirkt?',
      a: 'Mieter haben Anspruch auf Einsicht in die Originalbelege (§259 BGB) und können innerhalb von 12 Monaten nach Zugang der Abrechnung Einwendungen erheben (§556 Abs. 3 S. 5 BGB). Ein guter erster Schritt ist ein kostenloser Online-Check, der die Position gegen die Vergleichswerte prüft.',
    },
  ];
}

function articleBody(k) {
  return `
      <div class="box green">
        <p class="box-title">Vergleichswert: ${eur(k.avgPerSqm)} €/m²/Monat</p>
        <p>So viel kosten ${k.name} laut Betriebskostenspiegel des Deutschen Mieterbunds im Bundesschnitt (Abrechnungsjahr 2024). Rechnen Sie Ihre Abrechnung um: Jahresbetrag der Position ÷ Wohnfläche ÷ 12. Werte deutlich darüber sind ein Prüfsignal – kein Beweis, aber ein guter Grund für Belegeinsicht.</p>
        <p class="legal-ref">${k.legalRef} · DMB Betriebskostenspiegel 2024</p>
      </div>

      <h2>Was Ihr Vermieter umlegen darf</h2>
      <ul>
        ${li(k.umlagefaehig)}
      </ul>

      <h2>Was NICHT in die Abrechnung gehört</h2>
      <div class="box alert">
        <ul>
        ${li(k.nichtUmlagefaehig)}
        </ul>
      </div>

      <h2>Worauf Sie besonders achten sollten</h2>
      <p>${k.streitpunkte}</p>

      <h2>So prüfen Sie die Position in 3 Schritten</h2>
      <ol>
        <li><strong>Umrechnen:</strong> Jahresbetrag ÷ Wohnfläche ÷ 12 = Ihr Wert in €/m²/Monat.</li>
        <li><strong>Vergleichen:</strong> Bundesschnitt für ${k.name}: ${eur(k.avgPerSqm)} €/m²/Monat. Mehr als ~30 % darüber? Prüfen.</li>
        <li><strong>Belege einsehen:</strong> Nach §259 BGB können Sie die Originalrechnungen einsehen – bis dahin besteht in der Regel ein Zurückbehaltungsrecht an einer Nachzahlung.</li>
      </ol>`;
}

function renderPage(k) {
  const faq = buildFaq(k);
  const title = `${k.name}: umlagefähig? Vergleichswert 2024`;
  const metaDesc = `${k.name} in der Nebenkostenabrechnung: Bundesschnitt ${eur(k.avgPerSqm)} €/m²/Monat, was umlagefähig ist (${k.legalRef}) und wie Sie die Position kostenlos prüfen.`;
  const related = [
    ...PILLAR_SLUGS.filter((s) => s !== 'nebenkostenabrechnung-frist').slice(0, 4),
  ].map((s) => `<li><a href="/ratgeber/${s}">${{
    'nebenkostenabrechnung-pruefen': 'Nebenkostenabrechnung prüfen: die Anleitung',
    'nicht-umlagefaehige-nebenkosten': 'Diese Kosten darf Ihr Vermieter nicht umlegen',
    'nebenkosten-pro-qm': 'Nebenkosten pro m²: alle Vergleichswerte 2024',
    'widerspruch-nebenkostenabrechnung': 'Widerspruch gegen die Nebenkostenabrechnung',
  }[s]}</a></li>`).join('\n        ');

  const jsonld = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }, null, 2);

  const faqHtml = faq.map((f) =>
    `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`
  ).join('\n      ');

  return template
    .replaceAll('{{SLUG}}', k.slug)
    .replaceAll('{{TITLE}}', esc(title))
    .replaceAll('{{META_DESCRIPTION}}', esc(metaDesc))
    .replace('{{FAQ_JSONLD}}', jsonld)
    .replace('{{KICKER}}', 'Ratgeber · Kostenarten der BetrKV')
    .replace('{{H1}}', `${k.name}: Was Ihr Vermieter umlegen darf – und was nicht`)
    .replace('{{LEDE}}', esc(k.intro))
    .replace('{{READ_MIN}}', '4')
    .replace('{{ARTICLE_BODY}}', articleBody(k))
    .replace('{{CTA_TITLE}}', `Sind Ihre ${k.name} zu hoch?`)
    .replace('{{CTA_TEXT}}', `Der kostenlose Check vergleicht ${k.name} und alle anderen Positionen Ihrer Abrechnung in 60 Sekunden mit dem Betriebskostenspiegel – inklusive Fristen-Check nach §556 BGB.`)
    .replace('{{FAQ_HTML}}', faqHtml)
    .replace('{{RELATED_LINKS}}', related);
}

function renderSitemap() {
  const urls = [
    { loc: `${BASE_URL}/`, prio: '1.0', freq: 'weekly' },
    ...PILLAR_SLUGS.map((s, i) => ({
      loc: `${BASE_URL}/ratgeber/${s}`, prio: i === 0 ? '0.9' : '0.8', freq: 'monthly',
    })),
    ...KOSTENARTEN.map((k) => ({
      loc: `${BASE_URL}/ratgeber/${k.slug}`, prio: '0.7', freq: 'monthly',
    })),
  ];
  const entries = urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.prio}</priority>
  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

mkdirSync(OUT_DIR, { recursive: true });
for (const k of KOSTENARTEN) {
  const html = renderPage(k);
  const leftover = html.match(/\{\{[A-Z_]+\}\}/);
  if (leftover) throw new Error(`Unfilled placeholder ${leftover[0]} in ${k.slug}`);
  writeFileSync(join(OUT_DIR, `${k.slug}.html`), html);
}
writeFileSync(join(ROOT, 'public', 'sitemap.xml'), renderSitemap());
console.log(`Generated ${KOSTENARTEN.length} Kostenarten pages + sitemap.xml (${KOSTENARTEN.length + PILLAR_SLUGS.length + 1} URLs)`);
