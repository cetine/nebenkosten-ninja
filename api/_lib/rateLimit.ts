/**
 * Per-IP rate limiting for the unauthenticated, cost-relevant endpoints (the
 * free AI paths, Stripe checkout/verify, telemetry). Supabase REST with the
 * service_role key, no SDK — same convention as `analytics.ts`: the counter
 * table lives in Postgres, and `bump_rate_limit()` (see
 * supabase/migrations/0002_rate_limits.sql) does the atomic increment. A
 * plain read-then-write from here would race under concurrency, so the whole
 * "increment and read the new count" step happens in one SQL statement
 * (`INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING`), called over
 * PostgREST's /rpc/ endpoint.
 *
 * "Not configured" vs. "failed" — deliberately NOT the same thing:
 * Without SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (e.g. local dev with no
 * Supabase project), the default bump function short-circuits to a count of
 * 0 and never touches the network, so it can never throw. That means
 * `onStoreFailure` — which governs what happens when the counter genuinely
 * errors out (Supabase unreachable, bad response, etc.) — never fires just
 * because the feature isn't set up. Concretely: a `'deny'` rule (used for the
 * AI endpoints) would otherwise turn "I haven't configured Supabase yet" into
 * "the AI endpoints are permanently 503 in every local checkout", which is
 * unusable for day-to-day development. Only a REAL failure of an already
 * configured store denies. This only affects the exported default; a caller
 * that passes its own `bump` (e.g. tests) fully controls this behavior.
 */

import { insertError } from './analytics.js';
import type { ApiRequest, ApiResponse } from './http.js';

export type RateLimitRule = { bucket: string; limit: number; windowSeconds: number };

/** Bumps the counter for one (rule, identifier) pair and returns the new count. */
export type BumpFn = (rule: RateLimitRule, identifier: string) => Promise<number>;

/** Tageslimits für die KI-Pfade (Kostenbremse), Stundenlimits für Zahlungs- und
 *  Telemetrie-Endpunkte. `vision` ist für einen noch nicht angebundenen,
 *  geplanten Foto-Pfad reserviert (siehe .superpowers/sdd/2026-07-28-handyfoto-delta). */
export const RATE_LIMITS = {
  vision: { bucket: 'vision', limit: 5, windowSeconds: 86_400 },
  ocr: { bucket: 'ocr', limit: 15, windowSeconds: 86_400 },
  checkout: { bucket: 'checkout', limit: 20, windowSeconds: 3_600 },
  verify: { bucket: 'verify', limit: 60, windowSeconds: 3_600 },
  track: { bucket: 'track', limit: 300, windowSeconds: 3_600 },
} as const satisfies Record<string, RateLimitRule>;

const IP_MAX = 64;

function headerValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Best-effort client identifier for an unauthenticated request. Vercel sets
 * `x-vercel-forwarded-for` itself (trustworthy, cannot be spoofed by the
 * caller); `x-forwarded-for` is the generic proxy header, where the client is
 * the FIRST entry (closest to the origin) — everything after it was added by
 * intermediate proxies. Falls back to a stable placeholder so a request with
 * no header at all still gets *a* bucket instead of throwing.
 */
export function clientIp(req: ApiRequest): string {
  const raw = headerValue(req.headers['x-vercel-forwarded-for']) ?? headerValue(req.headers['x-forwarded-for']);
  if (!raw) return 'unknown';
  const first = raw.split(',')[0]?.trim();
  if (!first) return 'unknown';
  return first.length > IP_MAX ? first.slice(0, IP_MAX) : first;
}

export function isRateLimitConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * Default production bump: calls the atomic `bump_rate_limit` Postgres
 * function via PostgREST's RPC endpoint. Resolves 0 (inert, never limits)
 * when Supabase isn't configured — see the "not configured vs failed" note
 * above. Throws only on a genuine store failure (network error, non-2xx
 * response, or a malformed reply), which is what lets `enforceRateLimit`
 * apply `onStoreFailure`.
 */
const defaultBump: BumpFn = async (rule, identifier) => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return 0;

  const res = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/rpc/bump_rate_limit`, {
    method: 'POST',
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      p_bucket: rule.bucket,
      p_identifier: identifier,
      p_window_seconds: rule.windowSeconds,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`rate_limit bump failed ${res.status}: ${body.slice(0, 200)}`);
  }
  const data: unknown = await res.json();
  const count = typeof data === 'number' ? data : Number(data);
  if (!Number.isFinite(count)) throw new Error('rate_limit bump: malformed response');
  return count;
};

/**
 * Enforces `rule` for the caller identified by `clientIp(req)`. Returns
 * `true` when the request may proceed; returns `false` after already writing
 * the response (429 over the limit, or `onStoreFailure === 'deny'` -> 503 on
 * a genuine counter failure). `onStoreFailure` only applies when `bump`
 * throws (the counter itself is broken) — a legitimate over-limit count
 * always yields 429 regardless of `onStoreFailure`.
 */
export async function enforceRateLimit(
  req: ApiRequest,
  res: ApiResponse,
  rule: RateLimitRule,
  onStoreFailure: 'allow' | 'deny',
  bump: BumpFn = defaultBump,
): Promise<boolean> {
  const identifier = clientIp(req);
  let count: number;
  try {
    count = await bump(rule, identifier);
  } catch (error: unknown) {
    console.error(`rateLimit: bump failed for bucket "${rule.bucket}"`, error);
    void insertError({
      kind: 'rate_limit_bump_failed',
      message: error instanceof Error ? error.message : String(error),
      location: `rateLimit:${rule.bucket}`,
    });
    if (onStoreFailure === 'deny') {
      res.status(503).json({ error: 'rate_limit_unavailable' });
      return false;
    }
    return true;
  }

  if (count > rule.limit) {
    res.setHeader('Retry-After', String(rule.windowSeconds));
    res.status(429).json({ error: 'rate_limited' });
    return false;
  }
  return true;
}
