import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle, CheckCircle2, Loader2, Truck, Store, Wallet, Smartphone, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStoreSettings } from '@/context/SettingsContext';
import CopyButton from '@/components/common/CopyButton';
import { supabase } from '@/lib/supabase';
import { formatKES } from '@/lib/format';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { resolveImageUrl } from '@/lib/images';
import { WhatsAppFloat } from '@/components/common/Sections';

const LOCATIONS = [
  'Nairobi CBD', 'Westlands', 'Kilimani', 'Kileleshwa', 'Lavington', 'Karen',
  'Ruiru', 'Thika', 'Mombasa', 'Kisumu', 'Nakuru', 'Other',
];

/** Accepts 07xx / 01xx (10 digits) or +2547xx / +2541xx. */
function isValidPhone(phone: string): boolean {
  const p = phone.replace(/[\s-]/g, '');
  return /^(?:0(7|1)\d{8}|\+254(7|1)\d{8})$/.test(p);
}

function isValidMpesaCode(code: string): boolean {
  return /^[A-Z0-9]{8,12}$/i.test(code.trim());
}

interface OrderLine {
  product_id?: string;
  name: string;
  price: number;
  qty: number;
  slug?: string;
  image_url?: string | null;
}

export default function Checkout() {
  const { items, total, clear } = useCart();
  const { whatsapp_number, mpesa_paybill, mpesa_account } = useStoreSettings();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    location: '',
    address: '',
    deliveryOption: 'delivery' as 'pickup' | 'delivery',
    paymentMethod: 'on_delivery' as 'on_delivery' | 'mpesa',
    mpesaCode: '',
    mpesaAmount: '',
    notes: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [waUrl, setWaUrl] = useState('');

  const orderItems: OrderLine[] = items.map((i) => ({
    name: i.product.name,
    price: i.product.price,
    qty: i.qty,
    slug: i.product.slug,
    image_url: i.product.image_url,
  }));

  const deliveryFee = form.deliveryOption === 'pickup' ? 0 : 0; // fee confirmed on WhatsApp per location
  const grandTotal = total + deliveryFee;

  const openWhatsApp = useMemo(() => {
    return (message: string) => window.open(buildWhatsAppUrl(message, whatsapp_number), '_blank');
  }, [whatsapp_number]);

  if (items.length === 0 && !done) {
    return (
      <div className="container-app py-24 text-center">
        <h1 className="text-2xl font-bold text-wood-900">Your cart is empty</h1>
        <p className="mt-2 text-wood-900/60">Add some furniture before checking out.</p>
        <Link to="/shop" className="btn-gold mt-6">Browse Furniture</Link>
      </div>
    );
  }

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Please enter your full name.';
    if (!form.phone.trim()) e.phone = 'Please enter your phone number.';
    else if (!isValidPhone(form.phone.trim())) e.phone = 'Enter a valid Kenyan number, e.g. 0712 345 678 or +254712345678.';
    if (!form.location) e.location = 'Please choose your delivery location.';
    if (form.location === 'Other' && !form.address.trim()) e.address = 'Please tell us where to deliver (estate / building / house no.).';
    if (form.deliveryOption === 'delivery' && !form.address.trim()) e.address = 'Please enter the exact estate / building / house no.';
    if (form.paymentMethod === 'mpesa') {
      if (!form.mpesaCode.trim()) e.mpesaCode = 'Please enter the M-Pesa confirmation code.';
      else if (!isValidMpesaCode(form.mpesaCode)) e.mpesaCode = 'That does not look like an M-Pesa code, e.g. QK123ABC.';
      if (!form.mpesaAmount.trim()) e.mpesaAmount = 'Please enter the amount you paid.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildMessage = (): string => {
    const lines: string[] = ['NEW ORDER', ''];
    lines.push(`Customer Name: ${form.name.trim()}`);
    lines.push(`Phone: ${form.phone.trim()}`);
    lines.push(`Delivery Location: ${form.location}${form.address.trim() ? ` — ${form.address.trim()}` : ''}`);
    lines.push(`Delivery Option: ${form.deliveryOption === 'pickup' ? 'Pickup (Free)' : 'Delivery'}`);
    lines.push(
      `Payment: ${form.paymentMethod === 'mpesa' ? `M-Pesa (Code: ${form.mpesaCode.trim().toUpperCase()})` : 'Pay on Delivery'}`,
    );
    lines.push('', 'Products:');
    orderItems.forEach((it) => {
      lines.push(`- ${it.name} — KSh ${(it.price * it.qty).toLocaleString()} × ${it.qty}`);
      const pageUrl = `${window.location.origin}/product/${it.slug ?? ''}`;
      lines.push(`  Product page: ${it.slug ? pageUrl : '(link unavailable)'}`);
      if (it.image_url) lines.push(`  Photo: ${resolveImageUrl(it.image_url)}`);
    });
    lines.push('', `Total: KSh ${grandTotal.toLocaleString()}`);
    if (form.notes.trim()) lines.push('', `Note: ${form.notes.trim()}`);
    return lines.join('\n');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);

    const combinedLocation = `${form.location}${form.address.trim() ? ` — ${form.address.trim()}` : ''}`;
    const payload = {
      customer_name: form.name.trim(),
      phone: form.phone.trim(),
      location: combinedLocation,
      delivery_location: form.location,
      delivery_address: form.address.trim() || null,
      delivery_option: form.deliveryOption,
      delivery_fee: deliveryFee,
      payment_method: form.paymentMethod,
      mpesa_code: form.paymentMethod === 'mpesa' ? form.mpesaCode.trim().toUpperCase() : null,
      mpesa_amount: form.paymentMethod === 'mpesa' ? parseFloat(form.mpesaAmount) || null : null,
      notes: form.notes.trim() || null,
      items: orderItems.map(({ product_id, name, price, qty }) => ({
        product_id,
        name,
        price,
        qty,
      })),
      total: grandTotal,
      status: 'pending',
    };

    const { error } = await supabase.from('orders').insert(payload);
    if (error) {
      console.error('[checkout] order insert failed:', error.message, error.details, error.hint);
      setErrors({
        form: `We could not save your order (${error.message}). You can still order via WhatsApp.`,
      });
      setSubmitting(false);
      return;
    }

    const url = buildWhatsAppUrl(buildMessage(), whatsapp_number);
    setWaUrl(url);
    window.open(url, '_blank');
    clear();
    setSubmitting(false);
    setDone(true);
  };

  if (done) {
    return (
      <div className="container-app flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
        <CheckCircle2 size={56} className="text-success" />
        <h1 className="mt-4 font-display text-3xl font-bold text-wood-900">Order Received!</h1>
        <p className="mt-3 max-w-md text-wood-900/70">
          Thank you, {form.name.trim().split(' ')[0] || 'friend'} — your order has been saved.
          Tap <strong>Send</strong> in the WhatsApp window to complete it.
        </p>
        {waUrl && (
          <a href={waUrl} target="_blank" rel="noreferrer" className="btn-whatsapp mt-6 px-7 py-3">
            <MessageCircle size={17} />
            Open WhatsApp Again
          </a>
        )}
        <Link to="/shop" className="btn-outline mt-3">Continue Shopping</Link>
      </div>
    );
  }

  const err = (k: string) =>
    errors[k] ? <p className="mt-1 text-xs font-medium text-error">{errors[k]}</p> : null;

  return (
    <div className="container-app py-8 sm:py-10">
      <h1 className="font-display text-2xl font-bold text-wood-900 sm:text-3xl">Checkout</h1>
      <p className="mt-1 text-sm text-wood-900/60">
        Fill in your delivery details — your order is saved and WhatsApp opens with everything ready to send.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        <form onSubmit={submit} noValidate className="lg:col-span-3">
          <div className="rounded-xl bg-white p-6 shadow-card">
            <h2 className="mb-4 text-lg font-bold text-wood-900">Your Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-name" className="label">Full Name *</label>
                <input
                  id="co-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => set({ name: e.target.value })}
                  placeholder="Jane Wanjiru"
                />
                {err('name')}
              </div>
              <div>
                <label htmlFor="co-phone" className="label">Phone Number *</label>
                <input
                  id="co-phone"
                  className="input"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => set({ phone: e.target.value })}
                  placeholder="0712 345 678 or +254712345678"
                />
                {err('phone')}
              </div>
              <div>
                <label htmlFor="co-location" className="label">Delivery Location *</label>
                <select
                  id="co-location"
                  className="input"
                  value={form.location}
                  onChange={(e) => set({ location: e.target.value })}
                >
                  <option value="">Choose area…</option>
                  {LOCATIONS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
                {err('location')}
              </div>
              <div>
                <label htmlFor="co-address" className="label">
                  {form.location === 'Other' ? 'Exact Location *' : 'Estate / Building / House No. *'}
                </label>
                <input
                  id="co-address"
                  className="input"
                  value={form.address}
                  onChange={(e) => set({ address: e.target.value })}
                  placeholder="e.g. Kileleshwa, Kasarani Heights, Hse B12"
                />
                {err('address')}
              </div>
            </div>

            {/* Delivery option */}
            <h2 className="mb-3 mt-6 text-lg font-bold text-wood-900">Delivery Option</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => set({ deliveryOption: 'pickup' })}
                className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors ${
                  form.deliveryOption === 'pickup' ? 'border-gold-500 bg-gold-50' : 'border-wood-900/10 hover:border-wood-900/25'
                }`}
              >
                <Store size={20} className="mt-0.5 shrink-0 text-gold-600" />
                <span>
                  <span className="block text-sm font-bold text-wood-900">Pickup</span>
                  <span className="mt-0.5 block text-xs text-wood-900/60">Collect from our Nairobi showroom — Free</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => set({ deliveryOption: 'delivery' })}
                className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors ${
                  form.deliveryOption === 'delivery' ? 'border-gold-500 bg-gold-50' : 'border-wood-900/10 hover:border-wood-900/25'
                }`}
              >
                <Truck size={20} className="mt-0.5 shrink-0 text-gold-600" />
                <span>
                  <span className="block text-sm font-bold text-wood-900">Delivery</span>
                  <span className="mt-0.5 block text-xs text-wood-900/60">
                    Delivered to your door — delivery fee depends on your location and is confirmed on WhatsApp / call
                  </span>
                </span>
              </button>
            </div>

            {/* Payment method */}
            <h2 className="mb-3 mt-6 text-lg font-bold text-wood-900">Payment Method</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => set({ paymentMethod: 'on_delivery' })}
                className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors ${
                  form.paymentMethod === 'on_delivery' ? 'border-gold-500 bg-gold-50' : 'border-wood-900/10 hover:border-wood-900/25'
                }`}
              >
                <Wallet size={20} className="mt-0.5 shrink-0 text-gold-600" />
                <span>
                  <span className="block text-sm font-bold text-wood-900">Pay on Delivery</span>
                  <span className="mt-0.5 block text-xs text-wood-900/60">Cash when your furniture arrives</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => set({ paymentMethod: 'mpesa' })}
                className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors ${
                  form.paymentMethod === 'mpesa' ? 'border-gold-500 bg-gold-50' : 'border-wood-900/10 hover:border-wood-900/25'
                }`}
              >
                <Smartphone size={20} className="mt-0.5 shrink-0 text-gold-600" />
                <span>
                  <span className="block text-sm font-bold text-wood-900">Pay Now via M-Pesa</span>
                  <span className="mt-0.5 block text-xs text-wood-900/60">Pay via Paybill and enter the code below</span>
                </span>
              </button>
            </div>

            {form.paymentMethod === 'mpesa' && (
              <div className="mt-4 rounded-lg border border-gold-500/30 bg-gold-50 p-4">
                <h3 className="text-sm font-bold text-wood-900">Pay Now via M-PESA</h3>
                <p className="mt-1 text-xs text-wood-900/70">
                  Paybill <strong>{mpesa_paybill}</strong> · Account <strong>{mpesa_account}</strong>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <CopyButton text={mpesa_paybill} label="Copy Paybill" />
                  <CopyButton text={mpesa_account} label="Copy Account" />
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="co-mpesa-code" className="label">M-Pesa Code *</label>
                    <input
                      id="co-mpesa-code"
                      className="input"
                      value={form.mpesaCode}
                      onChange={(e) => set({ mpesaCode: e.target.value })}
                      placeholder="e.g. QK123ABC"
                    />
                    {err('mpesaCode')}
                  </div>
                  <div>
                    <label htmlFor="co-mpesa-amount" className="label">Amount Paid (KSh) *</label>
                    <input
                      id="co-mpesa-amount"
                      className="input"
                      type="number"
                      inputMode="numeric"
                      value={form.mpesaAmount}
                      onChange={(e) => set({ mpesaAmount: e.target.value })}
                      placeholder="e.g. 5000"
                    />
                    {err('mpesaAmount')}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="co-notes" className="label">Note (optional)</label>
              <textarea
                id="co-notes"
                className="input min-h-20"
                value={form.notes}
                onChange={(e) => set({ notes: e.target.value })}
                placeholder="Apartment gate, landmark, preferred day…"
              />
            </div>

            {errors.form && (
              <p className="mt-4 rounded-lg border border-error/30 bg-error/5 p-3 text-sm text-error">{errors.form}</p>
            )}

            <button type="submit" disabled={submitting} className="btn-whatsapp mt-5 w-full py-3">
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Placing order…
                </>
              ) : (
                <>
                  <MessageCircle size={17} />
                  Place Order & Continue on WhatsApp
                </>
              )}
            </button>
          </div>
        </form>

        {/* Summary */}
        <div className="lg:col-span-2">
          <div className="rounded-xl bg-white p-6 shadow-card">
            <h2 className="mb-4 text-lg font-bold text-wood-900">Order Summary</h2>
            <div className="divide-y divide-wood-900/10">
              {items.map(({ product, qty }) => (
                <div key={product.id} className="flex gap-3 py-3">
                  <img
                    src={resolveImageUrl(product.image_url)}
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                  <div className="flex-1">
                    <p className="line-clamp-1 text-sm font-semibold text-wood-900">{product.name}</p>
                    <p className="mt-0.5 text-xs text-wood-900/60">Qty {qty}</p>
                  </div>
                  <span className="text-sm font-bold text-wood-900">{formatKES(product.price * qty)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2 border-t border-wood-900/10 pt-4 text-sm">
              <div className="flex justify-between text-wood-900/70">
                <span>Subtotal</span>
                <span>{formatKES(total)}</span>
              </div>
              <div className="flex justify-between text-wood-900/70">
                <span>{form.deliveryOption === 'pickup' ? 'Pickup' : 'Delivery fee'}</span>
                <span className="font-medium text-success">
                  {form.deliveryOption === 'pickup' ? 'Free' : 'Quoted on WhatsApp'}
                </span>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold text-wood-900">
                <span>Total{form.paymentMethod === 'mpesa' ? ' (to pay now)' : ''}</span>
                <span>{formatKES(grandTotal)}</span>
              </div>
            </div>
            <p className="mt-4 text-xs text-wood-900/50">
              After you submit, WhatsApp opens with your full order ready to send to our team.
            </p>
          </div>
        </div>
      </div>

      <WhatsAppFloat />
    </div>
  );
}
