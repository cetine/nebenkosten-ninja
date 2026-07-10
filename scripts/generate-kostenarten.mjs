/**
 * Generates the programmatic /ratgeber/<kostenart> pages (one per BetrKV cost type)
 * from scripts/kostenarten-data.ts, using the shared visual shell in
 * docs/seo/template.html, plus the /ratgeber/ hub page, and rewrites
 * public/sitemap.xml (with lastmod).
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
const TODAY = new Date().toISOString().slice(0, 10);
const DATE_PUBLISHED = '2026-07-08';

const PILLARS = [
  { slug: 'nebenkostenabrechnung-pruefen', title: 'Nebenkostenabrechnung prüfen: die Anleitung' },
  { slug: 'nebenkostenabrechnung-frist', title: 'Fristen der Nebenkostenabrechnung (§556 BGB)' },
  { slug: 'nicht-umlagefaehige-nebenkosten', title: 'Diese Kosten darf Ihr Vermieter nicht umlegen' },
  { slug: 'nebenkosten-pro-qm', title: 'Nebenkosten pro m²: alle Vergleichswerte 2024' },
  { slug: 'widerspruch-nebenkostenabrechnung', title: 'Widerspruch gegen die Nebenkostenabrechnung' },
];

const template = readFileSync(join(ROOT, 'docs', 'seo', 'template.html'), 'utf8');

const eur = (n) => n.toFixed(2).replace('.', ',');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const li = (items) => items.map((i) => `<li>${i}</li>`).join('\n        ');
const jsonldScript = (obj) =>
  `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n  </script>`;

const ORG = { '@type': 'Organization', name: 'Nebenkosten Ninja', url: `${BASE_URL}/` };

function breadcrumb(leafName) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Start', item: `${BASE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Ratgeber', item: `${BASE_URL}/ratgeber/` },
      { '@type': 'ListItem', position: 3, name: leafName },
    ],
  };
}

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
  const url = `${BASE_URL}/ratgeber/${k.slug}`;
  const title = `${k.name}: umlagefähig? Vergleichswert 2024`;
  const h1 = `${k.name}: Was Ihr Vermieter umlegen darf – und was nicht`;
  const metaDesc = `${k.name} in der Nebenkostenabrechnung: Bundesschnitt ${eur(k.avgPerSqm)} €/m²/Monat, was umlagefähig ist (${k.legalRef}) und wie Sie die Position kostenlos prüfen.`;
  const related = PILLARS
    .filter((p) => p.slug !== 'nebenkostenabrechnung-frist')
    .map((p) => `<li><a href="/ratgeber/${p.slug}">${p.title}</a></li>`)
    .join('\n        ');

  const jsonldBlocks = [
    jsonldScript({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    }),
    jsonldScript({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: h1,
      description: metaDesc,
      inLanguage: 'de-DE',
      mainEntityOfPage: url,
      image: `${BASE_URL}/og.png`,
      datePublished: DATE_PUBLISHED,
      dateModified: TODAY,
      author: ORG,
      publisher: ORG,
    }),
    jsonldScript(breadcrumb(k.name)),
  ].join('\n  ');

  const faqHtml = faq.map((f) =>
    `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`
  ).join('\n      ');

  return template
    .replaceAll('{{URL}}', url)
    .replaceAll('{{SLUG}}', k.slug)
    .replaceAll('{{TITLE}}', esc(title))
    .replaceAll('{{META_DESCRIPTION}}', esc(metaDesc))
    .replace('{{JSONLD_BLOCKS}}', jsonldBlocks)
    .replace('{{KICKER}}', 'Ratgeber · Kostenarten der BetrKV')
    .replace('{{H1}}', h1)
    .replace('{{LEDE}}', esc(k.intro))
    .replace('{{READ_MIN}}', '4')
    .replace('{{ARTICLE_BODY}}', articleBody(k))
    .replace('{{CTA_TITLE}}', `Sind Ihre ${k.name} zu hoch?`)
    .replace('{{CTA_TEXT}}', `Der kostenlose Check vergleicht ${k.name} und alle anderen Positionen Ihrer Abrechnung in 60 Sekunden mit dem Betriebskostenspiegel – inklusive Fristen-Check nach §556 BGB.`)
    .replace('{{FAQ_HTML}}', faqHtml)
    .replace('{{RELATED_LINKS}}', related);
}

/** /ratgeber/ hub: reuses the template shell (head + header + footer), custom main */
function renderHub() {
  const url = `${BASE_URL}/ratgeber/`;
  const title = 'Nebenkosten-Ratgeber: Anleitungen & Vergleichswerte 2024';
  const metaDesc = `Alle Ratgeber zur Nebenkostenabrechnung: Schritt-für-Schritt-Prüfung, Fristen nach §556 BGB, nicht umlagefähige Kosten und Vergleichswerte für ${KOSTENARTEN.length} Kostenarten (Betriebskostenspiegel 2024).`;

  const shellTop = template.slice(0, template.indexOf('<main>'));
  const shellBottom = template.slice(template.indexOf('</main>') + '</main>'.length);

  const jsonldBlocks = [
    jsonldScript({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      description: metaDesc,
      url,
      inLanguage: 'de-DE',
      isPartOf: { '@type': 'WebSite', name: 'Nebenkosten Ninja', url: `${BASE_URL}/` },
      hasPart: [
        ...PILLARS.map((p) => ({ '@type': 'Article', headline: p.title, url: `${BASE_URL}/ratgeber/${p.slug}` })),
        ...KOSTENARTEN.map((k) => ({ '@type': 'Article', headline: `${k.name}: umlagefähig? Vergleichswert 2024`, url: `${BASE_URL}/ratgeber/${k.slug}` })),
      ],
    }),
    jsonldScript({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Start', item: `${BASE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Ratgeber' },
      ],
    }),
  ].join('\n  ');

  const pillarLinks = PILLARS
    .map((p) => `<li><a href="/ratgeber/${p.slug}">${p.title}</a></li>`)
    .join('\n        ');
  const kostenartenLinks = KOSTENARTEN
    .map((k) => `<li><a href="/ratgeber/${k.slug}">${k.name}</a> — Ø ${eur(k.avgPerSqm)} €/m²/Monat</li>`)
    .join('\n        ');

  const main = `<main>
    <p class="kicker">Ratgeber</p>
    <h1 class="hero">Nebenkosten-Ratgeber</h1>
    <p class="lede">Anleitungen zur Prüfung Ihrer Nebenkostenabrechnung und Vergleichswerte für alle Kostenarten – auf Basis des Betriebskostenspiegels des Deutschen Mieterbunds (Abrechnungsjahr 2024), der BetrKV und des BGB.</p>
    <p class="updated">Zuletzt aktualisiert: Juli 2026 · ${PILLARS.length + KOSTENARTEN.length} Artikel</p>

    <article>
      <h2>Grundlagen</h2>
      <ul>
        ${pillarLinks}
      </ul>

      <h2>Kostenarten: Vergleichswerte &amp; Umlagefähigkeit</h2>
      <ul>
        ${kostenartenLinks}
      </ul>
    </article>

    <div class="cta-band">
      <h2>Abrechnung direkt prüfen statt lesen?</h2>
      <p>Der kostenlose Check vergleicht alle Positionen Ihrer Abrechnung in 60 Sekunden mit dem Betriebskostenspiegel – inklusive Fristen-Check nach §556 BGB.</p>
      <a class="btn" href="/?utm_source=ratgeber&utm_campaign=ratgeber-index">Abrechnung kostenlos prüfen →</a>
      <p class="cta-sub">Kostenlos · ohne Registrierung · Ihre Abrechnung verlässt Ihren Browser nicht</p>
    </div>
  </main>`;

  return (shellTop + main + shellBottom)
    .replaceAll('{{URL}}', url)
    .replaceAll('{{SLUG}}', 'ratgeber-index')
    .replaceAll('{{TITLE}}', esc(title))
    .replaceAll('{{META_DESCRIPTION}}', esc(metaDesc))
    .replace('{{JSONLD_BLOCKS}}', jsonldBlocks);
}

function renderSitemap() {
  const urls = [
    { loc: `${BASE_URL}/`, prio: '1.0', freq: 'weekly' },
    { loc: `${BASE_URL}/ratgeber/`, prio: '0.8', freq: 'weekly' },
    ...PILLARS.map((p, i) => ({
      loc: `${BASE_URL}/ratgeber/${p.slug}`, prio: i === 0 ? '0.9' : '0.8', freq: 'monthly',
    })),
    ...KOSTENARTEN.map((k) => ({
      loc: `${BASE_URL}/ratgeber/${k.slug}`, prio: '0.7', freq: 'monthly',
    })),
  ];
  const entries = urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${TODAY}</lastmod>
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
const hub = renderHub();
const hubLeftover = hub.match(/\{\{[A-Z_]+\}\}/);
if (hubLeftover) throw new Error(`Unfilled placeholder ${hubLeftover[0]} in ratgeber index`);
writeFileSync(join(OUT_DIR, 'index.html'), hub);
writeFileSync(join(ROOT, 'public', 'sitemap.xml'), renderSitemap());
console.log(`Generated ${KOSTENARTEN.length} Kostenarten pages + /ratgeber/ hub + sitemap.xml (${KOSTENARTEN.length + PILLARS.length + 2} URLs)`);
