/**
 * Payment Check: read a mobile-money SMS (bKash / Nagad / Rocket) and sanity-check it.
 *
 * Honest scope: this cannot ask the provider whether a transaction is real — only the provider
 * can. It catches the mistakes and tricks a seller can catch from the text alone: a transaction
 * ID that was already used, an amount that does not match the order, a "sent" copy that names a
 * different receiving number, a stale date, a malformed ID. Formats are based on publicly
 * observed message layouts; Poshra is not affiliated with any provider.
 */
import type { Provider } from '@/domain/types';
import { findPhones } from './parseOrder';
import { normalize } from './text';

export type MfsProvider = Exclude<Provider, 'cash'>;

export interface ParsedPayment {
  provider: MfsProvider | null;
  /** 'in' = money-received alert on the seller's phone; 'out' = the customer's own "sent" copy. */
  direction: 'in' | 'out' | 'unknown';
  amount: number | null;
  /** Number the money came from. */
  sender: string;
  /** Number the money went to (only present on "sent" copies). */
  receiver: string;
  trxId: string;
  /** Transaction time if the message states one. */
  at: number | null;
}

const AMOUNT_RE = /(?:tk|bdt|৳)\.?\s*([\d,]+(?:\.\d{1,2})?)/g;
const TRX_RE = /(?:trx\s*id|txn\s*id|transaction\s*id)\s*[:#]?\s*([a-z0-9]{6,14})/i;
const DATE_RE = /(\d{1,2})[/-](\d{1,2}|[a-z]{3})[/-](\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/i;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Typical transaction-ID shapes, used only to warn. */
export const TRX_SHAPE: Record<MfsProvider, RegExp> = {
  bkash: /^[A-Z0-9]{10}$/,
  nagad: /^[A-Z0-9]{8}$/,
  rocket: /^\d{10}$/,
};

function detectProvider(text: string): MfsProvider | null {
  if (/bkash|বিকাশ/.test(text)) return 'bkash';
  if (/nagad|নগদ/.test(text)) return 'nagad';
  if (/rocket|dbbl|রকেট/.test(text)) return 'rocket';
  // The brand usually lives in the SMS sender name, not the body, so fall back to the layout.
  if (/txnid\s*:/.test(text) && /a\/c/.test(text)) return 'rocket';
  if (/txn\s*id/.test(text)) return 'nagad';
  if (/trx\s*id/.test(text)) return 'bkash';
  return null;
}

function parseDate(text: string): number | null {
  const m = DATE_RE.exec(text);
  if (!m) return null;
  const day = Number(m[1]);
  const month = /^\d+$/.test(m[2]!) ? Number(m[2]) - 1 : MONTHS.indexOf(m[2]!.toLowerCase());
  const year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return new Date(year, month, day, Number(m[4] ?? 12), Number(m[5] ?? 0)).getTime();
}

export function parsePaymentSms(raw: string): ParsedPayment {
  const text = normalize(raw);

  // The first amount that is not labelled as a fee or a balance is the transaction amount.
  let amount: number | null = null;
  for (const m of text.matchAll(AMOUNT_RE)) {
    const before = text.slice(Math.max(0, m.index - 14), m.index);
    if (/fee|charge|balance|bal\b|ব্যালেন্স/.test(before)) continue;
    amount = Number(m[1]!.replace(/,/g, ''));
    break;
  }

  const direction: ParsedPayment['direction'] = /received|cash in|deposit|add money/.test(text)
    ? 'in'
    : /send money|sent|payment|paid|cash out|transfer/.test(text)
      ? 'out'
      : 'unknown';

  // Rocket prints 12-digit account numbers (mobile + check digit): keep the mobile part.
  const numbers = findPhones(text.replace(/(01[3-9]\d{8})\d(?!\d)/g, '$1 '));
  const after = (word: RegExp) => {
    const at = text.search(word);
    return at < 0 ? '' : (numbers.find((n) => n.start > at)?.value ?? '');
  };

  const trx = TRX_RE.exec(raw);
  return {
    provider: detectProvider(text),
    direction,
    amount,
    sender: after(/from|sender/),
    receiver: after(/\bto\b|receiver/),
    trxId: trx ? trx[1]!.toUpperCase() : '',
    at: parseDate(text),
  };
}

export type CheckId = 'readable' | 'trxShape' | 'duplicate' | 'amount' | 'sender' | 'receiver' | 'fresh' | 'customerCopy';
export interface PaymentCheck {
  id: CheckId;
  level: 'pass' | 'warn' | 'fail';
  /** Extra value for the message, e.g. the order number a duplicate ID belongs to. */
  detail?: string;
}

export interface CheckContext {
  /** Transaction IDs already recorded -> the order number they were used on. */
  usedTrx: ReadonlyMap<string, number>;
  shopPhone: string;
  /** The order the seller wants to attach this payment to, if chosen. */
  order?: { due: number; phone: string; deliveryCharge: number };
  now?: number;
}

const WEEK = 7 * 86_400_000;

export function checkPayment(p: ParsedPayment, ctx: CheckContext): PaymentCheck[] {
  const checks: PaymentCheck[] = [];
  const readable = p.provider !== null && p.amount !== null && p.trxId !== '';
  checks.push({ id: 'readable', level: readable ? 'pass' : 'fail' });
  if (!readable) return checks;

  const usedOn = ctx.usedTrx.get(p.trxId);
  checks.push({ id: 'duplicate', level: usedOn === undefined ? 'pass' : 'fail', detail: usedOn?.toString() });
  checks.push({ id: 'trxShape', level: TRX_SHAPE[p.provider!].test(p.trxId) ? 'pass' : 'warn' });

  if (p.direction === 'out') {
    checks.push({ id: 'customerCopy', level: 'warn' });
    if (ctx.shopPhone && p.receiver) {
      checks.push({ id: 'receiver', level: p.receiver === ctx.shopPhone ? 'pass' : 'fail', detail: p.receiver });
    }
  }
  if (p.at !== null) {
    const age = (ctx.now ?? Date.now()) - p.at;
    checks.push({ id: 'fresh', level: age > WEEK ? 'warn' : 'pass' });
  }
  if (ctx.order) {
    const { due, phone, deliveryCharge } = ctx.order;
    // Paying exactly the delivery fee up-front is a common anti-fake-order practice.
    const expected = p.amount === due || p.amount === deliveryCharge;
    checks.push({ id: 'amount', level: expected ? 'pass' : 'warn', detail: String(due) });
    if (p.direction === 'in' && p.sender) checks.push({ id: 'sender', level: p.sender === phone ? 'pass' : 'warn', detail: p.sender });
  }
  return checks;
}
