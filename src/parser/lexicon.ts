import { WordSet } from './text';

/** Common Bangladeshi given names, family names and honorifics, in Latin and Bangla script. Hand-compiled. */
export const NAME_WORDS = new WordSet(
  `md mohammad mohammed muhammad mst mosammat mrs miss abdul abdur abdullah abu ahmed ahmad ahsan akash akter akhter aktar
  alam ali amin aminul anik anika anis anwar arif arifa ashraf asif atik ayesha aysha azad aziz babu begum bithi bilkis
  chowdhury choudhury das dey dipa dipu eva emon faisal farhan farhana faria farid farida faruk farzana fatema fatima
  ferdous ferdousi habib habiba hafiz hafsa hamid hasan hassan hasib hasina helal hossain hossen hosen hussain hridoy
  imran iqbal islam ismail jahan jahangir jahid jakir jannat jannatul jesmin jasmin kabir kamal kamrul karim khadija
  khan khanam khatun khaleda laboni lima liton lipi mahbub mahfuz mahmud mahmuda mamun maria mariam masud mehedi
  mitu mizan mohsin monir moriom mousumi mukta munna nadia nahar nahid naim nargis nasima nasir nasrin nazma nazmul
  nipa nishat nusrat parvin parveen popy rabeya rafi rafiq rahim rahima rahman raihan rakib rashed rashida razia
  reza rifat rima ripon riya roksana rokeya rubel rubina rumana runa sabbir sabina sadia sadiq saiful sajib sakib
  salma samia sanjida sarkar sarker shahin shahana shakil shamim shamima shanta sharif sharmin shathi sathi shefali
  sheikh shikha shila shilpi shirin shohag sohag sohel shuvo siddique sikder sultana sumaiya sumaya sumi sumon suraiya
  swapna tahmina tania tanjila tanvir tasnim taslima tithi tuhin uddin ullah zahid zakir zaman zannat zubair roy saha
  ghosh biswas mondal talukder mia miah molla howlader bhuiyan majumder tamanna tonni trisha urmi sneha puja priya
  ritu nila nitu keya jhuma ruma mim rana rony jalil yasmin akhi
  siddika siddiqua siddiq habibur mahin fahim ruhul abir farhad maliha sabrina tabassum sonia soniya afroz shakib
  mehjabin mehnaz nowrin naznin sabiha sayma saima sumona shampa tonmoy tanmoy tushar tarek wasim yasin yousuf yusuf
  zihad jihad zobayer jubayer riad riyad rasel ratul rajib razib pavel parvez palash noman nayeem nayem murad mostafa
  mustafa mosharraf monirul minhaj milon mithun masum maruf mahadi mahdi lutfor kawsar jubair jamil ibrahim humayun
  hanif golam fuad forhad foysal enamul elias delwar dulal biplob belal bashir badrul ashik ashiq arman anowar amirul
  alamgir akram ahad afsar adnan abid afsana anjuman arpita bristi borsha chaity dalia dipti fahmida farah fariha
  fouzia humaira ismat israt jarin jerin kakoli kaniz kohinoor laila lubna mahfuza maksuda marzia nasreen nazia nigar
  nilufa nilufar nowshin parul rafia rehana reshma rojina rozina sabrin sadiya saleha samiha sanjana selina shabnam
  shahida shahnaz shammi sharmila shirina sufia tahira tanha tanzila tasmia umme zakia zinat juthi ishrat afroza afrin asma shimu shompa nabila nafisa raisa samira tahsin tasfia
  মোঃ মো মোছাঃ মোসাম্মৎ মোহাম্মদ আব্দুল রহিম করিম নুসরাত জাহান আক্তার বেগম খাতুন সুলতানা ইসলাম হোসেন আহমেদ রহমান খান
  চৌধুরী ফাতেমা আয়েশা সুমাইয়া তানিয়া সাদিয়া শারমিন ফারজানা হাসান মাহমুদ আলী উদ্দিন মিয়া সরকার দাস রায় সাহা সুমি মিম
  রিমা লিমা নাসরিন পারভীন শিরিন জান্নাত জান্নাতুল ফেরদৌস মরিয়ম খাদিজা রোকসানা তাসলিমা সাবিনা সালমা শাহানা রুবিনা
  মিতু রিতু নিপা দিপা পপি শান্তা তিথি ঊর্মি তামান্না ইমরান সোহেল রুবেল রাসেল শাকিল সাকিব তানভীর আরিফ আসিফ রাকিব
  সজীব সুমন রানা মামুন কামাল জামাল বাবু আনোয়ার ফারুক মিজান নাহিদ জাহিদ শাহীন শামীম রফিক শফিক হাবিব মাসুদ কবির
  নাজমুল সাইফুল আমিনুল কামরুল তারেক রিফাত ফাহিম সাব্বির মেহেদী হৃদয় আকাশ ইমন অনিক শুভ রুমা মুক্তা লাবনী
  আলম জাহাঙ্গীর সোনিয়া আফরোজ হাবিবুর সাবরিনা মালিহা ফরহাদ আবির মৌসুমী ইয়াসমিন সিদ্দিকা রুহুল আমিন রেজা মাহিন
  বিশ্বাস মন্ডল তালুকদার ভূঁইয়া শেখ মোল্লা প্রামানিক পাল ঘোষ নাহার আফসানা বৃষ্টি বর্ষা চৈতি দীপ্তি ফারিয়া হুমায়রা
  ইসরাত জেরিন লায়লা লুবনা নার্গিস নাজিয়া নিলুফা পারুল রেহানা রেশমা রোজিনা সেলিনা শাহনাজ সুফিয়া তানহা জাকিয়া
  জিনাত শাকিব তন্ময় তুষার ওয়াসিম ইউসুফ রিয়াদ রনি রাজিব পারভেজ পলাশ নোমান নাঈম মুরাদ মোস্তফা মনিরুল মিলন মাসুম
  মারুফ কাউসার জামিল ইব্রাহিম হানিফ গোলাম ফয়সাল এনামুল দেলোয়ার দুলাল বিপ্লব বেলাল বশির আশিক আরমান আলমগীর আকরাম`.split(/\s+/),
);

