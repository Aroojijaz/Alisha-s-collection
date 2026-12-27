import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Edit3,
  FileArchive,
  Search,
  Trash2,
} from 'lucide-react';
import { DETECTED_DUPLICATES, EXTRACTED_CATALOG_PRODUCTS } from '../../data/seedCatalog';
import {
  formatAed,
  getMissingFields,
  isPublishable,
  type CategoryRecord,
  type ProductRecord,
} from '../../types/catalog';

interface ProductReviewPanelProps {
  mode: 'review' | 'all';
  products: ProductRecord[];
  categories: CategoryRecord[];
  seedingProgress: { done: number; total: number } | null;
  onSeedCatalog: () => Promise<void>;
  onEdit: (product: ProductRecord) => void;
  onQuickCategoryChange: (product: ProductRecord, newCategoryId: string) => Promise<void>;
  onApprove: (product: ProductRecord) => Promise<void>;
  onSaveDraft: (product: ProductRecord) => Promise<void>;
  onDelete: (product: ProductRecord) => Promise<void>;
}

type ReviewFilter = 'all' | 'draft' | 'published' | 'missing_price' | 'uncategorized' | 'duplicates';

export function ProductReviewPanel({
  mode,
  products,
  categories,
  seedingProgress,
  onSeedCatalog,
  onEdit,
  onQuickCategoryChange,
  onApprove,
  onSaveDraft,
  onDelete,
}: ProductReviewPanelProps) {
  const [filter, setFilter] = useState<ReviewFilter>(mode === 'review' ? 'draft' : 'all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const missingFromDbCount = useMemo(() => {
    const existing = new Set(products.map((p) => p.sku.toUpperCase()));
    return EXTRACTED_CATALOG_PRODUCTS.filter((p) => !existing.has(p.sku.toUpperCase())).length;
  }, [products]);

  const catNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (filter === 'draft' && p.status !== 'draft') return false;
      if (filter === 'published' && p.status !== 'published') return false;
      if (filter === 'missing_price' && typeof p.priceAed === 'number' && p.priceAed > 0) return false;
      if (filter === 'uncategorized' && p.categoryId !== 'uncategorized') return false;
      if (q) {
        return (
          p.sku.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          (p.description ?? '').toLowerCase().includes(q) ||
          (p.notes ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, categoryFilter, filter, searchTerm]);

  const handleAction = async (fn: () => Promise<void>, successText: string) => {
    setActionMessage(null);
    try {
      await fn();
      setActionMessage(successText);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  return (
    <div className="space-y-6">
      {missingFromDbCount > 0 && (
        <div className="bg-blush border border-[#E2CFD6] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-ink">
              {missingFromDbCount} catalogue products ready to sync into your database
            </p>
            <p className="text-xs text-ink-muted leading-relaxed">
              Imports all 112 unique uploaded photos plus Soul &amp; Swag with clean titles and descriptions, saved as Drafts with blank AED prices. Existing edits are never overwritten.
            </p>
          </div>
          <button
            type="button"
            disabled={seedingProgress !== null}
            onClick={onSeedCatalog}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-charcoal text-white text-[11px] font-medium tracking-[0.1em] uppercase hover:bg-rose-deep disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>
              {seedingProgress
                ? `Importing ${seedingProgress.done}/${seedingProgress.total}...`
                : `Sync ${missingFromDbCount} Drafts`}
            </span>
          </button>
        </div>
      )}

      {actionMessage && (
        <div className="bg-white border border-[#EAE2E5] px-4 py-2.5 text-xs text-ink flex items-center justify-between gap-4">
          <span>{actionMessage}</span>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="text-ink-muted hover:text-ink cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter & search bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ['all', 'All'],
              ['draft', 'Drafts'],
              ['missing_price', 'Missing Price'],
              ['uncategorized', 'Needs Category'],
              ['published', 'Published'],
              ['duplicates', `Duplicates (${DETECTED_DUPLICATES.length})`],
            ] as Array<[ReviewFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                filter === key
                  ? 'bg-charcoal text-white border-charcoal'
                  : 'bg-white text-ink-muted border-[#EAE2E5] hover:text-ink hover:border-charcoal'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name or SKU..."
              className="pl-9 pr-3 py-2 bg-white border border-[#DCD1D5] text-xs focus:outline-none focus:border-charcoal w-52"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-[#DCD1D5] text-xs focus:outline-none focus:border-charcoal"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filter === 'duplicates' ? (
        <div className="bg-white border border-[#EAE2E5] divide-y divide-[#F1E9EC]">
          {DETECTED_DUPLICATES.map((dup) => (
            <div key={dup.file} className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
              <img
                src={`/assets/products/${dup.file}`}
                alt={dup.file}
                className="w-16 h-16 object-cover bg-blush shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 min-w-0">
                <p className="font-mono text-xs text-ink font-medium">{dup.file}</p>
                <p className="text-xs text-ink-muted mt-1">{dup.note}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-800 shrink-0">
                <FileArchive className="w-3.5 h-3.5" />
                <span>Excluded from duplicates</span>
              </span>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#EAE2E5] bg-white px-6 py-14 text-center">
          <p className="font-serif text-2xl text-ink">No products in this view</p>
          <p className="text-xs text-ink-muted mt-2">
            {products.length === 0
              ? 'Click "Sync Drafts" above to stage all 114 products into your database for review.'
              : 'Adjust your filter or search query to inspect other items.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((product) => {
            const missing = getMissingFields(product);
            const publishReady = isPublishable(product);
            return (
              <article
                key={product.id}
                className="bg-white border border-[#EAE2E5] flex flex-col"
              >
                <div className="flex gap-4 p-4">
                  <img
                    src={product.images[0] || ''}
                    alt={product.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 object-cover bg-blush shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-mono text-ink-muted truncate">{product.sku}</span>
                      <span
                        className={`font-medium uppercase tracking-[0.06em] shrink-0 ${
                          product.status === 'published'
                            ? 'text-emerald-700'
                            : product.status === 'archived'
                            ? 'text-ink-muted'
                            : 'text-amber-800'
                        }`}
                      >
                        {product.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-medium text-ink truncate mt-1">
                      {product.name}
                    </h3>
                    <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                      {typeof product.priceAed === 'number' && product.priceAed > 0
                        ? formatAed(product.priceAed)
                        : 'Price blank'}
                    </p>
                    <p className="text-[11px] text-ink-muted mt-1 truncate">
                      {catNameById.get(product.categoryId) ?? product.categoryId}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-3">
                  <select
                    aria-label={`Change category for ${product.sku}`}
                    value={product.categoryId}
                    onChange={(e) =>
                      handleAction(
                        () => onQuickCategoryChange(product, e.target.value),
                        `Updated category for ${product.name}.`,
                      )
                    }
                    className="w-full px-3 py-1.5 bg-[#FAF7F8] border border-[#EAE2E5] text-xs text-ink focus:outline-none focus:border-charcoal"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {missing.length > 0 && (
                  <div className="px-4 pb-3 text-[11px] text-amber-800 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Missing: {missing.join(', ')}</span>
                  </div>
                )}

                <div className="mt-auto px-4 py-3 border-t border-[#F1E9EC] bg-[#FAF7F8] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(product)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#DCD1D5] text-xs font-medium text-ink hover:border-charcoal cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>

                    {product.status !== 'published' ? (
                      <button
                        type="button"
                        disabled={!publishReady}
                        onClick={() =>
                          handleAction(() => onApprove(product), `Published ${product.name}.`)
                        }
                        title={
                          publishReady
                            ? 'Approve and publish'
                            : 'Add a positive AED price before publishing'
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-charcoal text-white text-xs font-medium hover:bg-rose-deep disabled:opacity-35 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Publish</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          handleAction(() => onSaveDraft(product), `Moved ${product.name} to Draft.`)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#DCD1D5] bg-white text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
                      >
                        <span>Set Draft</span>
                      </button>
                    )}
                  </div>

                  {confirmDeleteId === product.id ? (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          handleAction(() => onDelete(product), `Deleted ${product.name}.`);
                        }}
                        className="px-2.5 py-1 bg-red-700 text-white font-medium cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 text-ink-muted hover:text-ink cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(product.id)}
                      className="p-1.5 text-ink-muted hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                      aria-label={`Delete ${product.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
