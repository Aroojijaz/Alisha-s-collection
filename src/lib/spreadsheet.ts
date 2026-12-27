import * as XLSX from 'xlsx';
import type {
  AvailabilityStatus,
  CategoryRecord,
  ProductRecord,
  ProductStatus,
} from '../types/catalog';
import { sanitizeId, sanitizeSku } from './catalogStore';

export interface SpreadsheetRowPreview {
  rowNumber: number;
  sku: string;
  action: 'create' | 'update' | 'error';
  name?: string;
  categoryId?: string;
  description?: string;
  priceAed?: number;
  stockQuantity?: number;
  availability?: AvailabilityStatus;
  status?: ProductStatus;
  images?: string[];
  notes?: string;
  collectionTag?: string;
  featured?: boolean;
  isNewArrival?: boolean;
  isPopular?: boolean;
  errors: string[];
  warnings: string[];
  mergedPreview?: ProductRecord;
}

const VALID_AVAILABILITY: AvailabilityStatus[] = [
  'in_stock',
  'low_stock',
  'out_of_stock',
  'pending_review',
];
const VALID_STATUS: ProductStatus[] = ['draft', 'published', 'archived'];

const TEMPLATE_COLUMNS = [
  'SKU',
  'Name',
  'Category',
  'Description',
  'Price (AED)',
  'Stock',
  'Availability',
  'Status',
  'Collection',
  'Featured',
  'New Arrival',
  'Popular',
  'Images',
  'Notes',
];

function cleanCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function parseBool(val: string): boolean | undefined {
  const lower = val.toLowerCase();
  if (['true', 'yes', '1', 'y'].includes(lower)) return true;
  if (['false', 'no', '0', 'n'].includes(lower)) return false;
  return undefined;
}

function resolveCategoryId(raw: string, categories: CategoryRecord[]): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const match = categories.find(
    (c) =>
      c.id.toLowerCase() === lower ||
      c.slug.toLowerCase() === lower ||
      c.name.toLowerCase() === lower,
  );
  return match ? match.id : null;
}

export function exportProductsToSpreadsheet(
  products: ProductRecord[],
  categories: CategoryRecord[],
  format: 'xlsx' | 'csv',
): void {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const rows = products.map((p) => ({
    SKU: p.sku,
    Name: p.name,
    Category: catMap.get(p.categoryId) ?? p.categoryId,
    Description: p.description ?? '',
    'Price (AED)':
      typeof p.priceAed === 'number' && p.priceAed > 0 ? p.priceAed : '',
    Stock:
      typeof p.stockQuantity === 'number' ? p.stockQuantity : '',
    Availability: p.availability,
    Status: p.status,
    Collection: p.collectionTag ?? '',
    Featured: p.featured ? 'yes' : 'no',
    'New Arrival': p.isNewArrival ? 'yes' : 'no',
    Popular: p.isPopular ? 'yes' : 'no',
    Images: p.images.join(' | '),
    Notes: p.notes ?? '',
  }));

  const sheet = XLSX.utils.json_to_sheet(rows, { header: TEMPLATE_COLUMNS });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Products');
  const stamp = new Date().toISOString().slice(0, 10);
  if (format === 'csv') {
    XLSX.writeFile(wb, `alishas-collection-products-${stamp}.csv`, { bookType: 'csv' });
  } else {
    XLSX.writeFile(wb, `alishas-collection-products-${stamp}.xlsx`);
  }
}

export function downloadSampleTemplate(format: 'xlsx' | 'csv'): void {
  const sampleRows = [
    {
      SKU: 'AC-TEMP-001',
      Name: 'Product 001',
      Category: 'Hand Bags',
      Description: '',
      'Price (AED)': '',
      Stock: '',
      Availability: 'pending_review',
      Status: 'draft',
      Collection: 'New Collection',
      Featured: 'no',
      'New Arrival': 'yes',
      Popular: 'no',
      Images: '/assets/products/ac-temp-001.jpg',
      Notes: 'Blank cells will never overwrite existing values during import.',
    },
    {
      SKU: 'AC-PERF-001',
      Name: 'Soul',
      Category: 'Perfumes',
      Description: '',
      'Price (AED)': '',
      Stock: '',
      Availability: 'pending_review',
      Status: 'draft',
      Collection: 'Soul & Swag',
      Featured: 'yes',
      'New Arrival': 'yes',
      Popular: 'yes',
      Images: '/assets/aistudio/Gemini_Generated_Image_is2s3yis2s3yis2s_eee34bc5.jpg',
      Notes: 'Enter AED price and change Status to published when ready.',
    },
  ];
  const sheet = XLSX.utils.json_to_sheet(sampleRows, { header: TEMPLATE_COLUMNS });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Template');
  if (format === 'csv') {
    XLSX.writeFile(wb, 'alishas-collection-template.csv', { bookType: 'csv' });
  } else {
    XLSX.writeFile(wb, 'alishas-collection-template.xlsx');
  }
}

