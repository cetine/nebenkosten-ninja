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
 * see carriedDatePublished) and never changes once set. The hand-written pages
 * (PILLARS + THEMEN, see HANDGESCHRIEBEN) and the SPA root are hash-gated on
 * their file content for sitemap lastmod purposes; they additionally get their
 * <footer class="site"> block re-synced from the current template on every
 * run (see syncPillarFooter), so footer-only template changes (e.g. the legal
 * links) propagate without a manual patch of each file. A hand-written page whose
 * file does not exist yet is skipped everywhere with a warning, so the sitemap
 * never advertises a URL that would answer 404.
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
  { slug: 'nicht-umlagefaehige-nebenkosten', title: 'Diese Kosten darf dein Vermieter nicht umlegen' },
  { slug: 'nebenkosten-pro-qm', title: 'Nebenkosten pro m²: alle Vergleichswerte' },
  { slug: 'widerspruch-nebenkostenabrechnung', title: 'Widerspruch gegen die Nebenkostenabrechnung' },
];

/**
 * Handgeschriebene Vertiefungsseiten. Wie die Pillar-Seiten wird ihr <main> nicht generiert;
 * sie bekommen von hier aus Footer-Sync, Sitemap-Eintrag, Hash-Gating und den Hub-Eintrag.
 * Bewusst getrennt von PILLARS: die fünf Grundlagen stehen als "Weiterlesen"-Block auf jeder
 * Kostenart-Seite, neun Links wären dort keine Empfehlung mehr, sondern eine Linkliste.
 */
const THEMEN = [
  { slug: 'formelle-fehler-nebenkostenabrechnung', title: 'Formelle Fehler: wann die ganze Abrechnung kippt' },
  { slug: 'nachzahlung-nebenkosten', title: 'Nachzahlung gefordert: was jetzt zu tun ist' },
  { slug: 'heizkosten-kuerzen-15-prozent', title: 'Heizkosten um 15 % kürzen (§12 HeizkostenV)' },
  { slug: 'verwaltungskosten', title: 'Verwaltungskosten: nicht umlagefähig' },
];

/** Alle Seiten mit handgepflegtem <main>, unabhängig davon, ob die Datei schon existiert.
 *  Dient der Validierung von `related`: ein Tippfehler soll weiterhin auffallen. */
const HANDGESCHRIEBEN_ALLE = [...PILLARS, ...THEMEN];

/**
 * Davon die, deren Datei wirklich existiert. Eine Sitemap, die eine noch nicht geschriebene
 * Seite listet, meldet Google einen 404 an, und ein Hub mit toten Links ist schlimmer als
 * einer ohne den Eintrag. Fehlende Seiten werden laut gemeldet, nicht still geschluckt.
 */
const HANDGESCHRIEBEN = HANDGESCHRIEBEN_ALLE.filter((p) => {
  const vorhanden = existsSync(join(OUT_DIR, `${p.slug}.html`));
  if (!vorhanden) console.warn(`  ! ${p.slug}.html fehlt: nicht in Sitemap, Hub und Verlinkung aufgenommen`);
  return vorhanden;
});
const VERFUEGBAR = new Set(HANDGESCHRIEBEN.map((p) => p.slug));

/** Abrechnungsjahr des Betriebskostenspiegels, auf den sich JEDER Vergleichswert bezieht.
 *  Der DMB veröffentlicht den nächsten Spiegel voraussichtlich Mitte Dezember 2026; dann wandert
 *  diese eine Konstante weiter und alle Seiten, der Hub und das Schema ziehen mit.
 *  Bewusst NICHT im <title>: ein Titel mit "2024" wirkt im Jahr 2026 veraltet, ein Titel mit
 *  "2026" wäre eine irreführende Angabe (§5 UWG) — es gibt keinen 2026er Vergleichswert. */
const SPIEGEL_JAHR = 2024;

