import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import {
  createProductAdmin,
  deleteCategory,
  deleteProductAdmin,
  ensureOwnerAdminProfile,
  fetchAdminProfile,
  fetchAllProductsAdmin,
  fetchImportHistory,
  recordImportHistory,
  saveStoreSettings,
  seedExtractedCatalog,
  updateProductAdmin,
  upsertCategory,
} from '../../lib/catalogStore';
import type { SpreadsheetRowPreview } from '../../lib/spreadsheet';
import {
  BRAND_LOGO_URL,
  type AdminProfile,
  type CategoryRecord,
  type ImportHistoryRecord,
  type ProductRecord,
  type StoreSettings,
} from '../../types/catalog';
import { DETECTED_DUPLICATES, EXTRACTED_CATALOG_PRODUCTS } from '../../data/seedCatalog';
import { CategoryManagerPanel } from './CategoryManagerPanel';
import { ProductEditorModal } from './ProductEditorModal';
import { ProductReviewPanel } from './ProductReviewPanel';
import { SettingsPanel } from './SettingsPanel';
import { SpreadsheetManagerPanel } from './SpreadsheetManagerPanel';

type AdminTab = 'overview' | 'review' | 'products' | 'categories' | 'spreadsheets' | 'settings';

interface AdminDashboardProps {
  userUid: string;
  userEmail: string | null;
  categories: CategoryRecord[];
  settings: StoreSettings;
  onRefreshPublicData: () => Promise<void>;
  onSignOut: () => void;
  onBackToStore: () => void;
}

