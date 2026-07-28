# Design — Nebenkosten Ninja

A locked design system for this app. Every page redesign reads this file before
emitting code. Do not regenerate per page — extend or amend this file when the
system needs to grow.

Leitidee: **der Prüfbericht.** Die Oberfläche liest sich wie ein präzises,
amtliches Prüfdokument — Hairlines, Mono-Ziffern, §-Referenzen als
Strukturelemente. Kein Dashboard, keine Ampel-Pillen, keine Deko.

## Genre
editorial

## Macrostructure family
- Marketing (Landing): Marquee-editorial — links-gewichteter Typo-Hero + echtes
  Report-Artefakt, Trust-Strip mit belegten Zahlen, dunkle Methodik-Sektion
  (night-green Platte), Steps als nummerierte Ordinalliste, Pricing, FAQ.
- App-Seiten (/check „Prüfbogen", /ergebnis „Prüfbericht"): Workbench-document —
  Funktion trägt die Seite. Kein Enrichment. Verdikt-Block mit Doppellinie
  (border-y-2 ink) statt Gauge. Befunde als Ledger-Zeilen mit Hairline-Rahmen.
- Content (ratgeber/*.html): statisch generiert, typografie-only, ZERO JS.
  Seit 2026-07-23 auf demselben Prüfbericht-System (Shell aus
  docs/seo/template.html: Wortmarke, Hairlines, callout statt Farbstreifen-Box,
  CTA-Band auf night-Tokens als einzige Theme-Inversion). Dieses Dokument gilt
  für SPA UND Ratgeber; SEO-Oberflächen (title/h1/h2-h4/Slugs) sind eingefroren,
  Wächter: `npm run seo:verify` (scripts/verify-ratgeber-parity.mjs).

## Theme — custom „Prüfbericht"
Achsen: light paper / grotesk-sans display / chromatic-green accent.

- `--color-paper`      oklch(96.5% 0.005 165)  — Seitengrund, kühl-grün getönt
- `--color-surface`    oklch(98.8% 0.003 165)  — Karten/Panels (nie pures Weiß)
- `--color-panel`      oklch(94.8% 0.006 165)  — eingelassene Flächen
- `--color-ink`        oklch(22% 0.012 200)
- `--color-ink-soft`   oklch(45% 0.012 200)
- `--color-ink-faint`  oklch(53% 0.010 200)    — Hilfstext, ≥4.5:1 auf paper
- `--color-line`       oklch(90% 0.006 165)    — Hairlines
- `--color-line-strong` oklch(84% 0.008 165)
- `--color-green`      oklch(50% 0.125 155)    — Marke, primäre CTA-Füllung
- `--color-green-deep` oklch(35% 0.09 156)     — CTA hover
- `--color-mint`       oklch(78% 0.15 156)     — Akzent NUR auf night
- `--color-night`      oklch(18% 0.014 170)    — Signature-Sektion
- `--color-night-line` oklch(30% 0.018 165)
- `--color-night-ink`  oklch(74% 0.01 170)     — Fließtext auf night, 8.2:1
- `--color-ok`         oklch(53% 0.13 152)
- `--color-warn`       oklch(53% 0.11 70)
- `--color-alert`      oklch(53% 0.155 22)
  Die drei sind bewusst gleich hell — wer einen ändert, ändert alle. 53 % ist die
  hellste gemeinsame Stufe, auf der alle als 11px-Mono-Label auf surface UND paper
  ≥4.5:1 halten; bei den früheren 55 % fiel ok auf 4.45:1 (surface) / 4.16:1 (paper).
- `--color-focus`      = green

## Typography
- Display: Hanken Grotesk, weight 700–800, tracking -0.02…-0.03em, immer roman
- Body:    Hanken Grotesk, weight 400–600
- Mono:    JetBrains Mono 400–600 — Ziffern, §-Referenzen, Dokument-Labels;
  überall `tabular-nums`, wo Zahlen in Spalten stehen
- Überschriften: `text-wrap: balance`, `hyphens: auto` (deutsche Komposita)

## Radius
Dokument, nicht Blase: `--radius-card` 8px · `--radius-input` 6px ·
`--radius-btn` 6px. Kein rounded-2xl/3xl.

## Motion
- Motion-cut Projekt. Easings: `--ease-out` cubic-bezier(0.16,1,0.3,1),
  `--ease-in` cubic-bezier(0.7,0,0.84,0).
- Erlaubte Primitive: Seiten-Einstieg (riseIn), fadeSlideIn (View-/Form-Mount),
  barGrow auf Metern, Button-Press (translateY 1px), Scroll-Reveal via
  IntersectionObserver (src/hooks/useReveal.ts, riseIn ≤400ms, Stagger ≤60ms).
- Reveals sind element-motiviert (night-Zeilen, Steps, FAQ), NIE auf Hero,
  Trust-Strip oder Pricing: Vertrauen und Preis stehen nie auf opacity 0.
  Ohne JS ist alles sichtbar; Ratgeber-Seiten bleiben komplett statisch.
- `transition-all` ist verboten: Properties immer benennen.
- Reduced-motion: global auf 0.01ms kollabiert; useReveal steigt zusätzlich
  selbst aus.

## Logo / Favicon
- Wortmarke rein typografisch: „Nebenkosten" ink + „ Ninja" green. Kein
  Glyph-Kasten im Seiteninhalt.
- Favicon (respec 2026-07-23, freigegeben): abgerundetes Quadrat in
  `--color-green` #007742 mit extrabold „N" in surface #f9fcfa. Ersetzt das
  alte §-Kastenzeichen mit Alt-Palette.

## Microinteractions stance
- Silent success (Copy-Button tauscht Label, kein Toast).
- Fokusringe erscheinen sofort (nie animiert): globales `:focus-visible`
  outline 2px green, offset 2px.
- Hover = genau EIN Signal (Hintergrund ODER Border, nie Lift+Shadow+Scale).

## CTA voice
- Primär: Füllung green → hover green-deep, Text weiß, radius-btn,
  `active:translate-y-px`, Label einzeilig (`whitespace-nowrap`).
- Sekundär: surface + border line-strong, hover border-ink.
- Fehlertext: immer `--color-alert` (nie Tailwind-Default-Rot).

## Status-Sprache (statt Ampel-Pillen)
Kleines Quadrat (8×8, rounded 2px) in ok/warn/alert + Mono-Label, das den
Zustand BENENNT (nie Farbe allein). Keine dicken linken Farbstreifen an Karten.

## Was Seiten teilen MÜSSEN
- Wortmarke (rein typografisch, kein Glyph-Kasten).
- Green-Akzent ≤ 5 % pro Viewport; mint nur auf night.
- Hanken Grotesk + JetBrains Mono, die Radius-Skala, die CTA-Stimme.
- Hairline-Trennung (divide/border line) als Gliederungssprache.

## Was Seiten unterscheiden DÜRFEN
- Marketing darf die night-Platte und das Report-Artefakt nutzen.
- App-Seiten: strikt typografisch-funktional, keine Deko, keine Icons als
  Kachel-Schmuck.

## Verbote (projekt-spezifisch, zusätzlich zu den Hallmark-Gates)
- Eyebrows/Section-Tags auf Marketing-Sektionen (Mono-Labels nur INNERHALB
  von Dokument-Artefakten wie dem Report-Auszug oder dem Kolophon).
- Score-Gauges/Ringe. Das Verdikt ist typografisch (große Tabular-Zahl).
- Icon-in-Farbkachel-Header. Erfundene Metriken (alle Zahlen mit Quelle).

## Exports

### tokens.css
Siehe `tokens.css` im Projekt-Root (gespiegelt aus `src/index.css @theme`).
