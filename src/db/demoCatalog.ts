import type { Product } from '@/domain/types';

/**
 * Catalogue of the demo shop ("Nokshi by Sumaiya", a home-run handloom boutique).
 * Aliases are the spellings real customers type: Bangla script and Banglish.
 */
export const DEMO_PRODUCTS: readonly Product[] = [
  { id: 'p-jamdani', name: 'Jamdani Saree (Red)', aliases: ['jamdani', 'lal jamdani', 'red jamdani', 'জামদানি', 'জামদানি শাড়ি', 'লাল জামদানি'], price: 4500, cost: 3200, stock: 6, lowAt: 2 },
  { id: 'p-threepiece', name: 'Cotton Three-Piece', aliases: ['three piece', 'threepiece', 'থ্রি পিস', 'থ্রিপিস'], price: 1850, cost: 1200, stock: 14, lowAt: 4 },
  { id: 'p-kantha', name: 'Nakshi Kantha', aliases: ['nokshi katha', 'nakshi katha', 'kantha', 'নকশী কাঁথা', 'নকশি কাথা'], price: 2800, cost: 1900, stock: 4, lowAt: 2 },
  { id: 'p-kurti', name: 'Block-Print Kurti', aliases: ['kurti', 'kurta', 'কুর্তি'], price: 950, cost: 550, stock: 22, lowAt: 6 },
  { id: 'p-tant', name: 'Tangail Tant Saree', aliases: ['tangail saree', 'tant saree', 'tater shari', 'তাঁতের শাড়ি', 'টাঙ্গাইল শাড়ি'], price: 1650, cost: 1100, stock: 9, lowAt: 3 },
  { id: 'p-jhumka', name: 'Silver Jhumka', aliases: ['jhumka', 'kaner dul', 'ঝুমকা', 'কানের দুল'], price: 450, cost: 220, stock: 30, lowAt: 8 },
  { id: 'p-orna', name: 'Handloom Orna', aliases: ['orna', 'dupatta', 'ওড়না'], price: 550, cost: 300, stock: 3, lowAt: 5 },
  { id: 'p-panjabi', name: 'Khadi Panjabi', aliases: ['panjabi', 'punjabi', 'পাঞ্জাবি'], price: 1450, cost: 900, stock: 11, lowAt: 4 },
  { id: 'p-churi', name: 'Glass Bangles (Set)', aliases: ['churi', 'kacher churi', 'bangles', 'চুড়ি', 'কাচের চুড়ি'], price: 250, cost: 110, stock: 40, lowAt: 10 },
  { id: 'p-tote', name: 'Jute Tote Bag', aliases: ['tote', 'tote bag', 'jute bag', 'pater bag', 'পাটের ব্যাগ'], price: 380, cost: 190, stock: 2, lowAt: 5 },
];

/**
 * Catalogue of the second demo shop ("Bagan Bazar by Shefali", a Rajshahi seller of farm produce bought
 * straight from growers). Winter stock is date-palm molasses and honey; mangoes are taken as pre-bookings
 * for the next harvest, with stock set to the harvest the orchard expects.
 */
export const PRODUCE_PRODUCTS: readonly Product[] = [
  { id: 'f-jhola', name: 'Jhola Gur (liquid)', aliases: ['jhola gur', 'jhola', 'khejur gur', 'khejurer gur', 'ঝোলা গুড়', 'ঝোলা', 'খেজুরের গুড়'], price: 380, cost: 260, stock: 24, lowAt: 6, unit: 'kg', weightKg: 1 },
  { id: 'f-patali', name: 'Patali Gur', aliases: ['patali', 'patali gur', 'পাটালি', 'পাটালি গুড়'], price: 420, cost: 290, stock: 30, lowAt: 8, unit: 'kg', weightKg: 1 },
  { id: 'f-mustard-honey', name: 'Mustard-Flower Honey (500 g)', aliases: ['sorisha modhu', 'shorisha modhu', 'mustard honey', 'সরিষা ফুলের মধু', 'সরিষার মধু'], price: 450, cost: 300, stock: 40, lowAt: 10, weightKg: 0.6 },
  { id: 'f-sundarban-honey', name: 'Sundarbans Khalisha Honey (500 g)', aliases: ['sundarban honey', 'sundarban modhu', 'sundarbaner modhu', 'khalisha modhu', 'সুন্দরবনের মধু', 'খলিশা মধু'], price: 750, cost: 520, stock: 18, lowAt: 5, weightKg: 0.6 },
  { id: 'f-ghee', name: 'Cow Ghee (400 g)', aliases: ['ghee', 'ghi', 'gawa ghee', 'ঘি', 'গাওয়া ঘি'], price: 680, cost: 470, stock: 15, lowAt: 4, weightKg: 0.5 },
  { id: 'f-oil', name: 'Ghani Mustard Oil (1 L)', aliases: ['mustard oil', 'sorishar tel', 'ghani tel', 'সরিষার তেল', 'ঘানি তেল'], price: 320, cost: 220, stock: 26, lowAt: 6, weightKg: 1 },
  { id: 'f-kalijira', name: 'Kalijira Rice', aliases: ['kalijira', 'kalijira chal', 'কালিজিরা', 'কালিজিরা চাল'], price: 160, cost: 115, stock: 60, lowAt: 15, unit: 'kg', weightKg: 1 },
  { id: 'f-himsagar', name: 'Himsagar Mango (pre-booking)', aliases: ['himsagar', 'himsagor', 'mango', 'aam', 'হিমসাগর', 'আম'], price: 140, cost: 95, stock: 400, lowAt: 50, unit: 'kg', weightKg: 1 },
  { id: 'f-langra', name: 'Langra Mango (pre-booking)', aliases: ['langra', 'lengra', 'ল্যাংড়া', 'লেংড়া'], price: 130, cost: 90, stock: 300, lowAt: 40, unit: 'kg', weightKg: 1 },
];
