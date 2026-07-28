/** Minimal structural types so we don't need @vercel/node as a dependency */
export type ApiRequest = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
};

export type ApiResponse = {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
};

const CANONICAL_ORIGIN = 'https://nebenkosten-ninja.de';

/** Hosts that Stripe success/cancel URLs may point back to. Anything else
 *  (spoofed forwarding headers) falls back to the canonical origin. */
function isAllowedHost(host: string): boolean {
  return (
    host === 'nebenkosten-ninja.de'
    || host === 'www.nebenkosten-ninja.de'
    || host.endsWith('.vercel.app')
    || host.startsWith('localhost')
    || host.startsWith('127.0.0.1')
  );
}

export function requestOrigin(req: ApiRequest): string {
  const host = (req.headers['x-forwarded-host'] as string) ?? (req.headers.host as string) ?? '';
  if (!isAllowedHost(host)) return CANONICAL_ORIGIN;
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const proto = (req.headers['x-forwarded-proto'] as string) ?? (isLocal ? 'http' : 'https');
  return `${proto}://${host}`;
}

/**
 * Soft same-site guard for unauthenticated endpoints: block requests whose
 * Origin/Referer is a foreign site. Absent header -> allowed, because same-origin
 * browser requests often omit it; the real cost bound is the input cap on the
 * endpoint, and proper rate limiting must be added before public launch.
 */
export function isSameOrigin(req: ApiRequest): boolean {
  const raw = (req.headers['origin'] as string) ?? (req.headers['referer'] as string) ?? '';
  if (!raw) return true;
  try {
    return isAllowedHost(new URL(raw).host);
  } catch {
    return false;
  }
}
