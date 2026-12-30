import { useEffect, useState } from 'react';
import { ArrowLeft, Check, MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { buildWhatsAppProductEnquiryUrl } from '../lib/whatsapp';
import { formatAed, type CategoryRecord, type ProductRecord } from '../types/catalog';
import { ProductCard } from './ProductCard';
import type { ActiveRoute } from './StoreHeader';

interface ProductDetailPageProps {
  product: ProductRecord;
  categories: CategoryRecord[];
  relatedProducts: ProductRecord[];
  whatsappNumber?: string;
  bagQuantities?: Map<string, number>;
  onNavigate: (route: ActiveRoute) => void;
  onAddToCart: (product: ProductRecord, quantity: number, openDrawer?: boolean) => void;
  onUpdateQty?: (productId: string, delta: number) => void;
  onSelectProduct: (product: ProductRecord) => void;
}

const AVAILABILITY_LABELS: Record<ProductRecord['availability'], string> = {
  in_stock: 'In Stock',
  low_stock: 'Limited Availability',
  out_of_stock: 'Currently Unavailable',
  pending_review: 'Available on Enquiry',
};

export function ProductDetailPage({
  product,
  categories,
  relatedProducts,
  whatsappNumber,
  bagQuantities,
  onNavigate,
  onAddToCart,
  onUpdateQty,
  onSelectProduct,
}: ProductDetailPageProps) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setActiveImageIdx(0);
    setQuantity(1);
    setAddedFeedback(false);
  }, [product.id]);

  const category = categories.find((c) => c.id === product.categoryId);
  const images = product.images.length > 0 ? product.images : [''];
  const currentImage = images[Math.min(activeImageIdx, images.length - 1)] ?? '';
  const hasPrice = typeof product.priceAed === 'number' && product.priceAed > 0;
  const isOutOfStock = product.availability === 'out_of_stock';
  const currentBagQty = bagQuantities?.get(product.id) ?? 0;

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart(product, quantity, true);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="bg-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-12">
        <div className="flex items-center gap-2 text-xs text-ink-muted mb-8">
          <button
            type="button"
            onClick={() =>
              category
                ? onNavigate({ page: 'category', slug: category.slug })
                : onNavigate({ page: 'catalogue' })
            }
            className="inline-flex items-center gap-1.5 tracking-[0.08em] uppercase hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{category?.name ?? 'Store'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-square w-full overflow-hidden bg-blush border border-[#EAE2E5]">
              {currentImage ? (
                <img
                  src={currentImage}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-ink-muted text-sm">
                  Image unavailable
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-3">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-square overflow-hidden border transition-opacity cursor-pointer ${
                      idx === activeImageIdx
                        ? 'border-charcoal opacity-100'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-full h-full object-cover bg-blush"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase / Multi-Item WhatsApp Bag Module */}
          <div className="lg:col-span-5 lg:sticky lg:top-[92px] space-y-6">
            <div className="space-y-2 border-b border-[#EAE2E5] pb-6">
              <p className="text-[11px] tracking-[0.14em] uppercase text-rose-deep">
                {category?.name ?? 'Collection'}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-normal text-ink leading-tight">
                {product.name}
              </h1>
              <p className="text-xl sm:text-2xl font-medium text-ink tabular-nums pt-2">
                {hasPrice ? formatAed(product.priceAed) : 'Price on enquiry'}
              </p>
              <p className="text-xs text-ink-muted pt-0.5">
                {AVAILABILITY_LABELS[product.availability]}
                {typeof product.stockQuantity === 'number' && !isOutOfStock
                  ? ` · ${product.stockQuantity} available`
                  : ''}
                {' · '}
                <span className="font-mono text-[11px]">Ref: {product.sku}</span>
              </p>
            </div>

            {product.description && (
              <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            )}

            {!isOutOfStock && (
              <div className="space-y-4 pt-1">
                <div className="flex items-center gap-5">
                  <span className="text-xs tracking-[0.12em] uppercase text-ink-muted">Quantity</span>
                  <div className="inline-flex items-center border border-[#DCD1D5] bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-10 h-10 flex items-center justify-center text-ink hover:bg-blush cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-medium tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="w-10 h-10 flex items-center justify-center text-ink hover:bg-blush cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {currentBagQty > 0 && (
                    <span className="text-xs font-medium text-ink bg-blush px-2.5 py-1 tabular-nums">
                      {currentBagQty} in bag
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 bg-rose-deep text-white text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#7D5365] transition-colors cursor-pointer"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added to Bag</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>
                        {hasPrice
                          ? `Add to Bag — ${formatAed((product.priceAed ?? 0) * quantity)}`
                          : 'Add to Bag (Multi-Item WhatsApp)'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}

            <a
              href={buildWhatsAppProductEnquiryUrl(product, whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 border border-charcoal text-charcoal text-xs font-medium tracking-[0.14em] uppercase hover:bg-blush transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Quick WhatsApp Enquiry</span>
            </a>

            <p className="text-xs text-ink-muted leading-relaxed pt-4 border-t border-[#EAE2E5]">
              Add multiple items to your bag to send everything together in one WhatsApp message, or enquire directly about this piece.
            </p>
          </div>
        </div>

        {/* Related products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#EAE2E5]">
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-ink mb-8">
              More from this Collection
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {relatedProducts.slice(0, 4).map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  categoryName={categories.find((c) => c.id === p.categoryId)?.name ?? 'Collection'}
                  whatsappNumber={whatsappNumber}
                  quantityInBag={bagQuantities?.get(p.id) ?? 0}
                  onSelect={onSelectProduct}
                  onAddToCart={(item) => onAddToCart(item, 1, false)}
                  onUpdateQty={onUpdateQty}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
