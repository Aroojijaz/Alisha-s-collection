import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import { CataloguePage } from './components/CataloguePage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './components/HomePage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { SoulAndSwagPage } from './components/SoulAndSwagPage';
import { StoreFooter } from './components/StoreFooter';
import { StoreHeader, type ActiveRoute } from './components/StoreHeader';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLoginView } from './components/admin/AdminLoginView';
import {
  EXTRACTED_CATALOG_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_STORE_SETTINGS,
} from './data/seedCatalog';
import {
  checkIsAuthorizedAdmin,
  fetchCategories,
  fetchPublishedProducts,
  fetchStoreSettings,
} from './lib/catalogStore';
import { auth, googleProvider, testConnection } from './lib/firebase';
import { buildWhatsAppGeneralEnquiryUrl } from './lib/whatsapp';
import type {
  CartItem,
  CategoryRecord,
  ProductRecord,
  StoreSettings,
} from './types/catalog';

const CART_STORAGE_KEY = 'alisha_collection_bag_v1';

function parseRouteFromHash(): ActiveRoute {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash || hash === '/') return { page: 'home' };
  if (hash === '/admin') return { page: 'admin' };
  if (hash === '/catalogue') return { page: 'catalogue' };
  if (hash === '/soul-and-swag') return { page: 'soul-and-swag' };
  if (hash.startsWith('/category/')) {
    const slug = hash.slice('/category/'.length).split('?')[0];
    if (slug) return { page: 'category', slug };
  }
  if (hash.startsWith('/product/')) {
    const productId = hash.slice('/product/'.length).split('?')[0];
    if (productId) return { page: 'product', productId };
  }
  return { page: 'home' };
}

function hashForRoute(route: ActiveRoute): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'catalogue':
      return '#/catalogue';
    case 'soul-and-swag':
      return '#/soul-and-swag';
    case 'category':
      return `#/category/${route.slug}`;
    case 'product':
      return `#/product/${route.productId}`;
    case 'admin':
      return '#/admin';
  }
}

