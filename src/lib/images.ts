import { R2_PUBLIC_URL } from './config';

const FALLBACK_IMAGE =
  'https://images.pexels.com/photos/6758245/pexels-photo-6758245.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

/**
 * Resolves a stored image reference to a displayable URL.
 * - Full URLs (http/https) are used as-is.
 * - Bare filenames are prefixed with the R2 public base URL.
 */
export function resolveImageUrl(ref: string | null | undefined): string {
  if (!ref) return FALLBACK_IMAGE;
  if (ref.startsWith('http://') || ref.startsWith('https://')) return ref;
  const base = R2_PUBLIC_URL.replace(/\/+$/, '');
  if (!base) return FALLBACK_IMAGE;
  return `${base}/${ref}`;
}

export { FALLBACK_IMAGE };
