import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ResetPassword from '@/components/admin/ResetPassword';
import { CartProvider } from '@/context/CartContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { isConfigured, missingEnvVars } from '@/lib/config';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import CartDrawer from '@/components/cart/CartDrawer';
import Home from '@/pages/Home';
import Shop from '@/pages/Shop';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import Guides from '@/pages/Guides';

const ProductDetail = lazy(() => import('@/pages/ProductDetail'));
const GuideDetail = lazy(() => import('@/pages/GuideDetail'));
const Checkout = lazy(() => import('@/pages/Checkout'));
const Admin = lazy(() => import('@/pages/Admin'));

function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-gold-200 border-t-gold-500" />
    </div>
  );
}

function EnvError() {
  const missing = missingEnvVars();
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream p-6">
      <div className="max-w-md rounded-xl border border-error/30 bg-white p-8 shadow-card">
        <h1 className="mb-3 text-2xl font-bold text-wood-900">Configuration error</h1>
        <p className="mb-4 text-sm text-wood-900/70">
          The site cannot start because required environment variables are missing. Add them to
          your <code className="rounded bg-cream-dark px-1.5 py-0.5 text-xs">.env</code> file and
          restart the app.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-error">
          {missing.map((v) => (
            <li key={v} className="font-mono">
              {v}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function App() {
  if (!isConfigured()) {
    return <EnvError />;
  }

  return (
    <BrowserRouter>
      <SettingsProvider>
      <CartProvider>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/shop/:categorySlug" element={<Shop />} />
                <Route path="/product/:slug" element={<ProductDetail />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/guides" element={<Guides />} />
                <Route path="/guides/:slug" element={<GuideDetail />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route
                  path="*"
                  element={
                    <div className="container-app py-24 text-center">
                      <h1 className="text-3xl font-bold text-wood-900">Page not found</h1>
                      <p className="mt-3 text-wood-900/70">
                        The page you are looking for does not exist.
                      </p>
                    </div>
                  }
                />
              </Routes>
            </Suspense>
          </main>
          <Footer />
          <CartDrawer />
        </div>
      </CartProvider>
      </SettingsProvider>
    </BrowserRouter>
  );
}
