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
 *
 * That silence is exactly the failure mode to avoid in PRODUCTION though: a
 * missing/mistyped Vercel env var would make the cost brake this task exists
 * to build inert, with no error and no 503 — nothing that would ever surface
 * on its own. Two things make it observable instead:
 *  - `isRateLimitConfigured()` is surfaced over HTTP via `GET /api/track`'s
 *    `rateLimitConfigured` field (see track.ts) — checkable right after a
 *    deploy, the same way that endpoint already exposes analytics' config
 *    state.
 *  - the default bump logs a `console.warn` the first time it runs
 *    unconfigured (once per process, not per request — this is a cold-start/
 *    misconfiguration signal, not per-call telemetry).
 *
 * IP handling (Abschluss-Review, Befund C2): the raw client IP returned by
 * `clientIp()` is NEVER used as the stored identifier. `enforceRateLimit`
 * hashes it first via `hashClientIp()` (sha256 of the IP plus a server-side
 * secret, RATE_LIMIT_IP_SALT) before it is ever handed to `bump` — so
 * `public.rate_limits.identifier` holds a one-way token, never the address
 * itself (see the Datenschutzerklärung's "Missbrauchsschutz" section, which
 * this implements). Rules that pass a fixed `options.identifier` instead of
 * relying on `clientIp()` (RATE_LIMITS.visionGlobal's shared bucket,
 * `firstInWindow`'s warned-gate) never touch a real IP in the first place, so
 * they need no hashing and are unaffected by the salt below.
 *
 * Missing RATE_LIMIT_IP_SALT: without it, hashing would either (a) fall back
 * to storing the raw IP — reopening exactly the problem this fix closes — or
 * (b) hash with a fixed, source-visible pepper, which is not meaningfully
 * non-reversible (an IPv4 address is a 32-bit space; brute-forcing
 * sha256(ip + known-constant) over it is cheap). Neither is acceptable, so a
 * missing salt is treated the same way a missing Supabase config already is:
 * the per-IP identifier cannot be safely derived, so THAT rule resolves as
 * "allow, don't bump" (never touches the store), exactly like the existing
 * "not configured" path above — warned once via `console.warn`, and folded
 * into `isRateLimitConfigured()` below so it's equally observable over
 * `GET /api/track`. This only affects rules using the default `clientIp()`
 * identifier; RATE_LIMITS.visionGlobal's fixed identifier keeps working even
 * if the salt is unset, since it was never IP-derived.
 */

import { createHash } from 'node:crypto';
import { insertError } from './analytics.js';
import type { ApiRequest, ApiResponse } from './http.js';

export type RateLimitRule = { bucket: string; limit: number; windowSeconds: number };

/** Bumps the counter for one (rule, identifier) pair and returns the new count. */
export type BumpFn = (rule: RateLimitRule, identifier: string) => Promise<number>;

/** Tageslimits für die KI-Pfade (Kostenbremse), Stundenlimits für Zahlungs- und
 *  Telemetrie-Endpunkte. `visionGlobal` ist keine Pro-IP-Bremse, sondern eine über alle
 *  Aufrufer geteilte Notbremse für den Extremfall (siehe api/vision-extract.ts und
 *  GLOBAL_RATE_LIMIT_IDENTIFIER unten) — ein Pro-IP-Limit allein deckelt nur die Kosten je
 *  IP-Identität, nicht die Gesamtkosten gegen einen Angreifer mit rotierenden IPs.
 *
 *  `checkout` and `verify` (BEFUND 2 in
 *  .superpowers/sdd/2026-07-28-handyfoto-delta/golive-payment-report.md): raised well above
 *  the AI paths' limits, for reasons that don't apply to those cost-bounded endpoints —
 *
 *  - CGNAT: German mobile carriers (Telekom, Vodafone, O2) share a handful of IPv4 addresses
 *    across thousands of customers. The advertised entry point is a phone photo of a bill, so
 *    paid-ad traffic is mobile BY DEFINITION — a limit sized for "one person" throttles an
 *    entire shared-IP population of simultaneous, unrelated, paying customers instead.
 *  - `checkout`'s original motive (bounding stripe.promotionCodes.list brute-forcing of an
 *    arbitrary code) is much weaker now that the only live promo is a publicly-advertised
 *    percentage-off code (see the SOMMER20 banner/popup), not a secret 100 %-off one — guessing
 *    it correctly nets nothing an attacker doesn't already have. 200/h still bounds Stripe
 *    session-creation cost/abuse without that pressure.
 *  - `verify` is read-only against Stripe (checks `payment_status`, changes nothing) and is
 *    called far more than once per purchase: the initial post-redirect check, the app's own
 *    retry-on-'unknown' path, and every later page load's confirmUnlock()/reconcileUnlock() for
 *    an already-unlocked report. A tight limit here doesn't stop fraud (there is nothing to
 *    defraud by reading Stripe) — it just locks out people who already paid, which is the exact
 *    failure this rule exists to prevent (BEFUND 3a/3b in the same report: a retry must not
 *    itself get rate-limited). 600/h leaves generous headroom for a CGNAT pool of legitimate
 *    retries and reconciliations. */
export const RATE_LIMITS = {
  vision: { bucket: 'vision', limit: 5, windowSeconds: 86_400 },
  visionGlobal: { bucket: 'vision_global', limit: 250, windowSeconds: 86_400 },
  ocr: { bucket: 'ocr', limit: 15, windowSeconds: 86_400 },
  checkout: { bucket: 'checkout', limit: 200, windowSeconds: 3_600 },
  verify: { bucket: 'verify', limit: 600, windowSeconds: 3_600 },
  track: { bucket: 'track', limit: 300, windowSeconds: 3_600 },
} as const satisfies Record<string, RateLimitRule>;

/** Fixed identifier for a rule that should be shared across every caller regardless of IP —
 *  used with `RATE_LIMITS.visionGlobal`. Deliberately not IP-shaped, so it can never collide
 *  with a real (hashed) per-IP identifier `hashClientIp()` would produce. */
export const GLOBAL_RATE_LIMIT_IDENTIFIER = 'global';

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

type SupabaseCreds = { url: string; key: string };

/** Single source of truth for "is Supabase configured", so `isRateLimitConfigured()`
 *  and `defaultBump` can never drift apart (see Befund 3 in the task-1 fix report). */
function supabaseCreds(): SupabaseCreds | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
}

