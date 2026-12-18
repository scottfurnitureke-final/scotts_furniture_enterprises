import { supabase } from './supabase';
import { compressImage } from './compress';

/**
 * Uploads an image to R2 through the site's same-origin /api/upload route
 * (the Worker verifies the admin session and forwards the file to the bucket
 * server-side, so the browser never talks to R2 directly).
 * Returns the stored public URL.
 */
export async function uploadToR2(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
  if (!ALLOWED.includes(file.type)) {
    throw new Error('Only JPG, PNG or WebP images are allowed.');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Image is larger than 20 MB. Please choose a smaller file.');
  }

  let toUpload = file;
  try {
    toUpload = await compressImage(file);
  } catch {
    // keep the original file if compression fails
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    throw new Error('Your admin session expired. Sign in again and retry the upload.');
  }

  return new Promise<string>((resolve, reject) => {
    const fd = new FormData();
    fd.append('file', toUpload);
    fd.append('path', file.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9.-]/g, ''));

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload');
    xhr.timeout = 120_000;
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.ontimeout = () =>
      reject(new Error('Upload timed out after 120 seconds. Try a smaller image or check your connection.'));
    xhr.onload = () => {
      let body: { filename?: string; publicUrl?: string; error?: string } | null = null;
      try {
        body = JSON.parse(xhr.responseText || '{}');
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.filename) {
        resolve(body.publicUrl ?? body.filename);
      } else if (xhr.status === 401 || xhr.status === 403) {
        reject(new Error(body?.error || 'Your admin session expired. Sign in again and retry the upload.'));
      } else {
        reject(new Error(body?.error || `Upload failed (${xhr.status}).`));
      }
    };
    xhr.onerror = () =>
      reject(
        new Error(
          'Upload failed — could not reach the upload service. If the site is not running on Cloudflare with the Worker route active, uploads will not work.',
        ),
      );
    xhr.send(fd);
  });
}
