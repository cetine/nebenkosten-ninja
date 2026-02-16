# nebenkosten-ninja MVP instructions

## Product
- Audience: tenants in Germany
- Tone: plain German, no hype, no legal advice
- Always show extracted data in a table and let the user correct it before generating the report
- Prefer deterministic checks; use LLM only for extraction + explaining findings
- Privacy: do not log raw document contents, auto-delete uploads after 24h

## UI
- Clean, trustworthy design (not “AI look”)
- Progress stepper: Upload → Prüfung → Zahlung → Report

## Tech
- Next.js App Router + TypeScript + Tailwind
- Zod schemas for extracted JSON
