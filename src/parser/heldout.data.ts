import type { BenchCase } from './benchmark.data';

/**
 * Held-out evaluation set. Written independently of the parser implementation (the author never
 * saw its rules), so the score on it is an honest generalisation estimate. Names and phone
 * numbers are invented; places are real. 15 English, 15 Bangla, 20 Banglish.
 */
export const HELDOUT: readonly BenchCase[] = [
  // ---- English (0-14) ----
  { text: 'Hello! I would like to order one tant saree. Name: Lamia Chowdhury\nPhone: 01715-882301\nAddress: House 8, Road 14, Block B, Bashundhara, Dhaka', name: 'Lamia Chowdhury', phone: '01715882301', district: 'Dhaka', zone: 'inside', items: [['p-tant', 1]] },
  { text: 'Samiul Haque\n+880 1823 456 789\nVillage Rampur, Post Kalihati, Tangail\n2 pcs Khadi Panjabi, size 40', name: 'Samiul Haque', phone: '01823456789', district: 'Tangail', zone: 'outside', items: [['p-panjabi', 2]] },
  { text: 'Order for Tahmina Rahman, Sector 12 Uttara, Dhaka. Call 01634 509 112. Please send 1 jamdani and 2 jhumka. Delivery needed by Thursday.', name: 'Tahmina Rahman', phone: '01634509112', district: 'Dhaka', zone: 'inside', items: [['p-jamdani', 1], ['p-jhumka', 2]] },
  { text: 'Name - Md. Shahidul Islam\nMobile - 880 1944-120367\nAddress - Beanibazar, Sylhet\nItems - 3 kurti', name: 'Md. Shahidul Islam', phone: '01944120367', district: 'Sylhet', zone: 'outside', items: [['p-kurti', 3]] },
  { text: 'hi do you have dupatta in stock? i want 2. my name is Orin Khanam, i live in Dhamrai, Dhaka. number 01311 224 466', name: 'Orin Khanam', phone: '01311224466', district: 'Dhaka', zone: 'sub', items: [['p-orna', 2]] },
  { text: 'Rezaul Karim, Station Road, Kushtia, 01856-771209, 1 tote bag and 1 bangles set', name: 'Rezaul Karim', phone: '01856771209', district: 'Kushtia', zone: 'outside', items: [['p-tote', 1], ['p-churi', 1]] },
  { text: 'Jannat Ara\nKolatoli More, Cox\'s Bazar\n01977 340 560\nthree piece x2', name: 'Jannat Ara', phone: '01977340560', district: 'Cox\'s Bazar', zone: 'outside', items: [['p-threepiece', 2]] },
  { text: 'Please deliver to Anwar Hossain, Mouchak, Gazipur. Contact: 01534008821. Need 2 panjabi (M) and 1 kantha.', name: 'Anwar Hossain', phone: '01534008821', district: 'Gazipur', zone: 'sub', items: [['p-panjabi', 2], ['p-kantha', 1]] },
  { text: 'sultana razia, 01611 908 723, Mohammadpur Dhaka. need 1 kurti, black colour', name: 'Sultana Razia', phone: '01611908723', district: 'Dhaka', zone: 'inside', items: [['p-kurti', 1]] },
  { text: 'Ayesha Siddika Boalia Rajshahi 01722889900 1 jhumka 2 churi', name: 'Ayesha Siddika', phone: '01722889900', district: 'Rajshahi', zone: 'outside', items: [['p-jhumka', 1], ['p-churi', 2]] },
  { text: 'Sir/Madam, I want to buy tangail saree. Quantity: 2. Deliver to Fahim Reza, Nilphamari Sadar, Nilphamari. WhatsApp 01796 332 018.', name: 'Fahim Reza', phone: '01796332018', district: 'Nilphamari', zone: 'outside', items: [['p-tant', 2]] },
  { text: 'Kajal Rekha\nFlat 4C, Green Road, Dhaka-1205\n01888-776655\nNakshi Kantha - 1\nJhumka - 1', name: 'Kajal Rekha', phone: '01888776655', district: 'Dhaka', zone: 'inside', items: [['p-kantha', 1], ['p-jhumka', 1]] },
  { text: 'Name: Habibur Rahman\nPhone: 01912 667 345 (alt: 01711 998 877)\nAddress: Ashulia Bazar, Savar, Dhaka\nProduct: 2 kurti', name: 'Habibur Rahman', phone: '01912667345', district: 'Dhaka', zone: 'sub', items: [['p-kurti', 2]] },
  { text: 'Hi, this is Maliha. 2 jamdani please. Address: Lalbagh, Old Dhaka. Number 01644 902 118.', name: 'Maliha', phone: '01644902118', district: 'Dhaka', zone: 'inside', items: [['p-jamdani', 2]] },
  { text: 'Rubina Yasmin, Rangpur Road, Dinajpur Sadar, Dinajpur, 01513-209844, tote bag 2', name: 'Rubina Yasmin', phone: '01513209844', district: 'Dinajpur', zone: 'outside', items: [['p-tote', 2]] },

  // ---- Bangla (15-29) ----
  { text: 'নাম: মাহফুজা আক্তার\nমোবাইল: ০১৭১৫৪৩২১০৯\nঠিকানা: মিরপুর ১২, ঢাকা\n২টি কুর্তি', name: 'মাহফুজা আক্তার', phone: '01715432109', district: 'Dhaka', zone: 'inside', items: [['p-kurti', 2]] },
  { text: 'আমি একটা জামদানি শাড়ি নিতে চাই। আমার নাম নাজমা পারভীন। বাসা- ৩২, রোড- ৫, গুলশান ২, ঢাকা। ফোন- ০১৮২২৩৪৫৬৭৮', name: 'নাজমা পারভীন', phone: '01822345678', district: 'Dhaka', zone: 'inside', items: [['p-jamdani', 1]] },
  { text: 'রাজশাহী থেকে বলছি। আমি ৩টা থ্রি পিস নিবো।\nশাহনাজ বেগম, সপুরা, রাজশাহী\n01932-554411', name: 'শাহনাজ বেগম', phone: '01932554411', district: 'Rajshahi', zone: 'outside', items: [['p-threepiece', 3]] },
  { text: 'মোঃ জহিরুল ইসলাম\nগ্রাম: নতুনপাড়া, ডাকঘর: নওহাটা, থানা: পবা, জেলা: রাজশাহী\nমোবাইল ০১৩১২৯৯০০৭৭\nপাঞ্জাবি ১টা, পাটের ব্যাগ ১টা', name: 'মোঃ জহিরুল ইসলাম', phone: '01312990077', district: 'Rajshahi', zone: 'outside', items: [['p-panjabi', 1], ['p-tote', 1]] },
  { text: 'সুমি আক্তার, সাভার বাজার, ঢাকা। ০১৬২১১১২২৩৩। কাঁচের চুড়ি ৩ সেট', name: 'সুমি আক্তার', phone: '01621112233', district: 'Dhaka', zone: 'sub', items: [['p-churi', 3]] },
  { text: 'আসসালামু আলাইকুম আপু। নকশী কাঁথা ২টা লাগবে। আমি নুসরাত ফারিয়া, পাহাড়তলী, চট্টগ্রাম। নম্বর ০১৮৪৩৬৬৭৭৮৮', name: 'নুসরাত ফারিয়া', phone: '01843667788', district: 'Chattogram', zone: 'outside', items: [['p-kantha', 2]] },
  { text: 'ঠিকানা: কোর্ট রোড, বরিশাল সদর, বরিশাল\nনাম: ইমরান হোসেন\nফোন: +8801711334455\nপণ্য: খাদি পাঞ্জাবি ২টা', name: 'ইমরান হোসেন', phone: '01711334455', district: 'Barishal', zone: 'outside', items: [['p-panjabi', 2]] },
  { text: 'ওড়না ২টা আর ঝুমকা ১ জোড়া। রহিমা খাতুন, নওগাঁ সদর, নওগাঁ। 01745-889900', name: 'রহিমা খাতুন', phone: '01745889900', district: 'Naogaon', zone: 'outside', items: [['p-orna', 2], ['p-jhumka', 1]] },
  { text: 'নাম তাসলিমা নাসরিন ঠিকানা কুমিল্লা আদর্শ সদর ফোন ০১৯১৬৭৮৯০১২ জামদানি ১ পিস', name: 'তাসলিমা নাসরিন', phone: '01916789012', district: 'Cumilla', zone: 'outside', items: [['p-jamdani', 1]] },
  { text: 'কেরানীগঞ্জ, ঢাকা\nজাহিদ হাসান\n০১৫২০১২৩৪৫৬\nপাঞ্জাবি ২টা', name: 'জাহিদ হাসান', phone: '01520123456', district: 'Dhaka', zone: 'sub', items: [['p-panjabi', 2]] },
  { text: 'বিয়ের জন্য টাঙ্গাইল শাড়ি ২টা আর কানের দুল ১ জোড়া নিতে চাই। আমার নাম লিপি রানী, শিবচর, মাদারীপুর। যোগাযোগ: ০১৭৬৮৯০১২৩৪', name: 'লিপি রানী', phone: '01768901234', district: 'Madaripur', zone: 'outside', items: [['p-tant', 2], ['p-jhumka', 1]] },
  { text: 'আমি ফেনী থেকে। ২ টা কুর্তি আর ১ টা থ্রিপিস। শারমিন সুলতানা, ট্রাংক রোড, ফেনী সদর। ফোন 01856778899', name: 'শারমিন সুলতানা', phone: '01856778899', district: 'Feni', zone: 'outside', items: [['p-kurti', 2], ['p-threepiece', 1]] },
  { text: 'আপু নকশী কাঁথা নিবো, ২টাই লাগবে। নাম: সোনিয়া আফরোজ\nসিলেট সদর, সিলেট, জিন্দাবাজার\n০১৩৩৪৪৫৫৬৬৭', name: 'সোনিয়া আফরোজ', phone: '01334455667', district: 'Sylhet', zone: 'outside', items: [['p-kantha', 2]] },
  { text: 'রংপুর সদর, রংপুর। মোছাঃ ফরিদা ইয়াসমিন। ০১৭১৯৮৮৭৭৬৬। পাটের ব্যাগ ৩টি', name: 'মোছাঃ ফরিদা ইয়াসমিন', phone: '01719887766', district: 'Rangpur', zone: 'outside', items: [['p-tote', 3]] },
  { text: 'ভাই চুড়ি ৪ সেট আর ঝুমকা ২টা। জাহাঙ্গীর আলম, টঙ্গী, গাজীপুর, ০১৯৮৭৬৫০৪৩২', name: 'জাহাঙ্গীর আলম', phone: '01987650432', district: 'Gazipur', zone: 'sub', items: [['p-churi', 4], ['p-jhumka', 2]] },

  // ---- Banglish (30-49) ----
  { text: 'apu ami 1ta jamdani nibo. nam: Mou Sarker. address: Zero point, Jessore. mobile 01712 556 098', name: 'Mou Sarker', phone: '01712556098', district: 'Jashore', zone: 'outside', items: [['p-jamdani', 1]] },
  { text: 'vai 2ta panjabi lagbe. Alamgir Kabir, Jhenaidah Sadar, Jhenaidah. 01821-334422', name: 'Alamgir Kabir', phone: '01821334422', district: 'Jhenaidah', zone: 'outside', items: [['p-panjabi', 2]] },
  { text: 'ami Sabrina. kantha 1 ta r jhumka 2 ta. Dhanmondi 32 er pashe, Dhaka. 01955 123 009', name: 'Sabrina', phone: '01955123009', district: 'Dhaka', zone: 'inside', items: [['p-kantha', 1], ['p-jhumka', 2]] },
  { text: 'assalamu alaikum apu. amar nam Mitali Rani, gram Kanchandaha, thana Gobindaganj, zila Gaibandha. phone 01722-303-909. 1ta tant saree dibo', name: 'Mitali Rani', phone: '01722303909', district: 'Gaibandha', zone: 'outside', items: [['p-tant', 1]] },
  { text: 'Rubel Hasan 01634 112 233 Keranigonj Dhaka tote bag 2 ta', name: 'Rubel Hasan', phone: '01634112233', district: 'Dhaka', zone: 'sub', items: [['p-tote', 2]] },
  { text: 'ami nibo 3 ta kurti. nam shirin sultana. address: Sonadanga, Khulna. contact 01819 004 455', name: 'Shirin Sultana', phone: '01819004455', district: 'Khulna', zone: 'outside', items: [['p-kurti', 3]] },
  { text: 'Hi apu, orna ase? 1ta dorkar. Tamanna Akter / Maulvibazar Sadar / 01531909090', name: 'Tamanna Akter', phone: '01531909090', district: 'Moulvibazar', zone: 'outside', items: [['p-orna', 1]] },
  { text: 'Farhad. Uttara 13 no sector. 01711 777 321. 2 ta panjabi + 1 ta kurta', name: 'Farhad', phone: '01711777321', district: 'Dhaka', zone: 'inside', items: [['p-panjabi', 2], ['p-kurti', 1]] },
  { text: 'Mousumi Akter Pallabi Mirpur 12 Dhaka 01672345890 jhumka 2 ta', name: 'Mousumi Akter', phone: '01672345890', district: 'Dhaka', zone: 'inside', items: [['p-jhumka', 2]] },
  { text: 'bhai ami chittagong er Patenga theke bolchi. Riad Chowdhury. 01844 220 110. three piece 2 ta nibo', name: 'Riad Chowdhury', phone: '01844220110', district: 'Chattogram', zone: 'outside', items: [['p-threepiece', 2]] },
  { text: 'Name: Lucky Begum\nMobile: 01766-123-654\nThikana: Gopalganj Sadar, Gopalganj\nProduct: churi 2 set, orna 1 ta', name: 'Lucky Begum', phone: '01766123654', district: 'Gopalganj', zone: 'outside', items: [['p-churi', 2], ['p-orna', 1]] },
  { text: 'Salam. Ami Tuhin. Narayanganj Chashara te thaki. 01933 556 700. 1ta jamdani ar 1ta tant saree dien', name: 'Tuhin', phone: '01933556700', district: 'Narayanganj', zone: 'sub', items: [['p-jamdani', 1], ['p-tant', 1]] },
  { text: 'amar ekta nokshi katha lagbe. Nodi Akter, Bhairab, Kishoreganj. 01311009988', name: 'Nodi Akter', phone: '01311009988', district: 'Kishoreganj', zone: 'outside', items: [['p-kantha', 1]] },
  { text: '01688 553 210\nPorshu dilei hobe\nMahin Chowdhury, Lakshmipur Sadar, Laxmipur\nbikash number 01911 300 400\nkurti 2 ta, orna 1', name: 'Mahin Chowdhury', phone: '01688553210', district: 'Lakshmipur', zone: 'outside', items: [['p-kurti', 2], ['p-orna', 1]] },
  { text: 'apu, Barguna Amtali theke bolchi. nam Puja Rani Das. phn 01755 889 077. jhumka 1 pair, kacher churi 3 set', name: 'Puja Rani Das', phone: '01755889077', district: 'Barguna', zone: 'outside', items: [['p-jhumka', 1], ['p-churi', 3]] },
  { text: 'Hello vaiya, ami Sajib Mia, thikana: Vill- Daulatpur, PO- Hajiganj, Chandpur. 01826-554433. 2 ta khadi panjabi dien', name: 'Sajib Mia', phone: '01826554433', district: 'Chandpur', zone: 'outside', items: [['p-panjabi', 2]] },
  { text: 'kurti nibo apu, size L. Anika Tabassum, Bhola Sadar, 01678 440 011. 4 ta lagbe ar color blue', name: 'Anika Tabassum', phone: '01678440011', district: 'Bhola', zone: 'outside', items: [['p-kurti', 4]] },
  { text: 'Abir. Mymensingh er Ganginar Par e. 01745 600 700. tote bag 1, tant saree 2 ta', name: 'Abir', phone: '01745600700', district: 'Mymensingh', zone: 'outside', items: [['p-tote', 1], ['p-tant', 2]] },
  { text: 'jamdani 2 ta, kantha 1 ta, orna 2 ta, kurti 1 ta nibo. Rehana Parvin, Banani 11, Dhaka. 01711 220 330', name: 'Rehana Parvin', phone: '01711220330', district: 'Dhaka', zone: 'inside', items: [['p-jamdani', 2], ['p-kantha', 1], ['p-orna', 2], ['p-kurti', 1]] },
  { text: 'Name Ruhul Amin, phone 8801555-009-123, address Islampur Jamalpur, 3 ta panjabi', name: 'Ruhul Amin', phone: '01555009123', district: 'Jamalpur', zone: 'outside', items: [['p-panjabi', 3]] },
];