/** Server-side pepper for `hashClientIp()`. Required for any rule that resolves its identifier
 *  from `clientIp(req)` (the default) — see the header comment's "IP handling" section. */
function ipSalt(): string | null {
  return process.env.RATE_LIMIT_IP_SALT || null;
}

/** True only when BOTH the counter store and the IP salt are configured. Folding the salt in
 *  here (rather than tracking it separately) keeps a single, simple "is the cost brake actually
 *  active" signal for `GET /api/track` — see the header comment's "Missing RATE_LIMIT_IP_SALT"
 *  section for why a missing salt must degrade the same way a missing Supabase config does. */
export function isRateLimitConfigured(): boolean {
  return supabaseCreds() !== null && ipSalt() !== null;
}

/** Hashes a client IP with RATE_LIMIT_IP_SALT so the value that ever reaches
 *  `public.rate_limits` (via `defaultBump`'s `p_identifier`) is a one-way token, never the
 *  address itself. Returns `null` when the salt isn't set — callers must treat that as "this
 *  identifier cannot be safely derived right now" (see `enforceRateLimit` and the header
 *  comment's "Missing RATE_LIMIT_IP_SALT" section), NOT fall back to the raw IP. */
export function hashClientIp(ip: string): string | null {
  const salt = ipSalt();
  if (!salt) return null;
  return createHash('sha256').update(`${ip}:${salt}`).digest('hex');
}

/** Logged at most once per process: a missing salt is invisible otherwise (no error, no 503,
 *  just a silently-inert per-IP limit) — see the header comment's "Missing RATE_LIMIT_IP_SALT"
 *  section. */
let warnedMissingSalt = false;
function warnMissingSaltOnce(): void {
  if (warnedMissingSalt) return;
  warnedMissingSalt = true;
  console.warn(
    'rateLimit: RATE_LIMIT_IP_SALT not set — every rate-limit rule using the default per-IP '
    + 'identifier (checkout/verify/track/ocr/vision) is INERT (none of them ever call the '
    + 'counter store), so the raw IP is never hashed with a fixed fallback or stored in the '
    + 'clear. Expected in local dev; in production, check GET /api/track\'s '
    + '`rateLimitConfigured` field after a deploy to confirm this was intentional — see '
    + 'docs/stripe-go-live.md.',
  );
}

/** Logged at most once per process: a missing config is invisible otherwise
 *  (no error, no 503) — see the header comment's "observable" section. */