const template = readFileSync(join(ROOT, 'docs', 'seo', 'template.html'), 'utf8');

const eur = (n) => n.toFixed(2).replace('.', ',');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const li = (items) => items.map((i) => `<li>${i}</li>`).join('\n        ');
const jsonldScript = (obj) =>
  `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n  </script>`;

const ORG = { '@type': 'Organization', name: 'Nebenkosten Ninja', url: `${BASE_URL}/` };

/** Bei einem YMYL-Thema will sowohl Google als auch ein LLM wissen, wer das geschrieben hat.
 *  Ehrlich bleiben: kein Juristentitel, die Rolle ist die des Entwicklers der Prüf-Engine. */
const AUTHOR = {
  '@type': 'Person',
  name: 'Enver Cetin',
  url: `${BASE_URL}/impressum`,
  jobTitle: 'Entwickler der Prüf-Engine',
  worksFor: { '@id': `${BASE_URL}/#org` },
};

/** Primärquellen. Ohne diese Links behauptet die Seite Recht, ohne es belegbar zu machen —
 *  und genau die Belegbarkeit ist der einzige Sichtbarkeitshebel, der nicht am Domainalter hängt. */
const GESETZ = {
  'BetrKV §1': 'https://www.gesetze-im-internet.de/betrkv/__1.html',
  'BetrKV §2': 'https://www.gesetze-im-internet.de/betrkv/__2.html',
  '§556 BGB': 'https://www.gesetze-im-internet.de/bgb/__556.html',
  '§259 BGB': 'https://www.gesetze-im-internet.de/bgb/__259.html',
  '§7 HeizkostenV': 'https://www.gesetze-im-internet.de/heizkostenv/__7.html',
  '§12 HeizkostenV': 'https://www.gesetze-im-internet.de/heizkostenv/__12.html',
};

const gesetzLink = (key, label = key) => {
  const href = GESETZ[key];
  if (!href) throw new Error(`Unbekannte Primärquelle: ${key}`);
  return `<a href="${href}" rel="noopener">${label}</a>`;
};

/**
 * Verlinkt den Paragrafenteil einer legalRef-Angabe ("BetrKV §2 Nr. 4a") auf den Gesetzestext
 * und lässt die Nummer als Klartext stehen. Wirft, wenn ein neuer legalRef-Präfix auftaucht,
 * damit eine nicht verlinkte Fundstelle nicht still durchrutscht.
 */
function linkLegalRef(legalRef) {
  const match = legalRef.match(/^(BetrKV §\d+)(.*)$/);
  if (!match) throw new Error(`legalRef ohne bekannte Primärquelle: ${legalRef}`);
  return gesetzLink(match[1]) + match[2];
}

/** Sichtbarer Brotkrumenpfad, deckungsgleich mit der BreadcrumbList-JSON-LD. */
function breadcrumbHtml(leafName) {
  return `<nav class="crumb" aria-label="Brotkrumenpfad">
      <a href="/">Start</a><span class="sep">›</span><a href="/ratgeber/">Ratgeber</a><span class="sep">›</span><span aria-current="page">${esc(leafName)}</span>
    </nav>`;
}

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
    ?? `Der Betriebskostenspiegel des Deutschen Mieterbunds (Abrechnungsjahr ${SPIEGEL_JAHR}) weist im Bundesschnitt ${eur(k.avgPerSqm)} €/m²/Monat aus. Liegt dein Wert mehr als etwa 30 % darüber, lohnt eine genauere Prüfung; regionale Unterschiede sind aber möglich.`;
  return [
    { q: `Wie hoch dürfen ${k.name} sein?`, a: heightAnswer },
    {
      // Frueher wurde hier der erste Buchstabe des Listeneintrags kleingeschrieben, um ihn in
      // den Satz zu ziehen. Das erzeugte auf 15 Seiten "zum Beispiel brennstoffkosten" und
      // "unter anderem: reparaturen" — also einen Grammatikfehler nach erkennbarem Schema,
      // sichtbar UND im FAQPage-JSON-LD. Jetzt beginnt nach dem Doppelpunkt ein neuer Satz.
      q: `Sind ${k.name} umlagefähig?`,
      a: `Die laufenden Betriebskosten grundsätzlich ja (${k.legalRef}). Dazu zählt zum Beispiel: ${k.umlagefaehig[0]}. Nicht umlagefähig ist dagegen unter anderem: ${k.nichtUmlagefaehig[0]}.`,
    },
    {
      q: 'Was kann ich tun, wenn die Position zu hoch wirkt?',
      a: 'Du hast Anspruch auf Einsicht in die Originalbelege (§259 BGB) und kannst innerhalb von 12 Monaten nach Zugang der Abrechnung Einwendungen erheben (§556 Abs. 3 S. 5 BGB). Ein guter erster Schritt ist ein kostenloser Online-Check, der die Position gegen die Vergleichswerte prüft.',
    },
  ];
}

