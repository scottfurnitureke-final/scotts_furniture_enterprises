import { useEffect, useState } from 'react';
import { LayoutDashboard, Package, FolderTree, ClipboardList, MessageSquareQuote, Settings } from 'lucide-react';
import { useCategories, useProducts, useSubcategories } from '@/lib/queries';
import { supabase } from '@/lib/supabase';
import type { OrderRecord } from '@/lib/types';
import DashboardTab from '@/components/admin/DashboardTab';
import ProductsTab from '@/components/admin/ProductsTab';
import CategoriesTab from '@/components/admin/CategoriesTab';
import OrdersTab from '@/components/admin/OrdersTab';
import QuotesTab from '@/components/admin/QuotesTab';
import SettingsTab from '@/components/admin/SettingsTab';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'quotes', label: 'Bulk Quotes', icon: MessageSquareQuote },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function AdminDashboard({ onSignOut }: { onSignOut: () => void }) {
  const [tab, setTab] = useState<TabId>('dashboard');
  const { products } = useProducts({ sort: 'newest' });
  const { categories } = useCategories();
  const { subcategories } = useSubcategories();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!alive) return;
        setOrders((data ?? []) as unknown as OrderRecord[]);
        setOrdersLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="container-app py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-wood-900">Admin Dashboard</h1>
          <p className="text-sm text-wood-900/60">Manage your store.</p>
        </div>
        <button onClick={onSignOut} className="btn-outline">Sign Out</button>
      </div>

      <nav className="mt-5 flex gap-1 overflow-x-auto border-b border-wood-900/10 pb-px">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors ${
              tab === id
                ? 'border-gold-500 text-gold-600'
                : 'border-transparent text-wood-900/60 hover:text-wood-900'
            }`}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        {tab === 'dashboard' && (
          <DashboardTab orders={orders} products={products} ordersLoaded={ordersLoaded} />
        )}
        {tab === 'products' && (
          <ProductsTab
            products={products}
            categories={categories}
            subcategories={subcategories}
          />
        )}
        {tab === 'categories' && (
          <CategoriesTab categories={categories} subcategories={subcategories} />
        )}
        {tab === 'orders' && <OrdersTab orders={orders} />}
        {tab === 'quotes' && <QuotesTab />}
        {tab === 'settings' && <SettingsTab />}
      </div>
    </div>
  );
}
