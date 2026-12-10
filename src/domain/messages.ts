import { codDue, linesTotal, orderTotal } from './order';
import type { Lang, Order } from './types';

/** Customers pay in taka, so messages to them always show BDT whatever the seller's display currency is. */
const taka = (n: number, lang: Lang): string => `৳${new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US', { maximumFractionDigits: 2 }).format(n)}`;
const count = (n: number, lang: Lang): string => new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US', { useGrouping: false }).format(n);

/**
 * The "your order is confirmed" message a seller sends back in chat.
 * Spelling out the cash-on-delivery amount before shipping is the cheapest way to cut refusals at the door.
 */
export function confirmationMessage(o: Order, paid: number, shopName: string, lang: Lang): string {
  const due = codDue(o, paid);
  // A pasted address usually names the district already; do not print it twice.
  const place = o.address.toLowerCase().includes(o.district.toLowerCase()) ? o.address : [o.address, o.district].filter(Boolean).join(', ');
  const items = o.lines.map((l) => `${count(l.qty, lang)}${l.unit === 'kg' ? (lang === 'bn' ? ' কেজি' : ' kg') : ''} × ${l.name} — ${taka(l.qty * l.price, lang)}`);
  if (lang === 'bn') {
    return [
      `প্রিয় ${o.customerName},`,
      `${shopName} থেকে আপনার অর্ডার #${count(o.no, lang)} কনফার্ম হয়েছে।`,
      '',
      ...items,
      ...(o.discount > 0 ? [`ছাড়: −${taka(o.discount, lang)}`] : []),
      `ডেলিভারি চার্জ: ${taka(o.deliveryCharge, lang)}`,
      `মোট: ${taka(orderTotal(o), lang)}`,
      ...(paid > 0 ? [`অগ্রিম পেয়েছি: ${taka(paid, lang)}`] : []),
      due > 0 ? `ডেলিভারির সময় দিতে হবে: ${taka(due, lang)}` : 'সম্পূর্ণ টাকা পরিশোধিত, ডেলিভারির সময় কিছু দিতে হবে না।',
      '',
      `ঠিকানা: ${place}`,
      `ফোন: ${o.phone}`,
      'কোনো তথ্য ভুল থাকলে এখনই জানান। পার্সেলটি গ্রহণ করবেন, ধন্যবাদ!',
    ].join('\n');
  }
  return [
    `Dear ${o.customerName},`,
    `Your order #${o.no} from ${shopName} is confirmed.`,
    '',
    ...items,
    ...(o.discount > 0 ? [`Discount: −${taka(o.discount, lang)}`] : []),
    `Delivery charge: ${taka(o.deliveryCharge, lang)}`,
    `Total: ${taka(orderTotal(o), lang)}`,
    ...(paid > 0 ? [`Advance received: ${taka(paid, lang)}`] : []),
    due > 0 ? `Cash on delivery: ${taka(due, lang)}` : 'Fully paid, nothing to pay on delivery.',
    '',
    `Deliver to: ${place}`,
    `Phone: ${o.phone}`,
    'If anything is wrong, please tell us now. Please receive the parcel when it arrives. Thank you!',
  ].join('\n');
}

/** Bangladeshi mobile number -> the international form WhatsApp links need (8801XXXXXXXXX). */
export const whatsappNumber = (phone: string): string => `88${phone}`;

/**
 * Quote a spreadsheet cell. A leading = + - @ would be run as a formula by Excel or Sheets when the
 * courier opens the file ("CSV injection"), and addresses are text typed by strangers, so those get a ' prefix.
 */
function cell(value: string | number): string {
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

const CSV_HEADER = ['Invoice', 'Name', 'Phone', 'Address', 'District', 'Area', 'COD Amount', 'Items', 'Goods Value', 'Note'];

/** Bulk-booking sheet in the column layout Bangladeshi couriers accept for upload. */
export function courierCsv(orders: readonly Order[], paidOf: (orderId: string) => number): string {
  const rows = orders.map((o) => [
    o.no,
    o.customerName,
    o.phone,
    o.address,
    o.district,
    o.area,
    codDue(o, paidOf(o.id)),
    o.lines.map((l) => `${l.qty}${l.unit === 'kg' ? 'kg' : ''}x ${l.name}`).join('; '),
    linesTotal(o.lines),
    o.note,
  ]);
  // The BOM makes Excel read Bangla names as UTF-8 instead of mojibake.
  return '\ufeff' + [CSV_HEADER, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}