function articleBody(k) {
  const inlineCta = `<a href="/?utm_source=ratgeber&utm_campaign=${k.slug}">Prüfen.</a>`;
  return `
      <div class="callout">
        <p class="callout-label">Vergleichswert: ${eur(k.avgPerSqm)} €/m²/Monat</p>
        <p>So viel kosten ${k.name} laut Betriebskostenspiegel des Deutschen Mieterbunds im Bundesschnitt (Abrechnungsjahr ${SPIEGEL_JAHR}). Rechne deine Abrechnung um: Jahresbetrag der Position ÷ Wohnfläche ÷ 12. Werte deutlich darüber sind ein Prüfsignal, kein Beweis, aber ein guter Grund für Belegeinsicht.</p>
        <p class="legal-ref">${linkLegalRef(k.legalRef)} · DMB Betriebskostenspiegel ${SPIEGEL_JAHR}</p>
      </div>

      <h2>Was dein Vermieter umlegen darf</h2>
      <ul>
        ${li(k.umlagefaehig)}
      </ul>

      <h2>Was NICHT in die Abrechnung gehört</h2>
      <div class="callout">
        <ul>
        ${li(k.nichtUmlagefaehig)}
        </ul>
      </div>

      <h2>Worauf du besonders achten solltest</h2>
      <p>${k.streitpunkte}</p>

      <h2>So prüfst du die Position in 3 Schritten</h2>
      <ol>
        <li><strong>Umrechnen:</strong> Jahresbetrag ÷ Wohnfläche ÷ 12 = dein Wert in €/m²/Monat.</li>
        <li><strong>Vergleichen:</strong> Bundesschnitt für ${k.name}: ${eur(k.avgPerSqm)} €/m²/Monat. Mehr als ~30 % darüber? ${inlineCta}</li>
        <li><strong>Belege einsehen:</strong> Nach ${gesetzLink('§259 BGB')} kannst du die Originalrechnungen einsehen; bis dahin besteht in der Regel ein Zurückbehaltungsrecht an einer Nachzahlung.</li>
      </ol>`;
}

/**
 * Geschwister-Links. Bis hierher hatte jede Kostenart-Seite genau einen internen Inbound
 * (aus dem Hub) und null Links auf verwandte Kostenarten — der Cluster war eine Sackgasse.
 * `related` ist redaktionell gepflegt, weil "Heizkosten → Warmwasser" eine inhaltliche
 * Nachbarschaft ist und keine, die sich aus der Reihenfolge im Array ableiten ließe.
 * Fallback auf die Nachbarn im Array, damit eine neue Kostenart nie ohne Links dasteht.
 */
