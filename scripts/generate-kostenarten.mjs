/**
 * Generates the programmatic /ratgeber/<kostenart> pages (one per BetrKV cost type)
 * from scripts/kostenarten-data.ts, the /ratgeber/ hub page, and the four static
 * legal pages (/impressum, /datenschutz, /agb, /widerruf) from
 * src/legal/documents.ts — all using the shared visual shell in
 * docs/seo/template.html — and rewrites public/sitemap.xml (with lastmod).
 *
 * Hash-gating: the normalized page content is hashed per slug into
 * scripts/.content-hashes.json ({hash, lastmod, datePublished}). dateModified,
 * sitemap lastmod and the visible "Zuletzt aktualisiert" line only move when
 * the content hash actually changed; datePublished is carried over (recovered
 * from the existing file's JSON-LD when the hash store is missing an entry,
 * see carriedDatePublished) and never changes once set. The 5 hand-written
 * pillar pages and the SPA root are hash-gated on their file content for
 * sitemap lastmod purposes; the pillar pages additionally get their
 * <footer class="site"> block re-synced from the current template on every
 * run (see syncPillarFooter), so footer-only template changes (e.g. the legal
 * links) propagate without a manual patch of those 5 files.
 *
 * Run: npm run generate:seo   (re-run after changing data or template)
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KOSTENARTEN } from './kostenarten-data.ts';
import { LEGAL_DOCUMENTS } from '../src/legal/documents.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE_URL = 'https://nebenkosten-ninja.de';
const PUBLIC_DIR = join(ROOT, 'public');
const OUT_DIR = join(PUBLIC_DIR, 'ratgeber');
const HASHES_PATH = join(ROOT, 'scripts', '.content-hashes.json');
const TODAY = new Date().toISOString().slice(0, 10);
const DATE_PUBLISHED = '2026-07-08';
/** Rechtsseiten sind kein Ratgeber-Content und haben ein eigenes, späteres
 *  Erstveröffentlichungsdatum — DATE_PUBLISHED (Ratgeber) ist als Fallback falsch. */
const LEGAL_DATE_PUBLISHED = '2026-07-28';
const WORDS_PER_MINUTE = 200;
const MIN_READ_MINUTES = 2;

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

/** ISO date (YYYY-MM-DD) to German numeric date (TT.MM.JJJJ) for the doc-meta line */
const formatDateDe = (iso) => {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
};

/* ---------------------------------------------------- content hash gating */

const sha256 = (s) => createHash('sha256').update(s).digest('hex');

function loadHashStore() {
  if (!existsSync(HASHES_PATH)) return {};
  try {
    return JSON.parse(readFileSync(HASHES_PATH, 'utf8'));
  } catch {
    return {};
  }
}

/** Normalized visible text of <main>, with the volatile "Zuletzt aktualisiert" line dropped */
function normalizedMainText(html) {
  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  let s = mainMatch ? mainMatch[1] : html;
  s = s.replace(/<p\b[^>]*class="[^"]*\bupdated\b[^"]*"[^>]*>[\s\S]*?<\/p>/g, ' ');
  s = s.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ');
  s = s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  return s.replace(/\s+/g, ' ').trim();
}

const readMinutes = (text) =>
  Math.max(MIN_READ_MINUTES, Math.ceil(text.split(/\s+/).length / WORDS_PER_MINUTE));

/**
 * datePublished must never change: carry it over from the existing file if
 * present. `dir` is the directory the slug's HTML file actually lives in —
 * public/ratgeber for Kostenarten/pillar/hub pages, public/ directly for the
 * legal pages (see LEGAL_DOCUMENTS loop below). `fallback` is the date used
 * only the very first time a slug is seen (no file, no hash-store entry) —
 * callers outside the Ratgeber content pass their own instead of defaulting
 * to the Ratgeber's DATE_PUBLISHED.
 */
function carriedDatePublished(slug, prevEntry, dir = OUT_DIR, fallback = DATE_PUBLISHED) {
  const file = join(dir, `${slug}.html`);
  if (existsSync(file)) {
    const m = readFileSync(file, 'utf8').match(/"datePublished":\s*"(\d{4}-\d{2}-\d{2})"/);
    if (m) return m[1];
  }
  return prevEntry?.datePublished ?? fallback;
}

/**
 * Resolves {hash, lastmod, datePublished} for a slug: lastmod moves to TODAY
 * only when the content hash changed since the stored entry.
 */
