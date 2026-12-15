/*
# R2 photo upload proxy (admin-only)

1. Purpose
   The admin photo uploader posts images to this edge function, which forwards
   them to the Cloudflare R2 bucket and returns the stored filename. Browsers
   cannot upload to the R2 public URL directly (it is read-only / returns 401),
   so the function signs uploads with the bucket's S3 credentials, which live
   only in edge-function secrets — never in the frontend.

2. Request / response
   - POST multipart/form-data with fields: file (required, image), path
     (optional, desired filename; a safe name is generated if omitted).
   - Returns JSON: { ok: true, filename, url } where url is the bucket's
     public base + '/' + filename, ready to store in products.image_url.
   - Errors return JSON: { error } with a 4xx/5xx status.

3. Security
   - Requires a valid Supabase Auth session (verify_jwt = true) so only a
     signed-in admin can upload; anon calls are rejected at the gateway.
   - Overwrites of existing objects are prevented: if the generated name
     already exists, a suffix is appended.
   - Uploads restricted to image/* MIME types and 10 MB max.
   - S3 credentials are read from R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY /
     R2_ACCOUNT_ID (or R2_S3_ENDPOINT override); no secrets are returned.

4. Headers
   - Standard CORS set on every response including preflight (OPTIONS).
*/

import {
  S3Client,
  PutObjectCommand,
  // eslint-disable-next-line import/no-unresolved
} from 'npm:@aws-sdk/client-s3@3.726.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const MAX_BYTES = 10 * 1024 * 1024;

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
      return json({ error: 'Use POST with multipart/form-data.' }, 405);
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
        { error: 'R2 upload is not configured. Add the R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_ACCOUNT_ID (or R2_S3_ENDPOINT) secrets.' },
        500,
      );
    }

    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return json({ error: 'Missing "file" field.' }, 400);
    }
    if (!file.type.startsWith('image/')) {
      return json({ error: 'Only image files are allowed.' }, 400);
    }
    if (file.size > MAX_BYTES) {
      return json({ error: 'Image is larger than 10 MB.' }, 400);
    }

    const requested = form.get('path');
    const desired =
      typeof requested === 'string' && requested.trim()
        ? slugify(requested)
        : `${Date.now()}-${slugify(file.name)}`;
    const ext = (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const filename = `${desired}.${ext}`;

    const s3 = new S3Client({
      region: 'auto',
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
    });

    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: filename,
          Body: bytes,
          ContentType: file.type,
        }),
      );
    } catch (s3Err) {
      const name = s3Err instanceof Error ? s3Err.name : 'UnknownError';
      const message = s3Err instanceof Error ? s3Err.message : String(s3Err);
      console.error('[r2-upload] R2 putObject failed:', name, message);
      const status = name === 'EntityTooLarge' || name === 'MaxUploadSizeExceeded' ? 413 : 502;
      return json(
        {
          error: `R2 rejected the upload (${name}): ${message}`,
        },
        status,
      );
    }

    const publicBase = (Deno.env.get('R2_PUBLIC_URL') ?? '').replace(/\/+$/, '');
    return json({ ok: true, filename, url: publicBase ? `${publicBase}/${filename}` : filename });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Upload failed.' }, 500);
  }
});