function loadCartFromStorage(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i): i is CartItem =>
        i &&
        typeof i.productId === 'string' &&
        typeof i.sku === 'string' &&
        typeof i.name === 'string' &&
        (i.priceAed === null || (typeof i.priceAed === 'number' && i.priceAed > 0)) &&
        typeof i.quantity === 'number' &&
        i.quantity > 0,
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>(() => parseRouteFromHash());
  const [categories, setCategories] = useState<CategoryRecord[]>(INITIAL_CATEGORIES);
  const [publishedProducts, setPublishedProducts] = useState<ProductRecord[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(INITIAL_STORE_SETTINGS);
  const [publicLoading, setPublicLoading] = useState(true);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => loadCartFromStorage());
  const [cartOpen, setCartOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authChecking, setAuthChecking] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshPublicData = useCallback(async () => {
    setPublicLoading(true);
    try {
      const [cats, prods, storeSettings] = await Promise.all([
        fetchCategories().catch(() => INITIAL_CATEGORIES),
        fetchPublishedProducts().catch(() => []),
        fetchStoreSettings().catch(() => INITIAL_STORE_SETTINGS),
      ]);
      setCategories(cats);
      setPublishedProducts(prods);
      setSettings(storeSettings);
    } finally {
      setPublicLoading(false);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    void refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      setAuthChecking(true);
      const allowed = await checkIsAuthorizedAdmin(
        nextUser.uid,
        nextUser.email,
        nextUser.emailVerified,
      );
      setIsAdmin(allowed);
      setAuthChecking(false);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash());
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  const displayProducts = useMemo(() => {
    const byId = new Map<string, ProductRecord>();
    const bySku = new Map<string, ProductRecord>();
    for (const p of publishedProducts) {
      byId.set(p.id, p);
      if (p.sku) bySku.set(p.sku.trim().toLowerCase(), p);
    }

    const matchedIds = new Set<string>();
    const merged: ProductRecord[] = [];

    for (const base of EXTRACTED_CATALOG_PRODUCTS) {
      const override =
        byId.get(base.id) ?? (base.sku ? bySku.get(base.sku.trim().toLowerCase()) : undefined);
      if (override) {
        matchedIds.add(override.id);
        if (override.status !== 'archived') {
          merged.push(override);
        }
      } else {
        merged.push(base);
      }
    }

    // Append any newly created published items from Firestore
    for (const p of publishedProducts) {
      if (!matchedIds.has(p.id) && p.status !== 'archived') {
        merged.push(p);
      }
    }

    return merged;
  }, [publishedProducts]);

  // Dynamic SEO title updates per route
  useEffect(() => {
    let title = "Alisha's Collection | Luxury Fashion, Accessories & Perfumes UAE";
    if (route.page === 'catalogue') {
      title = "Catalogue | Alisha's Collection UAE";
    } else if (route.page === 'soul-and-swag') {
      title = "Soul & Swag Fragrance Collection | Alisha's Collection UAE";
    } else if (route.page === 'category') {
      const cat = categories.find((c) => c.slug === route.slug);
      title = `${cat?.name ?? 'Category'} | Alisha's Collection UAE`;
    } else if (route.page === 'product') {
      const prod = displayProducts.find((p) => p.id === route.productId);
      title = `${prod?.name ?? 'Product'} | Alisha's Collection UAE`;
    } else if (route.page === 'admin') {
      title = "Admin Console | Alisha's Collection";
    }
    document.title = title;
  }, [route, categories, displayProducts]);

  const navigate = useCallback((next: ActiveRoute) => {
    setRoute(next);
    window.location.hash = hashForRoute(next);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  const handleAddToCart = useCallback(
    (product: ProductRecord, qty = 1, openDrawer = false) => {
      if (product.status === 'archived' || product.availability === 'out_of_stock') {
        return;
      }
      const safePrice =
        typeof product.priceAed === 'number' && product.priceAed > 0 ? product.priceAed : null;
      setCartItems((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        if (existing) {
          return prev.map((i) =>
            i.productId === product.id ? { ...i, quantity: i.quantity + qty } : i,
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            sku: product.sku,
            name: product.name,
            priceAed: safePrice,
            image: product.images[0] ?? '',
            quantity: qty,
            categoryId: product.categoryId,
          },
        ];
      });
      if (openDrawer) {
        setCartOpen(true);
      }
    },
    [],
  );

  const bagQuantities = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cartItems) {
      map.set(item.productId, item.quantity);
    }
    return map;
  }, [cartItems]);

  const handleUpdateQty = useCallback((productId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const handleRemoveItem = useCallback((productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleAdminEmailSignIn = async (email: string, password: string) => {
    setAuthError(null);
    setAuthChecking(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setAuthError(
          'Invalid email or password. Ensure Email/Password sign-in is enabled and this account is created in Firebase Console.',
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Email/Password sign-in is not enabled yet. Enable it under Firebase Console → Authentication → Sign-in method.',
        );
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Too many failed attempts. Please wait a moment and try again.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
      }
    } finally {
      setAuthChecking(false);
    }
  };

  const handleAdminGoogleSignIn = async () => {
    setAuthError(null);
    setAuthChecking(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      setAuthError(msg);
    } finally {
      setAuthChecking(false);
    }
  };

  const handleSendVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const handleAdminSignOut = async () => {
    await signOut(auth);
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Separate Admin Console surface
  if (route.page === 'admin') {
    return (
      <ErrorBoundary>
        {!authReady || authChecking ? (
          <div className="min-h-screen bg-cream flex items-center justify-center text-sm text-ink-muted">
            Checking authorization...
          </div>
        ) : user && isAdmin ? (
          <AdminDashboard
            userUid={user.uid}
            userEmail={user.email}
            categories={categories}
            settings={settings}
            onRefreshPublicData={refreshPublicData}
            onSignOut={handleAdminSignOut}
            onBackToStore={() => navigate({ page: 'home' })}
          />
        ) : (
          <AdminLoginView
            loading={authChecking}
            userEmail={user?.email ?? null}
            unauthorized={Boolean(user && !isAdmin)}
            emailUnverified={Boolean(user && !user.emailVerified)}
            errorMessage={authError}
            onEmailSignIn={handleAdminEmailSignIn}
            onGoogleSignIn={handleAdminGoogleSignIn}
            onSendVerification={handleSendVerification}
            onSignOut={handleAdminSignOut}
            onBackToStore={() => navigate({ page: 'home' })}
          />
        )}
      </ErrorBoundary>
    );
  }

  const activeProduct =
    route.page === 'product'
      ? displayProducts.find((p) => p.id === route.productId)
      : undefined;

  const relatedProducts = activeProduct
    ? displayProducts.filter(
        (p) => p.categoryId === activeProduct.categoryId && p.id !== activeProduct.id,
      )
    : [];

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-white text-ink">
        <StoreHeader
          route={route}
          cartCount={cartCount}
          categories={categories}
          publishedProducts={displayProducts}
          whatsappNumber={settings.whatsappNumber}
          onNavigate={navigate}
          onOpenCart={() => setCartOpen(true)}
        />

        <main className="flex-1">
          {route.page === 'home' && (
            <HomePage
              settings={settings}
              categories={categories}
              publishedProducts={displayProducts}
              bagQuantities={bagQuantities}
              onNavigate={navigate}
              onSelectProduct={(p) => navigate({ page: 'product', productId: p.id })}
              onAddToCart={(p) => handleAddToCart(p, 1, false)}
              onUpdateQty={handleUpdateQty}
            />
          )}

          {route.page === 'soul-and-swag' && (
            <SoulAndSwagPage
              settings={settings}
              publishedProducts={displayProducts}
              bagQuantities={bagQuantities}
              onNavigate={navigate}
              onAddToCart={(p) => handleAddToCart(p, 1, false)}
              onUpdateQty={handleUpdateQty}
            />
          )}

          {(route.page === 'catalogue' || route.page === 'category') && (
            <CataloguePage
              selectedCategorySlug={route.page === 'category' ? route.slug : undefined}
              categories={categories}
              publishedProducts={displayProducts}
              whatsappNumber={settings.whatsappNumber}
              bagQuantities={bagQuantities}
              loading={publicLoading && displayProducts.length === 0}
              onNavigate={navigate}
              onSelectProduct={(p) => navigate({ page: 'product', productId: p.id })}
              onAddToCart={(p) => handleAddToCart(p, 1, false)}
              onUpdateQty={handleUpdateQty}
            />
          )}

          {route.page === 'product' &&
            (activeProduct ? (
              <ProductDetailPage
                product={activeProduct}
                categories={categories}
                relatedProducts={relatedProducts}
                whatsappNumber={settings.whatsappNumber}
                bagQuantities={bagQuantities}
                onNavigate={navigate}
                onAddToCart={handleAddToCart}
                onUpdateQty={handleUpdateQty}
                onSelectProduct={(p) => navigate({ page: 'product', productId: p.id })}
              />
            ) : (
              <div className="max-w-xl mx-auto px-6 py-24 text-center">
                <h1 className="font-serif text-4xl text-ink">Product not available</h1>
                <p className="text-sm text-ink-muted mt-3">
                  This item may have been removed or is currently unavailable.
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'catalogue' })}
                  className="mt-7 px-6 py-3 bg-charcoal text-white text-xs font-medium tracking-[0.12em] uppercase hover:bg-rose-deep cursor-pointer"
                >
                  Return to Store
                </button>
              </div>
            ))}
        </main>

        <StoreFooter
          categories={categories}
          whatsappNumber={settings.whatsappNumber}
          onNavigate={navigate}
        />

        {/* Sticky WhatsApp quick-chat button + Bag trigger */}
        {!cartOpen && (
          <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
            {cartCount > 0 && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-charcoal text-white text-xs font-medium tracking-[0.06em] uppercase border border-charcoal hover:bg-rose-deep transition-colors cursor-pointer"
                aria-label={`Open bag with ${cartCount} items`}
              >
                <ShoppingBag className="w-4 h-4 shrink-0" strokeWidth={1.7} />
                <span className="tabular-nums">Bag ({cartCount}) &mdash; Order</span>
              </button>
            )}

            <a
              href={buildWhatsAppGeneralEnquiryUrl(undefined, settings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with Alisha's Collection on WhatsApp"
              title="Chat on WhatsApp"
              className="w-13 h-13 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-md hover:bg-[#1EBE5D] transition-colors"
            >
              <MessageCircle className="w-6 h-6" strokeWidth={1.9} />
            </a>
          </div>
        )}

        <CartDrawer
          open={cartOpen}
          items={cartItems}
          whatsappNumber={settings.whatsappNumber}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
        />
      </div>
    </ErrorBoundary>
  );
}
