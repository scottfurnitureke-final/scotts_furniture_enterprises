/*
Cloudflare Worker for Scott Furniture:
- Serves the built site (static assets in dist/) with SPA fallback.
- GET /api/debug: reports which R2-related env names the Worker can see
  (names only, never values) so configuration problems are diagnosable.
- POST /api/upload: receives multipart/form-data with a "file" field,
  verifies the caller's Supabase admin session, uploads the object to R2
  and returns { filename, publicUrl }.

R2 configuration is accepted in EITHER form:
  a) A native R2 binding named MY_BUCKET, R2_BUCKET or BUCKET, or
  b) S3-style env vars: R2_ACCESS_KEY_ID + R2_SECRET_ACCESS_KEY and
     R2_ACCOUNT_ID (or R2_S3_ENDPOINT), using the S3 REST API.
The browser only ever talks to this same-origin /api/upload route.
*/

interface R2LikeBinding {
  put: (key: string, value: ArrayBuffer, opts?: { httpMetadata?: { contentType?: string } }) => Promise<unknown>;
}

interface Env {
  // Possible R2 bindings (only one needs to exist)
  MY_BUCKET?: R2LikeBinding;
  R2_BUCKET?: R2LikeBinding | string;
  BUCKET?: R2LikeBinding | string;
  // Public base URL used when saving image links
  R2_PUBLIC_URL?: string;
  // S3-style credentials (fallback path)
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_ACCOUNT_ID?: string;
  R2_S3_ENDPOINT?: string;
  R2_BUCKET_NAME?: string;
  // Supabase session verification
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  ASSETS: { fetch: (request: Request) => Promise<Response> };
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

function getBinding(env: Env): R2LikeBinding | null {
  for (const key of ['MY_BUCKET', 'R2_BUCKET', 'BUCKET'] as const) {
    const v = env[key];
    if (v && typeof v === 'object' && typeof (v as R2LikeBinding).put === 'function') {
      return v as R2LikeBinding;
    }
  }
  return null;
}

function hasS3Creds(env: Env): boolean {
  return !!(env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && (env.R2_S3_ENDPOINT || env.R2_ACCOUNT_ID));
}

function s3Endpoint(env: Env): string {
  if (env.R2_S3_ENDPOINT) return env.R2_S3_ENDPOINT.replace(/\/+$/, '');
  return `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
}

async function sha256Hex(data: ArrayBuffer | string): Promise<string> {
  const buf = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hmac(key: ArrayBuffer | Uint8Array, data: string): Promise<ArrayBuffer> {
  const cryptoKey = crypto.subtle.importKey(
    'raw',
    key instanceof Uint8Array ? key.buffer : key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return cryptoKey.then((k) => crypto.subtle.sign('HMAC', k, new TextEncoder().encode(data)));
}

// Minimal AWS SigV4 PUT for the R2 S3 API (fallback when no binding exists).
async function s3Put(env: Env, key: string, body: ArrayBuffer, contentType: string): Promise<void> {
  const bucket = env.R2_BUCKET_NAME ?? 'scottfurnitureke-final';
  const endpoint = s3Endpoint(env).replace(/^https:\/\//, '');
  const host = `${bucket}.${endpoint}`;
  const url = `https://${host}/${key}`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = await sha256Hex(body);

  const headers: Record<string, string> = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  const signedHeaders = Object.keys(headers).sort().join(';');
  const canonicalHeaders = Object.keys(headers)
    .sort()
    .map((h) => `${h}:${headers[h]}\n`)
    .join('');
  const canonicalRequest = ['PUT', `/${key}`, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const scope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, await sha256Hex(canonicalRequest)].join('\n');

  const kDate = new Uint8Array(await hmac(new TextEncoder().encode(`AWS4${env.R2_SECRET_ACCESS_KEY}`), dateStamp));
  const kRegion = new Uint8Array(await hmac(kDate, 'auto'));
  const kService = new Uint8Array(await hmac(kRegion, 's3'));
  const kSigning = new Uint8Array(await hmac(kService, 'aws4_request'));
  const signature = await sha256Hex(await hmac(kSigning, stringToSign));

  await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `AWS4-HMAC-SHA256 Credential=${env.R2_ACCESS_KEY_ID}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      'Content-Type': contentType,
    },
    body,
  });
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
      const envKeys = Object.keys(env as unknown as Record<string, unknown>).sort();
      return json(
        {
          has_MY_BUCKET: typeof env.MY_BUCKET === 'object' && typeof env.MY_BUCKET?.put === 'function',
          has_R2_BUCKET: typeof env.R2_BUCKET === 'object' && typeof (env.R2_BUCKET as R2LikeBinding | undefined)?.put === 'function',
          has_BUCKET: typeof env.BUCKET === 'object' && typeof (env.BUCKET as R2LikeBinding | undefined)?.put === 'function',
          has_R2_PUBLIC_URL: !!env.R2_PUBLIC_URL,
          has_S3_CREDS: hasS3Creds(env),
          has_SUPABASE_URL: !!env.SUPABASE_URL,
          has_SUPABASE_ANON_KEY: !!env.SUPABASE_ANON_KEY,
          envKeys,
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

      const binding = getBinding(env);
      if (!binding && !hasS3Creds(env)) {
        const envKeys = Object.keys(env as unknown as Record<string, unknown>).sort();
        return json(
          {
            error:
              'No R2 configuration found on the Worker. Add an R2 binding named MY_BUCKET (Settings > Bindings > R2 bucket), or S3 variables R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_ACCOUNT_ID. Keys the Worker can see: ' +
              envKeys.join(', '),
          },
          500,
        );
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
        if (binding) {
          await binding.put(filename, bytes, { httpMetadata: { contentType: file.type } });
        } else {
          await s3Put(env, filename, bytes, file.type);
        }

        const publicBase = (env.R2_PUBLIC_URL ?? '').replace(/\/+$/, '');
        return json({ ok: true, filename, publicUrl: publicBase ? `${publicBase}/${filename}` : filename });
      } catch (err) {
        console.error('[/api/upload] error:', err);
        return json({ error: err instanceof Error ? err.message : 'Upload failed.' }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