export function AdminDashboard({
  userUid,
  userEmail,
  categories,
  settings,
  onRefreshPublicData,
  onSignOut,
  onBackToStore,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [firestoreIds, setFirestoreIds] = useState<Set<string>>(() => new Set());
  const [importHistory, setImportHistory] = useState<ImportHistoryRecord[]>([]);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editorState, setEditorState] = useState<{ product: ProductRecord; isNew: boolean } | null>(
    null,
  );
  const [seedingProgress, setSeedingProgress] = useState<{ done: number; total: number } | null>(
    null,
  );

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      await ensureOwnerAdminProfile();
      const [dbProducts, history, profile] = await Promise.all([
        fetchAllProductsAdmin(),
        fetchImportHistory(),
        fetchAdminProfile(userUid),
      ]);

      // Merge live Firestore records over EXTRACTED_CATALOG_PRODUCTS so every
      // product listed on the website is visible and editable inside Admin.
      const dbById = new Map<string, ProductRecord>();
      const dbBySku = new Map<string, ProductRecord>();
      const dbIds = new Set<string>();
      for (const p of dbProducts) {
        dbById.set(p.id, p);
        dbIds.add(p.id);
        if (p.sku) dbBySku.set(p.sku.trim().toLowerCase(), p);
      }

      const matchedDbIds = new Set<string>();
      const merged: ProductRecord[] = [];
      for (const base of EXTRACTED_CATALOG_PRODUCTS) {
        const override =
          dbById.get(base.id) ?? (base.sku ? dbBySku.get(base.sku.trim().toLowerCase()) : undefined);
        if (override) {
          matchedDbIds.add(override.id);
          if (override.status !== 'archived') {
            merged.push(override);
          }
        } else {
          merged.push(base);
        }
      }
      for (const p of dbProducts) {
        if (!matchedDbIds.has(p.id) && p.status !== 'archived') {
          merged.push(p);
        }
      }

      setFirestoreIds(dbIds);
      setProducts(merged);
      setImportHistory(history);
      setAdminProfile(profile);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load admin records.');
    } finally {
      setLoading(false);
    }
  }, [userUid]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const stats = useMemo(() => {
    const published = products.filter((p) => p.status === 'published').length;
    const drafts = products.filter((p) => p.status === 'draft').length;
    const missingPrice = products.filter(
      (p) => typeof p.priceAed !== 'number' || p.priceAed <= 0,
    ).length;
    const uncategorized = products.filter((p) => p.categoryId === 'uncategorized').length;
    return {
      total: products.length,
      published,
      drafts,
      missingPrice,
      uncategorized,
    };
  }, [products]);

  const pendingSeedCount = useMemo(() => {
    const dbSkus = new Set(
      products.filter((p) => firestoreIds.has(p.id)).map((p) => p.sku.toUpperCase()),
    );
    return EXTRACTED_CATALOG_PRODUCTS.filter((p) => !dbSkus.has(p.sku.toUpperCase())).length;
  }, [products, firestoreIds]);

  const handleSeedCatalog = async () => {
    const existingSkus = new Set(
      products.filter((p) => firestoreIds.has(p.id)).map((p) => p.sku.toUpperCase()),
    );
    setSeedingProgress({ done: 0, total: pendingSeedCount || EXTRACTED_CATALOG_PRODUCTS.length });
    setLoadError(null);
    try {
      await seedExtractedCatalog(existingSkus, (done, total) => {
        setSeedingProgress({ done, total });
      });
      await Promise.all([loadAdminData(), onRefreshPublicData()]);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to import extracted photos.');
    } finally {
      setSeedingProgress(null);
    }
  };

  const persistProductRecord = async (record: ProductRecord, forceCreate = false) => {
    if (forceCreate || !firestoreIds.has(record.id)) {
      const created = await createProductAdmin(record);
      setFirestoreIds((prev) => {
        const next = new Set(prev);
        next.add(created.id);
        return next;
      });
      return created;
    }
    return updateProductAdmin(record);
  };

  const handleSaveProduct = async (product: ProductRecord) => {
    if (editorState?.isNew) {
      const created = await persistProductRecord(product, true);
      setProducts((prev) => [created, ...prev].sort((a, b) => a.sku.localeCompare(b.sku)));
    } else {
      const updated = await persistProductRecord(product);
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    }
    await onRefreshPublicData();
  };

  const handleQuickCategoryChange = async (product: ProductRecord, newCategoryId: string) => {
    const updated = await persistProductRecord({ ...product, categoryId: newCategoryId });
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    await onRefreshPublicData();
  };

  const handleApproveProduct = async (product: ProductRecord) => {
    const updated = await persistProductRecord({
      ...product,
      status: 'published',
      needsReview: false,
      availability:
        product.availability === 'pending_review' ? 'in_stock' : product.availability,
    });
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    await onRefreshPublicData();
  };

  const handleSaveDraft = async (product: ProductRecord) => {
    const updated = await persistProductRecord({
      ...product,
      status: 'draft',
      needsReview: true,
    });
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    await onRefreshPublicData();
  };

  const handleDeleteProduct = async (product: ProductRecord) => {
    const isBaseCatalogItem = EXTRACTED_CATALOG_PRODUCTS.some((p) => p.id === product.id);
    if (isBaseCatalogItem) {
      // Keep an archived override in Firestore so the item stays hidden on storefront and admin
      const archived = await persistProductRecord({ ...product, status: 'archived' });
      setFirestoreIds((prev) => {
        const next = new Set(prev);
        next.add(archived.id);
        return next;
      });
    } else if (firestoreIds.has(product.id)) {
      await deleteProductAdmin(product.id);
      setFirestoreIds((prev) => {
        const next = new Set(prev);
        next.delete(product.id);
        return next;
      });
    }
    setProducts((prev) => prev.filter((p) => p.id !== product.id));
    await onRefreshPublicData();
  };

  const handleSaveCategory = async (cat: CategoryRecord) => {
    await upsertCategory(cat);
    await onRefreshPublicData();
  };

  const handleDeleteCategory = async (categoryId: string) => {
    await deleteCategory(categoryId);
    await onRefreshPublicData();
  };

  const handleCommitSpreadsheet = async (rows: SpreadsheetRowPreview[], fileName: string) => {
    let created = 0;
    let updated = 0;
    let skipped = 0;
    let errors = 0;

    for (const row of rows) {
      if (row.action === 'error' || !row.mergedPreview) {
        errors += 1;
        continue;
      }
      try {
        if (row.action === 'create') {
          await createProductAdmin(row.mergedPreview);
          created += 1;
        } else {
          await updateProductAdmin(row.mergedPreview);
          updated += 1;
        }
      } catch {
        skipped += 1;
      }
    }

    await recordImportHistory({
      fileName,
      totalRows: rows.length,
      createdCount: created,
      updatedCount: updated,
      skippedCount: skipped,
      errorCount: errors,
    });

    await Promise.all([loadAdminData(), onRefreshPublicData()]);
    return { created, updated, skipped, errors };
  };

  const handleSaveSettings = async (next: StoreSettings) => {
    await saveStoreSettings(next);
    await onRefreshPublicData();
  };

  const openNewProductModal = () => {
    const nextNum = products.length + 1;
    const sku = `AC-NEW-${String(nextNum).padStart(3, '0')}`;
    setEditorState({
      isNew: true,
      product: {
        id: sku.toLowerCase(),
        sku,
        name: `New Item ${String(nextNum).padStart(3, '0')}`,
        categoryId: 'uncategorized',
        images: [],
        description: '',
        priceAed: null,
        stockQuantity: null,
        availability: 'pending_review',
        status: 'draft',
        featured: false,
        isNewArrival: true,
        isPopular: false,
        collectionTag: '',
        notes: '',
        sourcePage: null,
        needsReview: true,
      },
    });
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'review', label: 'Product Review', icon: CheckSquare },
    { id: 'products', label: 'All Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'spreadsheets', label: 'Excel & CSV', icon: FileSpreadsheet },
    { id: 'settings', label: 'Settings & Admins', icon: Settings },
  ];

  const tabTitles: Record<AdminTab, string> = {
    overview: 'Overview',
    review: 'Product Review',
    products: 'All Products',
    categories: 'Categories',
    spreadsheets: 'Excel & CSV Manager',
    settings: 'Settings & Admin Access',
  };

  const catBreakdown = useMemo(() => {
    return categories
      .filter((c) => !c.isReviewBucket)
      .map((cat) => {
        const items = products.filter((p) => p.categoryId === cat.id);
        return {
          cat,
          total: items.length,
          published: items.filter((p) => p.status === 'published').length,
        };
      });
  }, [categories, products]);

  return (
    <div className="min-h-screen bg-[#FAF7F8] flex text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-[#EAE2E5] shrink-0 sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-[#EAE2E5]">
          <img
            src={BRAND_LOGO_URL}
            alt="Alisha's Collection"
            className="h-9 w-auto object-contain brand-logo-original"
            referrerPolicy="no-referrer"
          />
          <p className="text-[10px] tracking-[0.18em] uppercase text-rose-deep mt-2.5">
            Admin Console
          </p>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-[13px] font-medium transition-colors cursor-pointer border-l-2 ${
                  active
                    ? 'bg-blush text-charcoal border-charcoal'
                    : 'text-ink-muted hover:bg-[#FAF5F7] hover:text-ink border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EAE2E5] space-y-2">
          {userEmail && (
            <div className="px-2 pb-2 border-b border-[#F2ECEE]">
              <p className="text-[10px] uppercase tracking-[0.12em] text-ink-muted">Signed in</p>
              <p className="text-[11px] font-mono text-ink truncate mt-0.5">{userEmail}</p>
            </div>
          )}
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-ink-muted hover:text-ink hover:bg-blush/60 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>View Storefront</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-ink-muted hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-charcoal/45" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-64 bg-white h-full flex flex-col border-r border-[#EAE2E5]">
            <div className="p-5 border-b border-[#EAE2E5] flex items-center justify-between">
              <img
                src={BRAND_LOGO_URL}
                alt="Alisha's Collection"
                className="h-8 w-auto object-contain brand-logo-original"
                referrerPolicy="no-referrer"
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-ink-muted hover:text-ink cursor-pointer"
                aria-label="Close sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium border-l-2 cursor-pointer ${
                      active
                        ? 'bg-blush text-charcoal border-charcoal'
                        : 'text-ink-muted hover:bg-[#FAF5F7] border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.6} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#EAE2E5] space-y-2">
              {userEmail && (
                <p className="text-[11px] font-mono text-ink-muted truncate px-2 pb-1">{userEmail}</p>
              )}
              <button
                type="button"
                onClick={onBackToStore}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-ink-muted hover:text-ink cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Storefront</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-red-700 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-[#EAE2E5] px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-ink hover:bg-blush cursor-pointer"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-serif text-2xl sm:text-3xl font-normal text-ink truncate">
              {tabTitles[tab]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={openNewProductModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-charcoal text-white text-[11px] font-medium tracking-[0.1em] uppercase hover:bg-rose-deep transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {loadError && (
            <div className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {loadError}
            </div>
          )}

          {loading ? (
            <div className="py-20 text-center text-sm text-ink-muted">Loading catalogue records...</div>
          ) : tab === 'overview' ? (
            <div className="space-y-8">
              {/* Primary KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Products', value: stats.total },
                  { label: 'Published Live', value: stats.published },
                  { label: 'Drafts', value: stats.drafts },
                  { label: 'Awaiting Price', value: stats.missingPrice },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white border border-[#EAE2E5] p-5 sm:p-6"
                  >
                    <p className="text-[11px] tracking-[0.1em] uppercase text-ink-muted">
                      {kpi.label}
                    </p>
                    <p className="font-serif text-4xl font-normal text-ink mt-2 tabular-nums">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {pendingSeedCount > 0 && (
                <div className="bg-blush border border-[#E2CFD6] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="font-serif text-2xl font-normal text-ink">
                      Sync Catalogue Photos to Database
                    </h2>
                    <p className="text-xs text-ink-muted max-w-xl leading-relaxed">
                      {pendingSeedCount} uploaded products are ready to be saved to Firestore as Drafts with blank AED prices ({DETECTED_DUPLICATES.length} exact duplicates flagged for audit).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={seedingProgress !== null}
                    onClick={handleSeedCatalog}
                    className="px-6 py-3 bg-charcoal text-white text-[11px] font-medium tracking-[0.12em] uppercase hover:bg-rose-deep disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {seedingProgress
                      ? `Importing ${seedingProgress.done}/${seedingProgress.total}...`
                      : `Sync ${pendingSeedCount} Drafts`}
                  </button>
                </div>
              )}

              {/* Category Summary Table */}
              <div className="bg-white border border-[#EAE2E5] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EAE2E5] flex items-center justify-between gap-4">
                  <h2 className="font-serif text-2xl font-normal text-ink">
                    Category Breakdown
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('review')}
                    className="text-xs font-medium tracking-[0.06em] uppercase text-ink underline underline-offset-4 decoration-rose hover:text-rose-deep cursor-pointer"
                  >
                    Open Review
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-[#EAE2E5] bg-[#FAF7F8] text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                      <tr>
                        <th className="py-3 px-6 font-medium">Category</th>
                        <th className="py-3 px-6 font-medium text-right">Total</th>
                        <th className="py-3 px-6 font-medium text-right">Published</th>
                        <th className="py-3 px-6 font-medium text-right">Draft</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1E9EC]">
                      {catBreakdown.map(({ cat, total, published }) => (
                        <tr key={cat.id} className="hover:bg-[#FCF9FA]">
                          <td className="py-3 px-6 font-medium text-ink">{cat.name}</td>
                          <td className="py-3 px-6 text-right tabular-nums text-ink">{total}</td>
                          <td className="py-3 px-6 text-right tabular-nums text-emerald-700">
                            {published}
                          </td>
                          <td className="py-3 px-6 text-right tabular-nums text-ink-muted">
                            {Math.max(0, total - published)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : tab === 'review' ? (
            <ProductReviewPanel
              mode="review"
              products={products}
              categories={categories}
              pendingSyncCount={pendingSeedCount}
              seedingProgress={seedingProgress}
              onSeedCatalog={handleSeedCatalog}
              onEdit={(product) => setEditorState({ product, isNew: false })}
              onQuickCategoryChange={handleQuickCategoryChange}
              onApprove={handleApproveProduct}
              onSaveDraft={handleSaveDraft}
              onDelete={handleDeleteProduct}
            />
          ) : tab === 'products' ? (
            <ProductReviewPanel
              mode="all"
              products={products}
              categories={categories}
              pendingSyncCount={pendingSeedCount}
              seedingProgress={seedingProgress}
              onSeedCatalog={handleSeedCatalog}
              onEdit={(product) => setEditorState({ product, isNew: false })}
              onQuickCategoryChange={handleQuickCategoryChange}
              onApprove={handleApproveProduct}
              onSaveDraft={handleSaveDraft}
              onDelete={handleDeleteProduct}
            />
          ) : tab === 'categories' ? (
            <CategoryManagerPanel
              categories={categories}
              products={products}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
            />
          ) : tab === 'spreadsheets' ? (
            <SpreadsheetManagerPanel
              products={products}
              categories={categories}
              history={importHistory}
              onCommitImport={handleCommitSpreadsheet}
            />
          ) : (
            <SettingsPanel
              settings={settings}
              adminProfile={adminProfile}
              userEmail={userEmail}
              onSaveSettings={handleSaveSettings}
            />
          )}
        </main>
      </div>

      {editorState && (
        <ProductEditorModal
          product={editorState.product}
          isNew={editorState.isNew}
          categories={categories}
          onClose={() => setEditorState(null)}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}