/** Chat glue: greetings, pronouns, verbs of wanting and sending. A line made of these is never a name. */
export const CHAT_WORDS = new WordSet(
  `apu apa vaia vaiya bhaiya bhai vai bhaia sir madam mam dear assalamualaikum assalamu alaikum salam hello hi hey
  please plz pls ami amar amake amr amader eta ota ei oi ta ti nibo nebo nite nichi chai cai lagbe den din diben dien
  korun koren kore pathan pathaben pathiye pathiyen hobe ase ache ki koto dam price order confirm korte korbo korben
  deben thanks thank you dhonnobad ok okay thik and or the an for to my is am want need send me will take this that
  of with in at delivery charge tk taka bdt total size color colour number no phone mobile name nam address thikana
  urgent taratari joldi kindly whatsapp imo viber thakle i im its deliver delivered ship buy give get contact
  receiver recipient here from by it would like can could we our be are on also too just only now today tomorrow
  kal aj ajke porshu dilei hole kintu jodi na ji yes dio diyen dibo debo quantity qty sir pcs piece pieces jonno theke ar r o e te niben chacchi chachi lagto dorkar need hi
  আপু আপা ভাই ভাইয়া আমি আমার আমাকে আমাদের এটা ওটা এই নিবো নিব নিতে চাই লাগবে দেন দিন দিবেন করুন করেন পাঠান
  পাঠাবেন পাঠিয়ে হবে আছে কি কত দাম অর্ডার কনফার্ম করতে করবো ধন্যবাদ ঠিক আর এবং ও জন্য থেকে টাকা সাইজ কালার রং
  নাম ঠিকানা ফোন মোবাইল নাম্বার নম্বর প্লিজ আসসালামু আলাইকুম সালাম হ্যালো টা টি দরকার জরুরি ডেলিভারি চার্জ
  কিনতে চাচ্ছি দিয়েন দিয়ে হ্যাঁ জি না আজ কাল আজকে পরিমাণ`.split(/\s+/),
);

