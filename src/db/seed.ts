import { deliveryFor, expectedPayout, orderTotal, paidFor, parcelKg } from '@/domain/order';
import {
  DEFAULT_SETTINGS,
  type DemoShop,
  type Expense,
  type Order,
  type OrderLine,
  type OrderStatus,
  type Payment,
  type Payout,
  type Product,
  type Settings,
  type StockIn,
  type Supplier,
  type SupplierPayment,
  type Zone,
} from '@/domain/types';
import { DEMO_PRODUCTS, PRODUCE_PRODUCTS } from './demoCatalog';

export type { DemoShop };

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

const PRODUCE_CUSTOMERS: readonly DemoCustomer[] = [
  { name: 'Farhana Yasmin', phone: '01711000401', address: 'Flat 6C, Road 11, Banani', district: 'Dhaka', area: 'Banani', zone: 'inside', habit: 'loyal' },
  { name: 'Mahbub Alam', phone: '01811000402', address: 'House 7, Road 2, Dhanmondi', district: 'Dhaka', area: 'Dhanmondi', zone: 'inside' },
  { name: 'Nasrin Sultana', phone: '01911000403', address: 'House 18, Sector 10, Uttara', district: 'Dhaka', area: 'Uttara', zone: 'inside', habit: 'loyal' },
  { name: 'তাসলিমা আক্তার', phone: '01611000404', address: 'বাসা ৫, রোড ২, শাহজাদপুর', district: 'Dhaka', area: 'Shahjadpur', zone: 'inside' },
  { name: 'Arif Hossain', phone: '01511000405', address: 'Block C, Halishahar Housing', district: 'Chattogram', area: 'Halishahar', zone: 'outside' },
  { name: 'Sumi Das', phone: '01311000406', address: 'Zindabazar', district: 'Sylhet', area: 'Zindabazar', zone: 'outside' },
  { name: 'Kamal Uddin', phone: '01711000407', address: 'Shaheb Bazar, Boalia', district: 'Rajshahi', area: 'Boalia', zone: 'outside' },
  { name: 'Rehana Parvin', phone: '01811000408', address: 'College Gate, Tongi', district: 'Gazipur', area: 'Tongi', zone: 'sub' },
  { name: 'Shakil Ahmed', phone: '01911000409', address: 'Fatullah Bazar', district: 'Narayanganj', area: 'Fatullah', zone: 'sub', habit: 'refuser' },
  { name: 'নুসরাত জাহান', phone: '01611000410', address: 'কান্দিরপাড়, কুমিল্লা', district: 'Cumilla', area: 'Kandirpar', zone: 'outside' },
  { name: 'Jewel Rana', phone: '01511000411', address: 'Rupsha Ferry Ghat', district: 'Khulna', area: 'Rupsha', zone: 'outside' },
  { name: 'Mousumi Akter', phone: '01311000412', address: 'Bank Colony, Savar', district: 'Dhaka', area: 'Savar', zone: 'sub' },
  { name: 'Tanvir Hasan', phone: '01711000413', address: 'House 3, Road 8, Mirpur 11', district: 'Dhaka', area: 'Mirpur', zone: 'inside', habit: 'refuser' },
  { name: 'Lipi Saha', phone: '01811000414', address: 'Kalibari Road, Mymensingh Sadar', district: 'Mymensingh', area: 'Mymensingh Sadar', zone: 'outside' },
];

interface ShopDef {
  name: string;
  phone: string;
  products: readonly Product[];
  customers: readonly DemoCustomer[];
  /** The newest order keeps the chat message it was read from, to show off Smart Paste. */
  pasted: { phone: string; message: string; lines: readonly [string, number][] };
}

const SHOPS: Record<DemoShop, ShopDef> = {
  handloom: {
    name: 'Nokshi by Sumaiya',
    phone: '01811000000',
    products: DEMO_PRODUCTS,
    customers: CUSTOMERS,
    pasted: {
      phone: '01611000120',
      message: 'apu ami 2ta kurti r 1ta orna nibo. nam Popy Akter, House 9, Road 2, Sector 4, Uttara, Dhaka. 01611000120',
      lines: [
        ['p-kurti', 2],
        ['p-orna', 1],
      ],
    },
  },
  produce: {
    name: 'Bagan Bazar by Shefali',
    phone: '01811000300',
    products: PRODUCE_PRODUCTS,
    customers: PRODUCE_CUSTOMERS,
    pasted: {
      phone: '01911000403',
      message: 'apa 3 kg patali gur r 2ta sorisha modhu diben. Nasrin Sultana, House 18, Sector 10, Uttara, Dhaka. 01911000403',
      lines: [
        ['f-patali', 3],
        ['f-mustard-honey', 2],
      ],
    },
  },
};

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

