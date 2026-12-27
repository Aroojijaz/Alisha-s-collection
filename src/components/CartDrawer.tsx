import { useEffect, useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { buildWhatsAppOrderUrl, formatWhatsAppNumber } from '../lib/whatsapp';
import { formatAed, type CartItem } from '../types/catalog';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  whatsappNumber?: string;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  open,
  items,
  whatsappNumber,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [orderNote, setOrderNote] = useState('');

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const validItems = items.filter((i) => i.quantity > 0);
  const pricedItems = validItems.filter(
    (i) => typeof i.priceAed === 'number' && i.priceAed > 0,
  );
  const enquiryCount = validItems.length - pricedItems.length;
  const totalPricedAmount = pricedItems.reduce(
    (sum, item) => sum + (item.priceAed as number) * item.quantity,
    0,
  );
  const totalQty = validItems.reduce((s, i) => s + i.quantity, 0);
  const whatsappUrl = buildWhatsAppOrderUrl(validItems, customerName, orderNote, whatsappNumber);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-charcoal/45"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="relative w-full max-w-md bg-white h-full flex flex-col border-l border-[#EAE2E5]"
        role="dialog"
        aria-label="WhatsApp Shopping Bag"
      >
        <div className="px-6 py-5 border-b border-[#EAE2E5] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-charcoal" strokeWidth={1.6} />
            <h2 className="font-serif text-2xl font-normal text-ink">Your Bag</h2>
            <span className="text-xs text-ink-muted tabular-nums">({totalQty})</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center text-ink-muted hover:text-ink transition-colors cursor-pointer"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {validItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-9 h-9 text-rose mb-4" strokeWidth={1.4} />
              <p className="font-serif text-2xl text-ink">Your bag is empty</p>
              <p className="text-xs text-ink-muted mt-2 max-w-xs leading-relaxed">
                Select one or multiple products from our store to send together in a single WhatsApp message.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EAE2E5]">
              {validItems.map((item) => {
                const hasPrice = typeof item.priceAed === 'number' && item.priceAed > 0;
                return (
                  <li key={item.productId} className="py-5 flex gap-4">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 object-cover bg-blush shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-medium text-ink leading-snug line-clamp-2">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId)}
                            className="text-ink-muted hover:text-red-700 transition-colors cursor-pointer p-1 shrink-0"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="font-mono text-[10px] text-ink-muted mt-0.5">{item.sku}</p>
                      </div>

                      <div className="flex items-center justify-between pt-3 gap-2">
                        <div className="inline-flex items-center border border-[#DCD1D5] bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, -1)}
                            className="w-7 h-7 flex items-center justify-center text-ink hover:bg-blush cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, 1)}
                            className="w-7 h-7 flex items-center justify-center text-ink hover:bg-blush cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-xs font-medium text-ink tabular-nums">
                          {hasPrice ? (
                            formatAed((item.priceAed as number) * item.quantity)
                          ) : (
                            <span className="font-normal text-ink-muted">Price on enquiry</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {validItems.length > 0 && (
          <div className="border-t border-[#EAE2E5] bg-blush px-6 py-5 space-y-4">
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="cart-customer-name"
                  className="block text-[11px] tracking-[0.1em] uppercase text-ink-muted mb-1"
                >
                  Your Name (optional)
                </label>
                <input
                  id="cart-customer-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3 py-2 bg-white border border-[#DFCFD5] text-sm text-ink focus:outline-none focus:border-charcoal"
                />
              </div>
              <div>
                <label
                  htmlFor="cart-order-note"
                  className="block text-[11px] tracking-[0.1em] uppercase text-ink-muted mb-1"
                >
                  Emirate / Size / Note (optional)
                </label>
                <input
                  id="cart-order-note"
                  type="text"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="e.g. Dubai, preferred size or shade"
                  className="w-full px-3 py-2 bg-white border border-[#DFCFD5] text-sm text-ink focus:outline-none focus:border-charcoal"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#DFCFD5] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs tracking-[0.1em] uppercase text-ink-muted">
                  {pricedItems.length > 0 && enquiryCount === 0
                    ? 'Total Amount'
                    : pricedItems.length > 0
                    ? 'Priced Subtotal'
                    : 'Pricing'}
                </span>
                <span className="text-sm sm:text-base font-medium text-ink tabular-nums text-right">
                  {pricedItems.length > 0
                    ? formatAed(totalPricedAmount)
                    : 'Confirmed on WhatsApp'}
                </span>
              </div>
              {enquiryCount > 0 && pricedItems.length > 0 && (
                <p className="text-[11px] text-ink-muted text-right">
                  + {enquiryCount} item{enquiryCount === 1 ? '' : 's'} to be quoted
                </p>
              )}
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-charcoal text-white text-xs font-medium tracking-[0.14em] uppercase hover:bg-rose-deep transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send {totalQty} {totalQty === 1 ? 'Item' : 'Items'} on WhatsApp</span>
            </a>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="font-mono text-[11px] text-ink-muted">
                {formatWhatsAppNumber(whatsappNumber)}
              </span>
              <button
                type="button"
                onClick={onClearCart}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#D4C5CB] text-xs font-medium text-charcoal hover:border-red-700 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>Clear Bag</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
