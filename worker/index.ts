/*
Cloudflare Worker for Scott Furniture:
- Serves the built site (static assets in dist/) with SPA fallback.
- POST /api/upload: receives multipart/form-data with a "file" field,
  verifies the caller's Supabase admin session, uploads the object to the
  R2 binding env.MY_BUCKET and returns { filename, publicUrl } where
  publicUrl = env.R2_PUBLIC_URL + '/' + filename.
- GET /api/debug: reports whether the binding and variable are present
  (booleans only, never values).

Configuration comes exclusively from wrangler.toml:
  [[r2_buckets]] binding = "MY_BUCKET"
  [vars] R2_PUBLIC_URL = "..."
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

// Exactly these admin emails may upload. Matched case-insensitively.
const ADMIN_EMAILS = [
  'director@scottfurniture.co.ke',
  'director.admin@scottfurniture.co.uk',
  'scottfurnitureke@gmail.com',
];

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

    if (url.pathname === '/api/debug') {
      return json(
        {
          has_MY_BUCKET: typeof env.MY_BUCKET === 'object' && typeof env.MY_BUCKET?.put === 'function',
          has_R2_PUBLIC_URL: !!env.R2_PUBLIC_URL,
          has_SUPABASE_URL: !!env.SUPABASE_URL,
          has_SUPABASE_ANON_KEY: !!env.SUPABASE_ANON_KEY,
        },
        200,
      );
    }

    if (url.pathname === '/api/upload') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204 });
      }
      if (request.method !== 'POST') {
        return json({ error: 'Use POST.' }, 405);
      }

      // Real, specific error if the binding is missing — never a silent hang.
      if (typeof env.MY_BUCKET !== 'object' || typeof env.MY_BUCKET?.put !== 'function') {
        console.error('[/api/upload] R2 binding MY_BUCKET is not present on this Worker.');
        return json(
          {
            error:
              'R2 binding MY_BUCKET is missing on this Worker. In Cloudflare, Settings > Bindings must define an R2 bucket binding named MY_BUCKET pointing at scottfurnitureke-final, then redeploy.',
          },
          500,
        );
      }
      if (!env.R2_PUBLIC_URL) {
        return json(
          {
            error:
              'Variable R2_PUBLIC_URL is missing. Add R2_PUBLIC_URL to [vars] in wrangler.toml (or as a plain-text Variable in the Cloudflare dashboard) and redeploy.',
          },
          500,
        );
      }

      const auth = request.headers.get('Authorization') ?? '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
      if (!token) {
        return json({ error: 'Admin sign-in required. Sign in at /admin and try again.' }, 401);
      }
      if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
        return json(
          {
            error:
              'Upload cannot verify your sign-in because SUPABASE_URL / SUPABASE_ANON_KEY are missing on the Worker. Add both as plain-text Variables in Cloudflare (Settings > Variables) and redeploy.',
          },
          500,
        );
      }
      const email = await verifyAdmin(token, env);
      if (!email) {
        return json({ error: 'Your session is invalid or expired. Sign in at /admin and try again.' }, 401);
      }
      if (!ADMIN_EMAILS.includes(email.toLowerCase())) {
        return json({ error: `${email} is not an admin. Only the allowlisted admin emails may upload.` }, 403);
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

        const publicBase = env.R2_PUBLIC_URL.replace(/\/+$/, '');
        const publicUrl = `${publicBase}/${filename}`;
        return json({ ok: true, filename, publicUrl });
      } catch (err) {
        console.error('[/api/upload] error:', err);
        return json({ error: err instanceof Error ? err.message : 'Upload failed.' }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
