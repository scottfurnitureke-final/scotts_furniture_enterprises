import { useMemo, useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MessageCircle, ShoppingCart, Truck, ShieldCheck, ChevronRight } from 'lucide-react';
import { useProductBySlug, useProducts, useCategories, useSubcategories } from '@/lib/queries';
import { formatKES } from '@/lib/format';
import { buildWhatsAppUrl, buildProductMessage } from '@/lib/whatsapp';
import { useCart } from '@/context/CartContext';
import ProductCard from '@/components/product/ProductCard';
import ProductGallery from '@/components/product/ProductGallery';
import { displayGallery } from '@/lib/gallery';
import { setProductJsonLd, clearProductJsonLd } from '@/lib/seo';
import { resolveImageUrl } from '@/lib/images';
import { WhatsAppFloat } from '@/components/common/Sections';

export default function ProductDetail() {
  const { slug } = useParams();
  const { product, loading, error } = useProductBySlug(slug);
  const { categories } = useCategories();
  const { subcategories } = useSubcategories();
  const { add } = useCart();
  const [qty, setQty] = useState(1);

  const gallery = useMemo(() => (product ? displayGallery(product) : []), [product]);

  // Product structured data for search engines (rich snippets).
  useEffect(() => {
    if (product) {
      setProductJsonLd({
        name: product.name,
        description: product.description,
        slug: product.slug,
        price: Number(product.price),
        imageUrls: gallery.map((g) => resolveImageUrl(g)),
        inStock: product.stock > 0,
      });
    }
    return () => clearProductJsonLd();
  }, [product, gallery]);

  const category = categories.find((c) => c.id === product?.category_id);
  const subcategory = subcategories.find((s) => s.id === product?.subcategory_id);
  const { products: related } = useProducts({ categoryId: product?.category_id ?? null, limit: 4 });

  if (loading) {
    return (
      <div className="container-app py-16">
        <div className="animate-pulse rounded-xl bg-white" style={{ height: 400 }} />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container-app py-24 text-center">
        <h1 className="text-2xl font-bold text-wood-900">Product not found</h1>
        <p className="mt-2 text-wood-900/60">It may have been removed or the link is incorrect.</p>
        <Link to="/shop" className="btn-gold mt-6">Back to Shop</Link>
      </div>
    );
  }

  const discount =
    product.old_price && product.old_price > product.price
      ? Math.round(((product.old_price - product.price) / product.old_price) * 100)
      : null;

  const waOrder = buildWhatsAppUrl(buildProductMessage(product, { qty }));

  return (
    <div className="container-app py-8 sm:py-10">
      <nav className="mb-6 flex items-center gap-1.5 text-xs text-wood-900/50">
        <Link to="/" className="hover:text-gold-600">Home</Link>
        <ChevronRight size={12} />
        <Link to={category ? `/shop/${category.slug}` : '/shop'} className="hover:text-gold-600">
          {category?.name ?? 'Shop'}
        </Link>
        <ChevronRight size={12} />
        <span className="text-wood-900/70">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Gallery */}
        <div>
          <ProductGallery photos={gallery} alt={product.name} />
        </div>

        {/* Info */}
        <div className="flex flex-col">
          {subcategory && (
            <span className="text-xs font-semibold uppercase tracking-wider text-gold-600">
              {subcategory.name}
            </span>
          )}
          <h1 className="mt-1 font-display text-2xl font-bold text-wood-900 sm:text-3xl">
            {product.name}
          </h1>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-wood-900">{formatKES(product.price)}</span>
            {product.old_price && product.old_price > product.price && (
              <span className="text-lg text-wood-900/40 line-through">{formatKES(product.old_price)}</span>
            )}
            {discount && (
              <span className="rounded-full bg-error px-2.5 py-1 text-xs font-bold text-white">
                Save {discount}%
              </span>
            )}
          </div>
          <p className={`mt-2 text-sm font-medium ${product.stock > 0 ? 'text-success' : 'text-error'}`}>
            {product.stock > 0 ? `In stock — ${product.stock} available` : 'Out of stock'}
          </p>

          {product.description && (
            <p className="mt-5 leading-relaxed text-wood-900/75">{product.description}</p>
          )}

          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center rounded-lg border border-wood-900/15 bg-white">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-lg font-semibold text-wood-900/60 hover:text-wood-900"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-bold">{qty}</span>
              <button
                onClick={() => setQty((q) => q + 1)}
                className="px-3.5 py-2.5 text-lg font-semibold text-wood-900/60 hover:text-wood-900"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
            <button
              onClick={() => add(product, qty)}
              disabled={product.stock <= 0}
              className="btn-gold flex-1 py-3"
            >
              <ShoppingCart size={17} />
              Add to Cart
            </button>
          </div>
          <a
            href={waOrder}
            target="_blank"
            rel="noreferrer"
            className="btn-whatsapp mt-3 w-full py-3"
          >
            <MessageCircle size={17} />
            Order via WhatsApp
          </a>

          <div className="mt-8 grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2.5 rounded-lg bg-cream-dark p-3.5">
              <Truck size={18} className="shrink-0 text-gold-600" />
              <p className="text-xs font-medium text-wood-900/80">
                Free delivery in Eldoret · countrywide shipping available
              </p>
            </div>
            <div className="flex items-center gap-2.5 rounded-lg bg-cream-dark p-3.5">
              <ShieldCheck size={18} className="shrink-0 text-gold-600" />
              <p className="text-xs font-medium text-wood-900/80">
                Quality guarantee · cash on delivery
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related */}
      {related.filter((r) => r.id !== product.id).length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 font-display text-2xl font-bold text-wood-900">You May Also Like</h2>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {related.filter((r) => r.id !== product.id).slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} categoryName={category?.name} />
            ))}
          </div>
        </section>
      )}

      <WhatsAppFloat />
    </div>
  );
}
