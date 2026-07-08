import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { IncomingMessage, ServerResponse } from 'node:http'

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
        if (url !== '/api/checkout' && url !== '/api/verify') return next();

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
        };

        const mod = url === '/api/checkout'
          ? await import('./api/checkout')
          : await import('./api/verify');
        await mod.default(apiReq, apiRes);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Make .env values (STRIPE_SECRET_KEY) visible to the dev API middleware,
  // which reads process.env like the real Vercel functions do.
  const env = loadEnv(mode, process.cwd(), 'STRIPE_');
  if (env.STRIPE_SECRET_KEY && !process.env.STRIPE_SECRET_KEY) {
    process.env.STRIPE_SECRET_KEY = env.STRIPE_SECRET_KEY;
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      devApiPlugin(),
    ],
  };
})
