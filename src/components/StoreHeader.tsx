import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { BRAND_LOGO_URL, formatAed, type CategoryRecord, type ProductRecord } from '../types/catalog';

export type ActiveRoute =
  | { page: 'home' }
  | { page: 'catalogue' }
  | { page: 'category'; slug: string }
  | { page: 'soul-and-swag' }
  | { page: 'product'; productId: string }
  | { page: 'admin' };

interface StoreHeaderProps {
  route: ActiveRoute;
  cartCount: number;
  categories: CategoryRecord[];
  publishedProducts: ProductRecord[];
  whatsappNumber?: string;
  onNavigate: (route: ActiveRoute) => void;
  onOpenCart: () => void;
}

export function StoreHeader({
  route,
  cartCount,
  categories,
  publishedProducts,
  onNavigate,
  onOpenCart,
}: StoreHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  const mainCategories = useMemo(
    () => categories.filter((c) => !c.isReviewBucket),
    [categories],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of publishedProducts) {
      counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [publishedProducts]);

  const catNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setCategoriesOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setCategoriesOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return publishedProducts
      .filter((p) => {
        const catName = (catNameById.get(p.categoryId) ?? '').toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          catName.includes(q) ||
          (p.description ?? '').toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [publishedProducts, catNameById, searchQuery]);

  const matchingCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return mainCategories.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 4);
  }, [mainCategories, searchQuery]);

  const closeAllPanels = () => {
    setMobileOpen(false);
    setSearchOpen(false);
    setCategoriesOpen(false);
  };

  const handleScrollToSection = (sectionId: string) => {
    closeAllPanels();
    if (route.page !== 'home') {
      onNavigate({ page: 'home' });
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 w-full bg-white border-b transition-colors duration-200 ${
        scrolled ? 'border-[#D4C5CB]' : 'border-[#EAE2E5]'
      }`}
    >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
          {/* Original Alisha's Collection logo */}
          <button
            type="button"
            onClick={() => {
              closeAllPanels();
              onNavigate({ page: 'home' });
            }}
            className="shrink-0 flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-charcoal"
            aria-label="Alisha's Collection home"
          >
            <img
              src={BRAND_LOGO_URL}
              alt="Alisha's Collection"
              className="h-9 sm:h-10 w-auto object-contain brand-logo-original"
              referrerPolicy="no-referrer"
            />
          </button>

          {/* Clean single-line store navigation */}
          <nav className="hidden lg:flex items-center gap-8" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => {
                closeAllPanels();
                onNavigate({ page: 'home' });
              }}
              data-active={route.page === 'home'}
              className={`editorial-link text-[13px] tracking-[0.03em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                route.page === 'home' ? 'text-ink font-medium' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Store
            </button>

            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setCategoriesOpen((prev) => !prev);
              }}
              data-active={route.page === 'category' || categoriesOpen}
              aria-expanded={categoriesOpen}
              className={`editorial-link inline-flex items-center gap-1 text-[13px] tracking-[0.03em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                route.page === 'category' || categoriesOpen
                  ? 'text-ink font-medium'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span>Categories</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  categoriesOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                closeAllPanels();
                onNavigate({ page: 'soul-and-swag' });
              }}
              data-active={route.page === 'soul-and-swag'}
              className={`editorial-link text-[13px] tracking-[0.03em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                route.page === 'soul-and-swag' ? 'text-ink font-medium' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Soul &amp; Swag
            </button>

            <button
              type="button"
              onClick={() => {
                closeAllPanels();
                onNavigate({ page: 'catalogue' });
              }}
              data-active={route.page === 'catalogue' || route.page === 'product'}
              className={`editorial-link text-[13px] tracking-[0.03em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                route.page === 'catalogue' || route.page === 'product'
                  ? 'text-ink font-medium'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              All Products
            </button>

            <button
              type="button"
              onClick={() => handleScrollToSection('contact-section')}
              className="editorial-link text-[13px] tracking-[0.03em] text-ink-muted hover:text-ink whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Contact
            </button>
          </nav>

          {/* Utility controls */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCategoriesOpen(false);
                setMobileOpen(false);
                setSearchOpen((prev) => !prev);
              }}
              className="inline-flex items-center justify-center w-9 h-9 text-ink hover:text-rose-deep transition-colors cursor-pointer"
              aria-label={searchOpen ? 'Close search' : 'Search products'}
            >
              {searchOpen ? (
                <X className="w-[18px] h-[18px]" strokeWidth={1.6} />
              ) : (
                <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                closeAllPanels();
                onOpenCart();
              }}
              className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#EAE2E5] hover:border-charcoal text-[13px] font-medium text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={`Open shopping bag with ${cartCount} items`}
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.6} />
              <span className="hidden sm:inline">Bag</span>
              <span className="tabular-nums text-ink-muted">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setCategoriesOpen(false);
                setMobileOpen((prev) => !prev);
              }}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 text-ink hover:text-rose-deep transition-colors cursor-pointer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileOpen ? (
                <X className="w-5 h-5" strokeWidth={1.6} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.6} />
              )}
            </button>
          </div>
        </div>

        {/* Desktop Categories Dropdown Panel */}
        {categoriesOpen && (
          <div className="hidden lg:block absolute left-0 right-0 top-full bg-white border-b border-[#D4C5CB] z-40">
            <div className="max-w-[1440px] mx-auto px-12 py-8">
              <div className="grid grid-cols-4 gap-x-8 gap-y-2.5">
                {mainCategories.map((cat) => {
                  const count = categoryCounts.get(cat.id) ?? 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        closeAllPanels();
                        onNavigate({ page: 'category', slug: cat.slug });
                      }}
                      className="text-left py-2 border-b border-[#F2ECEE] hover:border-charcoal text-sm text-ink-muted hover:text-ink transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="text-[11px] tabular-nums text-ink-muted shrink-0">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 flex items-center justify-between text-xs">
                <span className="text-ink-muted">
                  {publishedProducts.length} products across {mainCategories.length} categories
                </span>
                <button
                  type="button"
                  onClick={() => {
                    closeAllPanels();
                    onNavigate({ page: 'catalogue' });
                  }}
                  className="font-medium text-ink underline underline-offset-4 hover:text-rose-deep cursor-pointer"
                >
                  View All Products
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Full-width Search Panel */}
        {searchOpen && (
          <div className="absolute left-0 right-0 top-full bg-white border-b border-[#D4C5CB] z-40">
            <div className="max-w-3xl mx-auto px-5 sm:px-8 py-5">
              <div className="flex items-center gap-3 border-b border-charcoal pb-2">
                <Search className="w-4 h-4 text-ink-muted shrink-0" strokeWidth={1.6} />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchQuery.trim()) {
                      closeAllPanels();
                      onNavigate({ page: 'catalogue' });
                    }
                  }}
                  placeholder="Search watches, heels, handbags, or SKU (e.g. AC-TEMP-001)..."
                  className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {searchQuery.trim() && (
                <div className="pt-4 space-y-4">
                  {matchingCategories.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                      <span className="text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                        Categories:
                      </span>
                      {matchingCategories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            closeAllPanels();
                            setSearchQuery('');
                            onNavigate({ page: 'category', slug: cat.slug });
                          }}
                          className="text-xs font-medium text-ink underline underline-offset-4 decoration-rose hover:text-rose-deep cursor-pointer"
                        >
                          {cat.name} ({categoryCounts.get(cat.id) ?? 0})
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.length > 0 ? (
                    <div className="divide-y divide-[#EAE2E5]">
                      {searchResults.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            closeAllPanels();
                            setSearchQuery('');
                            onNavigate({ page: 'product', productId: p.id });
                          }}
                          className="w-full py-2.5 flex items-center gap-3 text-left hover:bg-blush/50 transition-colors cursor-pointer"
                        >
                          <img
                            src={p.images[0] || ''}
                            alt={p.name}
                            className="w-12 h-12 object-cover bg-blush shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-ink truncate">{p.name}</p>
                            <p className="font-mono text-[11px] text-ink-muted">
                              {p.sku} &middot; {catNameById.get(p.categoryId) ?? 'Collection'}
                            </p>
                          </div>
                          <span className="text-xs font-medium text-ink tabular-nums shrink-0">
                            {p.priceAed && p.priceAed > 0 ? formatAed(p.priceAed) : 'Enquiry'}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : matchingCategories.length === 0 ? (
                    <p className="text-xs text-ink-muted">
                      No products match &ldquo;{searchQuery}&rdquo;. Try another keyword or SKU.
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-[#EAE2E5] max-h-[calc(100vh-96px)] overflow-y-auto">
            <div className="px-5 py-5 space-y-5">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    closeAllPanels();
                    onNavigate({ page: 'home' });
                  }}
                  className="block w-full text-left py-2.5 text-sm font-medium text-ink border-b border-[#F2ECEE] cursor-pointer"
                >
                  Store Home
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeAllPanels();
                    onNavigate({ page: 'soul-and-swag' });
                  }}
                  className="block w-full text-left py-2.5 text-sm font-medium text-ink border-b border-[#F2ECEE] cursor-pointer"
                >
                  Soul &amp; Swag Perfumes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeAllPanels();
                    onNavigate({ page: 'catalogue' });
                  }}
                  className="block w-full text-left py-2.5 text-sm font-medium text-ink border-b border-[#F2ECEE] cursor-pointer"
                >
                  All Products ({publishedProducts.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleScrollToSection('contact-section')}
                  className="block w-full text-left py-2.5 text-sm font-medium text-ink border-b border-[#F2ECEE] cursor-pointer"
                >
                  Contact &amp; WhatsApp
                </button>
              </div>

              <div>
                <p className="text-[11px] tracking-[0.12em] uppercase text-ink-muted mb-2.5">
                  Shop by Category
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {mainCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        closeAllPanels();
                        onNavigate({ page: 'category', slug: cat.slug });
                      }}
                      className="text-left text-xs text-ink-muted hover:text-ink py-1.5 cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="tabular-nums text-[10px]">
                        {categoryCounts.get(cat.id) ?? 0}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#EAE2E5]">
                <button
                  type="button"
                  onClick={() => {
                    closeAllPanels();
                    onNavigate({ page: 'admin' });
                  }}
                  className="text-xs text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                >
                  Admin Console
                </button>
              </div>
            </div>
          </div>
        )}
      </header>
  );
}
