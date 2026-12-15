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
