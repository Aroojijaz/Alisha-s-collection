import { useEffect, useState } from 'react';
import { ArrowLeft, MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import {
  buildWhatsAppGeneralEnquiryUrl,
  buildWhatsAppProductEnquiryUrl,
} from '../lib/whatsapp';
import {
  DEFAULT_HERO_VIDEO,
  formatAed,
  POUCH_IMAGE,
  SOUL_IMAGE,
  SWAG_COMMERCIAL_VIDEO,
  SWAG_IMAGE,
  type ProductRecord,
  type StoreSettings,
} from '../types/catalog';
import { Reveal } from './Reveal';
import type { ActiveRoute } from './StoreHeader';

interface SoulAndSwagPageProps {
  settings: StoreSettings;
  publishedProducts: ProductRecord[];
  bagQuantities?: Map<string, number>;
  onNavigate: (route: ActiveRoute) => void;
  onAddToCart: (product: ProductRecord) => void;
  onUpdateQty?: (productId: string, delta: number) => void;
}

export function SoulAndSwagPage({
  settings,
  publishedProducts,
  bagQuantities,
  onNavigate,
  onAddToCart,
  onUpdateQty,
}: SoulAndSwagPageProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const soulPublished = publishedProducts.find((p) => p.sku === 'AC-PERF-001');
  const swagPublished = publishedProducts.find((p) => p.sku === 'AC-PERF-002');

  return (
    <div className="bg-white">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-10 pb-20">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="inline-flex items-center gap-2 text-xs tracking-[0.1em] uppercase text-ink-muted hover:text-ink transition-colors mb-10 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>

        <div className="max-w-2xl pb-12 border-b border-[#EAE2E5] mb-14">
          <p className="text-[11px] tracking-[0.22em] uppercase text-rose mb-3">
            Signature Fragrance Line
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-normal text-ink">
            Soul &amp; Swag
          </h1>
          <p className="mt-4 text-sm sm:text-base text-ink-muted leading-relaxed">
            Our two signature perfume releases presented with natural woven drawstring packaging. Add either fragrance&mdash;or combine with other boutique pieces&mdash;to your bag for a single WhatsApp enquiry or order.
          </p>
        </div>

        {/* SOUL */}
        <Reveal>
          <section className="relative isolate grid grid-cols-1 lg:grid-cols-12 border border-[#EAE2E5] mb-16">
            <div className="lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[480px] overflow-hidden bg-blush">
              {!reducedMotion ? (
                <video
                  src={settings.heroVideoUrl || DEFAULT_HERO_VIDEO}
                  poster={SOUL_IMAGE}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={SOUL_IMAGE}
                  alt="Soul perfume campaign"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>

            <div className="lg:col-span-5 p-8 sm:p-12 bg-blush flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <p className="font-mono text-xs text-rose-deep">AC-PERF-001</p>
                <h2 className="font-serif text-5xl font-normal text-ink">SOUL</h2>
                <p className="text-sm text-ink-muted leading-relaxed">
                  For Her &mdash; showcased in soft cream and blush drapery with signature woven drawstring pouch.
                </p>
                <div className="grid grid-cols-2 gap-4 pt-4">
                  <div className="aspect-square overflow-hidden bg-white">
                    <img
                      src={SOUL_IMAGE}
                      alt="Soul perfume bottle"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="aspect-square overflow-hidden bg-white">
                    <img
                      src={POUCH_IMAGE}
                      alt="Soul woven drawstring pouch"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[#DFCFD5] flex flex-wrap items-center justify-between gap-4">
                <span className="text-base font-medium text-ink tabular-nums">
                  {soulPublished?.priceAed && soulPublished.priceAed > 0
                    ? formatAed(soulPublished.priceAed)
                    : 'Price on enquiry'}
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {soulPublished && soulPublished.availability !== 'out_of_stock' && (() => {
                    const soulQty = bagQuantities?.get(soulPublished.id) ?? 0;
                    return soulQty > 0 ? (
                      <div className="inline-flex items-center border border-charcoal bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty?.(soulPublished.id, -1)}
                          className="w-10 h-10 flex items-center justify-center bg-blush/60 text-charcoal hover:bg-charcoal hover:text-white transition-colors cursor-pointer"
                          aria-label="Remove one Soul from bag"
                        >
                          <Minus className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                        <span className="px-4 text-xs font-semibold text-ink tabular-nums">
                          {soulQty} in bag
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty?.(soulPublished.id, 1)}
                          className="w-10 h-10 flex items-center justify-center bg-charcoal text-white hover:bg-rose-deep transition-colors cursor-pointer"
                          aria-label="Add one more Soul to bag"
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAddToCart(soulPublished)}
                        className="inline-flex items-center gap-2 px-6 py-3 bg-rose-deep text-white text-xs font-medium tracking-[0.12em] uppercase hover:bg-[#7D5365] transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add to Bag</span>
                      </button>
                    );
                  })()}
                  <a
                    href={buildWhatsAppProductEnquiryUrl(
                      {
                        name: soulPublished?.name || 'Soul',
                        sku: soulPublished?.sku || 'AC-PERF-001',
                        priceAed: soulPublished?.priceAed ?? null,
                      },
                      settings.whatsappNumber,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 px-5 py-3 text-xs font-medium tracking-[0.12em] uppercase transition-colors ${
                      soulPublished && soulPublished.availability !== 'out_of_stock'
                        ? 'border border-charcoal text-charcoal hover:bg-white'
                        : 'bg-charcoal text-white hover:bg-rose-deep'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Enquire</span>
                  </a>
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        {/* SWAG */}
        <Reveal delayMs={80}>
          <section className="relative isolate grid grid-cols-1 lg:grid-cols-12 border border-[#EAE2E5]">
            <div className="lg:col-span-5 order-2 lg:order-1 p-8 sm:p-12 bg-white flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <p className="font-mono text-xs text-rose-deep">AC-PERF-002</p>
                <h2 className="font-serif text-5xl font-normal text-ink">SWAG</h2>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Parfums Essence &mdash; rich amber glass flacon paired with our signature woven drawstring pouch.
                </p>
                <div className="grid grid-cols-2 gap-4 pt-4">
                  <div className="aspect-square overflow-hidden bg-blush">
                    <img
                      src={SWAG_IMAGE}
                      alt="Swag perfume bottle"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="aspect-square overflow-hidden bg-blush">
                    <img
                      src={POUCH_IMAGE}
                      alt="Swag woven drawstring pouch"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[#EAE2E5] flex flex-wrap items-center justify-between gap-4">
                <span className="text-base font-medium text-ink tabular-nums">
                  {swagPublished?.priceAed && swagPublished.priceAed > 0
                    ? formatAed(swagPublished.priceAed)
                    : 'Price on enquiry'}
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {swagPublished && swagPublished.availability !== 'out_of_stock' && (() => {
                    const swagQty = bagQuantities?.get(swagPublished.id) ?? 0;
                    return swagQty > 0 ? (
                      <div className="inline-flex items-center border border-charcoal bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty?.(swagPublished.id, -1)}
                          className="w-10 h-10 flex items-center justify-center bg-blush/60 text-charcoal hover:bg-charcoal hover:text-white transition-colors cursor-pointer"
                          aria-label="Remove one Swag from bag"
                        >
                          <Minus className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                        <span className="px-4 text-xs font-semibold text-ink tabular-nums">
                          {swagQty} in bag
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty?.(swagPublished.id, 1)}
                          className="w-10 h-10 flex items-center justify-center bg-charcoal text-white hover:bg-rose-deep transition-colors cursor-pointer"
                          aria-label="Add one more Swag to bag"
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAddToCart(swagPublished)}
                        className="inline-flex items-center gap-2 px-6 py-3 bg-rose-deep text-white text-xs font-medium tracking-[0.12em] uppercase hover:bg-[#7D5365] transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add to Bag</span>
                      </button>
                    );
                  })()}
                  <a
                    href={buildWhatsAppProductEnquiryUrl(
                      {
                        name: swagPublished?.name || 'Swag',
                        sku: swagPublished?.sku || 'AC-PERF-002',
                        priceAed: swagPublished?.priceAed ?? null,
                      },
                      settings.whatsappNumber,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 px-5 py-3 text-xs font-medium tracking-[0.12em] uppercase transition-colors ${
                      swagPublished && swagPublished.availability !== 'out_of_stock'
                        ? 'border border-charcoal text-charcoal hover:bg-blush'
                        : 'bg-charcoal text-white hover:bg-rose-deep'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Enquire</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 order-1 lg:order-2 aspect-[16/10] lg:aspect-auto lg:min-h-[480px] overflow-hidden bg-charcoal">
              {!reducedMotion ? (
                <video
                  src={SWAG_COMMERCIAL_VIDEO}
                  poster={SWAG_IMAGE}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={SWAG_IMAGE}
                  alt="Swag perfume campaign"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>
          </section>
        </Reveal>

        <div className="mt-16 text-center">
          <a
            href={buildWhatsAppGeneralEnquiryUrl('Soul & Swag Fragrance Duo', settings.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-8 py-3.5 border border-charcoal text-charcoal text-xs font-medium tracking-[0.14em] uppercase hover:bg-blush transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Enquire About Both Fragrances</span>
          </a>
        </div>
      </div>
    </div>
  );
}
