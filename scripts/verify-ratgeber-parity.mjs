/**
 * SEO parity harness for the static /ratgeber pages.
 *
 * Modes:
 *   node scripts/verify-ratgeber-parity.mjs --snapshot
 *     Captures the current 21 pages (15 generated Kostenarten + 5 pillars + hub)
 *     into scripts/.parity-baseline.json.
 *
 *   node scripts/verify-ratgeber-parity.mjs --verify [--strict]
 *     Asserts the current pages against the baseline:
 *       - title / meta description / canonical / og: / twitter: byte-equal
 *       - h1 + ordered h2-h4 outline byte-equal
 *       - internal href set equal, except the sanctioned CTA-band retarget
 *         /?utm_source=ratgeber&utm_campaign=<slug>  ->  /check?utm_source=ratgeber&utm_campaign=<slug>
 *       - JSON-LD structurally equal (strings compared dash-normalized,
 *         dateModified exempt), FAQPage answers must appear in visible text
 *       - visible <main> text equal after normalization (dash normalization,
 *         kicker dropped, updated/Lesezeit line dropped, CTA arrow dropped)
 *         for generated pages; pillar pages + hub get a word-level diff in
 *         scripts/.parity-report.md instead of a hard fail
 *       - zero em-dash assertion on visible text of all pages
 *         (pillar pages: warning until they are migrated; --strict hard-fails)
 *     Non-zero exit on violations.
 *
 * Zero dependencies beyond the node stdlib.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RATGEBER_DIR = join(ROOT, 'public', 'ratgeber');
const BASELINE_PATH = join(ROOT, 'scripts', '.parity-baseline.json');
const REPORT_PATH = join(ROOT, 'scripts', '.parity-report.md');
const BASE_URL = 'https://nebenkosten-ninja.vercel.app';

const PILLAR_SLUGS = new Set([
  'nebenkostenabrechnung-pruefen',
  'nebenkostenabrechnung-frist',
  'nicht-umlagefaehige-nebenkosten',
  'nebenkosten-pro-qm',
  'widerspruch-nebenkostenabrechnung',
]);

/* ---------------------------------------------------------------- helpers */

function decodeEntities(s) {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '\u2014')
    .replace(/&ndash;/g, '\u2013')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function stripToText(fragment) {
  const noScripts = fragment
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const noTags = noScripts.replace(/<[^>]+>/g, ' ');
  return decodeEntities(noTags).replace(/\s+/g, ' ').trim();
}

/** Removes simple (non-nested) elements whose class attribute contains one of the names. */
function dropClassedElements(fragment, classNames) {
  let out = fragment;
  for (const name of classNames) {
    const re = new RegExp(
      `<(p|div|span)\\b[^>]*class="[^"]*\\b${name}\\b[^"]*"[^>]*>[\\s\\S]*?<\\/\\1>`,
      'g',
    );
    out = out.replace(re, ' ');
  }
  return out;
}

const normalizeDashes = (s) => s.replace(/[\u2014\u2013]/g, '-');

// Em-dash purge 2026-07-23: the ONLY sanctioned heading rewrites (outline entries
// are `h<level>|<text>`). Anything else that touches a heading is a hard failure.
const SANCTIONED_HEADINGS = {
  'nebenkostenabrechnung-pruefen': {
    'h3|Schritt 1: Formelle Pr\u00fcfung \u2014 Fristen und Mindestangaben':
      'h3|Schritt 1: Formelle Pr\u00fcfung (Fristen und Mindestangaben)',
    'h3|Schritt 2: Umlagef\u00e4higkeit \u2014 was \u00fcberhaupt abgerechnet werden darf':
      'h3|Schritt 2: Umlagef\u00e4higkeit (was \u00fcberhaupt abgerechnet werden darf)',
    'h3|Schritt 3: Kostenh\u00f6he \u2014 der Vergleich mit dem Betriebskostenspiegel':
      'h3|Schritt 3: Kostenh\u00f6he (der Vergleich mit dem Betriebskostenspiegel)',
    'h3|Schritt 4: Heizkosten \u2014 Verteilung und CO\u2082-Kosten':
      'h3|Schritt 4: Heizkosten (Verteilung und CO\u2082-Kosten)',
    'h3|Schritt 5: Kabel-TV \u2014 seit dem 1. Juli 2024 nicht mehr umlagef\u00e4hig':
      'h3|Schritt 5: Kabel-TV ist seit dem 1. Juli 2024 nicht mehr umlagef\u00e4hig',
  },
};

