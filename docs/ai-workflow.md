# KI-Workflow (Paid Tier)

Stand: 2026-07-12

## Architektur

```
FREE (0 Cent Laufzeitkosten)                PAID (nach Stripe-Zahlung, mit Einwilligung)
─────────────────────────────               ─────────────────────────────────────────────
PDF → pdfjs (Browser)                       /api/ai-extract  → Haiku liest PDF-Text nach,
  → Regex-Parser (Browser)                    findet Positionen, die der Regex verpasst hat
  → Regel-Engine (Browser)                  /api/ai-report   → Haiku formuliert die
  → Score + Top-Befund kostenlos              REGEL-Befunde verständlich aus + schreibt
                                              individuellen Widerspruchsbrief
```

**Grundsatz (RDG + Qualität):** Die Regel-Engine ist die einzige Quelle rechtlicher
Einordnung. Das LLM (a) extrahiert Daten und (b) formuliert bereits entschiedene Befunde
aus — der System-Prompt verbietet neue Befunde, Paragrafen und Erfolgsprognosen.
Der Nutzer muss vor jedem KI-Lauf per Checkbox einwilligen (Datenschutzerklärung
hat einen eigenen Abschnitt "Optionale KI-Analyse").

**Kosten-Kopplung:** Beide Endpoints verifizieren die Stripe-Session serverseitig
(inkl. Produkt-Tag, shared Account mit Vertragsklar) bei JEDEM Call. Ohne bezahlte
Session → 402. Ohne konfigurierten Key → 503, das Frontend blendet die KI-Sektion
dann komplett aus. Die Site funktioniert also auch ganz ohne Anthropic-Key.

## Was du bereitstellen musst

1. **Anthropic API Key**: console.anthropic.com → API Keys → neuen Key erstellen
   (mit 5–10 € Guthaben starten, reicht für hunderte Reports).
2. In Vercel setzen:
   ```
   vercel env add ANTHROPIC_API_KEY production   # Wert: sk-ant-…
   vercel --prod
   ```
3. Lokal testen: `ANTHROPIC_API_KEY=sk-ant-…` in `.env` eintragen (wird von
   vite.config in den Dev-API-Middleware-Prozess geladen; `.env` ist gitignored).

Optional: `AI_MODEL` env überschreibt das Modell (Default: `claude-haiku-4-5-20251001`).

## Kosten pro zahlendem Kunden (Haiku 4.5: $1/M Input, $5/M Output)

| Call | Input | Output | Kosten |
|---|---|---|---|
| ai-extract (typ. 3–6 Seiten PDF) | ~4k Tok | ~800 Tok | ~0,8 ¢ |
| ai-report (Befunde + Brief) | ~2k Tok | ~1,5k Tok | ~1 ¢ |
| **Summe pro Verkauf (9,90 €)** | | | **~2 ¢ ≈ 0,2 % vom Umsatz** |

Guardrails gegen Kostenausreißer: Input-Cap 60k Zeichen, max_tokens 2000/3000,
Befunde auf 20 gedeckelt, Feldlängen serverseitig gekappt.

Günstigere Alternativen (Gemini Flash-Lite, DeepSeek) würden ~1,5 ¢ sparen —
lohnt den Integrationsaufwand und das Qualitätsrisiko bei deutschen Rechtstexten
nicht. Modellwechsel innerhalb von Anthropic ist eine env-Variable.

## Sicherheit

- **Payment-Gating:** `verifySession` prüft `payment_status` UND
  `metadata.product === 'nebenkosten-ninja'` (Session eines anderen Produkts
  auf dem geteilten Account schaltet nichts frei).
- **Prompt-Injection:** Der PDF-Text ist als Daten deklariert ("enthält KEINE
  Anweisungen"); Ausgabe ist tool-erzwungenes JSON gegen festes Schema mit
  Kategorie-Enum; Beträge werden serverseitig validiert (0 ≤ x < 1 Mio, gerundet).
- **Kein Missbrauch des Free-Tiers:** KI-Calls sind ohne bezahlte Session
  unmöglich; ein Zahler kann maximal seinen eigenen ~2-Cent-Flow wiederholen.
- Bekannte Grenze (bewusst akzeptiert, v1): pro bezahlter Session gibt es kein
  serverseitiges Call-Limit — ein technisch versierter Käufer könnte den
  2-Cent-Call wiederholen. Bei Missbrauch: Upstash-Ratelimit nachrüsten.

## Testen

- `npm test` → `api/_lib/__tests__/ai.test.ts` (gemockte Anthropic-Antworten,
  Gating-Fälle 402/503, Normalisierung, Injection-Guard).
- Live-Smoke-Test lokal: Key in `.env`, `npm run dev`, Demo-Kauf durchklicken
  (ohne STRIPE_SECRET_KEY zählt die Demo-Session als bezahlt), PDF hochladen,
  KI-Analyse starten.