/** The next time `month`/`day` comes round (months 0-based): mango pre-bookings ship in the coming season. */
function nextSeason(now: number, month: number, day: number): number {
  const d = new Date(now);
  const at = new Date(d.getFullYear(), month, day).getTime();
  return at > now ? at : new Date(d.getFullYear() + 1, month, day).getTime();
}

export interface DemoData {
  settings: Settings;
  products: Product[];
  orders: Order[];
  payments: Payment[];
  suppliers: Supplier[];
  stockIns: StockIn[];
  supplierPayments: SupplierPayment[];
  expenses: Expense[];
  payouts: Payout[];
}

export function buildDemo(now: number, shop: DemoShop = 'handloom'): DemoData {
  const def = SHOPS[shop];
  const rand = rng(shop === 'handloom' ? 20261205 : 20261211);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;
  const trxId = (len: number) => Array.from({ length: len }, () => pick([...'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'])).join('');
  const settings: Settings = { ...DEFAULT_SETTINGS, shopName: def.name, shopPhone: def.phone, demo: true, demoShop: shop };

  const products: Product[] = def.products.map((p) => ({ ...p, aliases: [...p.aliases] }));
  for (const p of products) {
    if (p.id === 'f-himsagar') p.shipsFrom = nextSeason(now, 5, 1);
    if (p.id === 'f-langra') p.shipsFrom = nextSeason(now, 5, 20);
  }
  const inStock = products.filter((p) => !p.shipsFrom);
  const line = (p: Product, qty: number): OrderLine => ({ productId: p.id, name: p.name, qty, price: p.price, cost: p.cost, ...(p.unit ? { unit: p.unit } : {}) });
  // Produce parcels are weighed: the courier's per-kg surcharge is part of the delivery charge.
  const weigh = (o: Omit<Order, 'deliveryCharge' | 'weightKg'>): Order => {
    const kg = parcelKg(o.lines, products);
    return kg > 0 ? { ...o, weightKg: kg, deliveryCharge: deliveryFor(o.zone, kg, settings) } : { ...o, deliveryCharge: settings.deliveryCharge[o.zone] };
  };

  const midnight = new Date(now).setHours(0, 0, 0, 0);
  const orders: Order[] = [];
  const payments: Payment[] = [];
  const closedBy = new Map<string, number>(); // phone -> how many finished orders so far

  for (let age = 29; age >= 0; age--) {
    const count = age === 0 ? 3 : 1 + Math.floor(rand() * 2.4);
    for (let i = 0; i < count; i++) {
      const c = pick(def.customers);
      // Today's orders are spread over the hours that have already passed.
      const at = age === 0 ? Math.max(midnight, now - (i + 1) * 1.5 * HOUR) : midnight - age * DAY + (9 + rand() * 12) * HOUR;

      const first = pick(inStock);
      const firstQty = first.unit === 'kg' ? 1 + Math.floor(rand() * 4) : first.price < 600 ? 1 + Math.floor(rand() * 3) : 1;
      const lines: OrderLine[] = [line(first, firstQty)];
      if (rand() < 0.35) lines.push(line(pick(inStock.filter((p) => p.id !== first.id)), 1));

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

      const order = weigh({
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
        discount: rand() < 0.12 ? 50 : 0,
        note: '',
        source: 'manual',
      });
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

  // Mango pre-bookings for the coming season: confirmed against the orchard's expected harvest, held by an advance.
  const extra = rng(shop === 'handloom' ? 77 : 78);
  if (shop === 'produce') {
    const mangoes = products.filter((p) => p.shipsFrom);
    for (let k = 0; k < 9; k++) {
      const c = def.customers[(k * 5 + 2) % def.customers.length]!;
      if (c.habit === 'refuser') continue;
      const at = midnight - (9 - k) * DAY + (10 + extra() * 9) * HOUR;
      const mango = mangoes[k % mangoes.length]!;
      const order = weigh({
        id: `demo-${orders.length + 1}`,
        no: 1001 + orders.length,
        createdAt: at,
        updatedAt: at,
        status: 'confirmed',
        customerName: c.name,
        phone: c.phone,
        address: c.address,
        district: c.district,
        area: c.area,
        zone: c.zone,
        lines: [line(mango, [5, 10, 12, 20][k % 4]!)],
        discount: 0,
        note: 'Pre-booking',
        source: 'manual',
      });
      orders.push(order);
      payments.push({ id: `demo-pay-${payments.length + 1}`, orderId: order.id, provider: 'bkash', amount: 500, trxId: trxId(10), sender: c.phone, at: at + HOUR });
    }
  }

  const pastedBy = def.customers.find((c) => c.phone === def.pasted.phone)!;
  const createdAt = Math.max(midnight, now - 20 * 60_000);
  orders.push(
    weigh({
      id: `demo-${orders.length + 1}`,
      no: 1001 + orders.length,
      createdAt,
      updatedAt: createdAt,
      status: 'new',
      customerName: pastedBy.name,
      phone: pastedBy.phone,
      address: pastedBy.address,
      district: pastedBy.district,
      area: pastedBy.area,
      zone: pastedBy.zone,
      lines: def.pasted.lines.map(([id, qty]) => line(products.find((p) => p.id === id)!, qty)),
      discount: 0,
      note: '',
      source: 'paste',
      rawMessage: def.pasted.message,
    }),
  );

  // The courier has settled delivered parcels up to five days ago; newer ones are still cash in its hands.
  const payouts: Payout[] = orders
    .filter((o) => o.status === 'delivered' && now - o.updatedAt > 5 * DAY)
    .map((o) => ({ order: o, amount: expectedPayout(o, paidFor(o.id, payments), settings) }))
    .filter((x) => x.amount > 0)
    .map((x, k) => ({ id: `demo-payout-${k + 1}`, orderId: x.order.id, amount: x.amount, at: x.order.updatedAt + 3 * DAY }));

  return { settings, products, orders, payments, payouts, ...supplyChain(shop, now, extra) };
}

type Batch = [productId: string, supplierId: string, qty: number, unitCost: number, daysAgo: number, bestBeforeInDays?: number];

const SUPPLY: Record<DemoShop, { suppliers: Supplier[]; batches: Batch[]; paid: [string, number, number][]; ads: string[]; packaging: string }> = {
  handloom: {
    suppliers: [
      { id: 's-kantha', name: 'Rahima Khatun (kantha group)', phone: '01711000301', district: 'Jamalpur', note: 'Twelve women embroider kanthas at home in Melandaha.' },
      { id: 's-jamdani', name: 'Abul Hossain (jamdani weaver)', phone: '01811000302', district: 'Narayanganj', note: 'Handloom in Rupganj; about three weeks per saree.' },
      { id: 's-tant', name: 'Nirmal Basak (tant weaver)', phone: '01911000303', district: 'Tangail', note: 'Tant sarees and ornas from Pathrail.' },
      { id: 's-block', name: 'Shahana (block-print studio)', phone: '01611000304', district: 'Dhaka', note: 'Kurtis, three-pieces and panjabis, printed by hand.' },
      { id: 's-craft', name: 'Gopal Sur (craft workshop)', phone: '01511000305', district: 'Dhaka', note: 'Glass bangles, silver jhumkas and jute bags.' },
    ],
    batches: [
      ['p-kantha', 's-kantha', 6, 1900, 40],
      ['p-kantha', 's-kantha', 4, 1900, 12],
      ['p-jamdani', 's-jamdani', 4, 3200, 35],
      ['p-jamdani', 's-jamdani', 3, 3200, 9],
      ['p-tant', 's-tant', 8, 1100, 28],
      ['p-orna', 's-tant', 10, 300, 28],
      ['p-kurti', 's-block', 20, 550, 30],
      ['p-kurti', 's-block', 15, 550, 8],
      ['p-threepiece', 's-block', 12, 1200, 20],
      ['p-panjabi', 's-block', 10, 900, 18],
      ['p-churi', 's-craft', 50, 110, 25],
      ['p-jhumka', 's-craft', 30, 220, 25],
      ['p-tote', 's-craft', 15, 190, 14],
    ],
    paid: [
      ['s-kantha', 15000, 30],
      ['s-jamdani', 16000, 20],
      ['s-tant', 11800, 27],
      ['s-block', 38000, 7],
      ['s-craft', 14950, 13],
    ],
    ads: ['Facebook boost: Eid kurti post', 'Facebook boost: jamdani reel', 'Facebook boost: kantha live'],
    packaging: 'Poly mailers and tissue paper',
  },
  produce: {
    suppliers: [
      { id: 's-gachhi', name: 'Habibur Rahman (date-palm tapper)', phone: '01711000311', district: 'Jashore', note: 'Taps 60 khejur trees in Keshabpur and boils the juice at dawn.' },
      { id: 's-moual', name: 'Shyamnagar honey collectors', phone: '01811000312', district: 'Satkhira', note: 'Mouals with a forest pass; Sundarbans harvest April to June.' },
      { id: 's-bee', name: 'Jahidul Islam (beekeeper)', phone: '01911000313', district: 'Sirajganj', note: 'Moves his boxes to the mustard fields of Ullapara each winter.' },
      { id: 's-orchard', name: 'Abdul Malek (mango orchard)', phone: '01611000314', district: 'Rajshahi', note: 'Three bighas of Himsagar and Langra in Bagha. Harvest booked with an advance.' },
      { id: 's-mill', name: 'Natore ghani mill', phone: '01511000315', district: 'Natore', note: 'Mustard oil pressed slowly in a wooden ghani.' },
      { id: 's-farm', name: 'Rafiqul Islam (farmer)', phone: '01311000316', district: 'Naogaon', note: 'Kalijira rice and cow ghee from his own farm.' },
    ],
    batches: [
      ['f-jhola', 's-gachhi', 30, 260, 26, 4],
      ['f-jhola', 's-gachhi', 15, 260, 6, 24],
      ['f-patali', 's-gachhi', 40, 290, 20, 70],
      ['f-mustard-honey', 's-bee', 40, 300, 15, 540],
      ['f-sundarban-honey', 's-moual', 24, 520, 60, 480],
      ['f-ghee', 's-farm', 20, 470, 22, 150],
      ['f-oil', 's-mill', 30, 220, 18, 250],
      ['f-kalijira', 's-farm', 80, 115, 25],
    ],
    paid: [
      ['s-gachhi', 18000, 5],
      ['s-moual', 8000, 58],
      ['s-bee', 12000, 14],
      ['s-orchard', 20000, 21],
      ['s-mill', 6600, 17],
      ['s-farm', 15000, 20],
    ],
    ads: ['Facebook boost: khejur gur season', 'Facebook boost: mango pre-booking', 'Facebook boost: Sundarbans honey'],
    packaging: 'Food-grade jars, cartons and ice packs',
  },
};

function supplyChain(shop: DemoShop, now: number, rand: () => number): Pick<DemoData, 'suppliers' | 'stockIns' | 'supplierPayments' | 'expenses'> {
  const s = SUPPLY[shop];
  const stockIns: StockIn[] = s.batches.map(([productId, supplierId, qty, unitCost, daysAgo, bb], k) => ({
    id: `demo-in-${k + 1}`,
    productId,
    supplierId,
    qty,
    unitCost,
    at: now - daysAgo * DAY,
    ...(bb === undefined ? {} : { bestBefore: now + bb * DAY }),
  }));
  const supplierPayments: SupplierPayment[] = s.paid.map(([supplierId, amount, daysAgo], k) => ({ id: `demo-sp-${k + 1}`, supplierId, amount, at: now - daysAgo * DAY }));
  const expenses: Expense[] = [];
  for (let day = 28; day >= 1; day -= 3) {
    expenses.push({ id: `demo-ex-${expenses.length + 1}`, at: now - day * DAY, kind: 'ads', amount: 250 + Math.round(rand() * 9) * 50, note: s.ads[expenses.length % s.ads.length]! });
  }
  expenses.push({ id: `demo-ex-${expenses.length + 1}`, at: now - 24 * DAY, kind: 'packaging', amount: 900, note: s.packaging });
  expenses.push({ id: `demo-ex-${expenses.length + 1}`, at: now - 10 * DAY, kind: 'packaging', amount: 650, note: s.packaging });
  expenses.push({ id: `demo-ex-${expenses.length + 1}`, at: now - 15 * DAY, kind: 'other', amount: 499, note: 'Mobile data pack' });
  return { suppliers: s.suppliers.map((x) => ({ ...x })), stockIns, supplierPayments, expenses };
}