function getField(row: Record<string, unknown>, aliases: string[]): string {
  const keys = Object.keys(row);
  for (const alias of aliases) {
    const found = keys.find((k) => k.trim().toLowerCase() === alias.toLowerCase());
    if (found) return cleanCell(row[found]);
  }
  return '';
}

export async function parseSpreadsheetForImport(
  file: File,
  existingProducts: ProductRecord[],
  categories: CategoryRecord[],
): Promise<SpreadsheetRowPreview[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded file contains no worksheets.');
  }
  const sheet = wb.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });

  const existingBySku = new Map(existingProducts.map((p) => [p.sku.toUpperCase(), p]));
  const seenInFile = new Set<string>();

  return rawRows.map((row, idx): SpreadsheetRowPreview => {
    const rowNumber = idx + 2;
    const errors: string[] = [];
    const warnings: string[] = [];

    const rawSku = getField(row, ['SKU', 'Product Code', 'Code', 'sku']);
    const sku = sanitizeSku(rawSku);
    if (!sku) {
      errors.push('Missing unique SKU / Product Code.');
    } else if (seenInFile.has(sku)) {
      errors.push(`Duplicate SKU "${sku}" appears earlier in this file.`);
    } else {
      seenInFile.add(sku);
    }

    const existing = sku ? existingBySku.get(sku) : undefined;
    const rawName = getField(row, ['Name', 'Product Name', 'Temporary Name']);
    const rawCategory = getField(row, ['Category', 'Category ID', 'Category Name']);
    const rawDescription = getField(row, ['Description']);
    const rawPrice = getField(row, ['Price (AED)', 'Price', 'Selling Price', 'AED']);
    const rawStock = getField(row, ['Stock', 'Stock Quantity', 'Qty', 'Quantity']);
    const rawAvailability = getField(row, ['Availability', 'Stock Status']);
    const rawStatus = getField(row, ['Status', 'Product Status']);
    const rawCollection = getField(row, ['Collection', 'Collection Tag']);
    const rawFeatured = getField(row, ['Featured']);
    const rawNewArrival = getField(row, ['New Arrival', 'Is New Arrival']);
    const rawPopular = getField(row, ['Popular', 'Is Popular']);
    const rawImages = getField(row, ['Images', 'Image', 'Image URL']);
    const rawNotes = getField(row, ['Notes', 'Additional Notes']);

    const parsed: Partial<SpreadsheetRowPreview> = {};

    if (rawName) parsed.name = rawName.slice(0, 140);
    if (rawDescription) parsed.description = rawDescription.slice(0, 2000);
    if (rawCollection) parsed.collectionTag = rawCollection.slice(0, 80);
    if (rawNotes) parsed.notes = rawNotes.slice(0, 1000);

    if (rawCategory) {
      const resolved = resolveCategoryId(rawCategory, categories);
      if (resolved) {
        parsed.categoryId = resolved;
      } else {
        warnings.push(`Unknown category "${rawCategory}" — keeping existing or routing to Uncategorized.`);
        if (!existing) parsed.categoryId = 'uncategorized';
      }
    }

    if (rawPrice) {
      const num = Number(rawPrice.replace(/[^0-9.\-]/g, ''));
      if (Number.isNaN(num) || num <= 0) {
        errors.push(`Invalid price "${rawPrice}" (must be positive number, never 0).`);
      } else {
        parsed.priceAed = Math.round(num * 100) / 100;
      }
    }

    if (rawStock) {
      const num = Number(rawStock);
      if (Number.isNaN(num) || num < 0 || !Number.isInteger(num)) {
        errors.push(`Invalid stock count "${rawStock}" (must be whole number >= 0).`);
      } else {
        parsed.stockQuantity = num;
      }
    }

    if (rawAvailability) {
      const normalized = rawAvailability.toLowerCase().replace(/\s+/g, '_');
      if (VALID_AVAILABILITY.includes(normalized as AvailabilityStatus)) {
        parsed.availability = normalized as AvailabilityStatus;
      } else {
        warnings.push(`Unknown availability "${rawAvailability}".`);
      }
    }

    if (rawStatus) {
      const normalized = rawStatus.toLowerCase();
      if (VALID_STATUS.includes(normalized as ProductStatus)) {
        parsed.status = normalized as ProductStatus;
      } else {
        warnings.push(`Unknown status "${rawStatus}".`);
      }
    }

    if (rawFeatured) {
      const b = parseBool(rawFeatured);
      if (b !== undefined) parsed.featured = b;
    }
    if (rawNewArrival) {
      const b = parseBool(rawNewArrival);
      if (b !== undefined) parsed.isNewArrival = b;
    }
    if (rawPopular) {
      const b = parseBool(rawPopular);
      if (b !== undefined) parsed.isPopular = b;
    }

    if (rawImages) {
      const split = rawImages
        .split(/\s*\|\s*|\s*,\s*(?=\/|https?:)/)
        .map((s) => s.trim())
        .filter((s) => s.startsWith('/') || s.startsWith('https://') || s.startsWith('http://'))
        .slice(0, 10);
      if (split.length > 0) {
        parsed.images = split;
      } else {
        warnings.push('Ignored unsupported image URL format (use /, https://, or http://).');
      }
    }

    if (errors.length > 0) {
      return {
        rowNumber,
        sku: sku || '(blank)',
        action: 'error',
        ...parsed,
        errors,
        warnings,
      };
    }

    // Merge without EVER overwriting existing values with blank spreadsheet cells
    let mergedPreview: ProductRecord;
    if (existing) {
      mergedPreview = {
        ...existing,
        name: parsed.name ?? existing.name,
        categoryId: parsed.categoryId ?? existing.categoryId,
        description: parsed.description ?? existing.description,
        priceAed: parsed.priceAed ?? existing.priceAed,
        stockQuantity: parsed.stockQuantity ?? existing.stockQuantity,
        availability: parsed.availability ?? existing.availability,
        status: parsed.status ?? existing.status,
        collectionTag: parsed.collectionTag ?? existing.collectionTag,
        notes: parsed.notes ?? existing.notes,
        featured: parsed.featured ?? existing.featured,
        isNewArrival: parsed.isNewArrival ?? existing.isNewArrival,
        isPopular: parsed.isPopular ?? existing.isPopular,
        images: parsed.images && parsed.images.length > 0 ? parsed.images : existing.images,
      };
    } else {
      mergedPreview = {
        id: sanitizeId(sku),
        sku,
        name: parsed.name ?? sku,
        categoryId: parsed.categoryId ?? 'uncategorized',
        description: parsed.description ?? '',
        priceAed: parsed.priceAed ?? null,
        stockQuantity: parsed.stockQuantity ?? null,
        availability: parsed.availability ?? 'pending_review',
        status: parsed.status ?? 'draft',
        collectionTag: parsed.collectionTag ?? '',
        notes: parsed.notes ?? '',
        featured: parsed.featured ?? false,
        isNewArrival: parsed.isNewArrival ?? true,
        isPopular: parsed.isPopular ?? false,
        images: parsed.images ?? [],
        sourcePage: null,
        needsReview: true,
      };
    }

    // Never allow publishing an item without a valid positive price + category + image
    if (
      mergedPreview.status === 'published' &&
      (typeof mergedPreview.priceAed !== 'number' ||
        mergedPreview.priceAed <= 0 ||
        mergedPreview.categoryId === 'uncategorized' ||
        mergedPreview.images.length === 0)
    ) {
      mergedPreview.status = 'draft';
      warnings.push('Kept as Draft — Price (AED), Category, and Image are required to publish.');
    }

    if (!mergedPreview.priceAed) {
      warnings.push('Missing Price (AED)');
    }
    if (!mergedPreview.description) {
      warnings.push('Missing Description');
    }

    return {
      rowNumber,
      sku,
      action: existing ? 'update' : 'create',
      ...parsed,
      errors,
      warnings,
      mergedPreview,
    };
  });
}
