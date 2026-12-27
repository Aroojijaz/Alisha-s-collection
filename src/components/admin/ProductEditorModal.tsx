import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import {
  getMissingFields,
  isPublishable,
  type AvailabilityStatus,
  type CategoryRecord,
  type ProductRecord,
  type ProductStatus,
} from '../../types/catalog';

interface ProductEditorModalProps {
  product: ProductRecord;
  isNew: boolean;
  categories: CategoryRecord[];
  onClose: () => void;
  onSave: (product: ProductRecord) => Promise<void>;
}

export function ProductEditorModal({
  product,
  isNew,
  categories,
  onClose,
  onSave,
}: ProductEditorModalProps) {
  const [draft, setDraft] = useState<ProductRecord>({
    ...product,
    images: [...(product.images ?? [])],
  });
  const [priceInput, setPriceInput] = useState<string>(
    typeof product.priceAed === 'number' && product.priceAed > 0 ? String(product.priceAed) : '',
  );
  const [stockInput, setStockInput] = useState<string>(
    typeof product.stockQuantity === 'number' ? String(product.stockQuantity) : '',
  );
  const [newImageUrl, setNewImageUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedPrice = priceInput.trim() === '' ? null : Number(priceInput.trim());
  const validPrice =
    parsedPrice !== null && !Number.isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : null;

  const previewRecord: ProductRecord = {
    ...draft,
    priceAed: validPrice,
    stockQuantity:
      stockInput.trim() === '' || Number.isNaN(Number(stockInput))
        ? null
        : Math.max(0, Math.floor(Number(stockInput))),
  };

  const missing = getMissingFields(previewRecord);
  const canPublish = isPublishable(previewRecord);

  const handleAddImage = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (draft.images.length >= 10) {
      setError('A maximum of 10 images can be attached to a single product.');
      return;
    }
    if (!trimmed.startsWith('/') && !trimmed.startsWith('https://') && !trimmed.startsWith('http://')) {
      setError('Image URL must start with "/", "https://", or "http://".');
      return;
    }
    setError(null);
    setDraft((prev) => ({ ...prev, images: [...prev.images, trimmed] }));
    setNewImageUrl('');
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= draft.images.length) return;
    setDraft((prev) => {
      const copy = [...prev.images];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return { ...prev, images: copy };
    });
  };

  const removeImage = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (targetStatus?: ProductStatus) => {
    setError(null);
    if (!draft.sku.trim()) {
      setError('SKU / Product Code is required.');
      return;
    }
    if (!draft.name.trim()) {
      setError('Product Name is required.');
      return;
    }
    if (priceInput.trim() !== '' && (Number.isNaN(parsedPrice) || (parsedPrice ?? 0) <= 0)) {
      setError('Price (AED) must be blank or a positive number greater than 0. Never use 0 for a missing price.');
      return;
    }

    const finalStatus = targetStatus ?? draft.status;
    const recordToSave: ProductRecord = {
      ...previewRecord,
      status: finalStatus,
      needsReview: finalStatus === 'published' ? false : previewRecord.needsReview,
    };

    if (finalStatus === 'published' && !isPublishable(recordToSave)) {
      setError(
        'Cannot publish yet. Please enter a positive Price (AED), assign a real Category (not Uncategorized), and include at least one image.',
      );
      return;
    }

    setSaving(true);
    try {
      await onSave(recordToSave);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-charcoal/50" onClick={onClose} />
      <div
        className="relative w-full max-w-4xl max-h-[90vh] bg-white border border-hairline shadow-xl flex flex-col overflow-hidden"
        role="dialog"
        aria-label={isNew ? 'Add New Product' : `Edit ${product.sku}`}
      >
        <div className="px-6 py-5 border-b border-hairline bg-white flex items-center justify-between">
          <div>
            <p className="font-mono text-xs text-rose-deep">{draft.sku || 'NEW SKU'}</p>
            <h2 className="font-serif text-2xl font-medium text-ink">
              {isNew ? 'Add Product' : 'Edit Product Record'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-blush/60 cursor-pointer"
            aria-label="Close editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {error}
            </div>
          )}

          {missing.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <span className="font-medium">Missing before publishing: </span>
              {missing.join(' · ')}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Product Code / SKU
              </label>
              <input
                type="text"
                value={draft.sku}
                onChange={(e) => setDraft({ ...draft, sku: e.target.value.toUpperCase() })}
                placeholder="AC-TEMP-115"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-hairline text-sm font-mono focus:outline-none focus:ring-2 focus:ring-rose/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Product Name
              </label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Product name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-hairline text-sm focus:outline-none focus:ring-2 focus:ring-rose/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Category
              </label>
              <select
                value={draft.categoryId}
                onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-hairline text-sm focus:outline-none focus:ring-2 focus:ring-rose/50"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Collection Tag
              </label>
              <input
                type="text"
                value={draft.collectionTag ?? ''}
                onChange={(e) => setDraft({ ...draft, collectionTag: e.target.value })}
                placeholder="e.g. Soul & Swag, New Collection"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-hairline text-sm focus:outline-none focus:ring-2 focus:ring-rose/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Selling Price (AED) — leave blank until confirmed
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                placeholder="Blank (unpriced)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-hairline text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-rose/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Stock Quantity (optional)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={stockInput}
                onChange={(e) => setStockInput(e.target.value)}
                placeholder="Blank"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-hairline text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-rose/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Availability
              </label>
              <select
                value={draft.availability}
                onChange={(e) =>
                  setDraft({ ...draft, availability: e.target.value as AvailabilityStatus })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-hairline text-sm focus:outline-none focus:ring-2 focus:ring-rose/50"
              >
                <option value="pending_review">Pending Review</option>
                <option value="in_stock">In Stock</option>
                <option value="low_stock">Low Stock</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Publication Status
              </label>
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as ProductStatus })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-hairline text-sm focus:outline-none focus:ring-2 focus:ring-rose/50"
              >
                <option value="draft">Draft (Hidden from customers)</option>
                <option value="published">Published (Visible if priced)</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isNewArrival}
                onChange={(e) => setDraft({ ...draft, isNewArrival: e.target.checked })}
                className="rounded border-hairline accent-rose-ink"
              />
              <span>New Arrival</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={draft.featured}
                onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                className="rounded border-hairline accent-rose-ink"
              />
              <span>Featured Product</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isPopular}
                onChange={(e) => setDraft({ ...draft, isPopular: e.target.checked })}
                className="rounded border-hairline accent-rose-ink"
              />
              <span>Popular Collection</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Description (blank until verified)
            </label>
            <textarea
              rows={3}
              value={draft.description ?? ''}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              placeholder="Enter verified product details, material, size, or scent notes..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-hairline text-sm focus:outline-none focus:ring-2 focus:ring-rose/50"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Additional Admin Notes (internal only)
            </label>
            <textarea
              rows={2}
              value={draft.notes ?? ''}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              placeholder="Supplier note, variant check, or source PDF note..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-hairline text-sm focus:outline-none focus:ring-2 focus:ring-rose/50"
            />
          </div>

          {/* Multiple Images Manager */}
          <div className="space-y-3 pt-2 border-t border-hairline">
            <h3 className="text-sm font-medium text-ink">
              Product Images ({draft.images.length}/10)
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {draft.images.map((img, idx) => (
                <div
                  key={`${img}-${idx}`}
                  className="rounded-xl border border-hairline bg-white overflow-hidden flex flex-col"
                >
                  <img
                    src={img}
                    alt={`${draft.name} ${idx + 1}`}
                    className="aspect-square w-full object-cover bg-blush-soft"
                    referrerPolicy="no-referrer"
                  />
                  <div className="p-2 flex items-center justify-between gap-1 text-[11px] text-ink-muted">
                    <span>{idx === 0 ? 'Primary' : `#${idx + 1}`}</span>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveImage(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 hover:text-ink disabled:opacity-30 cursor-pointer"
                        aria-label="Move image up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(idx, 1)}
                        disabled={idx === draft.images.length - 1}
                        className="p-1 hover:text-ink disabled:opacity-30 cursor-pointer"
                        aria-label="Move image down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="p-1 hover:text-red-700 cursor-pointer"
                        aria-label="Remove image"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Paste image path (/assets/products/...) or https:// URL"
                className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-hairline text-xs focus:outline-none focus:ring-2 focus:ring-rose/50"
              />
              <button
                type="button"
                onClick={handleAddImage}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-hairline bg-white text-xs font-medium text-ink hover:bg-blush/50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Image</span>
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-hairline bg-white flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit('draft')}
              className="px-5 py-2.5 rounded-full border border-hairline text-xs font-medium text-ink hover:bg-blush/50 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save as Draft'}
            </button>
            <button
              type="button"
              disabled={saving || !canPublish}
              onClick={() => handleSubmit('published')}
              title={!canPublish ? 'Add a positive AED price, category, and image to publish.' : ''}
              className="px-5 py-2.5 rounded-full bg-rose-ink text-cream text-xs font-medium hover:bg-rose-deep disabled:opacity-40 cursor-pointer"
            >
              {saving ? 'Publishing...' : 'Approve & Publish'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
