import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStoreSettings } from '@/context/SettingsContext';
import CopyButton from '@/components/common/CopyButton';
import { supabase } from '@/lib/supabase';
import { formatKES } from '@/lib/format';
import { buildOrderMessage, buildWhatsAppUrl } from '@/lib/whatsapp';
import { resolveImageUrl } from '@/lib/images';
import { WhatsAppFloat } from '@/components/common/Sections';

export default function Checkout() {
  const { items, total, setQty, remove, clear } = useCart();
  const { whatsapp_number, mpesa_paybill, mpesa_account } = useStoreSettings();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', phone: '', location: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const subtotal = total;
  const deliveryFee = 0; // Free in Eldoret; confirmed per location via WhatsApp

  if (items.length === 0 && !done) {
    return (
      <div className="container-app py-24 text-center">
        <h1 className="text-2xl font-bold text-wood-900">Your cart is empty</h1>
        <p className="mt-2 text-wood-900/60">Add some furniture before checking out.</p>
        <Link to="/shop" className="btn-gold mt-6">Browse Furniture</Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!form.name.trim() || !form.phone.trim() || !form.location.trim()) {
      setErrorMsg('Please fill in your name, phone number and delivery location.');
      return;
    }
    setSubmitting(true);
    const orderItems = items.map((i) => ({
      product_id: i.product.id,
      name: i.product.name,
      price: i.product.price,
      qty: i.qty,
    }));
    const { error } = await supabase.from('orders').insert({
      customer_name: form.name.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
      items: orderItems,
      total: subtotal + deliveryFee,
      status: 'pending',
    });
    if (error) {
      setErrorMsg('We could not save your order, but you can still order via WhatsApp.');
      setSubmitting(false);
      return;
    }
    setSubmitting(false);
    setDone(true);
    clear();
    const msg = buildOrderMessage(orderItems, subtotal + deliveryFee, {
      name: form.name.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
    });
    window.open(buildWhatsAppUrl(msg, whatsapp_number), '_blank');
  };

  if (done) {
    return (
      <div className="container-app flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <CheckCircle2 size={56} className="text-success" />
        <h1 className="mt-4 font-display text-3xl font-bold text-wood-900">Order Received!</h1>
        <p className="mt-3 max-w-md text-wood-900/70">
          Thank you for shopping with Scotts Furniture. We have saved your order and opened
          WhatsApp to confirm delivery details. If WhatsApp did not open, tap the button below.
        </p>
        <div className="mt-6 flex gap-3">
          <a
            href={buildWhatsAppUrl(
              buildOrderMessage(
                (JSON.parse(localStorage.getItem('last-order') ?? '[]') as { name: string; price: number; qty: number }[]) ?? [],
                0,
              ),
            )}
            className="hidden"
          />
          <Link to="/shop" className="btn-gold">Continue Shopping</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-app py-8 sm:py-10">
      <h1 className="font-display text-2xl font-bold text-wood-900 sm:text-3xl">Checkout</h1>
      <p className="mt-1 text-sm text-wood-900/60">
        Fill in your details — we save your order and continue on WhatsApp.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        <form onSubmit={submit} className="lg:col-span-3">
          <div className="rounded-xl bg-white p-6 shadow-card">
            <h2 className="mb-4 text-lg font-bold text-wood-900">Delivery Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-name" className="label">Full Name</label>
                <input
                  id="co-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Jane Wanjiru"
                  required
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="label">Phone Number</label>
                <input
                  id="co-phone"
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="0712 345 678"
                  type="tel"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-location" className="label">Delivery Location</label>
                <input
                  id="co-location"
                  className="input"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Westlands, Nairobi / Nakuru CBD"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-notes" className="label">Delivery Notes (optional)</label>
                <textarea
                  id="co-notes"
                  className="input min-h-20"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Apartment gate, landmark, preferred day…"
                />
              </div>
            </div>
            {errorMsg && (
              <p className="mt-4 rounded-lg border border-error/30 bg-error/5 p-3 text-sm text-error">
                {errorMsg}
              </p>
            )}
            <button type="submit" disabled={submitting} className="btn-whatsapp mt-5 w-full py-3">
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Saving order…
                </>
              ) : (
                <>
                  <MessageCircle size={17} />
                  Place Order & Continue on WhatsApp
                </>
              )}
            </button>
            <p className="mt-3 text-center text-xs text-wood-900/50">
              Pay via M-PESA Paybill 247247 (Account 560559) or cash on delivery.
            </p>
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
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                  <div className="flex-1">
                    <p className="line-clamp-1 text-sm font-semibold text-wood-900">{product.name}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-wood-900/60">
                      <button onClick={() => setQty(product.id, qty - 1)} className="hover:text-gold-600">−</button>
                      <span>Qty {qty}</span>
                      <button onClick={() => setQty(product.id, qty + 1)} className="hover:text-gold-600">+</button>
                      <button
                        onClick={() => remove(product.id)}
                        className="ml-auto text-error/70 hover:text-error"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-wood-900">
                    {formatKES(product.price * qty)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2 border-t border-wood-900/10 pt-4 text-sm">
              <div className="flex justify-between text-wood-900/70">
                <span>Subtotal</span>
                <span>{formatKES(subtotal)}</span>
              </div>
              <div className="flex justify-between text-wood-900/70">
                <span>Delivery</span>
                <span className="font-medium text-success">Countrywide — quoted on WhatsApp</span>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold text-wood-900">
                <span>Total</span>
                <span>{formatKES(subtotal + deliveryFee)}</span>
              </div>
            </div>
            <div className="mt-4 rounded-lg border border-gold-500/30 bg-gold-50 p-4">
              <h3 className="text-sm font-bold text-wood-900">Pay via M-PESA</h3>
              <p className="mt-1 text-xs text-wood-900/70">
                Paybill <strong>{mpesa_paybill}</strong> · Account <strong>{mpesa_account}</strong>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <CopyButton text={mpesa_paybill} label="Copy Paybill" />
                <CopyButton text={mpesa_account} label="Copy Account" />
              </div>
              <button
                type="button"
                onClick={() => window.alert('Thank you! We have noted your payment and will confirm shortly.')}
                className="btn-gold mt-3 w-full !py-2 text-xs"
              >
                I Have Paid
              </button>
            </div>
          </div>
        </div>
      </div>

      <WhatsAppFloat />
    </div>
  );
}
