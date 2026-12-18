import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, SearchX } from 'lucide-react';
import { useCategories, useSubcategories, useProducts, type SortOption } from '@/lib/queries';
import ProductCard from '@/components/product/ProductCard';
import { WhatsAppFloat } from '@/components/common/Sections';
import { formatKES } from '@/lib/format';

const SORTS: { value: SortOption; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
];

const PRICE_PRESETS = [
  { label: 'Under KSh 20,000', min: 0, max: 20000 },
  { label: 'KSh 20,000 – 50,000', min: 20000, max: 50000 },
  { label: 'KSh 50,000 – 80,000', min: 50000, max: 80000 },
  { label: 'Above KSh 80,000', min: 80000, max: Infinity },
];

export default function Shop() {
  const { categorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const searchQuery = searchParams.get('q') ?? '';

  const { categories } = useCategories();
  const { subcategories } = useSubcategories();

  const activeCategory = categories.find((c) => c.slug === categorySlug) ?? null;

  const [selectedSub, setSelectedSub] = useState<string | null>(null);
  const [sort, setSort] = useState<SortOption>('featured');
  const [pricePreset, setPricePreset] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const mainCategories = useMemo(() => categories.filter((c) => !c.parent_id), [categories]);

  const catSubs = useMemo(
    () => (activeCategory ? subcategories.filter((s) => s.category_id === activeCategory.id) : []),
    [activeCategory, subcategories],
  );
  const catSubIds = useMemo(() => new Set(catSubs.map((s) => s.id)), [catSubs]);

  useEffect(() => {
    setSelectedSub(null);
  }, [categorySlug]);

  const { products: allInCategory, loading, error } = useProducts({
    categoryId: activeCategory?.id ?? null,
    subcategoryId: null,
    search: searchQuery,
    sort,
  });

  // A main category shows products in it AND its subcategories. Products that
  // were filed under a subcategory store the subcategory's parent as their
  // category_id, but guard against strays whose category_id points elsewhere.
  const products = useMemo(
    () =>
      selectedSub
        ? allInCategory.filter((p) => p.subcategory_id === selectedSub)
        : allInCategory.filter((p) => !p.subcategory_id || catSubIds.has(p.subcategory_id)),
    [allInCategory, selectedSub, catSubIds],
  );

  const filtered = useMemo(() => {
    if (pricePreset === null) return products;
    const preset = PRICE_PRESETS[pricePreset];
    return products.filter((p) => p.price >= preset.min && p.price < preset.max);
  }, [products, pricePreset]);

  const heading = searchQuery
    ? `Search: “${searchQuery}”`
    : activeCategory
      ? activeCategory.name
      : 'All Furniture';

  const selectCategory = (slug: string | null) => {
    setSelectedSub(null);
    const query = searchQuery ? { q: searchQuery } : {};
    if (slug === null) navigate('/shop', { replace: false });
    else navigate(`/shop/${slug}`, { replace: false });
    void query;
  };

  return (
    <div className="container-app py-8 sm:py-10">
      <nav className="mb-4 text-xs text-wood-900/50">
        <Link to="/" className="hover:text-gold-600">Home</Link>
        <span className="mx-1.5">/</span>
        <span>{activeCategory ? activeCategory.name : 'Shop'}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-wood-900 sm:text-3xl">{heading}</h1>
          <p className="mt-1 text-sm text-wood-900/60">
            {loading ? 'Loading…' : `${filtered.length} product${filtered.length === 1 ? '' : 's'} found`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFiltersOpen((v) => !v)}
            className="btn-outline lg:hidden !py-2"
          >
            <SlidersHorizontal size={15} />
            Filters
          </button>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            aria-label="Sort products"
            className="input w-auto"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Horizontal subcategory pills under the heading */}
      {activeCategory && catSubs.length > 0 && (
        <div className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1.5">
          <button
            onClick={() => setSelectedSub(null)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              !selectedSub
                ? 'border-gold-500 bg-gold-500 text-wood-950'
                : 'border-wood-900/15 bg-white text-wood-900/70 hover:border-gold-500 hover:text-gold-600'
            }`}
          >
            All
          </button>
          {catSubs.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSub(selectedSub === s.id ? null : s.id)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                selectedSub === s.id
                  ? 'border-gold-500 bg-gold-500 text-wood-950'
                  : 'border-wood-900/15 bg-white text-wood-900/70 hover:border-gold-500 hover:text-gold-600'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Filters sidebar */}
        <aside className={`${filtersOpen ? 'block' : 'hidden'} lg:block lg:w-64 lg:shrink-0`}>
          <div className="space-y-6 rounded-xl bg-white p-5 shadow-card">
            <div>
              <h3 className="mb-2 text-sm font-bold text-wood-900">Category</h3>
              <ul className="space-y-1.5 text-sm">
                <li>
                  <button
                    onClick={() => selectCategory(null)}
                    className={`transition-colors ${!activeCategory ? 'font-bold text-gold-600' : 'text-wood-900/70 hover:text-gold-600'}`}
                  >
                    All Furniture
                  </button>
                </li>
                {mainCategories.map((c) => (
                  <li key={c.id}>
                    <Link
                      to={`/shop/${c.slug}`}
                      className={`block transition-colors ${activeCategory?.id === c.id ? 'font-bold text-gold-600' : 'text-wood-900/70 hover:text-gold-600'}`}
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {catSubs.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-bold text-wood-900">Subcategory</h3>
                <ul className="space-y-1.5 text-sm">
                  <li>
                    <button
                      onClick={() => setSelectedSub(null)}
                      className={!selectedSub ? 'font-bold text-gold-600' : 'text-wood-900/70 hover:text-gold-600'}
                    >
                      All {activeCategory?.name}
                    </button>
                  </li>
                  {catSubs.map((s) => (
                    <li key={s.id}>
                      <button
                        onClick={() => setSelectedSub(s.id)}
                        className={selectedSub === s.id ? 'font-bold text-gold-600' : 'text-wood-900/70 hover:text-gold-600'}
                      >
                        {s.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h3 className="mb-2 text-sm font-bold text-wood-900">Price Range</h3>
              <ul className="space-y-1.5 text-sm">
                <li>
                  <button
                    onClick={() => setPricePreset(null)}
                    className={pricePreset === null ? 'font-bold text-gold-600' : 'text-wood-900/70 hover:text-gold-600'}
                  >
                    Any price
                  </button>
                </li>
                {PRICE_PRESETS.map((p, i) => (
                  <li key={p.label}>
                    <button
                      onClick={() => setPricePreset(i)}
                      className={pricePreset === i ? 'font-bold text-gold-600' : 'text-wood-900/70 hover:text-gold-600'}
                    >
                      {p.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>

        {/* Product grid */}
        <div className="flex-1">
          {error ? (
            <div className="rounded-xl border border-error/30 bg-white p-10 text-center">
              <p className="font-semibold text-error">Could not load products</p>
              <p className="mt-1 text-sm text-wood-900/60">{error}</p>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse rounded-xl bg-white" style={{ height: 320 }} />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl bg-white p-12 text-center shadow-card">
              <SearchX size={40} className="mx-auto text-wood-900/20" />
              <p className="mt-3 font-semibold text-wood-900">No products found</p>
              <p className="mt-1 text-sm text-wood-900/60">
                Try a different search, category, or price range.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
              {filtered.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  categoryName={categories.find((c) => c.id === p.category_id)?.name}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <WhatsAppFloat />
    </div>
  );
}
