/**
 * Try-it samples shown as one-tap chips. Everything here is fictional.
 * They are written against the demo shop's catalogue, and one of them uses the phone number of a
 * demo customer with a history of refused parcels, so the return-risk warning has something to show.
 */

export interface OrderSample {
  id: 'english' | 'bangla' | 'banglish';
  text: string;
}

export const ORDER_SAMPLES: readonly OrderSample[] = [
  {
    id: 'english',
    text: 'Hi apu, I want 1 red jamdani saree and 2 silver jhumka.\nName: Tahmina Haque\nPhone: 01711-000201\nAddress: House 12, Road 5, Dhanmondi, Dhaka',
  },
  {
    id: 'bangla',
    text: 'আপু ২টা কুর্তি আর ১টা ওড়না দিবেন। নাম: সাবরিনা ইসলাম, ঠিকানা: কলেজ রোড, বগুড়া সদর, বগুড়া। মোবাইল ০১৯১১০০০২০২',
  },
  {
    id: 'banglish',
    text: 'apu 1ta nokshi katha r 2ta kacher churi lagbe. Imran Khan, Commerce College Road, Agrabad, Chittagong. 01711000112',
  },
];

/** The same three kinds of message for the farm-produce demo shop: weights in kg, a mango pre-booking, a refuser. */
export const PRODUCE_SAMPLES: readonly OrderSample[] = [
  {
    id: 'english',
    text: 'Hi, please send 3 kg patali gur and 2 jars of sundarban honey.\nName: Farhana Yasmin\nPhone: 01711-000401\nAddress: Flat 6C, Road 11, Banani, Dhaka',
  },
  {
    id: 'bangla',
    text: 'আসসালামু আলাইকুম। ১০ কেজি হিমসাগর আম আগাম বুকিং দিতে চাই। নাম: সুমি দাস, ঠিকানা: জিন্দাবাজার, সিলেট। মোবাইল ০১৩১১০০০৪০৬',
  },
  {
    id: 'banglish',
    text: 'apa 2 kg jhola gur r 1ta ghee lagbe. Shakil Ahmed, Fatullah Bazar, Narayanganj. 01911000409',
  },
];

/** Try-it messages that match the catalogue of the shop on screen. */
export const orderSamples = (shop: 'handloom' | 'produce' | undefined): readonly OrderSample[] => (shop === 'produce' ? PRODUCE_SAMPLES : ORDER_SAMPLES);

export interface SmsSample {
  id: 'received' | 'advance' | 'wrongNumber' | 'reused';
  text: string;
}

const stamp = (now: number): string => {
  const d = new Date(now);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`;
};

/**
 * Mobile-money messages in the layouts the providers are publicly known to use, dated "now" so the
 * freshness check passes. `reusedTrxId` is a transaction ID that is already recorded in the shop.
 */
export function smsSamples(now: number, shopPhone: string, customerPhone: string, due: number, deliveryCharge: number, reusedTrxId?: string): SmsSample[] {
  const tk = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const at = stamp(now);
  const samples: SmsSample[] = [
    { id: 'received', text: `You have received Tk ${tk(due)} from ${customerPhone}. Fee Tk 0.00. Balance Tk 14,230.50. TrxID CKA5N7Q2LM at ${at}` },
    { id: 'advance', text: `Money Received.\nAmount: Tk ${tk(deliveryCharge)}\nSender: ${customerPhone}\nRef: N/A\nTxnID: 7A2KQ9ZD\nBalance: Tk 5,410.00\n${at}` },
    { id: 'wrongNumber', text: `Send Money Tk ${tk(due)} to ${shopPhone.slice(0, -3)}999 successful. Ref order. Fee Tk 5.00. Balance Tk 310.00. TrxID CKB8M2R4XT at ${at}` },
  ];
  if (reusedTrxId) {
    samples.push({ id: 'reused', text: `You have received Tk ${tk(due)} from ${customerPhone}. Fee Tk 0.00. Balance Tk 9,870.00. TrxID ${reusedTrxId} at ${at}` });
  }
  return samples;
}
