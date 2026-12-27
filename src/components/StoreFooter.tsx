import { MessageCircle } from 'lucide-react';
import { buildWhatsAppGeneralEnquiryUrl, formatWhatsAppNumber } from '../lib/whatsapp';
import { BRAND_LOGO_URL, type CategoryRecord } from '../types/catalog';
import type { ActiveRoute } from './StoreHeader';

interface StoreFooterProps {
  categories: CategoryRecord[];
  whatsappNumber?: string;
  onNavigate: (route: ActiveRoute) => void;
}

export function StoreFooter({ categories, whatsappNumber, onNavigate }: StoreFooterProps) {
  const mainCategories = categories.filter((c) => !c.isReviewBucket);

  return (
    <footer className="relative isolate bg-white border-t border-charcoal">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
          {/* Original Brand Logo — kept strictly untouched on pure white */}
          <div className="md:col-span-4 space-y-5">
            <img
              src={BRAND_LOGO_URL}
              alt="Alisha's Collection"
              className="h-12 w-auto object-contain brand-logo-original"
              referrerPolicy="no-referrer"
            />
            <p className="text-sm text-ink-muted leading-relaxed max-w-xs">
              UAE boutique specializing in luxury fashion, handbags, heels, watches, jewellery, sunglasses, wallets, beauty, and signature fragrances.
            </p>
            <a
              href={buildWhatsAppGeneralEnquiryUrl(undefined, whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-rose-deep transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-rose" strokeWidth={1.6} />
              <span className="tabular-nums">{formatWhatsAppNumber(whatsappNumber)}</span>
            </a>
          </div>

          <div className="md:col-span-3 space-y-4">
            <h3 className="text-[11px] font-sans font-semibold tracking-[0.16em] uppercase text-ink">
              Fashion &amp; Accessories
            </h3>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              {mainCategories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'category', slug: cat.slug })}
                    className="hover:text-ink transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-4">
            <h3 className="text-[11px] font-sans font-semibold tracking-[0.16em] uppercase text-ink">
              Fragrance &amp; Beauty
            </h3>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              {mainCategories.slice(6, 12).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'category', slug: cat.slug })}
                    className="hover:text-ink transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-4">
            <h3 className="text-[11px] font-sans font-semibold tracking-[0.16em] uppercase text-ink">
              Boutique
            </h3>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'home' })}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'soul-and-swag' })}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Soul &amp; Swag
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'catalogue' })}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Full Catalogue
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'admin' })}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Admin Console
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
