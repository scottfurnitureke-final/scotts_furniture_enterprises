import { Phone, MapPin } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatKES } from '@/lib/format';
import type { OrderRecord } from '@/lib/types';

const STATUSES = ['pending', 'paid', 'delivered'] as const;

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
      {orders.map((o) => (
        <div key={o.id} className="rounded-xl bg-white p-5 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-bold text-wood-900">{o.customer_name}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-wood-900/60">
                <Phone size={12} /> {o.phone}
                <MapPin size={12} className="ml-2" /> {o.location}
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
          <ul className="mt-3 border-t border-wood-900/5 pt-3 text-sm text-wood-900/75">
            {(o.items ?? []).map((it, i) => (
              <li key={i} className="flex justify-between py-1">
                <span>{it.name} × {it.qty}</span>
                <span>{formatKES(it.price * it.qty)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
