/*
Cloudflare Worker for Scott Furniture:
- Serves the built site (static assets in dist/) with SPA fallback.
- POST /api/upload: receives multipart/form-data with a "file" field,
  verifies the caller's Supabase admin session, uploads the object to the
  R2 bucket binding (MY_BUCKET) and returns { filename, publicUrl }.

The browser only ever talks to this same-origin /api/upload route — never to
R2 or Supabase directly — so no bucket CORS is required.
*/

interface Env {
  MY_BUCKET: {
    put: (key: string, value: ArrayBuffer, opts?: { httpMetadata?: { contentType?: string } }) => Promise<unknown>;
  };
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  R2_PUBLIC_URL?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
}

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'photo';
}

async function verifyAdmin(token: string, env: Env): Promise<string | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  try {
    const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: env.SUPABASE_ANON_KEY },
    });
    if (!res.ok) return null;
    const user = (await res.json()) as { email?: string };
    return user.email ?? null;
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/upload') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204 });
      }
      if (request.method !== 'POST') {
        return json({ error: 'Use POST.' }, 405);
      }

      const missing = [
        !env.MY_BUCKET && 'MY_BUCKET (R2 binding)',
        !env.R2_PUBLIC_URL && 'R2_PUBLIC_URL (variable)',
        !env.SUPABASE_URL && 'SUPABASE_URL (variable)',
        !env.SUPABASE_ANON_KEY && 'SUPABASE_ANON_KEY (variable)',
      ].filter(Boolean);
      if (missing.length) {
        return json({ error: `Upload service not configured. Missing: ${missing.join(', ')}`, missing }, 500);
      }

      const auth = request.headers.get('Authorization') ?? '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
      const email = token ? await verifyAdmin(token, env) : null;
      if (!email) {
        return json({ error: 'Admin sign-in required.' }, 401);
      }

      try {
        const form = await request.formData();
        const file = form.get('file');
        if (!(file instanceof File)) {
          return json({ error: 'Missing "file" field.' }, 400);
        }
        if (!ALLOWED_TYPES.includes(file.type)) {
          return json({ error: 'Only JPG, PNG or WebP images are allowed.' }, 400);
        }
        if (file.size > MAX_BYTES) {
          return json({ error: 'Image is larger than 10 MB.' }, 400);
        }

        const requested = form.get('path');
        const base =
          typeof requested === 'string' && requested.trim()
            ? slugify(requested.replace(/\.[^.]+$/, ''))
            : slugify(file.name.replace(/\.[^.]+$/, ''));
        const ext = (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const filename = `${Date.now()}-${base}.${ext}`;

        const bytes = await file.arrayBuffer();
        await env.MY_BUCKET.put(filename, bytes, {
          httpMetadata: { contentType: file.type },
        });

        const publicBase = (env.R2_PUBLIC_URL ?? '').replace(/\/+$/, '');
        return json({ ok: true, filename, publicUrl: `${publicBase}/${filename}` });
      } catch (err) {
        console.error('[/api/upload] error:', err);
        return json({ error: err instanceof Error ? err.message : 'Upload failed.' }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
