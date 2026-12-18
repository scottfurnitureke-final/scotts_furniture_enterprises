import { DEFAULT_WHATSAPP } from './config';

export function buildWhatsAppUrl(message: string, number: string = DEFAULT_WHATSAPP): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export interface WhatsAppOrderItem {
  name: string;
  price: number;
  qty: number;
}

export function buildOrderMessage(
  items: WhatsAppOrderItem[],
  total: number,
  customer?: { name: string; phone: string; location: string },
): string {
  const lines = [
    'Hello Scott Furniture! I would like to order:',
    '',
    ...items.map((i, n) => `${n + 1}. ${i.name} x${i.qty} — KSh ${(i.price * i.qty).toLocaleString()}`),
    '',
    `Total: KSh ${total.toLocaleString()}`,
  ];
  if (customer) {
    lines.push('', `Name: ${customer.name}`, `Phone: ${customer.phone}`, `Delivery to: ${customer.location}`);
  }
  return lines.join('\n');
}

const SITE_BASE = 'https://scottsfurniture.co.ke';
const PHOTO_BASE = `${SITE_BASE}/img`;

export function productPageUrl(slug: string): string {
  return `${SITE_BASE}/product/${slug}`;
}

export function productPhotoUrl(filename: string): string {
  if (/^https?:\/\//i.test(filename)) return filename;
  return `${PHOTO_BASE}/${filename.replace(/^\/+/, '')}`;
}

/**
 * Builds the pre-filled WhatsApp inquiry message for a single product:
 * name & price, the product page link, and a direct photo link.
 */
export function buildProductMessage(
  product: { name: string; price: number; slug: string; image_url?: string | null },
  opts?: { qty?: number; intro?: string },
): string {
  const qty = opts?.qty ?? 1;
  const lines = [
    opts?.intro ?? 'Hello Scott Furniture! I would like to order:',
    '',
    `${product.name}${qty > 1 ? ` x${qty}` : ''} — KSh ${(product.price * qty).toLocaleString()}`,
    '',
    `View product: ${productPageUrl(product.slug)}`,
  ];
  if (product.image_url) {
    lines.push(`Photo: ${productPhotoUrl(product.image_url)}`);
  }
  lines.push('', 'Please confirm availability and delivery.');
  return lines.join('\n');
}
