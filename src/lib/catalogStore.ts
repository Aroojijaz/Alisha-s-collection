import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  EXTRACTED_CATALOG_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_STORE_SETTINGS,
} from '../data/seedCatalog';
import {
  isPublishable,
  type AdminProfile,
  type CategoryRecord,
  type ImportHistoryRecord,
  type ProductRecord,
  type StoreSettings,
} from '../types/catalog';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function toIsoString(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return undefined;
}

function mapCategory(id: string, data: Record<string, unknown>): CategoryRecord {
  return {
    id,
    name: String(data.name ?? ''),
    slug: String(data.slug ?? id),
    description: typeof data.description === 'string' ? data.description : '',
    coverImage: typeof data.coverImage === 'string' ? data.coverImage : '',
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    isReviewBucket: Boolean(data.isReviewBucket),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapProduct(id: string, data: Record<string, unknown>): ProductRecord {
  return {
    id,
    sku: String(data.sku ?? '').toUpperCase(),
    name: String(data.name ?? ''),
    categoryId: String(data.categoryId ?? 'uncategorized'),
    images: Array.isArray(data.images)
      ? data.images.filter((v): v is string => typeof v === 'string').slice(0, 10)
      : [],
    description: typeof data.description === 'string' ? data.description : '',
    priceAed:
      typeof data.priceAed === 'number' && !Number.isNaN(data.priceAed)
        ? data.priceAed
        : null,
    stockQuantity:
      typeof data.stockQuantity === 'number' && !Number.isNaN(data.stockQuantity)
        ? Math.floor(data.stockQuantity)
        : null,
    availability:
      data.availability === 'in_stock' ||
      data.availability === 'low_stock' ||
      data.availability === 'out_of_stock' ||
      data.availability === 'pending_review'
        ? data.availability
        : 'pending_review',
    status:
      data.status === 'published' || data.status === 'archived' || data.status === 'draft'
        ? data.status
        : 'draft',
    featured: Boolean(data.featured),
    isNewArrival: Boolean(data.isNewArrival),
    isPopular: Boolean(data.isPopular),
    collectionTag: typeof data.collectionTag === 'string' ? data.collectionTag : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
    sourcePage: typeof data.sourcePage === 'number' ? data.sourcePage : null,
    needsReview: Boolean(data.needsReview),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : undefined,
  };
}

export function sanitizeId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function sanitizeSku(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function clampString(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = 'settings/storefront';
  try {
    const snap = await getDoc(doc(db, 'settings', 'storefront'));
    if (!snap.exists()) {
      return INITIAL_STORE_SETTINGS;
    }
    const d = snap.data();
    return {
      heroVideoUrl:
        typeof d.heroVideoUrl === 'string' && d.heroVideoUrl.trim()
          ? d.heroVideoUrl
          : INITIAL_STORE_SETTINGS.heroVideoUrl,
      heroPosterUrl:
        typeof d.heroPosterUrl === 'string' && d.heroPosterUrl.trim()
          ? d.heroPosterUrl
          : INITIAL_STORE_SETTINGS.heroPosterUrl,
      heroTitle:
        typeof d.heroTitle === 'string' && d.heroTitle.trim()
          ? d.heroTitle
          : INITIAL_STORE_SETTINGS.heroTitle,
      heroSubtitle:
        typeof d.heroSubtitle === 'string' && d.heroSubtitle.trim()
          ? d.heroSubtitle
          : INITIAL_STORE_SETTINGS.heroSubtitle,
      whatsappNumber:
        typeof d.whatsappNumber === 'string' && /^\+[0-9]{8,15}$/.test(d.whatsappNumber)
          ? d.whatsappNumber
          : INITIAL_STORE_SETTINGS.whatsappNumber,
      updatedAt: toIsoString(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const path = 'settings/storefront';
  const payload = {
    heroVideoUrl: clampString(settings.heroVideoUrl, 500),
    heroPosterUrl: clampString(settings.heroPosterUrl, 500),
    heroTitle: clampString(settings.heroTitle, 80) || 'SOUL & SWAG',
    heroSubtitle: clampString(settings.heroSubtitle, 160) || 'Discover the New Collection',
    whatsappNumber: /^\+[0-9]{8,15}$/.test(settings.whatsappNumber.trim())
      ? settings.whatsappNumber.trim()
      : INITIAL_STORE_SETTINGS.whatsappNumber,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'settings', 'storefront'), payload, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCategories(): Promise<CategoryRecord[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return INITIAL_CATEGORIES;
    }
    return snap.docs.map((d) => mapCategory(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCategory(category: CategoryRecord): Promise<void> {
  const id = sanitizeId(category.id || category.slug || category.name);
  const path = `categories/${id}`;
  const slug = sanitizeId(category.slug || category.name).replace(/_/g, '-');
  const payload = {
    id,
    name: clampString(category.name, 80),
    slug,
    description: clampString(category.description, 400),
    coverImage: clampString(category.coverImage, 500),
    sortOrder: Math.max(0, Math.min(999, Math.floor(category.sortOrder))),
    isReviewBucket: Boolean(category.isReviewBucket),
    updatedAt: serverTimestamp(),
  };
  try {
    const ref = doc(db, 'categories', id);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const { id: _ignore, ...updateFields } = payload;
      await updateDoc(ref, updateFields);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublishedProducts(): Promise<ProductRecord[]> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(250),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapProduct(d.id, d.data()))
      .filter((p) => typeof p.priceAed === 'number' && p.priceAed > 0);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllProductsAdmin(): Promise<ProductRecord[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapProduct(d.id, d.data()))
      .sort((a, b) => a.sku.localeCompare(b.sku));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createProductAdmin(product: ProductRecord): Promise<ProductRecord> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in as an admin to create products.');

  const sku = sanitizeSku(product.sku);
  const id = sanitizeId(product.id || sku);
  const status =
    product.status === 'published' && !isPublishable({ ...product, sku, id })
      ? 'draft'
      : product.status;

  const payload = {
    id,
    sku,
    name: clampString(product.name, 140) || 'Untitled Product',
    categoryId: sanitizeId(product.categoryId) || 'uncategorized',
    images: product.images.filter((v) => Boolean(v.trim())).slice(0, 10).map((v) => v.trim().slice(0, 600)),
    description: clampString(product.description, 2000),
    priceAed:
      typeof product.priceAed === 'number' && product.priceAed > 0
        ? Math.min(10000000, Math.round(product.priceAed * 100) / 100)
        : null,
    stockQuantity:
      typeof product.stockQuantity === 'number' && product.stockQuantity >= 0
        ? Math.min(1000000, Math.floor(product.stockQuantity))
        : null,
    availability: product.availability,
    status,
    featured: Boolean(product.featured),
    isNewArrival: Boolean(product.isNewArrival),
    isPopular: Boolean(product.isPopular),
    collectionTag: clampString(product.collectionTag, 80),
    notes: clampString(product.notes, 1000),
    sourcePage:
      typeof product.sourcePage === 'number' && product.sourcePage >= 0
        ? Math.floor(product.sourcePage)
        : null,
    needsReview: Boolean(product.needsReview),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdBy: uid,
  };

  const path = `products/${id}`;
  try {
    await setDoc(doc(db, 'products', id), payload);
    return {
      ...product,
      id,
      sku,
      status,
      priceAed: payload.priceAed,
      stockQuantity: payload.stockQuantity,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductAdmin(product: ProductRecord): Promise<ProductRecord> {
  const id = sanitizeId(product.id);
  const sku = sanitizeSku(product.sku);
  if (product.status === 'published' && !isPublishable({ ...product, id, sku })) {
    throw new Error(
      'Cannot publish a product without a positive AED price, assigned category, and at least one image.',
    );
  }

  const updateFields = {
    sku,
    name: clampString(product.name, 140) || 'Untitled Product',
    categoryId: sanitizeId(product.categoryId) || 'uncategorized',
    images: product.images.filter((v) => Boolean(v.trim())).slice(0, 10).map((v) => v.trim().slice(0, 600)),
    description: clampString(product.description, 2000),
    priceAed:
      typeof product.priceAed === 'number' && product.priceAed > 0
        ? Math.min(10000000, Math.round(product.priceAed * 100) / 100)
        : null,
    stockQuantity:
      typeof product.stockQuantity === 'number' && product.stockQuantity >= 0
        ? Math.min(1000000, Math.floor(product.stockQuantity))
        : null,
    availability: product.availability,
    status: product.status,
    featured: Boolean(product.featured),
    isNewArrival: Boolean(product.isNewArrival),
    isPopular: Boolean(product.isPopular),
    collectionTag: clampString(product.collectionTag, 80),
    notes: clampString(product.notes, 1000),
    sourcePage:
      typeof product.sourcePage === 'number' && product.sourcePage >= 0
        ? Math.floor(product.sourcePage)
        : null,
    needsReview: Boolean(product.needsReview),
    updatedAt: serverTimestamp(),
  };

  const path = `products/${id}`;
  try {
    await updateDoc(doc(db, 'products', id), updateFields);
    return {
      ...product,
      id,
      sku,
      priceAed: updateFields.priceAed,
      stockQuantity: updateFields.stockQuantity,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedExtractedCatalog(
  existingSkus: Set<string>,
  onProgress?: (done: number, total: number) => void,
): Promise<{ categoriesSeeded: number; productsSeeded: number; skipped: number }> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in as admin before importing the extracted catalogue.');

  // 1. Seed categories + storefront settings first
  let categoriesSeeded = 0;
  try {
    const catBatch = writeBatch(db);
    for (const cat of INITIAL_CATEGORIES) {
      const ref = doc(db, 'categories', cat.id);
      catBatch.set(ref, {
        ...cat,
        updatedAt: serverTimestamp(),
      });
      categoriesSeeded += 1;
    }
    catBatch.set(doc(db, 'settings', 'storefront'), {
      ...INITIAL_STORE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await catBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }

  // 2. Seed only products whose SKU doesn't already exist (idempotent, never overwrites edits)
  const pending = EXTRACTED_CATALOG_PRODUCTS.filter((p) => !existingSkus.has(p.sku.toUpperCase()));
  const skipped = EXTRACTED_CATALOG_PRODUCTS.length - pending.length;
  let productsSeeded = 0;

  const CHUNK_SIZE = 25;
  for (let i = 0; i < pending.length; i += CHUNK_SIZE) {
    const slice = pending.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const p of slice) {
      const ref = doc(db, 'products', p.id);
      batch.set(ref, {
        ...p,
        priceAed: null,
        stockQuantity: null,
        status: 'draft',
        availability: 'pending_review',
        needsReview: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: uid,
      });
    }
    try {
      await batch.commit();
      productsSeeded += slice.length;
      onProgress?.(productsSeeded, pending.length);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    }
  }

  return { categoriesSeeded, productsSeeded, skipped };
}

export async function fetchImportHistory(): Promise<ImportHistoryRecord[]> {
  const path = 'importHistory';
  try {
    const q = query(collection(db, path), orderBy('importedAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        fileName: String(data.fileName ?? ''),
        totalRows: typeof data.totalRows === 'number' ? data.totalRows : 0,
        createdCount: typeof data.createdCount === 'number' ? data.createdCount : 0,
        updatedCount: typeof data.updatedCount === 'number' ? data.updatedCount : 0,
        skippedCount: typeof data.skippedCount === 'number' ? data.skippedCount : 0,
        errorCount: typeof data.errorCount === 'number' ? data.errorCount : 0,
        importedBy: String(data.importedBy ?? ''),
        importedAt: toIsoString(data.importedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordImportHistory(
  entry: Omit<ImportHistoryRecord, 'id' | 'importedBy' | 'importedAt'>,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const id = `imp-${Date.now()}`;
  const path = `importHistory/${id}`;
  try {
    await setDoc(doc(db, 'importHistory', id), {
      id,
      fileName: clampString(entry.fileName, 200) || 'import.xlsx',
      totalRows: Math.max(0, Math.floor(entry.totalRows)),
      createdCount: Math.max(0, Math.floor(entry.createdCount)),
      updatedCount: Math.max(0, Math.floor(entry.updatedCount)),
      skippedCount: Math.max(0, Math.floor(entry.skippedCount)),
      errorCount: Math.max(0, Math.floor(entry.errorCount)),
      importedBy: uid,
      importedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function checkIsAuthorizedAdmin(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  const lower = email?.toLowerCase() ?? '';
  if (lower === 'aroojijazofficial@gmail.com' || lower === 'revivestudio.uae@gmail.com') return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAdminProfile(uid: string): Promise<AdminProfile | null> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid ?? uid),
      email: String(d.email ?? ''),
      displayName: typeof d.displayName === 'string' ? d.displayName : '',
      role: d.role === 'owner' ? 'owner' : 'admin',
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    };
  } catch {
    return null;
  }
}

export async function ensureOwnerAdminProfile(): Promise<void> {
  const user = auth.currentUser;
  const lower = user?.email?.toLowerCase() ?? '';
  if (
    !user ||
    !user.emailVerified ||
    (lower !== 'aroojijazofficial@gmail.com' && lower !== 'revivestudio.uae@gmail.com')
  ) {
    return;
  }
  const ref = doc(db, 'admins', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: user.email,
        displayName: clampString(user.displayName, 120) || "Alisha's Collection Admin",
        role: 'owner',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.warn('Admin profile bootstrap skipped:', error);
  }
}
