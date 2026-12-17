/*
# R2 photo upload (admin-only, server-side PUT)

1. Purpose
   The admin photo uploader POSTs the image here as multipart/form-data.
   This function uploads it to Cloudflare R2 from the server side and returns
   the stored filename + public URL. The browser never talks to R2 directly,
   so no bucket CORS configuration is needed and no cross-origin request
   can fail with "Failed to fetch".

2. Request / response
   - POST multipart/form-data with fields:
       file: File (image) — required
       path: string — optional filename hint; a safe slug + timestamp is used
   - Success 200 JSON: { ok: true, filename, publicUrl }
     publicUrl = R2_PUBLIC_URL base + '/' + filename.
   - Errors return JSON { error, missing? } with a 4xx/5xx status:
       - 500 with missing: [...] when R2 credentials are not configured.
       - 400 for invalid type/size/missing file.
       - 502 with the real R2/S3 error name + message when R2 rejects the
         upload (e.g. NoSuchBucket, AccessDenied, SignatureDoesNotMatch).

3. Validation
   - Content type must be image/jpeg, image/png, or image/webp.
   - Maximum size 5 MB.

4. Security
   - Requires a valid Supabase Auth session (verify_jwt = true), so only a
     signed-in admin can upload.
   - R2 credentials are read from R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY /
     R2_ACCOUNT_ID / R2_BUCKET and are never returned to the client.
   - CORS headers on every response for browser fetch compatibility.

5. Notes
   - Bucket defaults to 'scottfurnitureke-final'; override with R2_BUCKET.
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
      return json({ error: 'Use POST with multipart/form-data containing a "file" field.' }, 405);
    }

    const accessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
    const secretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');
    const endpoint = Deno.env.get('R2_ENDPOINT')
      ?? (Deno.env.get('R2_ACCOUNT_ID')
        ? `https://${Deno.env.get('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`
        : null);
    const bucket = Deno.env.get('R2_BUCKET') ?? 'scottfurnitureke-final';
    const publicBase = (Deno.env.get('R2_PUBLIC_URL') ?? '').replace(/\/+$/, '');

    if (!accessKeyId || !secretAccessKey || !endpoint || !publicBase) {
      return json(
        {
          error: 'Upload service not configured: R2 settings are missing from the server environment.',
          missing: [
            !accessKeyId && 'R2_ACCESS_KEY_ID',
            !secretAccessKey && 'R2_SECRET_ACCESS_KEY',
            !endpoint && 'R2_ACCOUNT_ID (or R2_ENDPOINT)',
            !publicBase && 'R2_PUBLIC_URL',
          ].filter(Boolean),
        },
        500,
      );
    }

    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    if (!form || !(file instanceof File)) {
      return json({ error: 'Missing "file" in the upload. Please choose a photo and try again.' }, 400);
    }

    const ext = ALLOWED_TYPES[file.type.toLowerCase()];
    if (!ext) {
      return json({ error: 'Only JPG, PNG or WebP images are allowed.' }, 400);
    }
    if (file.size > MAX_BYTES) {
      return json({ error: 'Image is larger than 5 MB. Please choose a smaller file.' }, 400);
    }

    const hint = form.get('path');
    const base = slugify(
      (typeof hint === 'string' && hint.trim() ? hint : file.name) || 'photo',
    );
    const filename = `${Date.now()}-${base}.${ext}`;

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
          ContentType: file.type.toLowerCase(),
          ContentLength: bytes.byteLength,
        }),
      );
    } catch (err) {
      // Surface the REAL R2 error so the admin sees the cause, not a generic failure.
      const name = err instanceof Error ? err.name : 'UnknownError';
      const message = err instanceof Error ? err.message : 'R2 rejected the upload.';
      console.error('[r2-upload] R2 upload failed:', name, message);
      const friendly =
        name === 'NoSuchBucket'
          ? `The R2 bucket "${bucket}" does not exist. Check the bucket name and the R2_BUCKET setting.`
          : name === 'AccessDenied' || name === 'SignatureDoesNotMatch'
            ? 'R2 rejected the credentials (AccessDenied / SignatureDoesNotMatch). Check the R2 access key and secret.'
            : `R2 upload failed: ${name} — ${message}`;
      return json({ error: friendly, r2Error: name }, 502);
    }

    return json({ ok: true, filename, publicUrl: `${publicBase}/${filename}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload failed unexpectedly.';
    console.error('[r2-upload] unexpected failure:', message);
    return json({ error: `Upload failed: ${message}` }, 500);
  }
});