let warnedUnconfigured = false;
function warnUnconfiguredOnce(): void {
  if (warnedUnconfigured) return;
  warnedUnconfigured = true;
  console.warn(
    'rateLimit: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — rate limiting is INERT '
    + '(every rule resolves as "under limit", including the deny-on-failure AI/payment '
    + 'endpoints). Expected in local dev; in production, check GET /api/track\'s '
    + '`rateLimitConfigured` field after a deploy to confirm this was intentional.',
  );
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
  const creds = supabaseCreds();
  if (!creds) {
    warnUnconfiguredOnce();
    return 0;
  }
  const { url, key } = creds;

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
 * One-shot "has this window already fired" gate, built on the SAME atomic counter store as
 * `enforceRateLimit` (not a rate limit itself — nothing is ever blocked by it, and it never
 * writes an HTTP response). Returns `true` only the FIRST time it's called for a given (rule,
 * identifier) pair within `rule.windowSeconds`; every later call in the same window returns
 * `false`. Atomic across concurrent callers and Vercel function instances — the underlying bump
 * is the same `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING` statement `enforceRateLimit`
 * uses, so exactly one caller ever sees `true` per window even under concurrency. This is the
 * reason it exists instead of an in-process module-level flag: a serverless function runs many
 * concurrent instances, each with its own memory, so an in-memory flag would fire once PER
 * INSTANCE rather than once per window. Never throws: a store failure resolves to `false` (stay
 * silent rather than risk spamming on top of an already-broken counter).
 */
export async function firstInWindow(
  rule: RateLimitRule,
  identifier: string,
  bump: BumpFn = defaultBump,
): Promise<boolean> {
  try {
    return (await bump(rule, identifier)) === 1;
  } catch {
    return false;
  }
}

export type EnforceRateLimitOptions = {
  /** Overrides the per-request identifier (default: `clientIp(req)`). Pass
   *  `GLOBAL_RATE_LIMIT_IDENTIFIER` for a rule meant to be shared across every caller
   *  regardless of IP, e.g. a global emergency brake. */
  identifier?: string;
  /** Called with the freshly-bumped count whenever `bump` succeeds (never on a store
   *  failure). Lets a caller raise its own early warning — over the existing error
   *  telemetry — before the hard limit is actually hit, without changing this function's
   *  allow/deny contract or its callers' existing signatures. Awaited before
   *  `enforceRateLimit` returns (may return a Promise) — deliberately not fire-and-forget:
   *  a Vercel function instance can be frozen/torn down right after the response is sent,
   *  so an un-awaited side effect started here is not guaranteed to ever complete. */
  onCount?: (count: number) => void | Promise<void>;
  /** Error code returned in the 429 body's `error` field when this rule is exceeded.
   *  Defaults to `'rate_limited'` — the contract every existing caller (ocr/checkout/verify/
   *  track) already expects. Override only when the client needs to tell this rule's 429
   *  apart from a regular per-IP one, e.g. to show an honest, distinct message for a global
   *  capacity cap instead of the per-user "you already did this several times today" text. */
  errorCode?: string;
};

/**
 * Enforces `rule` for the caller identified by a hash of `clientIp(req)` (or `options.identifier`,
 * when given — used verbatim, never hashed, since it's already not a real IP). Returns `true`
 * when the request may proceed; returns `false` after already writing the response (429 over the
 * limit, or `onStoreFailure === 'deny'` -> 503 on a genuine counter failure). `onStoreFailure`
 * only applies when `bump` throws (the counter itself is broken) — a legitimate over-limit count
 * always yields 429 regardless of `onStoreFailure`.
 *
 * When resolving the default identifier and RATE_LIMIT_IP_SALT is unset, `hashClientIp` returns
 * `null` (see its doc comment) — this resolves the same way an unconfigured Supabase store does:
 * allow, without ever calling `bump` (see the module header comment's "Missing
 * RATE_LIMIT_IP_SALT" section).
 */
export async function enforceRateLimit(
  req: ApiRequest,
  res: ApiResponse,
  rule: RateLimitRule,
  onStoreFailure: 'allow' | 'deny',
  bump: BumpFn = defaultBump,
  options: EnforceRateLimitOptions = {},
): Promise<boolean> {
  let identifier: string;
  if (options.identifier !== undefined) {
    identifier = options.identifier;
  } else {
    const hashed = hashClientIp(clientIp(req));
    if (hashed === null) {
      warnMissingSaltOnce();
      return true;
    }
    identifier = hashed;
  }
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

  await options.onCount?.(count);

  if (count > rule.limit) {
    res.setHeader('Retry-After', String(rule.windowSeconds));
    res.status(429).json({ error: options.errorCode ?? 'rate_limited' });
    return false;
  }
  return true;
}
