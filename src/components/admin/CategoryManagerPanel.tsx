import { useState } from 'react';
import { Edit3, Plus, Trash2, Check, X } from 'lucide-react';
import { sanitizeId } from '../../lib/catalogStore';
import type { CategoryRecord, ProductRecord } from '../../types/catalog';

interface CategoryManagerPanelProps {
  categories: CategoryRecord[];
  products: ProductRecord[];
  onSaveCategory: (cat: CategoryRecord) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
}

export function CategoryManagerPanel({
  categories,
  products,
  onSaveCategory,
  onDeleteCategory,
}: CategoryManagerPanelProps) {
  const [editing, setEditing] = useState<CategoryRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const countByCat = new Map<string, { total: number; published: number }>();
  for (const p of products) {
    const entry = countByCat.get(p.categoryId) ?? { total: 0, published: 0 };
    entry.total += 1;
    if (p.status === 'published') entry.published += 1;
    countByCat.set(p.categoryId, entry);
  }

  const startNew = () => {
    setEditing({
      id: '',
      name: '',
      slug: '',
      description: '',
      coverImage: '',
      sortOrder: categories.length + 1,
      isReviewBucket: false,
    });
  };

  const handleSave = async () => {
    if (!editing || !editing.name.trim()) {
      setMessage('Category name is required.');
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const slug = sanitizeId(editing.slug || editing.name).replace(/_/g, '-');
      const id = editing.id || slug;
      await onSaveCategory({ ...editing, id, slug });
      setEditing(null);
      setMessage(`Saved category "${editing.name}".`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">
          Manage your 12 storefront categories and the Uncategorized review bucket.
        </p>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-ink text-cream text-xs font-medium hover:bg-rose-deep cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Category</span>
        </button>
      </div>

      {message && (
        <div className="rounded-xl bg-white border border-hairline px-4 py-2.5 text-xs text-ink">
          {message}
        </div>
      )}

      {editing && (
        <div className="rounded-2xl bg-white border border-rose/40 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-medium text-ink">
              {editing.id ? `Edit ${editing.name}` : 'New Category'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-ink-muted hover:text-ink cursor-pointer"
              aria-label="Close category form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Category Name</label>
              <input
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-hairline text-sm focus:outline-none focus:ring-2 focus:ring-rose/50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Sort Order</label>
              <input
                type="number"
                value={editing.sortOrder}
                onChange={(e) =>
                  setEditing({ ...editing, sortOrder: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full px-3 py-2 rounded-xl border border-hairline text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-rose/50"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink mb-1">Description</label>
              <input
                type="text"
                value={editing.description ?? ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-hairline text-sm focus:outline-none focus:ring-2 focus:ring-rose/50"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink mb-1">Cover Image Path / URL</label>
              <input
                type="text"
                value={editing.coverImage ?? ''}
                onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
                placeholder="/assets/products/ac-temp-001.jpg"
                className="w-full px-3 py-2 rounded-xl border border-hairline text-sm focus:outline-none focus:ring-2 focus:ring-rose/50"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-full text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-ink text-cream text-xs font-medium hover:bg-rose-deep cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Category'}</span>
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-hairline rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-hairline text-xs text-ink-muted">
            <tr>
              <th className="py-3 px-4 font-medium">Order</th>
              <th className="py-3 px-4 font-medium">Category</th>
              <th className="py-3 px-4 font-medium text-right">Total</th>
              <th className="py-3 px-4 font-medium text-right">Published</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {categories.map((cat) => {
              const counts = countByCat.get(cat.id) ?? { total: 0, published: 0 };
              return (
                <tr key={cat.id} className="hover:bg-cream/50">
                  <td className="py-3 px-4 text-xs text-ink-muted tabular-nums">{cat.sortOrder}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {cat.coverImage ? (
                        <img
                          src={cat.coverImage}
                          alt={cat.name}
                          className="w-10 h-10 rounded-lg object-cover bg-blush-soft shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-blush-soft flex items-center justify-center text-[10px] text-ink-muted shrink-0">
                          —
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-ink">{cat.name}</p>
                        <p className="text-[11px] font-mono text-ink-muted">{cat.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right text-xs tabular-nums text-ink">{counts.total}</td>
                  <td className="py-3 px-4 text-right text-xs tabular-nums text-ink-muted">
                    {counts.published}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditing(cat)}
                        className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-blush/50 cursor-pointer"
                        aria-label={`Edit ${cat.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {!cat.isReviewBucket && counts.total === 0 && (
                        confirmDeleteId === cat.id ? (
                          <button
                            type="button"
                            onClick={async () => {
                              setConfirmDeleteId(null);
                              await onDeleteCategory(cat.id);
                            }}
                            className="px-2 py-1 rounded bg-red-700 text-white text-[11px] cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(cat.id)}
                            className="p-1.5 rounded-lg text-ink-muted hover:text-red-700 hover:bg-red-50 cursor-pointer"
                            aria-label={`Delete ${cat.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
