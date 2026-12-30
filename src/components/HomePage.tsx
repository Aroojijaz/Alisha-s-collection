import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, MessageCircle, Minus, Pause, Play, Plus, Search } from 'lucide-react';
import {
  buildWhatsAppGeneralEnquiryUrl,
  formatWhatsAppNumber,
} from '../lib/whatsapp';
import {
  DEFAULT_HERO_VIDEO,
  POUCH_IMAGE,
  SOUL_IMAGE,
  SWAG_COMMERCIAL_VIDEO,
  SWAG_IMAGE,
  type CategoryRecord,
  type ProductRecord,
  type StoreSettings,
} from '../types/catalog';
import { ProductCard } from './ProductCard';
import type { ActiveRoute } from './StoreHeader';

interface HomePageProps {
  settings: StoreSettings;
  categories: CategoryRecord[];
  publishedProducts: ProductRecord[];
  bagQuantities?: Map<string, number>;
  onNavigate: (route: ActiveRoute) => void;
  onSelectProduct: (product: ProductRecord) => void;
  onAddToCart: (product: ProductRecord) => void;
  onUpdateQty?: (productId: string, delta: number) => void;
}

type SortOption = 'default' | 'name-asc' | 'price-asc' | 'price-desc';
type HeroFilm = 'soul' | 'swag';

const PAGE_SIZE = 24;

