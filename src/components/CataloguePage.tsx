import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, MessageCircle, Search } from 'lucide-react';
import { buildWhatsAppGeneralEnquiryUrl } from '../lib/whatsapp';
import type { CategoryRecord, ProductRecord } from '../types/catalog';
import { ProductCard } from './ProductCard';
import type { ActiveRoute } from './StoreHeader';

interface CataloguePageProps {
  selectedCategorySlug?: string;
  categories: CategoryRecord[];
  publishedProducts: ProductRecord[];
  whatsappNumber?: string;
  bagQuantities?: Map<string, number>;
  loading?: boolean;
  onNavigate: (route: ActiveRoute) => void;
  onSelectProduct: (product: ProductRecord) => void;
  onAddToCart: (product: ProductRecord) => void;
  onUpdateQty?: (productId: string, delta: number) => void;
}

type SortOption = 'default' | 'sku-asc' | 'price-asc' | 'price-desc' | 'name-asc';
const PAGE_SIZE = 24;

export function CataloguePage({
  selectedCategorySlug,
  categories,
  publishedProducts,
  whatsappNumber,
  bagQuantities,
  loading,
  onNavigate,
  onSelectProduct,
  onAddToCart,
  onUpdateQty,
}: CataloguePageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'in_stock' | 'low_stock'>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedCategorySlug, searchTerm, sortBy, availabilityFilter]);

  const mainCategories = useMemo(
    () => categories.filter((c) => !c.isReviewBucket),
    [categories],
  );
  const activeCategory = selectedCategorySlug
    ? mainCategories.find((c) => c.slug === selectedCategorySlug)
    : undefined;

  const catNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );

  const countByCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of publishedProducts) {
      map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1);
    }
    return map;
  }, [publishedProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = publishedProducts.filter((p) => {
      if (activeCategory && p.categoryId !== activeCategory.id) return false;
      if (availabilityFilter !== 'all' && p.availability !== availabilityFilter) return false;
      if (q) {
        const catName = (catNameById.get(p.categoryId) ?? '').toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          catName.includes(q) ||
          (p.description ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'default') return list;

    return [...list].sort((a, b) => {
      if (sortBy === 'sku-asc') return a.sku.localeCompare(b.sku);
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      if (sortBy === 'price-asc') {
        const pa = a.priceAed && a.priceAed > 0 ? a.priceAed : Number.POSITIVE_INFINITY;
        const pb = b.priceAed && b.priceAed > 0 ? b.priceAed : Number.POSITIVE_INFINITY;
        return pa - pb;
      }
      if (sortBy === 'price-desc') {
        const pa = a.priceAed && a.priceAed > 0 ? a.priceAed : -1;
        const pb = b.priceAed && b.priceAed > 0 ? b.priceAed : -1;
        return pb - pa;
      }
      return 0;
    });
  }, [publishedProducts, activeCategory, availabilityFilter, searchTerm, sortBy, catNameById]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredProducts.length - visibleProducts.length);

  return (
    <div className="bg-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-10">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="inline-flex items-center gap-2 text-xs tracking-[0.08em] uppercase text-ink-muted hover:text-ink transition-colors mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Store</span>
        </button>

        {/* Compact Category Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#EAE2E5]">
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-rose mb-1.5">
              {activeCategory ? 'Department' : "Alisha's Collection"}
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-normal text-ink">
              {activeCategory ? activeCategory.name : 'All Products'}
            </h1>
            {activeCategory?.description && (
              <p className="mt-2 text-xs sm:text-sm text-ink-muted max-w-2xl">
                {activeCategory.description}
              </p>
            )}
          </div>
          <p className="text-xs text-ink-muted tabular-nums shrink-0">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="py-4 flex items-center gap-2 overflow-x-auto border-b border-[#EAE2E5]">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'catalogue' })}
            className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              !activeCategory
                ? 'bg-charcoal text-white border-charcoal'
                : 'bg-white text-ink border-[#E2D6DA] hover:bg-blush hover:border-charcoal'
            }`}
          >
            All ({publishedProducts.length})
          </button>
          {mainCategories.map((cat) => {
            const count = countByCat.get(cat.id) ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigate({ page: 'category', slug: cat.slug })}
                className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  activeCategory?.id === cat.id
                    ? 'bg-charcoal text-white border-charcoal'
                    : 'bg-white text-ink border-[#E2D6DA] hover:bg-blush hover:border-charcoal'
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Search, Filter & Sort Bar */}
        <div className="py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by product name or code..."
              className="w-full pl-9 pr-3 py-2 border border-[#DCD1D5] bg-white text-xs text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-charcoal"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="availability-filter" className="sr-only">
              Availability
            </label>
            <select
              id="availability-filter"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value as typeof availabilityFilter)}
              className="py-2 px-3 border border-[#DCD1D5] bg-white text-xs text-ink focus:outline-none focus:border-charcoal"
            >
              <option value="all">All availability</option>
              <option value="in_stock">In stock</option>
              <option value="low_stock">Limited stock</option>
            </select>

            <label htmlFor="sort-products" className="sr-only">
              Sort products
            </label>
            <select
              id="sort-products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="py-2 px-3 border border-[#DCD1D5] bg-white text-xs text-ink focus:outline-none focus:border-charcoal"
            >
              <option value="default">Sort: Default</option>
              <option value="sku-asc">SKU: Low to High</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 py-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="animate-pulse space-y-3">
                <div className="aspect-square bg-blush" />
                <div className="h-3 w-20 bg-blush" />
                <div className="h-4 w-32 bg-blush" />
              </div>
            ))}
          </div>
        ) : visibleProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 py-4">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={catNameById.get(product.categoryId) ?? 'Collection'}
                  whatsappNumber={whatsappNumber}
                  quantityInBag={bagQuantities?.get(product.id) ?? 0}
                  onSelect={onSelectProduct}
                  onAddToCart={onAddToCart}
                  onUpdateQty={onUpdateQty}
                />
              ))}
            </div>

            <div className="mt-8 pb-8 flex flex-col items-center gap-3">
              <p className="text-xs text-ink-muted tabular-nums">
                Showing {visibleProducts.length} of {filteredProducts.length} products
              </p>
              {remainingCount > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="px-7 py-3 bg-charcoal text-white text-xs font-medium tracking-[0.1em] uppercase hover:bg-rose-deep transition-colors cursor-pointer"
                  >
                    Load More ({Math.min(PAGE_SIZE, remainingCount)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredProducts.length)}
                    className="px-6 py-3 border border-[#D4C5CB] text-ink text-xs font-medium tracking-[0.1em] uppercase hover:bg-blush hover:border-charcoal transition-colors cursor-pointer"
                  >
                    Show All ({filteredProducts.length})
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="my-10 bg-blush border border-[#E8DFE2] px-6 py-16 text-center">
            <h2 className="font-serif text-3xl font-normal text-ink">
              {activeCategory
                ? `${activeCategory.name} — Coming Soon`
                : 'No matching products'}
            </h2>
            <p className="mt-2.5 text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
              {searchTerm
                ? 'Try clearing your search or exploring another category.'
                : 'We are adding new pieces to this department. Message us on WhatsApp for current availability.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="px-6 py-2.5 border border-charcoal bg-white text-xs font-medium tracking-[0.1em] uppercase text-charcoal hover:bg-blush transition-colors cursor-pointer"
                >
                  Clear Search
                </button>
              )}
              <a
                href={buildWhatsAppGeneralEnquiryUrl(
                  activeCategory ? `${activeCategory.name} availability` : 'catalogue availability',
                  whatsappNumber,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-charcoal text-white text-xs font-medium tracking-[0.1em] uppercase hover:bg-rose-deep transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Enquiry</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
