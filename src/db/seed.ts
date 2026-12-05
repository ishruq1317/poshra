import { orderTotal } from '@/domain/order';
import { DEFAULT_SETTINGS, type Order, type OrderLine, type OrderStatus, type Payment, type Product, type Settings, type Zone } from '@/domain/types';
import { DEMO_PRODUCTS } from './demoCatalog';

/**
 * Demo shop generator. All people, phone numbers and transactions are fictional.
 * Deterministic (seeded PRNG) but anchored to "now", so the dashboard always shows a
 * believable last 30 days no matter when a judge opens the app.
 */

interface DemoCustomer {
  name: string;
  phone: string;
  address: string;
  district: string;
  area: string;
  zone: Zone;
  /** Scripted behaviour so the risk feature has something to show. */
  habit?: 'loyal' | 'refuser';
}

const CUSTOMERS: readonly DemoCustomer[] = [
  { name: 'Nusrat Jahan', phone: '01711000101', address: 'House 23, Road 4, Block C, Banasree', district: 'Dhaka', area: 'Banasree', zone: 'inside', habit: 'loyal' },
  { name: 'Rafiq Ahmed', phone: '01811000102', address: 'Flat 5B, 12/A Dhanmondi 27', district: 'Dhaka', area: 'Dhanmondi', zone: 'inside' },
  { name: 'Farzana Akter', phone: '01911000103', address: 'College Road, Feni Sadar', district: 'Feni', area: 'Feni Sadar', zone: 'outside' },
  { name: 'Sadia Islam', phone: '01511000104', address: 'House 8, Road 3, Mirpur 10', district: 'Dhaka', area: 'Mirpur', zone: 'inside', habit: 'loyal' },
  { name: 'Tania Sultana', phone: '01611000105', address: 'House 14, Sector 7, Uttara', district: 'Dhaka', area: 'Uttara', zone: 'inside' },
  { name: 'Md. Kamrul Hasan', phone: '01311000106', address: 'Char Kalibari, Shambhuganj, Mymensingh Sadar', district: 'Mymensingh', area: 'Mymensingh Sadar', zone: 'outside' },
  { name: 'রুমা বেগম', phone: '01711000107', address: 'বাসা ১২, রোড ৩, ধানমন্ডি', district: 'Dhaka', area: 'Dhanmondi', zone: 'inside' },
  { name: 'শারমিন আক্তার', phone: '01911000108', address: 'কলেজ রোড, বগুড়া সদর', district: 'Bogura', area: 'Bogura Sadar', zone: 'outside' },
  { name: 'Rakib Hossain', phone: '01611000109', address: 'Zindabazar Point', district: 'Sylhet', area: 'Zindabazar', zone: 'outside', habit: 'refuser' },
  { name: 'Jannatul Ferdous', phone: '01911000110', address: 'Block B, Halishahar Housing', district: 'Chattogram', area: 'Halishahar', zone: 'outside' },
  { name: 'Shirin Akhter', phone: '01711000111', address: 'Town Hall, Mohammadpur', district: 'Dhaka', area: 'Mohammadpur', zone: 'inside' },
  { name: 'Imran Khan', phone: '01711000112', address: 'Commerce College Road, Agrabad', district: 'Chattogram', area: 'Agrabad', zone: 'outside', habit: 'refuser' },
  { name: 'Lima Akter', phone: '01811000113', address: 'House 40, Road 11, Banani', district: 'Dhaka', area: 'Banani', zone: 'inside', habit: 'loyal' },
  { name: 'Abdul Karim', phone: '01311000114', address: 'Boro Bazar, Natore Sadar', district: 'Natore', area: 'Natore Sadar', zone: 'outside' },
  { name: 'Mitu Rahman', phone: '01911000115', address: 'Chowrasta, Gazipur Sadar', district: 'Gazipur', area: 'Gazipur Sadar', zone: 'sub' },
  { name: 'Shanta Islam', phone: '01711000116', address: 'Flat 3A, House 44, Road 9/A, Dhanmondi', district: 'Dhaka', area: 'Dhanmondi', zone: 'inside' },
  { name: 'Sneha Roy', phone: '01611000117', address: 'Ambarkhana', district: 'Sylhet', area: 'Ambarkhana', zone: 'outside' },
  { name: 'Tasnim Haque', phone: '01311000118', address: 'House 221, Road 3, Block D, Bashundhara R/A', district: 'Dhaka', area: 'Bashundhara', zone: 'inside' },
  { name: 'Nazma Begum', phone: '01511000119', address: 'Dakshin Para, Sonargaon', district: 'Narayanganj', area: 'Sonargaon', zone: 'sub' },
  { name: 'Popy Akter', phone: '01611000120', address: 'House 9, Road 2, Sector 4, Uttara', district: 'Dhaka', area: 'Uttara', zone: 'inside' },
  { name: 'Keya Saha', phone: '01811000121', address: 'Bank Colony, Savar', district: 'Dhaka', area: 'Savar', zone: 'sub' },
  { name: 'Mahmuda Khanam', phone: '01311000122', address: 'Zila School Road', district: 'Rangpur', area: '', zone: 'outside' },
];