function gateEntry(prevStore, slug, hash, datePublished) {
  const prev = prevStore[slug];
  const lastmod = prev && prev.hash === hash ? prev.lastmod : TODAY;
  return { hash, lastmod, datePublished };
}

/* -------------------------------------------------------------- rendering */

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
  const inlineCta = `<a href="/?utm_source=ratgeber&utm_campaign=${k.slug}">Prüfen.</a>`;
  return `
      <div class="callout">
        <p class="callout-label">Vergleichswert: ${eur(k.avgPerSqm)} €/m²/Monat</p>
        <p>So viel kosten ${k.name} laut Betriebskostenspiegel des Deutschen Mieterbunds im Bundesschnitt (Abrechnungsjahr 2024). Rechnen Sie Ihre Abrechnung um: Jahresbetrag der Position ÷ Wohnfläche ÷ 12. Werte deutlich darüber sind ein Prüfsignal – kein Beweis, aber ein guter Grund für Belegeinsicht.</p>
        <p class="legal-ref">${k.legalRef} · DMB Betriebskostenspiegel 2024</p>
      </div>

      <h2>Was Ihr Vermieter umlegen darf</h2>
      <ul>
        ${li(k.umlagefaehig)}
      </ul>

      <h2>Was NICHT in die Abrechnung gehört</h2>
      <div class="callout">
        <ul>
        ${li(k.nichtUmlagefaehig)}
        </ul>
      </div>

      <h2>Worauf Sie besonders achten sollten</h2>
      <p>${k.streitpunkte}</p>

      <h2>So prüfen Sie die Position in 3 Schritten</h2>
      <ol>
        <li><strong>Umrechnen:</strong> Jahresbetrag ÷ Wohnfläche ÷ 12 = Ihr Wert in €/m²/Monat.</li>
        <li><strong>Vergleichen:</strong> Bundesschnitt für ${k.name}: ${eur(k.avgPerSqm)} €/m²/Monat. Mehr als ~30 % darüber? ${inlineCta}</li>
        <li><strong>Belege einsehen:</strong> Nach §259 BGB können Sie die Originalrechnungen einsehen – bis dahin besteht in der Regel ein Zurückbehaltungsrecht an einer Nachzahlung.</li>
      </ol>`;
}

function renderPage(k, { updated, readMin, dateModified }) {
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
      datePublished: k.datePublished,
      dateModified,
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
    .replace('{{H1}}', h1)
    .replace('{{LEDE}}', esc(k.intro))
    .replace('{{UPDATED}}', updated)
    .replace('{{READ_MIN}}', String(readMin))
    .replace('{{ARTICLE_BODY}}', articleBody(k))
    .replace('{{CTA_TITLE}}', `Sind Ihre ${k.name} zu hoch?`)
    .replace('{{CTA_TEXT}}', `Der kostenlose Check vergleicht ${k.name} und alle anderen Positionen Ihrer Abrechnung in 60 Sekunden mit dem Betriebskostenspiegel – inklusive Fristen-Check nach §556 BGB.`)
    .replace('{{FAQ_HTML}}', faqHtml)
    .replace('{{RELATED_LINKS}}', related);
}

