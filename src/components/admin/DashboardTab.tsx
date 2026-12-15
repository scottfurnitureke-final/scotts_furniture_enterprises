import { Package, ClipboardList, Banknote, TrendingUp } from 'lucide-react';
import { formatKES } from '@/lib/format';
import type { OrderRecord, Product } from '@/lib/types';

export default function DashboardTab({
  orders,
  products,
  ordersLoaded,
}: {
  orders: OrderRecord[];
  products: Product[];
  ordersLoaded: boolean;
}) {
  const totalSales = orders
    .filter((o) => o.status.toLowerCase() === 'paid' || o.status.toLowerCase() === 'delivered')
    .reduce((s, o) => s + Number(o.total), 0);
  const topProducts = Object.values(
    orders.reduce<Record<string, { name: string; qty: number }>>((acc, o) => {
      for (const item of o.items ?? []) {
        if (!acc[item.name]) acc[item.name] = { name: item.name, qty: 0 };
        acc[item.name].qty += item.qty;
      }
      return acc;
    }, {}),
  )
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-5 shadow-card">
          <Banknote size={20} className="text-gold-600" />
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-wood-900/50">
            Total Sales (paid + delivered)
          </p>
          <p className="mt-1 text-2xl font-bold text-wood-900">{formatKES(totalSales)}</p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-card">
          <ClipboardList size={20} className="text-gold-600" />
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-wood-900/50">
            Total Orders
          </p>
          <p className="mt-1 text-2xl font-bold text-wood-900">
            {ordersLoaded ? orders.length : '…'}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-card">
          <Package size={20} className="text-gold-600" />
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-wood-900/50">
            Products in Catalog
          </p>
          <p className="mt-1 text-2xl font-bold text-wood-900">{products.length}</p>
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-card">
        <h3 className="flex items-center gap-2 text-base font-bold text-wood-900">
          <TrendingUp size={17} className="text-gold-600" />
          Top Products (by ordered quantity)
        </h3>
        {topProducts.length === 0 ? (
          <p className="mt-3 text-sm text-wood-900/50">No order data yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-wood-900/5">
            {topProducts.map((p, i) => (
              <li key={p.name} className="flex items-center justify-between py-2.5 text-sm">
                <span className="font-medium text-wood-900">
                  {i + 1}. {p.name}
                </span>
                <span className="text-wood-900/60">{p.qty} ordered</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
