import { MessageCircle } from 'lucide-react';
import { buildWhatsAppGeneralEnquiryUrl, formatWhatsAppNumber } from '../lib/whatsapp';
import { BRAND_LOGO_URL, type CategoryRecord } from '../types/catalog';
import type { ActiveRoute } from './StoreHeader';

interface StoreFooterProps {
  categories: CategoryRecord[];
  whatsappNumber?: string;
  onNavigate: (route: ActiveRoute) => void;
}

export function StoreFooter({ whatsappNumber, onNavigate }: StoreFooterProps) {
  const essentialLinks: Array<{ label: string; onClick: () => void }> = [
    { label: 'Store', onClick: () => onNavigate({ page: 'home' }) },
    { label: 'All Products', onClick: () => onNavigate({ page: 'catalogue' }) },
    { label: 'Soul & Swag', onClick: () => onNavigate({ page: 'soul-and-swag' }) },
    { label: 'Admin Console', onClick: () => onNavigate({ page: 'admin' }) },
  ];

  return (
    <footer className="relative isolate bg-white border-t border-[#E6DCE0]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          {/* Original Brand Logo + 1-line description */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left gap-2.5">
            <img
              src={BRAND_LOGO_URL}
              alt="Alisha's Collection"
              className="h-9 sm:h-10 w-auto object-contain brand-logo-original"
              referrerPolicy="no-referrer"
            />
            <p className="text-xs text-ink-muted max-w-xs leading-relaxed">
              Curated luxury fashion, handbags, beauty &amp; fragrances across the UAE.
            </p>
          </div>

          {/* Essential links only — clean compact row on mobile and desktop */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center md:justify-end gap-x-6 gap-y-2.5 text-xs font-medium text-ink"
          >
            {essentialLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="hover:text-rose-deep transition-colors whitespace-nowrap cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <a
              href={buildWhatsAppGeneralEnquiryUrl(undefined, whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-ink hover:text-rose-deep transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 text-rose-deep" strokeWidth={1.7} />
              <span className="tabular-nums">{formatWhatsAppNumber(whatsappNumber)}</span>
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
