import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { formatAed, type ProductRecord } from '../types/catalog';

interface ProductCardProps {
  product: ProductRecord;
  categoryName: string;
  whatsappNumber?: string;
  quantityInBag?: number;
  onSelect: (product: ProductRecord) => void;
  onAddToCart: (product: ProductRecord) => void;
  onUpdateQty?: (productId: string, delta: number) => void;
}

export function ProductCard({
  product,
  categoryName,
  quantityInBag = 0,
  onSelect,
  onAddToCart,
  onUpdateQty,
}: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const primaryImage = product.images[0] ?? '';
  const hasPrice = typeof product.priceAed === 'number' && product.priceAed > 0;
  const isOutOfStock = product.availability === 'out_of_stock';

  const handleDecrement = () => {
    if (onUpdateQty) {
      onUpdateQty(product.id, -1);
    }
  };

  const handleIncrement = () => {
    if (isOutOfStock) return;
    if (onUpdateQty) {
      onUpdateQty(product.id, 1);
    } else {
      onAddToCart(product);
    }
  };

  return (
    <article className="group flex flex-col h-full bg-white border border-[#EAE2E5] hover:border-[#C9B3BC] transition-colors">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative block w-full aspect-square overflow-hidden bg-blush cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-charcoal"
        aria-label={`View ${product.name}`}
      >
        {primaryImage && !imgError ? (
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-blush">
            <span className="font-serif text-lg text-ink">{product.name}</span>
          </div>
        )}

        {quantityInBag > 0 && (
          <span className="absolute top-2.5 right-2.5 bg-charcoal text-white text-[10px] font-medium px-2 py-0.5 tabular-nums">
            {quantityInBag} in bag
          </span>
        )}
      </button>

      <div className="flex flex-col flex-1 p-3 sm:p-4">
        <p className="text-[10px] tracking-[0.08em] uppercase text-ink-muted">
          {categoryName}
        </p>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="mt-1 text-left text-[13px] sm:text-[14px] font-medium text-ink leading-snug hover:text-rose-deep transition-colors cursor-pointer"
        >
          {product.name}
        </button>

        {product.description && (
          <p className="mt-1 text-[11px] sm:text-xs text-ink-muted leading-snug">
            {product.description}
          </p>
        )}

        <div className="mt-auto pt-3 space-y-2.5">
          <p className="text-[13px] sm:text-sm font-semibold text-ink tabular-nums">
            {hasPrice ? (
              formatAed(product.priceAed)
            ) : (
              <span className="font-normal text-ink-muted">Price on enquiry</span>
            )}
          </p>

          {isOutOfStock ? (
            <button
              type="button"
              disabled
              className="w-full py-2.5 px-3 text-[11px] font-medium tracking-[0.08em] uppercase border border-[#E2D6DA] text-ink-muted opacity-50 cursor-not-allowed"
            >
              Out of Stock
            </button>
          ) : quantityInBag > 0 ? (
            <div className="w-full flex items-center justify-between border border-charcoal bg-white">
              <button
                type="button"
                onClick={handleDecrement}
                className="w-10 h-9 flex items-center justify-center bg-blush/60 text-charcoal hover:bg-charcoal hover:text-white transition-colors cursor-pointer"
                aria-label={`Remove one ${product.name} from bag`}
              >
                <Minus className="w-3.5 h-3.5" strokeWidth={2} />
              </button>
              <span className="text-[11px] font-semibold text-ink tabular-nums select-none">
                {quantityInBag} in bag
              </span>
              <button
                type="button"
                onClick={handleIncrement}
                className="w-10 h-9 flex items-center justify-center bg-charcoal text-white hover:bg-rose-deep transition-colors cursor-pointer"
                aria-label={`Add one more ${product.name} to bag`}
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-[11px] font-medium tracking-[0.08em] uppercase border border-[#D4C5CB] bg-white text-ink hover:bg-charcoal hover:text-white hover:border-charcoal transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Add to Bag</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
