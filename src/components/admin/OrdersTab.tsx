import { MapPin, MessageCircle, CreditCard, Truck, Store, StickyNote } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatKES } from '@/lib/format';
import type { OrderRecord } from '@/lib/types';

const STATUSES = ['pending', 'paid', 'delivered'] as const;

/** Digits-only WhatsApp deep link to a customer's phone. */
function replyUrl(phone: string): string {
  let p = phone.replace(/[\s-]/g, '');
  if (p.startsWith('0')) p = `254${p.slice(1)}`;
  else if (p.startsWith('+')) p = p.slice(1);
  return `https://wa.me/${p}`;
}

interface ExtraFields {
  delivery_location?: string | null;
  delivery_address?: string | null;
  delivery_option?: string | null;
  delivery_fee?: number | null;
  payment_method?: string | null;
  mpesa_code?: string | null;
  mpesa_amount?: number | null;
  notes?: string | null;
}

export default function OrdersTab({ orders }: { orders: OrderRecord[] }) {
  const setStatus = async (o: OrderRecord, status: string) => {
    const { error } = await supabase.from('orders').update({ status }).eq('id', o.id);
    if (error) {
      window.alert(`Could not update: ${error.message}`);
      return;
    }
    window.location.reload();
  };

  if (orders.length === 0) {
    return (
      <div className="rounded-xl bg-white p-10 text-center shadow-card">
        <p className="text-sm text-wood-900/60">No orders yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((o) => {
        const isPickup = o.delivery_option === 'pickup';
        const isMpesa = o.payment_method === 'mpesa';
        return (
          <div key={o.id} className="rounded-xl bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-bold text-wood-900">{o.customer_name}</p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-wood-900/60">
                  <a href={replyUrl(o.phone)} target="_blank" rel="noreferrer" className="underline decoration-wood-900/30 hover:text-gold-600">
                    {o.phone}
                  </a>
                  <MapPin size={12} className="ml-2" /> {o.location}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-wood-900/60">
                  {isPickup ? <Store size={12} /> : <Truck size={12} />}
                  {isPickup ? 'Pickup (Free)' : `Delivery${o.delivery_fee ? ` — fee ${formatKES(o.delivery_fee)}` : ''}`}
                </p>
                <p className="mt-1 text-xs text-wood-900/40">
                  {new Date(o.created_at).toLocaleString('en-KE')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-wood-900">{formatKES(o.total)}</p>
                <div className="mt-1.5 flex gap-1">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatus(o, s)}
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                        o.status.toLowerCase() === s
                          ? 'bg-wood-900 text-cream'
                          : 'bg-cream-dark text-wood-900/60 hover:bg-gold-100'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Payment line */}
            <p className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-wood-900/5 pt-3 text-xs font-medium text-wood-900/75">
              <CreditCard size={13} className="text-gold-600" />
              {isMpesa ? (
                <>
                  M-Pesa{o.mpesa_code ? ` — Code: ${o.mpesa_code}` : ' — code not provided'}
                  {o.mpesa_amount ? ` · Amount: ${formatKES(o.mpesa_amount)}` : ''}
                </>
              ) : (
                'Pay on Delivery'
              )}
            </p>

            {o.notes && (
              <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-cream-dark/60 p-2.5 text-xs text-wood-900/70">
                <StickyNote size={13} className="mt-0.5 shrink-0 text-gold-600" />
                {o.notes}
              </p>
            )}

            <ul className="mt-3 text-sm text-wood-900/75">
              {(o.items ?? []).map((it, i) => (
                <li key={i} className="flex justify-between py-1">
                  <span>{it.name} × {it.qty}</span>
                  <span>{formatKES(it.price * it.qty)}</span>
                </li>
              ))}
            </ul>

            <a
              href={replyUrl(o.phone)}
              target="_blank"
              rel="noreferrer"
              className="btn-whatsapp mt-3 w-full !py-2 text-xs sm:w-auto"
            >
              <MessageCircle size={14} />
              Open WhatsApp to Reply
            </a>
          </div>
        );
      })}
    </div>
  );
}
