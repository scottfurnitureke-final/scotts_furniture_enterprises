import { Link } from 'react-router-dom';
import { X, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { resolveImageUrl } from '@/lib/images';
import { formatKES } from '@/lib/format';

export default function CartDrawer() {
  const { items, isOpen, closeCart, setQty, remove, total } = useCart();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-wood-950/50 backdrop-blur-sm"
          onClick={closeCart}
          aria-hidden
        />
      )}
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Shopping cart"
      >
        <div className="flex items-center justify-between border-b border-wood-900/10 bg-white px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-wood-900">
            <ShoppingBag size={20} className="text-gold-600" />
            Your Cart ({items.length})
          </h2>
          <button
            onClick={closeCart}
            aria-label="Close cart"
            className="rounded-full p-2 text-wood-900/60 hover:bg-cream-dark hover:text-wood-900"
          >
            <X size={20} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <ShoppingBag size={44} className="text-wood-900/20" />
            <p className="font-medium text-wood-900/60">Your cart is empty.</p>
            <Link to="/shop" onClick={closeCart} className="btn-gold mt-2">
              Browse Furniture
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 divide-y divide-wood-900/10 overflow-y-auto px-5">
              {items.map(({ product, qty }) => (
                <div key={product.id} className="flex gap-3 py-4">
                  <img
                    src={resolveImageUrl(product.image_url)}
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                    className="h-20 w-20 shrink-0 rounded-lg object-cover"
                  />
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${product.slug}`}
                        onClick={closeCart}
                        className="line-clamp-2 text-sm font-semibold text-wood-900 hover:text-gold-600"
                      >
                        {product.name}
                      </Link>
                      <button
                        onClick={() => remove(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="rounded p-1 text-wood-900/40 hover:bg-error/10 hover:text-error"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <span className="mt-0.5 text-sm font-bold text-gold-600">
                      {formatKES(product.price)}
                    </span>
                    <div className="mt-auto flex items-center gap-2 pt-2">
                      <button
                        onClick={() => setQty(product.id, qty - 1)}
                        aria-label="Decrease quantity"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-wood-900/15 bg-white hover:border-gold-500"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                      <button
                        onClick={() => setQty(product.id, qty + 1)}
                        aria-label="Increase quantity"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-wood-900/15 bg-white hover:border-gold-500"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-wood-900/10 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm text-wood-900/70">Subtotal</span>
                <span className="text-xl font-bold text-wood-900">{formatKES(total)}</span>
              </div>
              <Link to="/checkout" onClick={closeCart} className="btn-gold w-full">
                Buy Now — Checkout
              </Link>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