const SAMPLE_MESSAGE =
  'apu ami 2ta kurti r 1ta orna nibo. nam Popy Akter, House 9, Road 2, Sector 4, Uttara, Dhaka. 01611000120';

/** mulberry32: tiny deterministic PRNG. */
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const HOUR = 3_600_000;

export function buildDemo(now: number): { settings: Settings; products: Product[]; orders: Order[]; payments: Payment[] } {
  const rand = rng(20261205);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;
  const trxId = (len: number) => Array.from({ length: len }, () => pick([...'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'])).join('');
  const settings: Settings = { ...DEFAULT_SETTINGS, shopName: 'Nokshi by Sumaiya', shopPhone: '01811000000', demo: true };

  const midnight = new Date(now).setHours(0, 0, 0, 0);
  const orders: Order[] = [];
  const payments: Payment[] = [];
  const closedBy = new Map<string, number>(); // phone -> how many finished orders so far

  for (let age = 29; age >= 0; age--) {
    const count = age === 0 ? 3 : 1 + Math.floor(rand() * 2.4);
    for (let i = 0; i < count; i++) {
      const c = pick(CUSTOMERS);
      // Today's orders are spread over the hours that have already passed.
      const at = age === 0 ? Math.max(midnight, now - (i + 1) * 1.5 * HOUR) : midnight - age * DAY + (9 + rand() * 12) * HOUR;

      const first = pick(DEMO_PRODUCTS);
      const lines: OrderLine[] = [{ productId: first.id, name: first.name, qty: first.price < 600 ? 1 + Math.floor(rand() * 3) : 1, price: first.price, cost: first.cost }];
      if (rand() < 0.35) {
        const second = pick(DEMO_PRODUCTS.filter((p) => p.id !== first.id));
        lines.push({ productId: second.id, name: second.name, qty: 1, price: second.price, cost: second.cost });
      }

      const roll = rand();
      let status: OrderStatus;
      if (age === 0) status = i === 0 ? 'confirmed' : 'new';
      else if (age === 1) status = roll < 0.5 ? 'shipped' : 'confirmed';
      else if (age <= 3) status = roll < 0.45 ? 'delivered' : roll < 0.85 ? 'shipped' : 'returned';
      else status = roll < 0.84 ? 'delivered' : roll < 0.95 ? 'returned' : 'cancelled';

      // Scripted habits: loyal customers never refuse; "refusers" refuse every parcel after their first.
      const closed = status === 'delivered' || status === 'returned';
      if (closed) {
        const before = closedBy.get(c.phone) ?? 0;
        if (c.habit === 'loyal') status = 'delivered';
        if (c.habit === 'refuser') status = before === 0 ? 'delivered' : 'returned';
        closedBy.set(c.phone, before + 1);
      }

      const order: Order = {
        id: `demo-${orders.length + 1}`,
        no: 1001 + orders.length,
        createdAt: at,
        updatedAt: at,
        status,
        customerName: c.name,
        phone: c.phone,
        address: c.address,
        district: c.district,
        area: c.area,
        zone: c.zone,
        lines,
        deliveryCharge: settings.deliveryCharge[c.zone],
        discount: rand() < 0.12 ? 50 : 0,
        note: '',
        source: 'manual',
      };
      orders.push(order);

      // Some customers prepay in full, some pay just the delivery fee up-front, the rest are pure COD.
      const payRoll = rand();
      const amount = status === 'new' || status === 'cancelled' ? 0 : payRoll < 0.25 ? orderTotal(order) : payRoll < 0.55 ? order.deliveryCharge : 0;
      if (amount > 0 && !(c.habit === 'refuser' && status === 'returned')) {
        const nagad = rand() < 0.3;
        payments.push({ id: `demo-pay-${payments.length + 1}`, orderId: order.id, provider: nagad ? 'nagad' : 'bkash', amount, trxId: trxId(nagad ? 8 : 10), sender: c.phone, at: at + HOUR });
      }
    }
  }

  // The newest order shows off Smart Paste: it keeps the chat message it was read from.
  const popy = CUSTOMERS.find((c) => c.phone === '01611000120')!;
  const kurti = DEMO_PRODUCTS.find((p) => p.id === 'p-kurti')!;
  const orna = DEMO_PRODUCTS.find((p) => p.id === 'p-orna')!;
  const createdAt = Math.max(midnight, now - 20 * 60_000);
  orders.push({
    id: `demo-${orders.length + 1}`,
    no: 1001 + orders.length,
    createdAt,
    updatedAt: createdAt,
    status: 'new',
    customerName: popy.name,
    phone: popy.phone,
    address: popy.address,
    district: popy.district,
    area: popy.area,
    zone: popy.zone,
    lines: [
      { productId: kurti.id, name: kurti.name, qty: 2, price: kurti.price, cost: kurti.cost },
      { productId: orna.id, name: orna.name, qty: 1, price: orna.price, cost: orna.cost },
    ],
    deliveryCharge: settings.deliveryCharge[popy.zone],
    discount: 0,
    note: '',
    source: 'paste',
    rawMessage: SAMPLE_MESSAGE,
  });

  return { settings, products: DEMO_PRODUCTS.map((p) => ({ ...p, aliases: [...p.aliases] })), orders, payments };
}
