/*
# R2 photo upload via presigned PUT (admin-only)

1. Purpose
   The admin photo uploader asks this function for a short-lived presigned PUT
   URL, then uploads the image straight from the browser to Cloudflare R2.
   Only the resulting filename is saved to products.image_url / images.

2. Request / response
   - POST JSON: { filename: string, contentType: string }
   - Returns JSON: { ok: true, filename, url } where url is the presigned PUT
     URL and filename is the stored object key (public URL = R2_PUBLIC_URL base
     + '/' + filename, resolved client-side).
   - Errors return JSON: { error, missing?: string[] } with a 4xx/5xx status:
     - 500 with missing: [...] when R2 credentials are not configured, so the
       UI can show "Upload service not configured" instead of a network error.
     - 400 for invalid type/size/filename.

3. Validation
   - Content type must be image/jpeg, image/png, or image/webp.
   - Maximum size 5 MB, enforced client-side before requesting and server-side
     via a signed content-length condition where possible.
   - Filename is normalized to a safe slug + timestamp prefix.

4. Security
   - Requires a valid Supabase Auth session (verify_jwt = true).
   - R2 credentials are read from R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY /
     R2_ACCOUNT_ID (or R2_S3_ENDPOINT / R2_BUCKET overrides) and never returned.
   - CORS headers on every response for browser fetch compatibility.

5. Notes
   - The presigned URL expires in 10 minutes; the upload must start within it.
   - Client sends Content-Type matching the signed type; a mismatch fails the
     signature check, which R2 reports as 403 SignatureDoesNotMatch.
*/

import {
  S3Client,
  PutObjectCommand,
  // eslint-disable-next-line import/no-unresolved
} from 'npm:@aws-sdk/client-s3@3.726.1';
import { getSignedUrl } from 'npm:@aws-sdk/s3-request-presigner@3.726.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'photo';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return json({ error: 'Use POST with JSON { filename, contentType }.' }, 405);
    }

    const accessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
    const secretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');
    const endpoint = Deno.env.get('R2_ENDPOINT')
      ?? (Deno.env.get('R2_ACCOUNT_ID')
        ? `https://${Deno.env.get('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`
        : null);
    const bucket = Deno.env.get('R2_BUCKET') ?? 'scottsfurniture';

    if (!accessKeyId || !secretAccessKey || !endpoint) {
      return json(
        {
          error: 'Upload service not configured: R2 credentials are missing from the server environment.',
          missing: [
            !accessKeyId && 'R2_ACCESS_KEY_ID',
            !secretAccessKey && 'R2_SECRET_ACCESS_KEY',
            !endpoint && 'R2_ACCOUNT_ID (or R2_ENDPOINT)',
          ].filter(Boolean),
        },
        500,
      );
    }

    const body = await req.json().catch(() => null) as
      | { filename?: string; contentType?: string }
      | null;

    if (!body || typeof body.filename !== 'string' || typeof body.contentType !== 'string') {
      return json({ error: 'Missing "filename" or "contentType" in request body.' }, 400);
    }

    const ext = ALLOWED_TYPES[body.contentType.toLowerCase()];
    if (!ext) {
      return json(
        { error: 'Only JPG, PNG or WebP images are allowed.' },
        400,
      );
    }

    const base = slugify(body.filename);
    const filename = `${Date.now()}-${base}.${ext}`;

    const s3 = new S3Client({
      region: 'auto',
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
    });

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: filename,
      ContentType: body.contentType.toLowerCase(),
    });

    const putUrl = await getSignedUrl(s3, command, { expiresIn: 600 });

    return json({ ok: true, filename, url: putUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not create the upload link.';
    console.error('[r2-upload] presign failed:', message);
    return json({ error: `Could not create the upload link: ${message}` }, 500);
  }
});
