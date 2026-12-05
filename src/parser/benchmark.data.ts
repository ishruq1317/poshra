import type { Zone } from '@/domain/types';

export interface BenchCase {
  text: string;
  name: string;
  phone: string;
  district: string;
  zone: Zone;
  /** [productId, quantity] in any order. */
  items: [string, number][];
}

/**
 * Author-written order messages in the styles sellers actually receive: English, Bangla,
 * Banglish; labelled forms, line-per-field, and run-on single lines. These are NOT real
 * customer data (names and numbers are invented). The expectations were written before the
 * parser was tuned and include cases it is known to get wrong; see benchmark.test.ts for scores.
 */
export const BENCH: readonly BenchCase[] = [
  { text: 'Nusrat Jahan\nHouse 23, Road 4, Block C, Banasree, Dhaka\n01712345678\nJamdani saree 1 pcs', name: 'Nusrat Jahan', phone: '01712345678', district: 'Dhaka', zone: 'inside', items: [['p-jamdani', 1]] },
  { text: 'Name: Rafiq Ahmed\nPhone: 01819-223344\nAddress: Flat 5B, 12/A Dhanmondi 27, Dhaka\nOrder: 2 kurti, 1 orna', name: 'Rafiq Ahmed', phone: '01819223344', district: 'Dhaka', zone: 'inside', items: [['p-kurti', 2], ['p-orna', 1]] },
  { text: 'Hi, I want to order 2 pcs block print kurti. My name is Farzana Akter, address: College Road, Feni Sadar, Feni. 01911556677', name: 'Farzana Akter', phone: '01911556677', district: 'Feni', zone: 'outside', items: [['p-kurti', 2]] },
  { text: 'Sadia Islam, 01555-123456, Mirpur 10, Dhaka. Nakshi kantha x2', name: 'Sadia Islam', phone: '01555123456', district: 'Dhaka', zone: 'inside', items: [['p-kantha', 2]] },
  { text: 'tania sultana 01676000111 sector 7 uttara dhaka, silver jhumka 3ta', name: 'Tania Sultana', phone: '01676000111', district: 'Dhaka', zone: 'inside', items: [['p-jhumka', 3]] },
  { text: 'Md. Kamrul Hasan\nVill: Char Kalibari, Post: Shambhuganj, Mymensingh Sadar, Mymensingh\n01300998877\nKhadi panjabi 1ta (size 42)', name: 'Md. Kamrul Hasan', phone: '01300998877', district: 'Mymensingh', zone: 'outside', items: [['p-panjabi', 1]] },
  { text: 'নাম: রুমা বেগম\nঠিকানা: বাসা ১২, রোড ৩, ধানমন্ডি, ঢাকা\nমোবাইল: ০১৭১১২২৩৩৪৪\nলাল জামদানি ১টা', name: 'রুমা বেগম', phone: '01711223344', district: 'Dhaka', zone: 'inside', items: [['p-jamdani', 1]] },
  { text: 'আপু আমি তাঁতের শাড়ি ২টা নিবো। আমার নাম শারমিন আক্তার। ঠিকানা: কলেজ রোড, বগুড়া সদর, বগুড়া। ০১৯১২৩৪৫৬৭৮', name: 'শারমিন আক্তার', phone: '01912345678', district: 'Bogura', zone: 'outside', items: [['p-tant', 2]] },
  { text: 'কুর্তি ৩টি আর ওড়না ১টি লাগবে\nফাতেমা খাতুন\nগ্রাম: চরপাড়া, ডাকঘর: গৌরীপুর, ময়মনসিংহ\n০১৮১২-৩৪৫৬৭৮', name: 'ফাতেমা খাতুন', phone: '01812345678', district: 'Mymensingh', zone: 'outside', items: [['p-kurti', 3], ['p-orna', 1]] },
  { text: 'apu ami 2ta kurti r 1ta orna nibo. nam Sumaiya Akter, basa 45/2 west shewrapara mirpur dhaka. 01722334455', name: 'Sumaiya Akter', phone: '01722334455', district: 'Dhaka', zone: 'inside', items: [['p-kurti', 2], ['p-orna', 1]] },
  { text: 'vaiya panjabi ta nibo 1ta, Rakib Hossain, 01611000222, Zindabazar, Sylhet', name: 'Rakib Hossain', phone: '01611000222', district: 'Sylhet', zone: 'outside', items: [['p-panjabi', 1]] },
  { text: 'Assalamualaikum. ami nokshi katha nite chai 1 ta. Jannatul Ferdous, Halishahar, Chattogram. 01998877665. bkash e advance dibo', name: 'Jannatul Ferdous', phone: '01998877665', district: 'Chattogram', zone: 'outside', items: [['p-kantha', 1]] },
  { text: '01745678901\nShirin Akhter\nMohammadpur Town Hall, Dhaka\njute tote bag 2pcs + churi 1 set', name: 'Shirin Akhter', phone: '01745678901', district: 'Dhaka', zone: 'inside', items: [['p-tote', 2], ['p-churi', 1]] },
  { text: 'Order: Tangail saree 1ta\nName: Nasrin Sultana\nAddress: Tangail Sadar, Tangail\nMobile: 01533221100', name: 'Nasrin Sultana', phone: '01533221100', district: 'Tangail', zone: 'outside', items: [['p-tant', 1]] },
  { text: 'Keya, 01888123123, Savar, churi 4 set', name: 'Keya', phone: '01888123123', district: 'Dhaka', zone: 'sub', items: [['p-churi', 4]] },
  { text: 'Riya Das\nKhulshi, Chittagong\n+8801777888999\nthree piece 1, jhumka 2', name: 'Riya Das', phone: '01777888999', district: 'Chattogram', zone: 'outside', items: [['p-threepiece', 1], ['p-jhumka', 2]] },
  { text: 'I need 1 jamdani saree and 1 nakshi kantha. Mahmuda Khanam, Zila School Road, Rangpur. 01322334455', name: 'Mahmuda Khanam', phone: '01322334455', district: 'Rangpur', zone: 'outside', items: [['p-jamdani', 1], ['p-kantha', 1]] },
  { text: 'ঢাকার বাইরে ডেলিভারি চার্জ কত? আমি পাঞ্জাবি ২টা নিতে চাই। মোঃ আরিফ হোসেন, স্টেশন রোড, কুমিল্লা। 01999000111', name: 'মোঃ আরিফ হোসেন', phone: '01999000111', district: 'Cumilla', zone: 'outside', items: [['p-panjabi', 2]] },
  { text: 'amar nam ruma. thikana: 12 no. goli, bashabo, dhaka. phn 01700111222. lal jamdani ta lagbe', name: 'Ruma', phone: '01700111222', district: 'Dhaka', zone: 'inside', items: [['p-jamdani', 1]] },
  { text: 'Nipa\n01911-000-222\nHouse 7, Lane 3, Kallyanpur\nOrna 2', name: 'Nipa', phone: '01911000222', district: 'Dhaka', zone: 'inside', items: [['p-orna', 2]] },
  { text: 'প্রিয়া সাহা\n০১৬১২৩৪৫৬৭৮\nশিববাড়ি মোড়, খুলনা\nনকশী কাঁথা ১টা, কানের দুল ২ জোড়া', name: 'প্রিয়া সাহা', phone: '01612345678', district: 'Khulna', zone: 'outside', items: [['p-kantha', 1], ['p-jhumka', 2]] },
  { text: 'hello, tote bag ase? thakle 3ta den. Imran Khan, Agrabad, ctg, 01755443322', name: 'Imran Khan', phone: '01755443322', district: 'Chattogram', zone: 'outside', items: [['p-tote', 3]] },
  { text: 'Lima Akter, Road 11 Banani, 01844556677. cotton three piece 1ta ar kurti 1ta', name: 'Lima Akter', phone: '01844556677', district: 'Dhaka', zone: 'inside', items: [['p-threepiece', 1], ['p-kurti', 1]] },
  { text: 'Customer: Abdul Karim | Phone: 01312312312 | Address: Boro Bazar, Natore Sadar, Natore | Item: Khadi Panjabi x 2', name: 'Abdul Karim', phone: '01312312312', district: 'Natore', zone: 'outside', items: [['p-panjabi', 2]] },
  { text: 'saree ta nibo, tangail er ta. Mitu, Gazipur chowrasta, 01922000333', name: 'Mitu', phone: '01922000333', district: 'Gazipur', zone: 'sub', items: [['p-tant', 1]] },
  { text: 'Shanta Islam\nFlat 3A, House 44, Road 9/A, Dhanmondi\n01700 123 456\nbangles 2 set and jhumka 1 pair\nplease deliver before Friday', name: 'Shanta Islam', phone: '01700123456', district: 'Dhaka', zone: 'inside', items: [['p-churi', 2], ['p-jhumka', 1]] },
  { text: 'Sneha Roy, Ambarkhana, Sylhet, 01645000999, kurti 1', name: 'Sneha Roy', phone: '01645000999', district: 'Sylhet', zone: 'outside', items: [['p-kurti', 1]] },
  { text: 'আসসালামু আলাইকুম, আমি ১টা পাটের ব্যাগ আর ২টা চুড়ি নিতে চাই। নাম তানিয়া রহমান, বাসা ৫, সেক্টর ১১, উত্তরা। ফোন ০১৫৫৫৯৯৮৮৭৭', name: 'তানিয়া রহমান', phone: '01555998877', district: 'Dhaka', zone: 'inside', items: [['p-tote', 1], ['p-churi', 2]] },
  { text: 'Bithi, Tongi college gate, Gazipur. 01766554433. nakshi katha 1', name: 'Bithi', phone: '01766554433', district: 'Gazipur', zone: 'sub', items: [['p-kantha', 1]] },
  { text: 'nam: Sohel Rana\nmobile: 01811-777888\nthikana: Mohipal, Feni\nproduct: panjabi 2 ta, tote 1 ta', name: 'Sohel Rana', phone: '01811777888', district: 'Feni', zone: 'outside', items: [['p-panjabi', 2], ['p-tote', 1]] },
  { text: 'Tasnim\n01300111000\nBashundhara R/A, Block D, Road 3, House 221\nJamdani 1pc', name: 'Tasnim', phone: '01300111000', district: 'Dhaka', zone: 'inside', items: [['p-jamdani', 1]] },
  { text: 'apu orna 2ta r jhumka 1ta. Sathi Begum. Kaliakair, Gazipur. 01911222333', name: 'Sathi Begum', phone: '01911222333', district: 'Gazipur', zone: 'sub', items: [['p-orna', 2], ['p-jhumka', 1]] },
  { text: 'Hafsa Akter 01712000999 kacher churi 6 set, Pabna sadar', name: 'Hafsa Akter', phone: '01712000999', district: 'Pabna', zone: 'outside', items: [['p-churi', 6]] },
  { text: 'Jhuma, Sirajganj, 01999888777, 1ta nokshi katha, cash on delivery', name: 'Jhuma', phone: '01999888777', district: 'Sirajganj', zone: 'outside', items: [['p-kantha', 1]] },
  { text: 'Order confirm korun: Block print kurti (M) 2ta, orna 1ta\nNazma Begum\n01515151515\nGram: Dakshin Para, Thana: Sonargaon, Zila: Narayanganj', name: 'Nazma Begum', phone: '01515151515', district: 'Narayanganj', zone: 'sub', items: [['p-kurti', 2], ['p-orna', 1]] },
  { text: 'Mst. Rokeya Khatun, C/O Abdul Jalil, Holding 112, Ward 5, Shibganj, Bogura. 01733000444. tant saree 1 ta', name: 'Mst. Rokeya Khatun', phone: '01733000444', district: 'Bogura', zone: 'outside', items: [['p-tant', 1]] },
  { text: 'Dipa, Kotwali, Jashore — 01866000777 — jhumka 2 pair', name: 'Dipa', phone: '01866000777', district: 'Jashore', zone: 'outside', items: [['p-jhumka', 2]] },
  { text: 'ami ekta nokshi katha r duita kurti nibo. Farhana Yasmin, Naya Paltan, Dhaka 1000. 01912000111', name: 'Farhana Yasmin', phone: '01912000111', district: 'Dhaka', zone: 'inside', items: [['p-kantha', 1], ['p-kurti', 2]] },
  { text: 'Urgent!! 01799123456 Rupnagar Abashik, Mirpur-2. 1 khadi panjabi. Name Mizanur Rahman', name: 'Mizanur Rahman', phone: '01799123456', district: 'Dhaka', zone: 'inside', items: [['p-panjabi', 1]] },
  { text: 'Popy Akter\nHouse 9, Road 2, Sector 4, Uttara\nPhone 01688112233 (WhatsApp)\nnokshi katha 1, kurti 2, churi 1 set, orna 1', name: 'Popy Akter', phone: '01688112233', district: 'Dhaka', zone: 'inside', items: [['p-kantha', 1], ['p-kurti', 2], ['p-churi', 1], ['p-orna', 1]] },
];
