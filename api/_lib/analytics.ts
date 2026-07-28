/**
 * Server-side sink for anonymous analytics + error telemetry (Supabase / Postgres
 * via the PostgREST endpoint). Writes with the service_role key, which stays
 * server-only and never reaches the client bundle. The feature is inert unless
 * BOTH SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set (same convention as the
 * AI add-on), so the app runs unchanged without a Supabase project.
 *
 * Privacy contract (see PRODUCT.md): this module NEVER stores statement content,
 * amounts, names or addresses. Event names come from a fixed allow-list, meta is
 * whitelisted to a fixed set of non-personal keys, and every string is
 * length-capped here as defense in depth on top of the client-side guards.
 */

/** The only funnel events we accept; anything else is dropped before a DB write. */
export const ALLOWED_EVENTS: ReadonlySet<string> = new Set<string>([
  'check_started',
  'pdf_uploaded',
  'image_uploaded',
  'spreadsheet_uploaded',
  'ocr_used',
  'ocr_failed',
  'ai_fallback_used',
  'results_shown',
  'paywall_shown',
  'promo_used',
  'purchase_completed',
  'ics_downloaded',
]);

/** Non-personal meta keys we persist; anything else the client sends is dropped. */
const ALLOWED_META_KEYS = [
  'positions', 'score', 'findings', 'device', 'page', 'reason', 'pages', 'chars', 'aiAvailable',
] as const;

const META_STRING_MAX = 40;
const VISIT_ID_MAX = 64;
const KIND_MAX = 120;
const MESSAGE_MAX = 500;
const LOCATION_MAX = 120;

export function isAnalyticsConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function truncate(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

function sanitizeVisitId(visitId: unknown): string | null {
  if (typeof visitId !== 'string' || !visitId) return null;
  return truncate(visitId, VISIT_ID_MAX);
}

/**
 * Reduces arbitrary client meta to the whitelisted, non-personal keys, coercing
 * and bounding each value. This is the last line of defense that guarantees no
 * unexpected (potentially personal) field ever lands in the database.
 */
function sanitizeMeta(meta: unknown): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!meta || typeof meta !== 'object') return out;
  const src = meta as Record<string, unknown>;
  for (const key of ALLOWED_META_KEYS) {
    const value = src[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      out[key] = Math.max(-1_000_000, Math.min(1_000_000, Math.round(value)));
    } else if (typeof value === 'boolean') {
      out[key] = value;
    } else if (typeof value === 'string' && value) {
      out[key] = truncate(value, META_STRING_MAX);
    }
  }
  return out;
}

async function postRows(table: 'events' | 'errors', rows: Array<Record<string, unknown>>): Promise<boolean> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  try {
    const res = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        'content-type': 'application/json',
        prefer: 'return=minimal',
      },
      body: JSON.stringify(rows),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error(`analytics ${table} insert failed ${res.status}: ${body.slice(0, 200)}`);
      return false;
    }
    return true;
  } catch (error: unknown) {
    console.error(`analytics ${table} insert error`, error);
    return false;
  }
}

export type EventInput = { event: string; visitId?: unknown; meta?: unknown };

/** Records one anonymous funnel event. Resolves false (no throw) when the sink is
 *  unconfigured or the event name is not on the allow-list. */
export async function insertEvent(input: EventInput): Promise<boolean> {
  if (!isAnalyticsConfigured()) return false;
  if (!ALLOWED_EVENTS.has(input.event)) return false;
  return postRows('events', [{
    event: input.event,
    visit_id: sanitizeVisitId(input.visitId),
    meta: sanitizeMeta(input.meta),
  }]);
}

export type ErrorInput = { kind: string; message?: unknown; location?: unknown; visitId?: unknown; meta?: unknown };

/** Records one error-telemetry row (no user content). Fire-and-forget safe:
 *  resolves false rather than throwing when the sink is unconfigured or errors. */
export async function insertError(input: ErrorInput): Promise<boolean> {
  if (!isAnalyticsConfigured()) return false;
  const kind = typeof input.kind === 'string' && input.kind ? truncate(input.kind, KIND_MAX) : 'unknown';
  return postRows('errors', [{
    kind,
    message: typeof input.message === 'string' && input.message ? truncate(input.message, MESSAGE_MAX) : null,
    location: typeof input.location === 'string' && input.location ? truncate(input.location, LOCATION_MAX) : null,
    visit_id: sanitizeVisitId(input.visitId),
    meta: sanitizeMeta(input.meta),
  }]);
}
