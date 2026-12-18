const MAX_WIDTH = 1600;
const MAX_HEIGHT = 1600;
const QUALITY = 0.82;
const TARGET_BYTES = 250 * 1024;

/**
 * Compresses an image in the browser before upload: downscales to fit within
 * 1600x1600 and encodes as WebP at 0.82 quality. If the first pass is still
 * above 250KB, retries at progressively lower quality. Falls back to the
 * original file if the browser cannot produce a usable WebP blob.
 */
export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;

  try {
    const bitmap = await createImageBitmap(file);

    const scale = Math.min(1, MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height);
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    let quality = QUALITY;
    let blob = await toBlob(canvas, quality);
    if (!blob || blob.type !== 'image/webp') return file;

    while (blob.size > TARGET_BYTES && quality > 0.4) {
      quality -= 0.1;
      blob = await toBlob(canvas, quality);
      if (!blob || blob.type !== 'image/webp') return file;
    }

    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    return new File([blob], replaceExt(file.name, ext), { type: blob.type });
  } catch {
    return file;
  }
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/webp', quality);
  });
}

function replaceExt(name: string, ext: string): string {
  const base = name.replace(/\.[^.]+$/, '');
  return `${base}.${ext}`;
}