/** Visible-text normalization pipeline for parity comparison. */
function normalizedMainText(mainHtml) {
  const pruned = dropClassedElements(mainHtml, ['kicker', 'updated']);
  const text = stripToText(pruned).replace(/→/g, ' ');
  return normalizeDashes(text).replace(/\s+/g, ' ').trim();
}

function extractPage(html) {
  const attr = (re) => {
    const m = html.match(re);
    return m ? decodeEntities(m[1]) : null;
  };
  const title = attr(/<title>([\s\S]*?)<\/title>/);
  const metaDescription = attr(/<meta name="description" content="([^"]*)"/);
  const canonical = attr(/<link rel="canonical" href="([^"]*)"/);

  const social = {};
  for (const m of html.matchAll(/<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]*)"\s*\/?>/g)) {
    social[m[1]] = decodeEntities(m[2]);
  }

  const jsonld = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      jsonld.push(JSON.parse(m[1]));
    } catch (err) {
      jsonld.push({ __parseError: String(err) });
    }
  }

  const bodyStart = html.search(/<body[^>]*>/);
  const body = bodyStart >= 0 ? html.slice(bodyStart) : html;

  const headings = [];
  for (const m of body.matchAll(/<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/g)) {
    headings.push({ level: Number(m[1]), text: stripToText(m[2]) });
  }
  const h1 = headings.find((h) => h.level === 1)?.text ?? null;
  const outline = headings.filter((h) => h.level >= 2).map((h) => `h${h.level}|${h.text}`);

  const hrefs = new Set();
  for (const m of body.matchAll(/<a\s[^>]*href="([^"]+)"/g)) {
    let href = m[1];
    if (href.startsWith(BASE_URL)) href = href.slice(BASE_URL.length) || '/';
    if (href.startsWith('/')) hrefs.add(href);
  }

  const mainMatch = body.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  const mainHtml = mainMatch ? mainMatch[1] : body;

  return {
    title,
    metaDescription,
    canonical,
    social,
    h1,
    outline,
    hrefs: [...hrefs].sort(),
    jsonld,
    textNormalized: normalizedMainText(mainHtml),
    bodyText: stripToText(body),
  };
}

/* --------------------------------------------------------- JSON-LD compare */

/** Structural equality; strings compared dash-normalized; dateModified exempt. */
function jsonldDiff(a, b, path = '$') {
  if (typeof a === 'string' && typeof b === 'string') {
    return normalizeDashes(a).replace(/\s+/g, ' ').trim() === normalizeDashes(b).replace(/\s+/g, ' ').trim()
      ? []
      : [`${path}: "${a}" != "${b}"`];
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return [`${path}: array length ${a.length} != ${b.length}`];
    return a.flatMap((item, i) => jsonldDiff(item, b[i], `${path}[${i}]`));
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => k !== 'dateModified');
    return keys.flatMap((k) => {
      if (!(k in a)) return [`${path}.${k}: only in current`];
      if (!(k in b)) return [`${path}.${k}: only in baseline... missing in current`];
      return jsonldDiff(a[k], b[k], `${path}.${k}`);
    });
  }
  return Object.is(a, b) ? [] : [`${path}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`];
}

/* ------------------------------------------------------------- word diff */

function wordDiffHunks(baselineText, currentText) {
  const a = baselineText.split(' ');
  const b = currentText.split(' ');
  const n = a.length;
  const m = b.length;
  if ((n + 1) * (m + 1) > 40_000_000) return ['(diff too large to render)'];

  const w = m + 1;
  const dp = new Uint32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * w + j] = a[i] === b[j]
        ? dp[(i + 1) * w + j + 1] + 1
        : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
    }
  }

  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push(['=', a[i]]);
      i++; j++;
    } else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) {
      ops.push(['-', a[i]]);
      i++;
    } else {
      ops.push(['+', b[j]]);
      j++;
    }
  }
  while (i < n) ops.push(['-', a[i++]]);
  while (j < m) ops.push(['+', b[j++]]);

  const hunks = [];
  let k = 0;
  while (k < ops.length) {
    if (ops[k][0] === '=') { k++; continue; }
    const start = k;
    while (k < ops.length && ops[k][0] !== '=') k++;
    const removed = ops.slice(start, k).filter((o) => o[0] === '-').map((o) => o[1]);
    const added = ops.slice(start, k).filter((o) => o[0] === '+').map((o) => o[1]);
    const ctxBefore = ops.slice(Math.max(0, start - 4), start).map((o) => o[1]).join(' ');
    const ctxAfter = ops.slice(k, k + 4).map((o) => o[1]).join(' ');
    const parts = [];
    if (removed.length) parts.push(`baseline: „${removed.join(' ')}“`);
    if (added.length) parts.push(`current: „${added.join(' ')}“`);
    hunks.push(`…${ctxBefore} [${parts.join(' | ')}] ${ctxAfter}…`);
  }
  return hunks;
}