/** /ratgeber/ hub: reuses the template shell (head + header + footer), custom main */
function renderHub({ updated }) {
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
  const kostenartenRows = KOSTENARTEN
    .map((k) => `<tr><td><a href="/ratgeber/${k.slug}">${k.name}</a></td><td class="num">${eur(k.avgPerSqm)}</td></tr>`)
    .join('\n            ');

  const main = `<main>
    <h1 class="hero">Nebenkosten-Ratgeber</h1>
    <p class="lede">Anleitungen zur Prüfung Ihrer Nebenkostenabrechnung und Vergleichswerte für alle Kostenarten – auf Basis des Betriebskostenspiegels des Deutschen Mieterbunds (Abrechnungsjahr 2024), der BetrKV und des BGB.</p>
    <p class="updated">Zuletzt aktualisiert: ${updated} · ${PILLARS.length + KOSTENARTEN.length} Artikel</p>

    <article>
      <h2>Grundlagen</h2>
      <ul class="pillar-list">
        ${pillarLinks}
      </ul>

      <h2>Kostenarten: Vergleichswerte &amp; Umlagefähigkeit</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Kostenart</th><th class="num">Ø €/m²/Monat</th></tr>
          </thead>
          <tbody>
            ${kostenartenRows}
          </tbody>
        </table>
      </div>
    </article>

    <div class="cta-band">
      <h2>Abrechnung direkt prüfen statt lesen?</h2>
      <p>Der kostenlose Check vergleicht alle Positionen Ihrer Abrechnung in 60 Sekunden mit dem Betriebskostenspiegel – inklusive Fristen-Check nach §556 BGB.</p>
      <a class="btn" href="/?utm_source=ratgeber&utm_campaign=ratgeber-index">Abrechnung kostenlos prüfen</a>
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

/**
 * Rechtsseiten (/impressum, /datenschutz, /agb, /widerruf): dieselbe Hülle wie der
 * Ratgeber-Hub, aber ohne CTA-Band, FAQ und Lesezeit. Sie müssen ohne JavaScript
 * lesbar sein — § 5 DDG verlangt "leicht erkennbar und unmittelbar erreichbar".
 */
function renderLegalPage(doc, { updated }) {
  const url = `${BASE_URL}/${doc.slug}`;
  const shellTop = template.slice(0, template.indexOf('<main>'));
  const shellBottom = template.slice(template.indexOf('</main>') + '</main>'.length);

  const jsonldBlocks = jsonldScript({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: doc.title,
    description: doc.metaDescription,
    inLanguage: 'de-DE',
    url,
    datePublished: doc.datePublished,
    publisher: ORG,
  });

  const main = `<main>
    <h1 class="hero">${esc(doc.title)}</h1>
    <p class="updated">Zuletzt aktualisiert: ${updated}</p>
    <article>
      ${doc.bodyHtml}
    </article>
  </main>`;

  const head = shellTop
    .replaceAll('{{URL}}', url)
    .replaceAll('{{TITLE}}', esc(doc.title))
    .replaceAll('{{META_DESCRIPTION}}', esc(doc.metaDescription))
    .replace('{{JSONLD_BLOCKS}}', jsonldBlocks);

  return `${head}${main}${shellBottom}`;
}

/**
 * Splices the current <footer class="site">…</footer> block from template.html
 * into a hand-curated pillar page, leaving its hand-written <main> content and
 * everything else untouched. Keeps the 5 pillar pages' footer (incl. the legal
 * links) in sync with the template automatically instead of requiring a manual
 * re-patch every time the template footer changes.
 */
function syncPillarFooter(html) {
  const templateFooter = template.match(/<footer class="site">[\s\S]*?<\/footer>/)?.[0];
  if (!templateFooter) throw new Error('template.html: <footer class="site"> block not found');
  if (!/<footer class="site">[\s\S]*?<\/footer>/.test(html)) {
    throw new Error('pillar page: <footer class="site"> block not found');
  }
  return html.replace(/<footer class="site">[\s\S]*?<\/footer>/, templateFooter);
}

function renderSitemap(entries) {
  const urls = [
    { loc: `${BASE_URL}/`, prio: '1.0', freq: 'weekly', lastmod: entries.root.lastmod },
    { loc: `${BASE_URL}/ratgeber/`, prio: '0.8', freq: 'weekly', lastmod: entries['ratgeber-index'].lastmod },
    ...PILLARS.map((p, i) => ({
      loc: `${BASE_URL}/ratgeber/${p.slug}`, prio: i === 0 ? '0.9' : '0.8', freq: 'monthly',
      lastmod: entries[p.slug].lastmod,
    })),
    ...KOSTENARTEN.map((k) => ({
      loc: `${BASE_URL}/ratgeber/${k.slug}`, prio: '0.7', freq: 'monthly',
      lastmod: entries[k.slug].lastmod,
    })),
    ...LEGAL_DOCUMENTS.map((doc) => ({
      loc: `${BASE_URL}/${doc.slug}`, prio: '0.3', freq: 'yearly',
      lastmod: entries[doc.slug].lastmod,
    })),
  ];
  const items = urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.prio}</priority>
  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
}

/* ------------------------------------------------------------------ main */

mkdirSync(OUT_DIR, { recursive: true });
const prevStore = loadHashStore();
const entries = {};
let bumped = 0;

for (const k of KOSTENARTEN) {
  const datePublished = carriedDatePublished(k.slug, prevStore[k.slug]);
  const page = { ...k, datePublished };

  // Draft render with sentinels: the hash and read time must not depend on
  // the volatile meta line or dateModified.
  const draft = renderPage(page, { updated: 'SENTINEL', readMin: 0, dateModified: '0000-00-00' });
  const mainText = normalizedMainText(draft);
  const readMin = readMinutes(mainText);
  const title = draft.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
  const hash = sha256(`${title}\n${mainText}`);

  const entry = gateEntry(prevStore, k.slug, hash, datePublished);
  entries[k.slug] = entry;
  if (entry.lastmod === TODAY && prevStore[k.slug]?.lastmod !== TODAY) bumped += 1;

  const html = renderPage(page, {
    updated: formatDateDe(entry.lastmod),
    readMin,
    dateModified: entry.lastmod,
  });
  const leftover = html.match(/\{\{[A-Z_]+\}\}/);
  if (leftover) throw new Error(`Unfilled placeholder ${leftover[0]} in ${k.slug}`);
  writeFileSync(join(OUT_DIR, `${k.slug}.html`), html);
}

// Hub: gated on its own normalized content
{
  const draft = renderHub({ updated: 'SENTINEL' });
  const hash = sha256(normalizedMainText(draft));
  const entry = gateEntry(prevStore, 'ratgeber-index', hash, carriedDatePublished('index', prevStore['ratgeber-index']));
  entries['ratgeber-index'] = entry;
  const hub = renderHub({ updated: formatDateDe(entry.lastmod) });
  const hubLeftover = hub.match(/\{\{[A-Z_]+\}\}/);
  if (hubLeftover) throw new Error(`Unfilled placeholder ${hubLeftover[0]} in ratgeber index`);
  writeFileSync(join(OUT_DIR, 'index.html'), hub);
}

// Rechtsseiten: eigene Dateien direkt unter public/, gehasht wie der Hub.
// datePublished wird wie bei den Kostenarten-Seiten aus der bereits vorhandenen
// Datei zurückgelesen (hier: public/, nicht public/ratgeber/) und landet im
// WebPage-JSON-LD, damit der Selbstheilungspfad tatsächlich greift.
for (const doc of LEGAL_DOCUMENTS) {
  const datePublished = carriedDatePublished(doc.slug, prevStore[doc.slug], PUBLIC_DIR, LEGAL_DATE_PUBLISHED);
  const page = { ...doc, datePublished };

  const draft = renderLegalPage(page, { updated: 'SENTINEL' });
  const hash = sha256(normalizedMainText(draft));
  const entry = gateEntry(prevStore, doc.slug, hash, datePublished);
  entries[doc.slug] = entry;
  const html = renderLegalPage(page, { updated: formatDateDe(entry.lastmod) });
  const leftover = html.match(/\{\{[A-Z_]+\}\}/);
  if (leftover) throw new Error(`Unfilled placeholder ${leftover[0]} in ${doc.slug}`);
  writeFileSync(join(PUBLIC_DIR, `${doc.slug}.html`), html);
}

// Pillar pages (hand-written <main>, not generated here) and the SPA root:
// hash the file content so their sitemap lastmod only moves when the file
// changes. The footer is synced from the current template on every run, so
// footer changes (e.g. the legal links) propagate without a manual re-patch.
for (const p of PILLARS) {
  const file = join(OUT_DIR, `${p.slug}.html`);
  let content = p.slug;
  if (existsSync(file)) {
    const current = readFileSync(file, 'utf8');
    const synced = syncPillarFooter(current);
    if (synced !== current) writeFileSync(file, synced);
    content = synced;
  }
  const hash = sha256(content);
  entries[p.slug] = gateEntry(prevStore, p.slug, hash, carriedDatePublished(p.slug, prevStore[p.slug]));
}
{
  const rootFile = join(ROOT, 'index.html');
  const hash = sha256(existsSync(rootFile) ? readFileSync(rootFile, 'utf8') : 'root');
  entries.root = gateEntry(prevStore, 'root', hash, prevStore.root?.datePublished ?? DATE_PUBLISHED);
}

writeFileSync(join(PUBLIC_DIR, 'sitemap.xml'), renderSitemap(entries));
writeFileSync(HASHES_PATH, `${JSON.stringify(entries, null, 2)}\n`);
console.log(
  `Generated ${KOSTENARTEN.length} Kostenarten pages + /ratgeber/ hub + sitemap.xml ` +
  `+ ${LEGAL_DOCUMENTS.length} Rechtsseiten ` +
  `(${KOSTENARTEN.length + PILLARS.length + 2 + LEGAL_DOCUMENTS.length} URLs), ${bumped} lastmod bump(s)`,
);
