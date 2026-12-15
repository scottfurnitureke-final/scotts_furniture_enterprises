import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, MessageCircle, ImageOff } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { resolveImageUrl } from '@/lib/images';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { formatKES } from '@/lib/format';
import type { Product } from '@/lib/types';

interface Props {
  product: Product;
  categoryName?: string;
}

export default function ProductCard({ product, categoryName }: Props) {
  const { add } = useCart();
  const [failed, setFailed] = useState(false);
  const src = resolveImageUrl(product.image_url);
  const discount =
    product.old_price && product.old_price > product.price
      ? Math.round(((product.old_price - product.price) / product.old_price) * 100)
      : null;

  const waMessage = buildWhatsAppUrl(
    `Hello Scotts Furniture! I'm interested in "${product.name}" (${formatKES(product.price)}). Is it available?`,
  );

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <Link to={`/product/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-cream-dark">
        {failed ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-wood-900/30">
            <ImageOff size={28} />
            <span className="text-xs">Image unavailable</span>
          </div>
        ) : (
          <img
            src={src}
            alt={product.name}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        {discount && (
          <span className="absolute left-3 top-3 rounded-full bg-error px-2.5 py-1 text-xs font-bold text-white shadow">
            -{discount}%
          </span>
        )}
        {product.stock <= 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-wood-900/85 px-2.5 py-1 text-xs font-semibold text-cream">
            Out of stock
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        {categoryName && (
          <span className="text-xs font-medium uppercase tracking-wide text-gold-600">
            {categoryName}
          </span>
        )}
        <Link to={`/product/${product.slug}`}>
          <h3 className="mt-1 line-clamp-2 text-sm font-bold text-wood-900 transition-colors hover:text-gold-600 sm:text-base">
            {product.name}
          </h3>
        </Link>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-bold text-wood-900">{formatKES(product.price)}</span>
          {product.old_price && product.old_price > product.price && (
            <span className="text-sm text-wood-900/40 line-through">
              {formatKES(product.old_price)}
            </span>
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <button
            onClick={() => add(product)}
            disabled={product.stock <= 0}
            className="btn-gold flex-1 !px-2 !py-2 text-xs"
          >
            <ShoppingCart size={15} />
            Add to Cart
          </button>
          <a
            href={waMessage}
            target="_blank"
            rel="noreferrer"
            aria-label={`Order ${product.name} on WhatsApp`}
            className="inline-flex items-center justify-center rounded-lg border border-whatsapp p-2.5 text-whatsapp-dark transition-colors hover:bg-whatsapp hover:text-white"
          >
            <MessageCircle size={16} />
          </a>
        </div>
      </div>
    </div>
  );
}