/* ----------------------------------------------------------------- pages */

function listPages() {
  return readdirSync(RATGEBER_DIR)
    .filter((f) => f.endsWith('.html'))
    .sort()
    .map((file) => {
      const slug = basename(file, '.html');
      const kind = slug === 'index' ? 'hub' : PILLAR_SLUGS.has(slug) ? 'pillar' : 'generated';
      const campaign = slug === 'index' ? 'ratgeber-index' : slug;
      return { file, slug, kind, campaign };
    });
}

function snapshot() {
  const pages = {};
  for (const page of listPages()) {
    const html = readFileSync(join(RATGEBER_DIR, page.file), 'utf8');
    const extracted = extractPage(html);
    // bodyText is only needed for live assertions, not for the baseline
    const { bodyText: _bodyText, ...stored } = extracted;
    pages[page.slug] = { kind: page.kind, ...stored };
  }
  const baseline = {
    capturedAt: new Date().toISOString(),
    pageCount: Object.keys(pages).length,
    pages,
  };
  writeFileSync(BASELINE_PATH, `${JSON.stringify(baseline, null, 2)}\n`);
  console.log(`Snapshot: ${baseline.pageCount} pages captured into scripts/.parity-baseline.json`);
}

/* ---------------------------------------------------------------- verify */

function setEqualExceptAllowlist(baseHrefs, curHrefs, campaign) {
  const baseSet = new Set(baseHrefs);
  const curSet = new Set(curHrefs);
  const added = [...curSet].filter((h) => !baseSet.has(h));
  const removed = [...baseSet].filter((h) => !curSet.has(h));
  const oldCta = `/?utm_source=ratgeber&utm_campaign=${campaign}`;
  const newCta = `/check?utm_source=ratgeber&utm_campaign=${campaign}`;
  const badAdded = added.filter((h) => h !== newCta);
  const badRemoved = removed.filter((h) => !(h === oldCta && curSet.has(newCta)));
  return { badAdded, badRemoved };
}

