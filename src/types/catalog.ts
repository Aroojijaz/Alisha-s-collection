export type ProductStatus = 'draft' | 'published' | 'archived';

export type AvailabilityStatus =
  | 'in_stock'
  | 'low_stock'
  | 'out_of_stock'
  | 'pending_review';

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description?: string;
  coverImage?: string;
  sortOrder: number;
  isReviewBucket: boolean;
  updatedAt?: string;
}

export interface ProductRecord {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  images: string[];
  description?: string;
  priceAed?: number | null;
  stockQuantity?: number | null;
  availability: AvailabilityStatus;
  status: ProductStatus;
  featured: boolean;
  isNewArrival: boolean;
  isPopular: boolean;
  collectionTag?: string;
  notes?: string;
  sourcePage?: number | null;
  needsReview: boolean;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  priceAed: number | null;
  image: string;
  quantity: number;
  categoryId: string;
}

export interface ImportHistoryRecord {
  id: string;
  fileName: string;
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
  importedBy: string;
  importedAt?: string;
}

export interface StoreSettings {
  heroVideoUrl: string;
  heroPosterUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  whatsappNumber: string;
  updatedAt?: string;
}

export interface AdminProfile {
  uid: string;
  email: string;
  displayName?: string;
  role: 'owner' | 'admin';
  createdAt?: string;
  updatedAt?: string;
}

export interface DuplicateAuditItem {
  file: string;
  page: number;
  duplicateOf: string;
  note: string;
}

export function getMissingFields(product: ProductRecord): string[] {
  const missing: string[] = [];
  if (!product.description || product.description.trim() === '') {
    missing.push('Description');
  }
  if (product.priceAed === null || product.priceAed === undefined || product.priceAed <= 0) {
    missing.push('Price (AED)');
  }
  if (!product.categoryId || product.categoryId === 'uncategorized') {
    missing.push('Category');
  }
  if (!product.images || product.images.length === 0) {
    missing.push('Image');
  }
  if (product.availability === 'pending_review') {
    missing.push('Availability');
  }
  if (/^Product\s+\d{3}$/i.test(product.name.trim())) {
    missing.push('Final Name');
  }
  return missing;
}

export function isPublishable(product: ProductRecord): boolean {
  return (
    typeof product.priceAed === 'number' &&
    product.priceAed > 0 &&
    Boolean(product.categoryId) &&
    product.categoryId !== 'uncategorized' &&
    product.images.length > 0
  );
}

export function formatAed(amount: number | null | undefined): string {
  if (typeof amount !== 'number' || Number.isNaN(amount) || amount <= 0) {
    return '';
  }
  return `AED ${amount.toLocaleString('en-AE', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export const WHATSAPP_NUMBER_DISPLAY = '+971 50 374 9484';
export const WHATSAPP_NUMBER_E164 = '+971503749484';
export const WHATSAPP_WA_BASE = 'https://wa.me/971503749484';
export const OWNER_ADMIN_EMAIL = 'revivestudio.uae@gmail.com';
export const AUTHORIZED_ADMIN_EMAILS = [
  'revivestudio.uae@gmail.com',
  'aroojijazofficial@gmail.com',
] as const;
export const BRAND_LOGO_URL = '/assets/logo/alisha-logo.png';
export const DEFAULT_HERO_VIDEO = '/assets/aistudio/Perfume_bottle_in_dreamy_studio_23e19274_119b2994.mp4';
export const SWAG_COMMERCIAL_VIDEO = '/assets/aistudio/Fragrance_bottle_commercial_prod__3a223f8d_22738b2b.mp4';
export const SOUL_IMAGE = '/assets/aistudio/Gemini_Generated_Image_is2s3yis2s3yis2s_eee34bc5.jpg';
export const SWAG_IMAGE = '/assets/aistudio/Gemini_Generated_Image_zc9iwjzc9iwjzc9i_b92c37cd.jpg';
export const POUCH_IMAGE = '/assets/aistudio/Gemini_Generated_Image_z5iljqz5iljqz5il_a5929fd8.jpg';
