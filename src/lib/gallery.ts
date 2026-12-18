import type { Product } from './types';

/**
 * All gallery photos of a product, main photo first.
 * Product.image_url is Photo 1; product.images holds Photos 2-4.
 */
export function productGallery(product: Pick<Product, 'image_url' | 'images'>): string[] {
  const extra: string[] = Array.isArray(product.images) ? product.images : [];
  return [product.image_url, ...extra].filter(
    (v): v is string => !!v && v.length > 0,
  );
}

/** Photos ready for display (deduplicated), for a product with at least one photo. */
export function displayGallery(product: Pick<Product, 'image_url' | 'images'>): string[] {
  const g = productGallery(product);
  return g.length ? Array.from(new Set(g)) : [];
}