function siblingsOf(k) {
  const registry = new Map([
    ...KOSTENARTEN.map((x) => [x.slug, { slug: x.slug, title: x.name }]),
    ...HANDGESCHRIEBEN_ALLE.map((x) => [x.slug, x]),
  ]);
  const picked = (k.related ?? []).flatMap((slug) => {
    const sibling = registry.get(slug);
    if (!sibling) throw new Error(`${k.slug}: related verweist auf unbekannten Slug "${slug}"`);
    if (slug === k.slug) throw new Error(`${k.slug}: related verweist auf sich selbst`);
    // Bekannt, aber noch nicht geschrieben: überspringen statt tot verlinken (schon gewarnt).
    const istHandgeschrieben = HANDGESCHRIEBEN_ALLE.some((p) => p.slug === slug);
    return istHandgeschrieben && !VERFUEGBAR.has(slug) ? [] : [sibling];
  });
  if (picked.length > 0) return picked;
  const i = KOSTENARTEN.findIndex((x) => x.slug === k.slug);
  return [1, 2, 3].map((offset) => {
    const n = KOSTENARTEN[(i + offset) % KOSTENARTEN.length];
    return { slug: n.slug, title: n.name };
  });
}

function renderPage(k, { updated, readMin, dateModified }) {
  const faq = buildFaq(k);
  const url = `${BASE_URL}/ratgeber/${k.slug}`;
  const title = `${k.name}: umlagefähig? Vergleichswert je m²`;
  const h1 = `${k.name}: Was dein Vermieter umlegen darf und was nicht`;
  const metaDesc = `${k.name} in der Nebenkostenabrechnung: Bundesschnitt ${eur(k.avgPerSqm)} €/m²/Monat (Betriebskostenspiegel ${SPIEGEL_JAHR}), was umlagefähig ist (${k.legalRef}) und wie du die Position kostenlos prüfst.`;
  const linkList = (items) =>
    `<ul>\n        ${items.map((i) => `<li><a href="/ratgeber/${i.slug}">${esc(i.title)}</a></li>`).join('\n        ')}\n      </ul>`;
  const related = [
    '<h3>Grundlagen</h3>',
    linkList(PILLARS),
    '<h3>Passend dazu</h3>',
    linkList(siblingsOf(k)),
  ].join('\n      ');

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
      author: AUTHOR,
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
    .replace('{{BREADCRUMB}}', breadcrumbHtml(k.name))
    .replace('{{H1}}', h1)
    .replace('{{LEDE}}', esc(k.intro))
    .replace('{{UPDATED}}', updated)
    .replace('{{READ_MIN}}', String(readMin))
    .replace('{{ARTICLE_BODY}}', articleBody(k))
    .replace('{{CTA_TITLE}}', `Zahlst du bei ${k.name} zu viel?`)
    .replace('{{CTA_TEXT}}', `Der kostenlose Check vergleicht ${k.name} und alle anderen Positionen deiner Abrechnung in 60 Sekunden mit dem Betriebskostenspiegel, inklusive Fristen-Check nach §556 BGB.`)
    .replace('{{FAQ_HTML}}', faqHtml)
    .replace('{{RELATED_LINKS}}', related);
}