export function HomePage({
  settings,
  categories,
  publishedProducts,
  bagQuantities,
  onNavigate,
  onSelectProduct,
  onAddToCart,
  onUpdateQty,
}: HomePageProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoPaused, setVideoPaused] = useState(false);
  const [activeHeroFilm, setActiveHeroFilm] = useState<HeroFilm>('soul');
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);

  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const soulVideoUrl = settings.heroVideoUrl || DEFAULT_HERO_VIDEO;
  const currentHeroSrc = activeHeroFilm === 'soul' ? soulVideoUrl : SWAG_COMMERCIAL_VIDEO;
  const currentHeroPoster = activeHeroFilm === 'soul' ? (settings.heroPosterUrl || SOUL_IMAGE) : SWAG_IMAGE;

  useEffect(() => {
    if (prefersReducedMotion || videoFailed || videoPaused) return;
    const el = heroVideoRef.current;
    if (!el) return;
    el.load();
    el.play().catch(() => {});
  }, [activeHeroFilm, currentHeroSrc, prefersReducedMotion, videoFailed, videoPaused]);

  const handleHeroVideoEnded = () => {
    setActiveHeroFilm((prev) => (prev === 'soul' ? 'swag' : 'soul'));
  };

  const mainCategories = useMemo(
    () => categories.filter((c) => !c.isReviewBucket),
    [categories],
  );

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

  const orderedCategories = useMemo(() => {
    const populated = mainCategories.filter((c) => (countByCat.get(c.id) ?? 0) > 0);
    return populated.sort((a, b) => (countByCat.get(b.id) ?? 0) - (countByCat.get(a.id) ?? 0));
  }, [mainCategories, countByCat]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = publishedProducts.filter((p) => {
      if (selectedCatId !== 'all' && p.categoryId !== selectedCatId) return false;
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
  }, [publishedProducts, selectedCatId, searchTerm, sortBy, catNameById]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredProducts.length - visibleProducts.length);

  const soulProduct = useMemo(
    () => publishedProducts.find((p) => p.sku === 'AC-PERF-001'),
    [publishedProducts],
  );
  const swagProduct = useMemo(
    () => publishedProducts.find((p) => p.sku === 'AC-PERF-002'),
    [publishedProducts],
  );

  const showHeroVideo = !prefersReducedMotion && !videoFailed;

  const toggleHeroVideo = () => {
    const videoEl = heroVideoRef.current;
    if (!videoEl) return;
    if (videoEl.paused) {
      videoEl.play().catch(() => {});
      setVideoPaused(false);
    } else {
      videoEl.pause();
      setVideoPaused(true);
    }
  };

  const handleSelectCategory = (catId: string) => {
    setSelectedCatId(catId);
    setVisibleCount(PAGE_SIZE);
  };

  const scrollToCatalog = () => {
    document.getElementById('store-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const activeCategoryName =
    selectedCatId === 'all'
      ? 'All Products'
      : catNameById.get(selectedCatId) ?? 'Collection';

  return (
    <div className="bg-white">
      {/* 1. COMPACT SEQUENTIAL HERO FILM (Soul plays -> Swag plays -> loops) */}
      <section className="relative isolate w-full h-[270px] sm:h-[360px] lg:h-[420px] overflow-hidden bg-charcoal">
        <div className="absolute inset-0 z-0 overflow-hidden">
          {showHeroVideo ? (
            <video
              ref={heroVideoRef}
              key={activeHeroFilm}
              src={currentHeroSrc}
              poster={currentHeroPoster}
              autoPlay
              muted
              playsInline
              preload="auto"
              onEnded={handleHeroVideoEnded}
              onError={() => setVideoFailed(true)}
              className="w-full h-full object-cover hero-media-settle"
            />
          ) : (
            <img
              src={currentHeroPoster}
              alt="Alisha's Collection campaign"
              className="w-full h-full object-cover hero-media-settle"
              referrerPolicy="no-referrer"
            />
          )}
        </div>

        <div className="absolute inset-0 z-[1] bg-charcoal/40 pointer-events-none" aria-hidden="true" />

        <div className="relative z-[2] h-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 flex items-end pb-8 sm:pb-12 justify-between gap-6">
          <div className="max-w-xl">
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-white leading-[1.02]">
              Alisha&apos;s Collection
            </h1>
            <p className="mt-2.5 text-xs sm:text-sm text-white/90">
              {activeHeroFilm === 'soul'
                ? 'Now featuring Soul Eau de Parfum'
                : 'Now featuring Swag Parfums Essence'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-charcoal text-[11px] font-medium tracking-[0.12em] uppercase hover:bg-blush transition-colors cursor-pointer"
              >
                <span>Shop Products</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'soul-and-swag' })}
                className="inline-flex items-center gap-2 px-5 py-2.5 border border-white/80 text-white text-[11px] font-medium tracking-[0.12em] uppercase hover:bg-white hover:text-charcoal transition-colors cursor-pointer"
              >
                <span>Soul &amp; Swag</span>
              </button>
            </div>
          </div>

          {showHeroVideo && (
            <div className="hidden sm:flex items-center gap-5 shrink-0">
              <div className="flex items-center gap-3 text-[11px] tracking-[0.14em] uppercase">
                <button
                  type="button"
                  onClick={() => {
                    setActiveHeroFilm('soul');
                    setVideoPaused(false);
                  }}
                  className={`pb-0.5 border-b transition-colors cursor-pointer ${
                    activeHeroFilm === 'soul'
                      ? 'text-white border-white font-medium'
                      : 'text-white/60 border-transparent hover:text-white'
                  }`}
                >
                  Soul
                </button>
                <span className="text-white/40">/</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveHeroFilm('swag');
                    setVideoPaused(false);
                  }}
                  className={`pb-0.5 border-b transition-colors cursor-pointer ${
                    activeHeroFilm === 'swag'
                      ? 'text-white border-white font-medium'
                      : 'text-white/60 border-transparent hover:text-white'
                  }`}
                >
                  Swag
                </button>
              </div>
              <button
                type="button"
                onClick={toggleHeroVideo}
                className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.12em] uppercase text-white/90 hover:text-white cursor-pointer"
                aria-label={videoPaused ? 'Play hero video' : 'Pause hero video'}
              >
                {videoPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 2. PRODUCT-FIRST STORE CATALOG */}
      <section id="store-catalog" className="relative isolate bg-white pt-6 sm:pt-8 pb-16 sm:pb-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12">
          {/* Category Filter Tabs */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-4 border-b border-[#EAE2E5]"
            role="tablist"
            aria-label="Product categories"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCatId === 'all'}
              onClick={() => handleSelectCategory('all')}
              className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                selectedCatId === 'all'
                  ? 'bg-charcoal text-white border-charcoal'
                  : 'bg-white text-ink border-[#E2D6DA] hover:bg-blush hover:border-charcoal'
              }`}
            >
              All ({publishedProducts.length})
            </button>

            {orderedCategories.map((cat) => {
              const count = countByCat.get(cat.id) ?? 0;
              const active = selectedCatId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-charcoal text-white border-charcoal'
                      : 'bg-white text-ink border-[#E2D6DA] hover:bg-blush hover:border-charcoal'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          {/* Search + Sort + Result Count Bar */}
          <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-ink">
                {activeCategoryName}
              </h2>
              <span className="text-xs text-ink-muted tabular-nums">
                {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.6}
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  placeholder="Search products..."
                  className="w-full pl-9 pr-3 py-2 border border-[#DCD1D5] bg-white text-xs text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-charcoal"
                />
              </div>

              <label htmlFor="home-sort-select" className="sr-only">
                Sort products
              </label>
              <select
                id="home-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="py-2 px-3 border border-[#DCD1D5] bg-white text-xs text-ink focus:outline-none focus:border-charcoal"
              >
                <option value="default">Sort: Featured</option>
                <option value="name-asc">Name: A to Z</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Crisp Uniform Product Grid */}
          {visibleProducts.length > 0 ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={catNameById.get(product.categoryId) ?? 'Collection'}
                    whatsappNumber={settings.whatsappNumber}
                    quantityInBag={bagQuantities?.get(product.id) ?? 0}
                    onSelect={onSelectProduct}
                    onAddToCart={onAddToCart}
                    onUpdateQty={onUpdateQty}
                  />
                ))}
              </div>

              {/* Clean Load More / Show All controls */}
              <div className="mt-10 flex flex-col items-center gap-3">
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
            <div className="my-8 bg-blush px-6 py-16 text-center border border-[#E8DFE2]">
              <p className="font-serif text-2xl sm:text-3xl text-ink">
                No products match your search
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Clear the search filter or choose another category above.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCatId('all');
                }}
                className="mt-6 px-6 py-2.5 bg-charcoal text-white text-xs font-medium tracking-[0.1em] uppercase hover:bg-rose-deep transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 3. REDESIGNED EDITORIAL SIGNATURE FRAGRANCES (Soul & Swag) */}
      <section className="relative isolate bg-blush py-16 sm:py-24 border-t border-[#E6D6DC]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#DAC7CE]">
            <div>
              <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-rose-deep">
                Signature House Fragrances
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl font-normal text-ink mt-2 leading-none">
                Soul &amp; Swag
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'soul-and-swag' })}
              className="editorial-link inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-ink hover:text-rose-deep cursor-pointer self-start sm:self-auto"
            >
              <span>View Campaign Films</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            {/* SOUL — Editorial Tall Portrait Card */}
            <article className="group flex flex-col">
              <button
                type="button"
                onClick={() => soulProduct ? onSelectProduct(soulProduct) : onNavigate({ page: 'soul-and-swag' })}
                className="relative w-full aspect-[4/5] max-h-[540px] overflow-hidden bg-white cursor-pointer text-left"
                aria-label="View Soul Eau de Parfum"
              >
                <img
                  src={SOUL_IMAGE}
                  alt="Soul Eau de Parfum with woven drawstring pouch"
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  referrerPolicy="no-referrer"
                />
              </button>

              <div className="pt-6 pb-2 flex flex-col flex-1">
                <div className="flex items-baseline justify-between gap-4 border-b border-[#DAC7CE] pb-4">
                  <div>
                    <p className="text-[10px] tracking-[0.2em] uppercase text-rose-deep">For Her</p>
                    <h3 className="font-serif text-3xl sm:text-4xl font-normal text-ink mt-1">
                      Soul
                    </h3>
                  </div>
                  <p className="text-xs text-ink-muted tracking-[0.04em]">
                    Eau de Parfum
                  </p>
                </div>

                <p className="mt-4 text-sm text-ink-muted leading-relaxed max-w-md">
                  Soft, radiant elegance bottled in crystal glass and presented with our signature woven natural drawstring pouch.
                </p>

                <div className="mt-auto pt-6 flex flex-wrap items-center gap-4">
                  {soulProduct && (() => {
                    const soulQty = bagQuantities?.get(soulProduct.id) ?? 0;
                    return soulQty > 0 ? (
                      <div className="inline-flex items-center border border-charcoal bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty?.(soulProduct.id, -1)}
                          className="w-10 h-10 flex items-center justify-center bg-blush/60 text-charcoal hover:bg-charcoal hover:text-white transition-colors cursor-pointer"
                          aria-label="Remove one Soul from bag"
                        >
                          <Minus className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                        <span className="px-4 text-xs font-semibold text-ink tabular-nums">
                          {soulQty} in bag
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty?.(soulProduct.id, 1)}
                          className="w-10 h-10 flex items-center justify-center bg-charcoal text-white hover:bg-rose-deep transition-colors cursor-pointer"
                          aria-label="Add one more Soul to bag"
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAddToCart(soulProduct)}
                        className="px-6 py-3 bg-rose-deep text-white text-[11px] font-medium tracking-[0.14em] uppercase hover:bg-[#7D5365] transition-colors cursor-pointer"
                      >
                        Add to Bag
                      </button>
                    );
                  })()}
                  <a
                    href={buildWhatsAppGeneralEnquiryUrl('Soul Eau de Parfum (AC-PERF-001)', settings.whatsappNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.1em] uppercase text-ink underline underline-offset-4 decoration-rose hover:text-rose-deep transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.6} />
                    <span>Enquire</span>
                  </a>
                </div>
              </div>
            </article>

            {/* SWAG — Editorial Tall Portrait Card */}
            <article className="group flex flex-col">
              <button
                type="button"
                onClick={() => swagProduct ? onSelectProduct(swagProduct) : onNavigate({ page: 'soul-and-swag' })}
                className="relative w-full aspect-[4/5] max-h-[540px] overflow-hidden bg-charcoal cursor-pointer text-left"
                aria-label="View Swag Parfums Essence"
              >
                <img
                  src={SWAG_IMAGE}
                  alt="Swag Parfums Essence with woven drawstring pouch"
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  referrerPolicy="no-referrer"
                />
              </button>

              <div className="pt-6 pb-2 flex flex-col flex-1">
                <div className="flex items-baseline justify-between gap-4 border-b border-[#DAC7CE] pb-4">
                  <div>
                    <p className="text-[10px] tracking-[0.2em] uppercase text-rose-deep">Signature Essence</p>
                    <h3 className="font-serif text-3xl sm:text-4xl font-normal text-ink mt-1">
                      Swag
                    </h3>
                  </div>
                  <p className="text-xs text-ink-muted tracking-[0.04em]">
                    Parfums Essence
                  </p>
                </div>

                <p className="mt-4 text-sm text-ink-muted leading-relaxed max-w-md">
                  Deep amber warmth and lasting presence, finished with our signature woven natural drawstring pouch.
                </p>

                <div className="mt-auto pt-6 flex flex-wrap items-center gap-4">
                  {swagProduct && (() => {
                    const swagQty = bagQuantities?.get(swagProduct.id) ?? 0;
                    return swagQty > 0 ? (
                      <div className="inline-flex items-center border border-charcoal bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty?.(swagProduct.id, -1)}
                          className="w-10 h-10 flex items-center justify-center bg-blush/60 text-charcoal hover:bg-charcoal hover:text-white transition-colors cursor-pointer"
                          aria-label="Remove one Swag from bag"
                        >
                          <Minus className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                        <span className="px-4 text-xs font-semibold text-ink tabular-nums">
                          {swagQty} in bag
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty?.(swagProduct.id, 1)}
                          className="w-10 h-10 flex items-center justify-center bg-charcoal text-white hover:bg-rose-deep transition-colors cursor-pointer"
                          aria-label="Add one more Swag to bag"
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAddToCart(swagProduct)}
                        className="px-6 py-3 bg-rose-deep text-white text-[11px] font-medium tracking-[0.14em] uppercase hover:bg-[#7D5365] transition-colors cursor-pointer"
                      >
                        Add to Bag
                      </button>
                    );
                  })()}
                  <a
                    href={buildWhatsAppGeneralEnquiryUrl('Swag Parfums Essence (AC-PERF-002)', settings.whatsappNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.1em] uppercase text-ink underline underline-offset-4 decoration-rose hover:text-rose-deep transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.6} />
                    <span>Enquire</span>
                  </a>
                </div>
              </div>
            </article>
          </div>

          <div className="mt-12 pt-6 border-t border-[#DAC7CE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={POUCH_IMAGE}
                alt="Woven natural drawstring pouch"
                className="w-12 h-12 object-cover bg-white shrink-0"
                referrerPolicy="no-referrer"
              />
              <p className="text-xs sm:text-sm text-ink-muted">
                Every Soul &amp; Swag bottle arrives presented inside our woven natural drawstring pouch.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'soul-and-swag' })}
              className="text-xs font-medium tracking-[0.12em] uppercase text-ink underline underline-offset-4 decoration-rose hover:text-rose-deep cursor-pointer self-start sm:self-auto shrink-0"
            >
              Explore Full Story
            </button>
          </div>
        </div>
      </section>

      {/* 4. REFINED BOUTIQUE CONCIERGE CARD */}
      <section id="contact-section" className="relative isolate bg-white py-14 sm:py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="bg-[#FAF5F7] border border-[#E2CFD6] px-6 sm:px-12 py-12 sm:py-16 text-center">
            <p className="text-[11px] font-medium tracking-[0.24em] uppercase text-rose-deep">
              Private Client Service
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal text-ink mt-3 leading-tight">
              Personal Styling &amp; Direct Orders
            </h2>
            <p className="mt-4 text-sm sm:text-base text-ink-muted leading-relaxed max-w-xl mx-auto">
              Add your selected items to the bag and send them together in one WhatsApp message for pricing, sizes, and UAE delivery.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-7">
              <a
                href={buildWhatsAppGeneralEnquiryUrl(undefined, settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-charcoal text-white text-xs font-medium tracking-[0.14em] uppercase hover:bg-rose-deep transition-colors"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                <span>Start WhatsApp Consultation</span>
              </a>

              <a
                href={buildWhatsAppGeneralEnquiryUrl(undefined, settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-sm font-medium text-ink hover:text-rose-deep transition-colors tabular-nums tracking-wide"
              >
                {formatWhatsAppNumber(settings.whatsappNumber)}
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