function verify({ strict }) {
  if (!existsSync(BASELINE_PATH)) {
    console.error('No baseline found. Run: npm run seo:snapshot');
    process.exit(2);
  }
  // Sanctioned host migration 2026-07-23: the baseline predates the move to the
  // custom domain. Canonicals/og/schema hosts are expected to differ in exactly
  // this one way; every other difference still fails.
  const baseline = JSON.parse(
    readFileSync(BASELINE_PATH, 'utf8')
      .replaceAll('https://nebenkosten-ninja.vercel.app', 'https://nebenkosten-ninja.de'),
  );
  const violations = [];
  const warnings = [];
  const reportLines = [
    '# Ratgeber parity report',
    '',
    `Verified: ${new Date().toISOString()} against baseline of ${baseline.capturedAt}`,
    '',
  ];

  const pages = listPages();
  const currentSlugs = new Set(pages.map((p) => p.slug));
  for (const slug of Object.keys(baseline.pages)) {
    if (!currentSlugs.has(slug)) violations.push(`[${slug}] page missing from public/ratgeber/`);
  }
  for (const page of pages) {
    if (!baseline.pages[page.slug]) warnings.push(`[${page.slug}] not in baseline (new page, unchecked)`);
  }

  for (const page of pages) {
    const base = baseline.pages[page.slug];
    if (!base) continue;
    const html = readFileSync(join(RATGEBER_DIR, page.file), 'utf8');
    const cur = extractPage(html);
    const fail = (msg) => violations.push(`[${page.slug}] ${msg}`);
    const pageIssues = [];

    // 1. Frozen head metadata: byte-equal
    for (const field of ['title', 'metaDescription', 'canonical']) {
      if (cur[field] !== base[field]) fail(`${field} changed:\n    baseline: ${base[field]}\n    current:  ${cur[field]}`);
    }
    const socialKeys = [...new Set([...Object.keys(base.social), ...Object.keys(cur.social)])];
    for (const key of socialKeys) {
      if (base.social[key] !== cur.social[key]) {
        fail(`${key} changed:\n    baseline: ${base.social[key]}\n    current:  ${cur.social[key]}`);
      }
    }

    // 2. h1 + outline: byte-equal, except explicitly sanctioned heading rewrites
    // (em-dash purge 2026-07-23: only these exact old->new pairs may differ)
    if (cur.h1 !== base.h1) fail(`h1 changed:\n    baseline: ${base.h1}\n    current:  ${cur.h1}`);
    const sanctioned = SANCTIONED_HEADINGS[page.slug] ?? {};
    const baseOutline = base.outline.map((h) => sanctioned[h] ?? h);
    if (JSON.stringify(cur.outline) !== JSON.stringify(baseOutline)) {
      fail(`h2-h4 outline changed:\n    baseline: ${JSON.stringify(baseOutline, null, 2)}\n    current:  ${JSON.stringify(cur.outline, null, 2)}`);
    }

    // 3. Internal href set, sanctioned CTA-band retarget excepted
    const { badAdded, badRemoved } = setEqualExceptAllowlist(base.hrefs, cur.hrefs, page.campaign);
    if (badAdded.length) fail(`unsanctioned links added: ${badAdded.join(', ')}`);
    if (badRemoved.length) fail(`links removed: ${badRemoved.join(', ')}`);

    // 4. JSON-LD: structural equality (dash-normalized strings, dateModified exempt)
    if (cur.jsonld.length !== base.jsonld.length) {
      fail(`JSON-LD block count changed: ${base.jsonld.length} -> ${cur.jsonld.length}`);
    } else {
      cur.jsonld.forEach((block, idx) => {
        const diffs = jsonldDiff(block, base.jsonld[idx], `$[${idx}]`);
        for (const d of diffs) fail(`JSON-LD mismatch ${d}`);
      });
    }

    // 4b. FAQPage answers must equal the visible page text
    for (const block of cur.jsonld) {
      if (block['@type'] !== 'FAQPage' || !Array.isArray(block.mainEntity)) continue;
      for (const q of block.mainEntity) {
        const questionText = normalizeDashes(q.name ?? '').replace(/\s+/g, ' ').trim();
        const answerText = normalizeDashes(q.acceptedAnswer?.text ?? '').replace(/\s+/g, ' ').trim();
        if (questionText && !cur.textNormalized.includes(questionText)) {
          fail(`FAQPage question not in visible text: "${questionText}"`);
        }
        if (answerText && !cur.textNormalized.includes(answerText)) {
          fail(`FAQPage answer not in visible text: "${answerText.slice(0, 90)}..."`);
        }
      }
    }

    // 5. Visible text
    if (cur.textNormalized !== base.textNormalized) {
      const hunks = wordDiffHunks(base.textNormalized, cur.textNormalized);
      if (page.kind === 'generated') {
        fail(`visible text changed (${hunks.length} hunk(s)):\n    ${hunks.slice(0, 8).join('\n    ')}`);
      } else {
        pageIssues.push(`Visible-text diff (${hunks.length} hunk(s), sanctioned as report-only for ${page.kind}):`);
        for (const h of hunks) pageIssues.push(`- ${h}`);
      }
    }

    // 6. Zero em-dash on visible text
    const emDashCount = (cur.bodyText.match(/\u2014/g) ?? []).length;
    if (emDashCount > 0) {
      const msg = `${emDashCount} em-dash character(s) in visible text`;
      if (page.kind === 'pillar' && !strict) {
        warnings.push(`[${page.slug}] ${msg} (pillar not yet migrated; hard failure under --strict)`);
        pageIssues.push(`Em-dash warning: ${msg}.`);
      } else {
        fail(msg);
      }
    }

    if (pageIssues.length) {
      reportLines.push(`## ${page.slug} (${page.kind})`, '', ...pageIssues, '');
    }
  }

  if (warnings.length) {
    reportLines.push('## Warnings', '', ...warnings.map((wr) => `- ${wr}`), '');
  }
  if (violations.length) {
    reportLines.push('## Violations', '', ...violations.map((v) => `- ${v.split('\n')[0]}`), '');
  }
  if (reportLines.length === 4) reportLines.push('No diffs. All pages byte-parity clean.', '');
  writeFileSync(REPORT_PATH, `${reportLines.join('\n')}\n`);

  for (const wr of warnings) console.warn(`WARN  ${wr}`);
  for (const v of violations) console.error(`FAIL  ${v}`);
  console.log(
    `\nseo:verify: ${pages.length} pages checked, ${violations.length} violation(s), ` +
    `${warnings.length} warning(s). Details: scripts/.parity-report.md`,
  );
  if (violations.length || (strict && warnings.length)) process.exit(1);
}

/* ------------------------------------------------------------------ main */

const args = new Set(process.argv.slice(2));
if (args.has('--snapshot')) {
  snapshot();
} else if (args.has('--verify') || args.size === 0 || args.has('--strict')) {
  verify({ strict: args.has('--strict') });
} else {
  console.error('Usage: verify-ratgeber-parity.mjs --snapshot | --verify [--strict]');
  process.exit(2);
}