/** Words that only appear in postal addresses. */
export const ADDRESS_WORDS = new WordSet(
  `house basha basa bari road rd lane goli block sector flat floor tola level apartment apt building bhaban bhobon
  tower plaza market bazar bazaar holding tala mor chowrasta village vill gram para mohalla post thana upazila zila zilla district
  dist union ward avenue ave housing society residential area colony quarter campus hostel university college school
  hospital mosque masjid mosjid mondir station stand bridge ghat gate opposite near pashe samne kache beside behind
  বাসা বাড়ি বাড়ী রোড সড়ক লেন গলি ব্লক সেক্টর ফ্ল্যাট তলা ভবন টাওয়ার প্লাজা মার্কেট বাজার মোড় গ্রাম পাড়া মহল্লা
  হোল্ডিং পোস্ট ডাকঘর থানা উপজেলা জেলা ইউনিয়ন ওয়ার্ড এভিনিউ হাউজিং সোসাইটি আবাসিক এলাকা কলোনি কোয়ার্টার ক্যাম্পাস
  হোস্টেল বিশ্ববিদ্যালয় কলেজ স্কুল হাসপাতাল মসজিদ মন্দির স্টেশন স্ট্যান্ড ব্রিজ সেতু ঘাট গেট পাশে সামনে কাছে`.split(/\s+/),
);

/** Weight words: a number before one of these is kilograms, and may be a decimal ("2.5 kg"). */
export const KG_WORDS = new WordSet(`kg kgs kilo কেজি`.split(/\s+/));

/** Counting suffixes that follow a number: "2 ta", "৩টি", "1 pcs", and weights for produce: "5 kg", "৫ কেজি". */
export const UNIT_WORDS = new WordSet(
  `ta ti tai pcs pc pis piece pieces khana jora set sets pair pairs x kg kgs kilo jar jars boyam টা টি খানা জোড়া সেট পিস কেজি বয়াম`.split(/\s+/),
);

/** A number followed by one of these is money or a measurement, not a quantity. */
export const NOT_QTY_AFTER = new WordSet(`tk taka bdt টাকা inch gaj hat number no`.split(/\s+/));
/** A number preceded by one of these is a label value, not a quantity. */
export const NOT_QTY_BEFORE = new WordSet(`size code no number সাইজ কোড নং`.split(/\s+/));

const NUMBER_WORDS: readonly (readonly [number, string])[] = [
  [1, 'ekta ekti akta one একটা একটি'],
  [2, 'duita duto duiti dui two দুইটা দুটো দুটি দুই'],
  [3, 'tinta tinti tin three তিনটা তিনটি তিন'],
  [4, 'charta charti four চারটা চারটি চার'],
  [5, 'pachta panchta pach five পাঁচটা পাঁচটি পাঁচ'],
  [6, 'choyta six ছয়টা ছয়'],
  [12, 'dozen ডজন'],
];
export const NUMBER_SETS: readonly (readonly [number, WordSet])[] = NUMBER_WORDS.map(
  ([n, words]) => [n, new WordSet(words.split(' '))] as const,
);

/** "Quantity: 2" - the number after one of these is a count. */
export const QTY_LABELS = new WordSet(`quantity qty পরিমাণ`.split(' '));
export const SIZE_WORDS = new WordSet(`size সাইজ`.split(' '));
/** Payment remarks are kept as a note rather than dropped as chat. */
export const PAY_WORDS = new WordSet(`bkash bikash nagad nogod rocket cod cash advance agrim payment paid বিকাশ নগদ রকেট অগ্রিম পেমেন্ট ক্যাশ`.split(' '));
/** "ami Sabrina", "this is Maliha": what follows is probably a name. */
export const INTRO_WORDS = new WordSet(`ami i im this আমি`.split(' '));
/** Field labels strong enough to start a new field mid-sentence in an unpunctuated message. */
export const INLINE_LABELS = new WordSet(`name nam naam address thikana phone mobile নাম ঠিকানা ফোন মোবাইল`.split(' '));

export type Label = 'name' | 'address' | 'phone' | 'item' | 'note';
export const LABELS: readonly (readonly [Label, WordSet])[] = [
  ['name', new WordSet(`name nam naam customer নাম`.split(' '))],
  ['address', new WordSet(`address addr adress thikana location ঠিকানা লোকেশন`.split(' '))],
  ['phone', new WordSet(`phone phn mobile mob number contact cell ফোন মোবাইল নাম্বার নম্বর`.split(' '))],
  ['item', new WordSet(`product products item items order পণ্য প্রোডাক্ট অর্ডার`.split(' '))],
  ['note', new WordSet(`note নোট`.split(' '))],
];
