const SITE_URL = 'https://scottsfurniture.co.ke';

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(path: string) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', `${SITE_URL}${path}`);
}

/**
 * Injects or replaces a JSON-LD script tagged with data-seo="...".
 * Pass null to remove it (e.g. when leaving a product page).
 */
export function setJsonLd(id: string, data: unknown | null) {
  const tag = `script[data-seo="${id}"]`;
  let el = document.head.querySelector(tag);
  if (data == null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('script');
    el.setAttribute('type', 'application/ld+json');
    el.setAttribute('data-seo', id);
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export interface ProductSeo {
  name: string;
  description: string | null;
  slug: string;
  price: number;
  imageUrls: string[];
  inStock: boolean;
}

/** Product rich-snippet schema, injected on product detail pages. */
export function setProductJsonLd(p: ProductSeo) {
  setJsonLd('product', {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description ?? `${p.name} — quality furniture by Scott Furniture Enterprises, delivered across Kenya.`,
    image: p.imageUrls.length ? p.imageUrls : [`${SITE_URL}/logo.png`],
    brand: { '@type': 'Brand', name: 'Scott Furniture Enterprises' },
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/product/${p.slug}`,
      priceCurrency: 'KES',
      price: p.price,
      availability: p.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  });
  setCanonical(`/product/${p.slug}`);
  setMeta('property', 'og:title', p.name);
  setMeta('property', 'og:url', `${SITE_URL}/product/${p.slug}`);
  if (p.imageUrls[0]) setMeta('property', 'og:image', p.imageUrls[0]);
}

/** Removes per-product schema when navigating away. */
export function clearProductJsonLd() {
  setJsonLd('product', null);
}

export { SITE_URL };
