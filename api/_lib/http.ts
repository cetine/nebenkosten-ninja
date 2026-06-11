/** Minimal structural types so we don't need @vercel/node as a dependency */
export type ApiRequest = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
};

export type ApiResponse = {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

export function requestOrigin(req: ApiRequest): string {
  const host = (req.headers['x-forwarded-host'] as string) ?? (req.headers.host as string) ?? '';
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const proto = (req.headers['x-forwarded-proto'] as string) ?? (isLocal ? 'http' : 'https');
  return `${proto}://${host}`;
}
