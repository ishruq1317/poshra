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
