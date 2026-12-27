import {
  formatAed,
  WHATSAPP_NUMBER_DISPLAY,
  WHATSAPP_WA_BASE,
  type CartItem,
  type ProductRecord,
} from '../types/catalog';

function buildBaseUrl(rawNumber?: string): string {
  if (!rawNumber) return WHATSAPP_WA_BASE;
  const digits = rawNumber.replace(/[^\d]/g, '');
  if (!digits) return WHATSAPP_WA_BASE;
  return `https://wa.me/${digits}`;
}

export function buildWhatsAppOrderUrl(
  items: CartItem[],
  customerName: string,
  note?: string,
  whatsappNumber?: string,
): string {
  const validItems = items.filter((item) => item.quantity > 0);
  const pricedItems = validItems.filter(
    (item) => typeof item.priceAed === 'number' && item.priceAed > 0,
  );
  const enquiryCount = validItems.length - pricedItems.length;
  const pricedTotal = pricedItems.reduce(
    (sum, item) => sum + (item.priceAed as number) * item.quantity,
    0,
  );

  const lines: string[] = [
    "Hello Alisha's Collection,",
    '',
    'I would like to enquire / order these items:',
    '',
  ];

  if (customerName.trim()) {
    lines.push(`Name: ${customerName.trim()}`);
    lines.push('');
  }

  validItems.forEach((item, index) => {
    const hasPrice = typeof item.priceAed === 'number' && item.priceAed > 0;
    if (hasPrice) {
      const lineTotal = (item.priceAed as number) * item.quantity;
      lines.push(
        `${index + 1}. ${item.name} (${item.sku})`,
        `   Qty: ${item.quantity} × ${formatAed(item.priceAed)} = ${formatAed(lineTotal)}`,
      );
    } else {
      lines.push(
        `${index + 1}. ${item.name} (${item.sku})`,
        `   Qty: ${item.quantity} · Price on enquiry`,
      );
    }
  });

  lines.push('');
  if (pricedItems.length > 0 && enquiryCount === 0) {
    lines.push(`Total Amount: ${formatAed(pricedTotal)}`);
  } else if (pricedItems.length > 0 && enquiryCount > 0) {
    lines.push(
      `Priced Subtotal: ${formatAed(pricedTotal)} (+ ${enquiryCount} item${enquiryCount === 1 ? '' : 's'} to be quoted)`,
    );
  } else {
    lines.push('Prices: Please share current AED prices and availability.');
  }

  if (note && note.trim()) {
    lines.push('');
    lines.push(`Note: ${note.trim()}`);
  }

  lines.push('');
  lines.push('Please confirm availability and delivery details in the UAE. Thank you!');

  return `${buildBaseUrl(whatsappNumber)}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildWhatsAppProductEnquiryUrl(
  product: Pick<ProductRecord, 'name' | 'sku' | 'priceAed'>,
  whatsappNumber?: string,
): string {
  const priceLine =
    typeof product.priceAed === 'number' && product.priceAed > 0
      ? `Listed Price: ${formatAed(product.priceAed)}`
      : 'Price: Please share current AED price and availability.';

  const lines = [
    "Hello Alisha's Collection,",
    '',
    `I would like to enquire about: ${product.name} (${product.sku}).`,
    priceLine,
    '',
    'Could you share more details?',
  ];

  return `${buildBaseUrl(whatsappNumber)}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildWhatsAppGeneralEnquiryUrl(
  subject?: string,
  whatsappNumber?: string,
): string {
  const message = subject
    ? `Hello Alisha's Collection, I would like to enquire about ${subject}.`
    : `Hello Alisha's Collection, I would like to enquire about your current collection.`;
  return `${buildBaseUrl(whatsappNumber)}?text=${encodeURIComponent(message)}`;
}

export function formatWhatsAppNumber(raw?: string): string {
  if (!raw) return WHATSAPP_NUMBER_DISPLAY;
  const digits = raw.replace(/[^\d]/g, '');
  if (digits === '971503749484') return WHATSAPP_NUMBER_DISPLAY;
  return raw;
}