/** /ratgeber/ hub: reuses the template shell (head + header + footer), custom main */
function renderHub({ updated }) {
  const url = `${BASE_URL}/ratgeber/`;
  const title = 'Nebenkosten-Ratgeber: Anleitungen & Vergleichswerte';
  const metaDesc = `Alle Ratgeber zur Nebenkostenabrechnung: Schritt-für-Schritt-Prüfung, Fristen nach §556 BGB, nicht umlagefähige Kosten und Vergleichswerte für ${KOSTENARTEN.length} Kostenarten (Betriebskostenspiegel ${SPIEGEL_JAHR}).`;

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
        ...HANDGESCHRIEBEN.map((p) => ({ '@type': 'Article', headline: p.title, url: `${BASE_URL}/ratgeber/${p.slug}` })),
        ...KOSTENARTEN.map((k) => ({ '@type': 'Article', headline: `${k.name}: umlagefähig? Vergleichswert je m²`, url: `${BASE_URL}/ratgeber/${k.slug}` })),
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

  const listOf = (items) => items
    .map((p) => `<li><a href="/ratgeber/${p.slug}">${esc(p.title)}</a></li>`)
    .join('\n        ');

  /** Die Statusspalte ist kein Beiwerk: eine Tabelle, die Kabel-TV mit 0,07 €/m² listet, ohne
   *  den Wegfall zum 01.07.2024 zu nennen, führt genau die Leser in die Irre, die sie prüfen. */
  const STATUS_LABEL = {
    umlagefaehig: 'umlagefähig',
    bedingt: 'nur bei Nennung im Mietvertrag',
    entfallen: 'seit 01.07.2024 nicht mehr',
  };
  const kostenartenRows = KOSTENARTEN
    .map((k) => `<tr><td><a href="/ratgeber/${k.slug}">${esc(k.name)}</a></td><td class="num">${eur(k.avgPerSqm)}</td><td>${STATUS_LABEL[k.status ?? 'umlagefaehig']}</td></tr>`)
    .join('\n            ');

  const themen = THEMEN.filter((t) => VERFUEGBAR.has(t.slug));
  const themenSektion = themen.length === 0 ? '' : `<h2>Häufige Streitfälle</h2>
      <ul class="pillar-list">
        ${listOf(themen)}
      </ul>
`;

  const main = `<main>
    <nav class="crumb" aria-label="Brotkrumenpfad">
      <a href="/">Start</a><span class="sep">›</span><span aria-current="page">Ratgeber</span>
    </nav>
    <h1 class="hero">Nebenkosten-Ratgeber</h1>
    <p class="lede">Anleitungen zur Prüfung deiner Nebenkostenabrechnung und Vergleichswerte für alle Kostenarten – auf Basis des Betriebskostenspiegels des Deutschen Mieterbunds (Abrechnungsjahr ${SPIEGEL_JAHR}), der BetrKV und des BGB.</p>
    <p class="updated">Zuletzt aktualisiert: ${updated} · ${HANDGESCHRIEBEN.length + KOSTENARTEN.length} Artikel</p>

    <article>
      <h2>Grundlagen</h2>
      <ul class="pillar-list">
        ${listOf(PILLARS)}
      </ul>

      ${themenSektion}
      <h2>Kostenarten: Vergleichswerte &amp; Umlagefähigkeit</h2>
      <p>Die Vergleichswerte stammen aus dem Betriebskostenspiegel des Deutschen Mieterbunds für das Abrechnungsjahr ${SPIEGEL_JAHR}. Heizung und Warmwasser weist der Spiegel zusätzlich als Kombiwert von 1,32 €/m²/Monat aus; hier stehen sie getrennt, weil deine Abrechnung sie in der Regel auch getrennt ausweist.</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Kostenart</th><th class="num">Ø €/m²/Monat</th><th>Umlagefähig?</th></tr>
          </thead>
          <tbody>
            ${kostenartenRows}
          </tbody>
        </table>
      </div>
    </article>

    <div class="cta-band">
      <h2>Abrechnung direkt prüfen statt lesen?</h2>
      <p>Der kostenlose Check vergleicht alle Positionen deiner Abrechnung in 60 Sekunden mit dem Betriebskostenspiegel, inklusive Fristen-Check nach §556 BGB.</p>
      <a class="btn" href="/?utm_source=ratgeber&utm_campaign=ratgeber-index">Abrechnung kostenlos prüfen</a>
      <p class="cta-sub">Kostenlos · ohne Registrierung · Prüfung läuft in deinem Browser</p>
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
    ...HANDGESCHRIEBEN.map((p, i) => ({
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
for (const p of HANDGESCHRIEBEN) {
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
  `(${KOSTENARTEN.length + HANDGESCHRIEBEN.length + 2 + LEGAL_DOCUMENTS.length} URLs), ${bumped} lastmod bump(s)`,
);
