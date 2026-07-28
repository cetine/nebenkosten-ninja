import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { ApiRequest, ApiResponse } from './api/_lib/http'

/**
 * Serves the Vercel-style /api functions during local dev so the payment
 * flow (demo mode without STRIPE_SECRET_KEY) is testable with `npm run dev`.
 */
function devApiPlugin(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const url = req.url?.split('?')[0];
        const routes: Record<string, () => Promise<{ default: (rq: ApiRequest, rs: ApiResponse) => Promise<void> }>> = {
          '/api/checkout': () => import('./api/checkout'),
          '/api/verify': () => import('./api/verify'),
          '/api/ai-extract': () => import('./api/ai-extract'),
          '/api/ai-report': () => import('./api/ai-report'),
          '/api/ocr-extract': () => import('./api/ocr-extract'),
          '/api/vision-extract': () => import('./api/vision-extract'),
          '/api/track': () => import('./api/track'),
        };
        const loadRoute = url ? routes[url] : undefined;
        if (!loadRoute) return next();

        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        let body: unknown;
        try {
          body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : undefined;
        } catch {
          body = undefined;
        }

        const apiReq = { method: req.method, headers: req.headers, body };
        const apiRes = {
          statusCode: 200,
          status(code: number) { this.statusCode = code; return this; },
          json(payload: unknown) {
            res.statusCode = this.statusCode;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(payload));
          },
          // Forwards to the real Node response so rate-limited endpoints can set
          // Retry-After during local dev the same way they do on Vercel.
          setHeader(name: string, value: string) {
            res.setHeader(name, value);
          },
        };

        const mod = await loadRoute();
        await mod.default(apiReq, apiRes);
      });
    },
  };
}

/**
 * Maps extensionless paths to the matching generated HTML file under public/,
 * e.g. /impressum -> public/impressum.html. In production this is Vercel's job
 * (cleanUrls: true + filesystem priority, see vercel.json); the Vite dev server
 * has no equivalent, so these paths would otherwise 404 under `npm run dev`.
 * Dev-only (apply: 'serve') — vite build is untouched.
 */
function devCleanUrlPlugin(): Plugin {
  return {
    name: 'dev-clean-urls',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next) => {
        const url = req.url?.split('?')[0];
        if (!url || url === '/' || url.endsWith('/') || url.includes('.')) return next();

        const file = join(process.cwd(), 'public', `${url}.html`);
        if (!existsSync(file)) return next();

        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(readFileSync(file));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Make .env values visible to the dev API middleware, which reads
  // process.env like the real Vercel functions do.
  const env = loadEnv(mode, process.cwd(), ['STRIPE_', 'ANTHROPIC_', 'AI_', 'SUPABASE_']);
  for (const key of ['STRIPE_SECRET_KEY', 'STRIPE_STATEMENT_SUFFIX', 'ANTHROPIC_API_KEY', 'AI_PROVIDER', 'AI_API_KEY', 'AI_BASE_URL', 'AI_MODEL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'] as const) {
    if (env[key] && !process.env[key]) {
      process.env[key] = env[key];
    }
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      devApiPlugin(),
      devCleanUrlPlugin(),
    ],
  };
})
