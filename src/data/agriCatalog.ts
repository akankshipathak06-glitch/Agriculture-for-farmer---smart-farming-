import { AgriGuide, GovtSchemeRecord } from '../types';
import { ALL_INDIA_STATES_DISTRICTS } from './indiaLocations';

export const PRODUCT_IMAGES: Record<string, string> = {
  fertilizer_bag: '/src/assets/images/store_organic_fertilizer_1796809757411.jpg',
  hybrid_seeds: '/src/assets/images/store_hybrid_seeds_1796809758713.jpg',
  drip_kit: '/src/assets/images/store_drip_irrigation_1796809757964.jpg',
  sprayer_kit: '/src/assets/images/store_sprayer_equipment_1796809761385.jpg',
  crop_leaf: '/src/assets/images/crop_doctor_leaf_1796809756918.jpg',
  farmland_hero: '/src/assets/images/hero_indian_farmland_1796809756782.jpg',
};

export const INDIAN_STATES_DISTRICTS: Record<string, string[]> = ALL_INDIA_STATES_DISTRICTS;

export const BIHAR_DISTRICT_META: Record<string, { hi: string; geoQuery: string }> = {
  Patna: { hi: 'पटना', geoQuery: 'Patna' },
  Muzaffarpur: { hi: 'मुजफ्फरपुर', geoQuery: 'Muzaffarpur' },
  Gaya: { hi: 'गया', geoQuery: 'Gaya' },
  Bhagalpur: { hi: 'भागलपुर', geoQuery: 'Bhagalpur' },
  Darbhanga: { hi: 'दरभंगा', geoQuery: 'Darbhanga' },
  Purnia: { hi: 'पूर्णिया', geoQuery: 'Purnia' },
  Araria: { hi: 'अररिया', geoQuery: 'Araria' },
  Arwal: { hi: 'अरवल', geoQuery: 'Arwal' },
  Aurangabad: { hi: 'औरंगाबाद', geoQuery: 'Aurangabad' },
  Banka: { hi: 'बांका', geoQuery: 'Banka' },
  Begusarai: { hi: 'बेगूसराय', geoQuery: 'Begusarai' },
  Bhojpur: { hi: 'भोजपुर (आरा)', geoQuery: 'Arrah' },
  Buxar: { hi: 'बक्सर', geoQuery: 'Buxar' },
  'East Champaran': { hi: 'पूर्वी चंपारण (मोतिहारी)', geoQuery: 'Motihari' },
  Gopalganj: { hi: 'गोपालगंज', geoQuery: 'Gopalganj' },
  Jamui: { hi: 'जमुई', geoQuery: 'Jamui' },
  Jehanabad: { hi: 'जहानाबाद', geoQuery: 'Jehanabad' },
  Kaimur: { hi: 'कैमूर (भभुआ)', geoQuery: 'Bhabua' },
  Katihar: { hi: 'कटिहार', geoQuery: 'Katihar' },
  Khagaria: { hi: 'खगड़िया', geoQuery: 'Khagaria' },
  Kishanganj: { hi: 'किशनगंज', geoQuery: 'Kishanganj' },
  Lakhisarai: { hi: 'लखीसराय', geoQuery: 'Lakhisarai' },
  Madhepura: { hi: 'मधेपुरा', geoQuery: 'Madhepura' },
  Madhubani: { hi: 'मधुबनी', geoQuery: 'Madhubani' },
  Munger: { hi: 'मुंगेर', geoQuery: 'Munger' },
  Nalanda: { hi: 'नालंदा (बिहार शरीफ)', geoQuery: 'Bihar Sharif' },
  Nawada: { hi: 'नवादा', geoQuery: 'Nawada' },
  Rohtas: { hi: 'रोहतास (सासाराम)', geoQuery: 'Sasaram' },
  Saharsa: { hi: 'सहरसा', geoQuery: 'Saharsa' },
  Samastipur: { hi: 'समस्तीपुर', geoQuery: 'Samastipur' },
  Saran: { hi: 'सारण (छपरा)', geoQuery: 'Chapra' },
  Sheikhpura: { hi: 'शेखपुरा', geoQuery: 'Sheikhpura' },
  Sheohar: { hi: 'शिवहर', geoQuery: 'Sheohar' },
  Sitamarhi: { hi: 'सीतामढ़ी', geoQuery: 'Sitamarhi' },
  Siwan: { hi: 'सीवान', geoQuery: 'Siwan' },
  Supaul: { hi: 'सुपौल', geoQuery: 'Supaul' },
  Vaishali: { hi: 'वैशाली (हाजीपुर)', geoQuery: 'Hajipur' },
  'West Champaran': { hi: 'पश्चिमी चंपारण (बेतिया)', geoQuery: 'Bettiah' },
};

export const MANDI_COMMODITIES = [
  'Paddy / Rice',
  'Wheat',
  'Maize',
  'Potato',
  'Onion',
  'Tomato',
  'Mustard',
  'Pulses',
  'Fruits & Vegetables',
];

export interface MandiCropMeta {
  key: string;
  labelHi: string;
  labelEn: string;
  agmarknetNames: string[];
}

export const MANDI_CROP_CATALOG: MandiCropMeta[] = [
  {
    key: 'Paddy / Rice',
    labelHi: 'धान / चावल',
    labelEn: 'Paddy / Rice',
    agmarknetNames: ['Paddy(Dhan)(Common)', 'Rice', 'Paddy(Dhan)(Basmati)'],
  },
  {
    key: 'Wheat',
    labelHi: 'गेहूँ',
    labelEn: 'Wheat',
    agmarknetNames: ['Wheat'],
  },
  {
    key: 'Maize',
    labelHi: 'मक्का',
    labelEn: 'Maize',
    agmarknetNames: ['Maize'],
  },
  {
    key: 'Potato',
    labelHi: 'आलू',
    labelEn: 'Potato',
    agmarknetNames: ['Potato'],
  },
  {
    key: 'Onion',
    labelHi: 'प्याज',
    labelEn: 'Onion',
    agmarknetNames: ['Onion'],
  },
  {
    key: 'Tomato',
    labelHi: 'टमाटर',
    labelEn: 'Tomato',
    agmarknetNames: ['Tomato'],
  },
  {
    key: 'Mustard',
    labelHi: 'सरसों',
    labelEn: 'Mustard',
    agmarknetNames: ['Mustard'],
  },
  {
    key: 'Pulses',
    labelHi: 'दालें (अरहर/मसूर/चना)',
    labelEn: 'Pulses',
    agmarknetNames: [
      'Arhar (Tur/Red Gram)(Whole)',
      'Lentil (Masur)(Whole)',
      'Bengal Gram(Gram)(Whole)',
    ],
  },
  {
    key: 'Fruits & Vegetables',
    labelHi: 'सब्ज़ियाँ (गोभी/बैंगन/भिंडी)',
    labelEn: 'Vegetables',
    agmarknetNames: ['Cauliflower', 'Brinjal', 'Bhindi(Ladies Finger)'],
  },
];

export const DISTRICT_MANDIS_DIRECTORY: Record<string, string[]> = {
  Patna: ['Musallahpur', 'Bihta', 'Fatuha', 'Barh', 'Danapur', 'Mokama'],
  Muzaffarpur: ['Muzaffarpur', 'Bazar Samiti AhiaPur', 'Motipur'],
  Gaya: ['Gaya', 'Tekari', 'Sherghati'],
  Bhagalpur: ['Bhagalpur', 'Naugachhia', 'Kahalgaon'],
  Darbhanga: ['Darbhanga', 'Benipur'],
  Purnia: ['Gulabbagh', 'Purnia', 'Banmankhi'],
  Begusarai: ['Begusarai', 'Barauni'],
  Bhojpur: ['Arrah', 'Piro'],
  Buxar: ['Buxar', 'Dumraon'],
  'East Champaran': ['Motihari', 'Chakia', 'Raxaul'],
  'West Champaran': ['Bettiah', 'Narkatiaganj', 'Bagaha'],
  Nalanda: ['Biharsharif', 'Hilsa', 'Rajgir'],
  Rohtas: ['Sasaram', 'Dehri', 'Nokha', 'Bikramganj'],
  Kaimur: ['Mohania', 'Bhabua'],
  Saran: ['Chapra', 'Marhaura'],
  Samastipur: ['Samastipur', 'Rosera', 'Dalsinghsarai'],
  Vaishali: ['Hajipur', 'Mahnar'],
  Madhubani: ['Madhubani', 'Jhanjharpur', 'Jainagar'],
  Saharsa: ['Saharsa', 'Simri Bakhtiarpur'],
  Katihar: ['Katihar', 'Barsoi'],
  Kishanganj: ['Kishanganj', 'Bahadurganj'],
  Siwan: ['Siwan', 'Maharajganj'],
  Gopalganj: ['Gopalganj', 'Mirganj'],
  Sitamarhi: ['Sitamarhi', 'Pupri'],
  Lucknow: ['Lucknow', 'Banthra', 'Malihabad'],
  Kanpur: ['Kanpur(Grain)', 'Chakeri'],
  Varanasi: ['Varanasi(Grain)', 'Paharia'],
  Ludhiana: ['Ludhiana', 'Khanna', 'Jagraon'],
  Indore: ['Indore', 'Mhow', 'Sanwer'],
  Jaipur: ['Jaipur (F&V)', 'Chomu', 'Kotputli'],
  Pune: ['Pune', 'Gultekdi', 'Manchar'],
};


export const SOIL_TYPES = [
  'Alluvial Soil (जलोढ़ मिट्टी)',
  'Black Cotton Soil (काली मिट्टी)',
  'Red & Yellow Soil (लाल मिट्टी)',
  'Sandy Loam (बलुई दोमट)',
  'Clay Loam (चिकनी दोमट)',
];

export const BUILTIN_AGRI_GUIDES: AgriGuide[] = [
  {
    id: 'guide-npk-wheat',
    title: 'Wheat Balanced NPK & Urea Split Schedule',
    titleHi: 'गेहूँ के लिए संतुलित NPK और यूरिया समय-सारणी',
    category: 'schedule',
    crop: 'Wheat (गेहूँ)',
    npkRatio: '120 : 60 : 40 kg/ha',
    scheduleSummary:
      'Apply 100% Phosphorus (DAP), 100% Potash (MOP), and 50% Nitrogen at sowing. Apply remaining 50% Nitrogen in two equal top-dressings after 1st irrigation (21 DAS) and 2nd irrigation (45 DAS).',
    dosageGuide:
      'Per Acre: 50 kg DAP + 25 kg MOP + 25 kg Urea at sowing; 35 kg Urea at 21 days (CRI stage); 35 kg Urea at 45 days. Add 10 kg Zinc Sulphate (21%) if soil is zinc-deficient.',
    applicationMethod:
      'Place DAP & MOP 4–5 cm below seed during sowing. Broadcast Urea evenly in moist soil strictly after irrigation, never on standing water or dry cracked soil.',
    isOrganic: false,
  },
  {
    id: 'guide-organic-vermicompost',
    title: 'Organic Vermicompost & Bio-Enriched Soil Health',
    titleHi: 'जैविक वर्मीकम्पोस्ट और जीवाणु खाद उपयोग गाइड',
    category: 'organic',
    crop: 'All Vegetables & Field Crops',
    npkRatio: '1.5 : 1.0 : 1.2 + Humic',
    scheduleSummary:
      'Incorporate 1.5–2 tonnes/acre well-decomposed Vermicompost or 4 tonnes/acre FYM 15 days before sowing. Pair with Azotobacter/Rhizobium + PSB biofertilizer seed treatment.',
    dosageGuide:
      'Base dose: 1,500–2,000 kg/acre Vermicompost + 100 kg Neem Cake (for root grub/nematode prevention). Seed treatment: 200 g PSB + 200 g Azotobacter per 10 kg seed.',
    applicationMethod:
      'Mix evenly into top 15 cm topsoil during final ploughing. Keep soil moist when applying biofertilizers; avoid direct midday sunlight on treated seeds.',
    isOrganic: true,
  },
  {
    id: 'guide-rice-paddy',
    title: 'Paddy (Rice) NPK, Zinc & Leaf Stage Fertilization',
    titleHi: 'धान (चावल) के लिए खाद, जिंक और छिड़काव गाइड',
    category: 'npk',
    crop: 'Rice / Paddy (धान)',
    npkRatio: '100 : 50 : 50 kg/ha',
    scheduleSummary:
      'Basal application at puddling, first top-dressing at active tillering (25 DAT), and second at panicle initiation (50 DAT). Zinc deficiency (Khaira disease) is common in paddy.',
    dosageGuide:
      'Per Acre: 45 kg DAP + 25 kg MOP + 20 kg Urea basal; 30 kg Urea at 25 days; 25 kg Urea at 50 days. For Khaira disease: spray 0.5% Zinc Sulphate + 0.25% Lime.',
    applicationMethod:
      'Drain excess standing water before broadcasting Urea so fertilizer reaches the root zone, then re-irrigate gently after 24 hours.',
    isOrganic: false,
  },
  {
    id: 'guide-urea-dap-mop',
    title: 'Understanding Urea, DAP, MOP & Water-Soluble NPK',
    titleHi: 'यूरिया, DAP, पोटाश (MOP) और घुलनशील NPK की पहचान',
    category: 'chemical',
    crop: 'General Knowledge',
    npkRatio: '46-0-0 / 18-46-0 / 0-0-60',
    scheduleSummary:
      'Nitrogen (Urea 46% N) drives leafy growth; Phosphorus (DAP 18% N, 46% P) builds strong roots and flowering; Potassium (MOP 60% K) boosts grain weight, water balance, and disease resistance.',
    dosageGuide:
      'Never mix Urea directly with SSP long before sowing or spray high-concentration Urea on tender blooms. Use Nano Urea / NPK 19-19-19 (5g/litre water) for foliar boost.',
    applicationMethod:
      'Store fertilizer bags off the floor in a dry room. Use Soil Health Card recommendations to prevent over-use of Urea, which increases lodging and pest attack.',
    isOrganic: false,
  },
  {
    id: 'guide-micronutrients',
    title: 'Micronutrients: Zinc, Boron, Iron & Sulphur Guide',
    titleHi: 'सूक्ष्म पोषक तत्व: जिंक, बोरॉन, आयरन और सल्फर गाइड',
    category: 'micronutrients',
    crop: 'Mustard, Potato, Tomato, Pulses',
    npkRatio: 'Zn + B + S + Fe',
    scheduleSummary:
      'Even with adequate NPK, deficiency of Zinc, Sulphur (vital for Mustard oil content), or Boron (vital for fruit set) reduces yield by 15–25%.',
    dosageGuide:
      'Mustard: 10–12 kg Bentonite Sulphur per acre at sowing. Tomato/Chilli blossom drop: Foliar spray Boron 20% at 1 g/litre water. Chlorosis: Chelated Iron (Fe-EDTA) 1 g/litre.',
    applicationMethod:
      'Apply micronutrients strictly at recommended low doses; excess Boron can burn leaves. Spray in cool morning or late afternoon hours.',
    isOrganic: false,
  },
  {
    id: 'guide-certified-seeds',
    title: 'High-Yielding ICAR Certified Seed Varieties & Treatment',
    titleHi: 'उन्नत ICAR प्रमाणित बीज किस्में और बीज उपचार',
    category: 'seeds',
    crop: 'Wheat, Mustard, Pulses, Potato',
    npkRatio: 'Seed Treatment Protocol',
    scheduleSummary:
      'Choose disease-resistant ICAR varieties suited to sowing date: Wheat (HD-2967, HD-3086, DBW-187), Rice (Pusa Basmati-1121, PR-126), Mustard (Pusa Bold, RH-749), Potato (Kufri Bahar).',
    dosageGuide:
      'Biological seed treatment: Trichoderma viride 5–10 g/kg seed before sowing to guard against wilt and damping-off. Always check germination tag (>=85%) on certified blue-tag seed bags.',
    applicationMethod:
      'Purchase only sealed, batch-numbered packets from licensed agri centers and preserve the purchase bill for crop insurance and quality verification.',
    isOrganic: true,
  },
];

export type GovtSchemeItem = GovtSchemeRecord;

export const OFFICIAL_SCHEME_PORTALS = [
  {
    id: 'agriwelfare',
    name: 'Ministry of Agriculture & Farmers Welfare',
    nameHi: 'केंद्रीय कृषि एवं किसान कल्याण मंत्रालय',
    scope: 'Central Schemes & Notifications',
    scopeHi: 'केंद्रीय कृषि योजनाएँ एवं अधिसूचनाएँ',
    url: 'https://agriwelfare.gov.in/',
  },
  {
    id: 'pib',
    name: 'Press Information Bureau (PIB India)',
    nameHi: 'पत्र सूचना कार्यालय (PIB भारत सरकार)',
    scope: 'Official New & Upcoming Announcements',
    scopeHi: 'नई और आगामी आधिकारिक घोषणाएँ',
    url: 'https://www.pib.gov.in/',
  },
  {
    id: 'bihar-dbt',
    name: 'DBT Agriculture Bihar',
    nameHi: 'डीबीटी कृषि विभाग, बिहार सरकार',
    scope: 'Bihar Subsidy, Diesel, Seed & Yantra',
    scopeHi: 'बिहार डीजल, बीज व कृषि यंत्र अनुदान',
    url: 'https://dbtagriculture.bihar.gov.in/',
  },
  {
    id: 'pmkisan',
    name: 'PM-KISAN Official Portal',
    nameHi: 'पीएम-किसान आधिकारिक पोर्टल',
    scope: 'Registration, e-KYC & Status',
    scopeHi: 'पंजीकरण, e-KYC एवं किस्त स्थिति',
    url: 'https://pmkisan.gov.in/',
  },
  {
    id: 'pmfby',
    name: 'PM Fasal Bima Yojana Portal',
    nameHi: 'प्रधानमंत्री फसल बीमा पोर्टल',
    scope: 'Crop Insurance Apply & Claim Status',
    scopeHi: 'फसल बीमा आवेदन एवं दावा स्थिति',
    url: 'https://pmfby.gov.in/',
  },
];

export const SCHEME_CROPS_FILTER = [
  { key: 'All Crops', labelHi: 'सभी फसलें', labelEn: 'All Crops' },
  { key: 'Paddy / Rice', labelHi: 'धान', labelEn: 'Paddy / Rice' },
  { key: 'Wheat', labelHi: 'गेहूँ', labelEn: 'Wheat' },
  { key: 'Maize', labelHi: 'मक्का', labelEn: 'Maize' },
  { key: 'Potato', labelHi: 'आलू', labelEn: 'Potato' },
  { key: 'Onion', labelHi: 'प्याज', labelEn: 'Onion' },
  { key: 'Pulses', labelHi: 'दलहन', labelEn: 'Pulses' },
  { key: 'Mustard', labelHi: 'तिलहन / सरसों', labelEn: 'Oilseeds / Mustard' },
];

export const GOVT_SCHEMES: GovtSchemeRecord[] = [
  {
    id: 'pm-kisan',
    name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    nameHi: 'पीएम-किसान सम्मान निधि योजना',
    governmentLevel: 'Central',
    stateName: 'All India',
    districts: ['All Districts'],
    crops: ['All Crops'],
    ministry: 'Ministry of Agriculture & Farmers Welfare (Govt. of India)',
    ministryHi: 'कृषि एवं किसान कल्याण मंत्रालय (भारत सरकार)',
    category: 'Income Support',
    schemeStatus: 'active',
    applicationStart: 'Year-round Online Registration (Launched 2019)',
    applicationStartHi: 'वर्ष भर चालू (2019 से सक्रिय पंजीकरण)',
    applicationDeadline: 'No fixed last date · Ongoing e-KYC & registration',
    applicationDeadlineHi: 'कोई अंतिम तिथि नहीं — पंजीकरण व e-KYC लगातार चालू',
    deadlineIso: '',
    benefitSummary:
      '₹6,000 per year direct benefit transfer (DBT) in 3 equal installments of ₹2,000 every 4 months directly to bank account.',
    benefitSummaryHi:
      'पात्र किसान परिवारों को हर साल ₹6,000 की आर्थिक सहायता (हर 4 महीने में ₹2,000 की 3 बराबर किस्त सीधे DBT बैंक खाते में)।',
    eligibility: [
      'Landholding farmer families with cultivable land recorded in Khatauni/Jamabandi.',
      'Aadhaar linked to bank account (NPCI DBT enabled) and completed e-KYC.',
    ],
    eligibilityHi: [
      'खेती योग्य भूमि वाले किसान परिवार जिनके नाम खतौनी / जमाबंदी में जमीन दर्ज है।',
      'बैंक खाता आधार (NPCI DBT) से लिंक और पोर्टल पर e-KYC पूरा होना जरूरी है।',
    ],
    notEligible: [
      'Institutional landholders, present/former constitutional post holders, Ministers, MPs, MLAs, and Mayors.',
      'Income-tax payers in the last assessment year and retired govt pensioners drawing ≥₹10,000/month (excluding Group D).',
      'Registered Doctors, Engineers, Lawyers, CAs, and Architects.',
    ],
    notEligibleHi: [
      'संस्थागत भूमि धारक, वर्तमान/पूर्व मंत्री, सांसद, विधायक, महापौर व संवैधानिक पद धारक।',
      'पिछले कर वर्ष में आयकर (Income Tax) भरने वाले व्यक्ति और ₹10,000+ मासिक पेंशन पाने वाले सेवानिवृत्त कर्मी (चतुर्थ श्रेणी छोड़कर)।',
      'पंजीकृत डॉक्टर, इंजीनियर, वकील, चार्टर्ड अकाउंटेंट (CA) और आर्किटेक्ट।',
    ],
    requiredDocuments: [
      'Aadhaar Card',
      'Land Ownership Record (Khatauni / LPC)',
      'NPCI DBT-linked Bank Passbook',
      'Active Mobile Number for e-KYC',
    ],
    requiredDocumentsHi: [
      'आधार कार्ड',
      'जमीन की खतौनी / जमाबंदी / LPC कागजात',
      'NPCI / आधार लिंक बैंक पासबुक',
      'e-KYC हेतु सक्रिय मोबाइल नंबर',
    ],
    howToApply: [
      'Visit pmkisan.gov.in ("New Farmer Registration") or nearest CSC / Agriculture Coordinator.',
      'Complete Aadhaar e-KYC OTP or biometric verification and upload land records.',
      'Verify NPCI DBT seeding status at your bank branch.',
    ],
    howToApplyHi: [
      'आधिकारिक पोर्टल pmkisan.gov.in पर "New Farmer Registration" या नजदीकी CSC केंद्र से आवेदन करें।',
      'आधार e-KYC (OTP या बायोमेट्रिक) पूरा करें और जमीन के कागजात अपलोड करें।',
      'सुनिश्चित करें कि आपका बैंक खाता NPCI / आधार सीडिंग से जुड़ा हो।',
    ],
    officialUrl: 'https://pmkisan.gov.in/',
    applyUrl: 'https://pmkisan.gov.in/',
    statusCheckUrl: 'https://pmkisan.gov.in/',
    sourceName: 'pmkisan.gov.in (Ministry of Agriculture)',
    lastUpdated: '2026-12-09',
  },
  {
    id: 'pmfby',
    name: 'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
    nameHi: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)',
    governmentLevel: 'Central',
    stateName: 'All India',
    districts: ['All Districts'],
    crops: ['Paddy / Rice', 'Wheat', 'Maize', 'Pulses', 'Mustard', 'Potato', 'Onion'],
    ministry: 'Department of Agriculture & Farmers Welfare',
    ministryHi: 'कृषि एवं किसान कल्याण विभाग (भारत सरकार)',
    category: 'Crop Insurance',
    schemeStatus: 'active',
    applicationStart: 'Kharif & Rabi Seasonal Window (As per State Notification)',
    applicationStartHi: 'खरीफ व रबी बुवाई सीजन के अनुसार अधिसूचित',
    applicationDeadline: 'Seasonal cut-off date published on pmfby.gov.in per state/crop',
    applicationDeadlineHi: 'मौसमी कट-ऑफ तिथि (रबी/खरीफ हेतु राज्यवार अंतिम तिथि pmfby.gov.in पर जांचें)',
    deadlineIso: '',
    benefitSummary:
      'Crop loss insurance against drought, flood, hailstorm, pests & post-harvest damage. Uniform low farmer premium: 2% Kharif, 1.5% Rabi, 5% Horticulture/Commercial.',
    benefitSummaryHi:
      'सूखा, बाढ़, ओलावृष्टि, कीट व कटाई उपरांत नुकसान पर फसल बीमा सुरक्षा। किसान को केवल मामूली प्रीमियम देना होता है: खरीफ 2%, रबी 1.5% और बागवानी 5%।',
    eligibility: [
      'Loanee and non-loanee farmers cultivating notified crops in notified areas.',
      'Sharecroppers and tenant farmers with valid tenancy declaration/records as per state norms.',
    ],
    eligibilityHi: [
      'अधिसूचित क्षेत्र में अधिसूचित फसल उगाने वाले सभी ऋणी (KCC) एवं गैर-ऋणी किसान।',
      'बटाईदार व किराएदार किसान भी राज्य के नियमों के अनुसार वैध दस्तावेज के साथ पात्र हैं।',
    ],
    notEligible: [
      'Crops or blocks not notified by the respective State Government for that season.',
      'Losses due to war, nuclear risks, malicious damage, or negligence/grazing by livestock.',
      'Applications submitted after the official seasonal cut-off deadline.',
    ],
    notEligibleHi: [
      'वे फसलें या प्रखंड जो संबंधित राज्य सरकार द्वारा उस सीजन के लिए अधिसूचित नहीं हैं।',
      'लापरवाही, मवेशियों के चरने या मानव निर्मित नुकसान पर बीमा दावा मान्य नहीं होगा।',
      'सीजन की आधिकारिक कट-ऑफ अंतिम तिथि निकलने के बाद आवेदन स्वीकार नहीं होते।',
    ],
    requiredDocuments: [
      'Aadhaar Card',
      'Land Record (Khatauni) or Sharecropper Affidavit',
      'Sowing Certificate (बुवाई प्रमाण पत्र)',
      'Bank Passbook',
    ],
    requiredDocumentsHi: [
      'आधार कार्ड',
      'खतौनी / जमाबंदी या बटाईदार प्रमाण पत्र',
      'फसल बुवाई प्रमाण पत्र (Sowing Certificate)',
      'बैंक खाता पासबुक',
    ],
    howToApply: [
      'Apply on pmfby.gov.in, nearest Bank branch, PACS, or CSC before cut-off date.',
      'Report localized flood/hailstorm loss within 72 hours via Krishi Rakshak Helpline 14447 or portal.',
    ],
    howToApplyHi: [
      'अंतिम तिथि से पहले pmfby.gov.in, बैंक शाखा, PACS या CSC केंद्र से बीमा करवाएं।',
      'ओलावृष्टि या जलभराव से नुकसान होने पर 72 घंटे के भीतर हेल्पलाइन 14447 या पोर्टल पर सूचना दें।',
    ],
    officialUrl: 'https://pmfby.gov.in/',
    applyUrl: 'https://pmfby.gov.in/',
    statusCheckUrl: 'https://pmfby.gov.in/',
    sourceName: 'pmfby.gov.in (Ministry of Agriculture)',
    lastUpdated: '2026-12-09',
  },
  {
    id: 'kcc-loan',
    name: 'Kisan Credit Card (KCC) & Modified Interest Subvention',
    nameHi: 'किसान क्रेडिट कार्ड (KCC) एवं ब्याज छूट योजना',
    governmentLevel: 'Central',
    stateName: 'All India',
    districts: ['All Districts'],
    crops: ['All Crops'],
    ministry: 'Ministry of Finance / NABARD / Dept. of Agriculture',
    ministryHi: 'वित्त मंत्रालय / नाबार्ड / कृषि मंत्रालय (भारत सरकार)',
    category: 'Credit & Loan',
    schemeStatus: 'active',
    applicationStart: 'Year-round Application via Banks & CSC',
    applicationStartHi: 'वर्ष भर बैंकों एवं CSC के माध्यम से आवेदन चालू',
    applicationDeadline: 'No deadline · Continuous facility',
    applicationDeadlineHi: 'कोई अंतिम तिथि नहीं — पूरे वर्ष आवेदन कर सकते हैं',
    deadlineIso: '',
    benefitSummary:
      'Crop credit up to ₹3 lakh at 7% interest; 3% prompt repayment incentive lowers effective rate to 4% p.a. Collateral-free limit up to ₹1.60 lakh (RBI norms).',
    benefitSummaryHi:
      'खेती व पशुपालन हेतु ₹3 लाख तक का सस्ता कर्ज 7% ब्याज पर; समय पर लौटाने पर 3% अतिरिक्त छूट (प्रभावी ब्याज मात्र 4% सालाना)। ₹1.60 लाख तक बिना गारंटी ऋण।',
    eligibility: [
      'Individual/joint owner cultivators, tenant farmers, oral lessees, and sharecroppers.',
      'Animal husbandry, dairy, and fisheries farmers are also eligible.',
    ],
    eligibilityHi: [
      'स्वयं जमीन के मालिक किसान, बटाईदार, पट्टेदार और संयुक्त खेती करने वाले किसान।',
      'डेयरी, पशुपालन और मत्स्य पालन करने वाले किसान भी KCC ले सकते हैं।',
    ],
    notEligible: [
      'Willful bank loan defaulters or active NPA agricultural borrowers.',
      'Applicants without verifiable cultivation, tenancy, or allied farming activity.',
    ],
    notEligibleHi: [
      'बैंक ऋण के जानबूझकर डिफॉल्टर या NPA खातेदार किसान।',
      'बिना किसी खेती, पशुपालन या पट्टेदारी प्रमाण के आवेदन करने वाले व्यक्ति।',
    ],
    requiredDocuments: [
      'Aadhaar Card & PAN Card',
      'Land Record (LPC / Khatauni) or Tenancy Proof',
      'Passport-size Photos & Bank Account Details',
    ],
    requiredDocumentsHi: [
      'आधार कार्ड और पैन कार्ड',
      'जमीन रसीद / LPC / खतौनी या पट्टा प्रमाण',
      'पासपोर्ट साइज फोटो और बैंक खाता विवरण',
    ],
    howToApply: [
      'Visit your nearest Cooperative, Gramin, or Public Sector Bank branch or CSC with KYC and LPC.',
      'PM-KISAN beneficiaries can submit the simplified 1-page KCC saturation form.',
    ],
    howToApplyHi: [
      'नजदीकी ग्रामीण, सहकारी या सरकारी बैंक शाखा या CSC केंद्र में KYC और जमीन LPC के साथ फॉर्म जमा करें।',
      'पीएम-किसान लाभार्थी 1-पेज के सरल KCC फॉर्म से भी आवेदन कर सकते हैं।',
    ],
    officialUrl: 'https://agriwelfare.gov.in/',
    applyUrl: 'https://www.myscheme.gov.in/schemes/kcc',
    statusCheckUrl: 'https://pmkisan.gov.in/',
    sourceName: 'agriwelfare.gov.in / myscheme.gov.in',
    lastUpdated: '2026-12-09',
  },
  {
    id: 'soil-health-card',
    name: 'Soil Health Card (SHC) Scheme',
    nameHi: 'मृदा स्वास्थ्य कार्ड (मिट्टी जाँच) योजना',
    governmentLevel: 'Central',
    stateName: 'All India',
    districts: ['All Districts'],
    crops: ['All Crops'],
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    ministryHi: 'कृषि एवं किसान कल्याण मंत्रालय (भारत सरकार)',
    category: 'Subsidy & Soil',
    schemeStatus: 'active',
    applicationStart: 'Year-round via District Soil Labs & KVKs',
    applicationStartHi: 'जिला मिट्टी जाँच प्रयोगशाला व KVK पर वर्ष भर उपलब्ध',
    applicationDeadline: 'Continuous Soil Sampling Program',
    applicationDeadlineHi: 'निरंतर सरकारी सेवा — कोई अंतिम तिथि नहीं',
    deadlineIso: '',
    benefitSummary:
      'Free testing of 12 soil parameters (N, P, K, pH, EC, Organic Carbon, Zinc, Boron, Iron, etc.) and scientific crop-wise fertilizer dosage card.',
    benefitSummaryHi:
      'खेत की मिट्टी के 12 तत्वों (नाइट्रोजन, फास्फोरस, पोटाश, pH, जैविक कार्बन, जिंक, बोरॉन आदि) की निःशुल्क जाँच और फसल के अनुसार सही खाद की सलाह।',
    eligibility: [
      'All farmers across every state/district can submit field soil samples free of cost.',
    ],
    eligibilityHi: [
      'भारत के सभी राज्यों और जिलों के किसान अपने खेत की मिट्टी की निःशुल्क जाँच करवा सकते हैं।',
    ],
    notEligible: [
      'Non-agricultural industrial/commercial soil testing requests.',
    ],
    notEligibleHi: [
      'गैर-कृषि (औद्योगिक या निर्माण कार्य) मिट्टी परीक्षण इस योजना में शामिल नहीं हैं।',
    ],
    requiredDocuments: [
      'Aadhaar Card & Mobile Number',
      'Plot / Khata details & 500g Composite Soil Sample',
    ],
    requiredDocumentsHi: [
      'आधार कार्ड और मोबाइल नंबर',
      'खेत का विवरण (खाता/खेसरा) और 500 ग्राम मिट्टी का नमूना',
    ],
    howToApply: [
      'Contact nearest Krishi Vigyan Kendra (KVK) or Block Agriculture Officer to submit soil sample.',
      'Download digital Soil Health Card anytime from soilhealth.dac.gov.in.',
    ],
    howToApplyHi: [
      'नजदीकी कृषि विज्ञान केंद्र (KVK) या प्रखंड कृषि कार्यालय में मिट्टी का नमूना जमा करें।',
      'जाँच के बाद soilhealth.dac.gov.in पोर्टल से अपना कार्ड ऑनलाइन डाउनलोड करें।',
    ],
    officialUrl: 'https://soilhealth.dac.gov.in/',
    applyUrl: 'https://soilhealth.dac.gov.in/',
    statusCheckUrl: 'https://soilhealth.dac.gov.in/',
    sourceName: 'soilhealth.dac.gov.in',
    lastUpdated: '2026-12-09',
  },
  {
    id: 'pm-kusum',
    name: 'PM-KUSUM (Solar Pump & Feeder Solarization Scheme)',
    nameHi: 'पीएम-कुसुम सोलर सिंचाई पंप योजना',
    governmentLevel: 'Central',
    stateName: 'All India',
    districts: ['All Districts'],
    crops: ['All Crops'],
    ministry: 'Ministry of New & Renewable Energy (MNRE)',
    ministryHi: 'नवीन और नवीकरणीय ऊर्जा मंत्रालय (भारत सरकार)',
    category: 'Subsidy & Soil',
    schemeStatus: 'active',
    applicationStart: 'As per State Implementing Agency (BREDA / State Portal)',
    applicationStartHi: 'राज्य ऊर्जा / कृषि पोर्टल के चरणबद्ध आवेदन अनुसार',
    applicationDeadline: 'Check State Renewable Agency portal (e.g., BREDA Bihar) for active batch',
    applicationDeadlineHi: 'सक्रिय बैच की अंतिम तिथि राज्य एजेंसी पोर्टल (pmkusum.mnre.gov.in) पर देखें',
    deadlineIso: '',
    benefitSummary:
      'Up to 60% combined Central (30%) + State (30%) subsidy for standalone solar water pumps (2 HP to 7.5 HP) and 30% bank loan support.',
    benefitSummaryHi:
      '2 HP से 7.5 HP सोलर सिंचाई पंप लगाने पर केंद्र (30%) व राज्य सरकार (30%) से कुल 60% तक सब्सिडी और 30% बैंक ऋण सहायता।',
    eligibility: [
      'Individual farmers, FPOs, cooperatives, and Water User Associations with valid land and water source.',
    ],
    eligibilityHi: [
      'वैध कृषि भूमि और बोरिंग/जल स्रोत रखने वाले किसान, FPO और सहकारी समितियाँ।',
    ],
    notEligible: [
      'Applicants without cultivable land ownership or valid state portal registration.',
      'Unapproved third-party solar pump vendors (must select MNRE/State empaneled vendors).',
    ],
    notEligibleHi: [
      'बिना वैध कृषि भूमि या राज्य पोर्टल पंजीकरण वाले आवेदक।',
      'गैर-सूचीबद्ध विक्रेता से खरीदे गए पंप पर अनुदान नहीं मिलेगा।',
    ],
    requiredDocuments: [
      'Aadhaar Card',
      'Land Record (Khatauni / LPC)',
      'Bank Account & Registered Mobile Number',
    ],
    requiredDocumentsHi: [
      'आधार कार्ड',
      'भूमि स्वामित्व प्रमाण (खतौनी / LPC)',
      'बैंक खाता और मोबाइल नंबर',
    ],
    howToApply: [
      'Verify official state portal link ONLY via pmkusum.mnre.gov.in (beware of fake websites).',
      'Submit beneficiary share and select empaneled vendor upon state approval.',
    ],
    howToApplyHi: [
      'नकली वेबसाइटों से बचें और केवल pmkusum.mnre.gov.in पर दिए आधिकारिक राज्य पोर्टल से ही आवेदन करें।',
      'स्वीकृति मिलने के बाद किसान अंश जमा कर सूचीबद्ध विक्रेता का चयन करें।',
    ],
    officialUrl: 'https://pmkusum.mnre.gov.in/',
    applyUrl: 'https://pmkusum.mnre.gov.in/',
    statusCheckUrl: 'https://pmkusum.mnre.gov.in/',
    sourceName: 'pmkusum.mnre.gov.in (MNRE)',
    lastUpdated: '2026-12-09',
  },
  {
    id: 'agri-infra-fund',
    name: 'Agriculture Infrastructure Fund (AIF)',
    nameHi: 'कृषि अवसंरचना कोष (AIF) ऋण ब्याज छूट योजना',
    governmentLevel: 'Central',
    stateName: 'All India',
    districts: ['All Districts'],
    crops: ['All Crops'],
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    ministryHi: 'कृषि एवं किसान कल्याण मंत्रालय (भारत सरकार)',
    category: 'Credit & Loan',
    schemeStatus: 'active',
    applicationStart: 'Operational Scheme Window (2020–2032/33)',
    applicationStartHi: 'आवेदन चालू (ऑनलाइन पोर्टल agriinfra.dac.gov.in)',
    applicationDeadline: 'Continuous project sanction under scheme tenure',
    applicationDeadlineHi: 'योजना अवधि के दौरान लगातार आवेदन स्वीकार',
    deadlineIso: '',
    benefitSummary:
      '3% interest subvention per annum up to ₹2 crore loan for 7 years + CGTMSE credit guarantee fee coverage for warehouses, cold storage, sorting/grading units & custom hiring centers.',
    benefitSummaryHi:
      'गोदाम, कोल्ड स्टोरेज, ग्रेडिंग/पैकेजिंग यूनिट व कस्टम हायरिंग सेंटर लगाने हेतु ₹2 करोड़ तक के बैंक लोन पर 7 साल तक 3% वार्षिक ब्याज छूट एवं क्रेडिट गारंटी।',
    eligibility: [
      'Farmers, FPOs, PACS, Agri-entrepreneurs, and Start-ups setting up post-harvest infrastructure.',
    ],
    eligibilityHi: [
      'किसान, FPO, PACS, कृषि उद्यमी और स्टार्ट-अप जो कटाई के बाद भंडारण या प्रोसेसिंग इकाई लगा रहे हैं।',
    ],
    notEligible: [
      'Loans for routine crop cultivation/fertilizer purchase (covered under KCC, not AIF).',
      'Projects without viable DPR or commercial land clearance.',
    ],
    notEligibleHi: [
      'केवल फसल उगाने या खाद-बीज खरीदने के लिए लोन (यह KCC में आता है, AIF में नहीं)।',
      'बिना प्रोजेक्ट रिपोर्ट (DPR) या स्वीकृत स्थान के आवेदन।',
    ],
    requiredDocuments: [
      'Detailed Project Report (DPR)',
      'Aadhaar, PAN, Land Ownership/Lease Agreement',
      'Bank Loan Sanction / Application',
    ],
    requiredDocumentsHi: [
      'विस्तृत प्रोजेक्ट रिपोर्ट (DPR)',
      'आधार, पैन और जमीन का स्वामित्व / लीज दस्तावेज',
      'बैंक खाता और ऋण आवेदन विवरण',
    ],
    howToApply: [
      'Register project at agriinfra.dac.gov.in and upload DPR.',
      'After Ministry verification, lending bank processes loan with 3% interest subsidy.',
    ],
    howToApplyHi: [
      'agriinfra.dac.gov.in पोर्टल पर प्रोजेक्ट पंजीकरण और DPR अपलोड करें।',
      'मंत्रालय से सत्यापन के बाद चयनित बैंक 3% ब्याज छूट के साथ लोन स्वीकृत करता है।',
    ],
    officialUrl: 'https://agriinfra.dac.gov.in/',
    applyUrl: 'https://agriinfra.dac.gov.in/',
    statusCheckUrl: 'https://agriinfra.dac.gov.in/',
    sourceName: 'agriinfra.dac.gov.in',
    lastUpdated: '2026-12-09',
  },
  {
    id: 'bihar-diesel-anudan',
    name: 'Bihar Krishi Diesel Anudan Yojana (DBT Bihar)',
    nameHi: 'बिहार कृषि डीजल अनुदान योजना (DBT बिहार)',
    governmentLevel: 'State',
    stateName: 'Bihar',
    districts: ['All Districts'],
    crops: ['Paddy / Rice', 'Wheat', 'Maize', 'Pulses', 'Potato', 'Onion'],
    ministry: 'Agriculture Department, Government of Bihar',
    ministryHi: 'कृषि विभाग, बिहार सरकार (DBT Bihar)',
    category: 'Subsidy & Soil',
    schemeStatus: 'active',
    applicationStart: 'As per Seasonal Bihar Agriculture Dept Notification',
    applicationStartHi: 'खरीफ/रबी सूखा या सिंचाई अधिसूचना जारी होने पर पोर्टल खुलता है',
    applicationDeadline: 'Seasonal receipt date limit notified on dbtagriculture.bihar.gov.in',
    applicationDeadlineHi: 'अंतिम तिथि प्रत्येक सीजन में dbtagriculture.bihar.gov.in पर घोषित होती है',
    deadlineIso: '',
    benefitSummary:
      '₹75 per litre diesel subsidy (₹750 per acre per irrigation) for pump-set irrigation of Paddy, Wheat, Maize, Pulses, Oilseeds & Vegetables (subject to seasonal caps per acre).',
    benefitSummaryHi:
      'डीजल पंपसेट से सिंचाई हेतु ₹75 प्रति लीटर (प्रति एकड़ ₹750 प्रति सिंचाई) अनुदान सीधे DBT बैंक खाते में। धान, गेहूँ, मक्का, दलहन, तिलहन व सब्जी फसलों पर मान्य।',
    eligibility: [
      'Farmers permanently residing and cultivating land in any of Bihar’s 38 districts.',
      'Must hold valid Bihar Farmer Registration ID (DBT Registration) and computerized fuel pump receipt with registration digits printed.',
      'Both landowner (Raiyat) and sharecropper (Gair-Raiyat) farmers are eligible.',
    ],
    eligibilityHi: [
      'बिहार के सभी 38 जिलों के निवासी किसान जिनके पास बिहार DBT किसान पंजीकरण संख्या है।',
      'रैयत (स्वयं भूमि मालिक) और गैर-रय्यत (बटाईदार) दोनों किसान पात्र हैं।',
      'अधिकृत पेट्रोल पंप की कंप्यूटरीकृत डिजिटल डीजल रसीद (किसान पंजीकरण के अंतिम 10 अंक दर्ज) अनिवार्य।',
    ],
    notEligible: [
      'Farmers residing outside Bihar or not registered on dbtagriculture.bihar.gov.in.',
      'Handwritten / non-digital fuel receipts or receipts lacking farmer registration ID.',
      'Government employees or taxpayers excluded under department rules.',
    ],
    notEligibleHi: [
      'बिहार राज्य से बाहर के किसान या बिना DBT किसान पंजीकरण वाले व्यक्ति।',
      'हाथ से लिखी कच्ची डीजल रसीद या बिना पंजीकरण नंबर वाली रसीद स्वीकार नहीं होगी।',
      'निर्धारित एकड़ सीमा से अधिक दावा या गलत घोषणा करने पर आवेदन रद्द होगा।',
    ],
    requiredDocuments: [
      'Bihar Farmer Registration Number (13-digit DBT ID)',
      'Computerized Diesel Purchase Receipt (signed/thumb-printed)',
      'Land Receipt (Lagan Rasid) / LPC or Sharecropper Self-Declaration',
      'Aadhaar-seeded Bank Account',
    ],
    requiredDocumentsHi: [
      'बिहार किसान पंजीकरण संख्या (DBT ID)',
      'हस्ताक्षरित डिजिटल डीजल रसीद (किसान रजिस्ट्रेशन नंबर सहित)',
      'जमीन की रसीद / LPC या गैर-रैयत के लिए वार्ड/समन्वयक सत्यापित स्व-घोषणा पत्र',
      'आधार लिंक बैंक खाता',
    ],
    howToApply: [
      'Register/login at dbtagriculture.bihar.gov.in when seasonal notification opens.',
      'Click "ऑनलाइन आवेदन करें" -> "डीजल अनुदान", upload digital fuel receipt & land/self-declaration.',
      'Track verification status from Agriculture Coordinator to DBT disbursement on the portal.',
    ],
    howToApplyHi: [
      'dbtagriculture.bihar.gov.in पर जाकर "डीजल अनुदान" आवेदन लिंक चुनें।',
      'अपनी किसान पंजीकरण संख्या डालकर डिजिटल डीजल रसीद और भूमि/स्व-घोषणा अपलोड करें।',
      'कृषि समन्वयक सत्यापन के बाद DBT राशि सीधे खाते में आती है — स्थिति पोर्टल पर जांचें।',
    ],
    officialUrl: 'https://dbtagriculture.bihar.gov.in/',
    applyUrl: 'https://dbtagriculture.bihar.gov.in/',
    statusCheckUrl: 'https://dbtagriculture.bihar.gov.in/',
    sourceName: 'dbtagriculture.bihar.gov.in (Govt. of Bihar)',
    lastUpdated: '2026-12-09',
  },
  {
    id: 'bihar-krishi-yantrikaran',
    name: 'Bihar Krishi Yantrikaran Subsidy Scheme (OFMAS)',
    nameHi: 'बिहार कृषि यांत्रिकरण (कृषि यंत्र अनुदान) योजना',
    governmentLevel: 'State',
    stateName: 'Bihar',
    districts: ['All Districts'],
    crops: ['All Crops'],
    ministry: 'Agriculture Department, Government of Bihar',
    ministryHi: 'कृषि विभाग, बिहार सरकार (OFMAS)',
    category: 'Mechanization',
    schemeStatus: 'active',
    applicationStart: 'Annual Target Window on farmech.bih.nic.in',
    applicationStartHi: 'वार्षिक लक्ष्य के अनुसार farmech.bih.nic.in पर आवेदन खुलता है',
    applicationDeadline: 'District lottery / permit deadline announced on farmech.bih.nic.in',
    applicationDeadlineHi: 'प्रत्येक वित्तीय वर्ष के लॉटरी / परमिट कट-ऑफ अनुसार (पोर्टल पर जांचें)',
    deadlineIso: '',
    benefitSummary:
      '40% to 80% subsidy on 75+ agricultural machines (Rotavator, Thresher, Seed Drill, Straw Reaper, Power Weeder, Sprayers, Pump-sets), with higher subsidy for SC/ST/EBC farmers.',
    benefitSummaryHi:
      'रोटावेटर, थ्रेशर, सीड ड्रिल, स्ट्रॉ रीपर, पावर वीडर, स्प्रेयर व पंपसेट सहित 75+ कृषि यंत्रों पर श्रेणी अनुसार 40% से 80% तक सरकारी सब्सिडी।',
    eligibility: [
      'Registered farmers of Bihar (DBT Farmer ID mandatory).',
      'Must obtain online permit (स्वीकृति पत्र) before purchasing equipment from registered dealer.',
    ],
    eligibilityHi: [
      'बिहार के सभी 38 जिलों के DBT पंजीकृत किसान (SC/ST व EBC वर्ग को विशेष उच्च अनुदान)।',
      'यंत्र खरीदने से पहले ऑनलाइन लॉटरी/स्वीकृति पत्र (Permit) प्राप्त होना अनिवार्य है।',
    ],
    notEligible: [
      'Machines purchased without prior online permit approval or from unverified dealers.',
      'Re-applying for the same machine category within restricted cooling period.',
    ],
    notEligibleHi: [
      'बिना पूर्व ऑनलाइन परमिट या गैर-पंजीकृत डीलर से यंत्र खरीदने पर अनुदान नहीं मिलेगा।',
      'नियत वर्ष अवधि से पहले उसी यंत्र पर दोबारा सब्सिडी लेने वाले आवेदक अपात्र हैं।',
    ],
    requiredDocuments: [
      'Bihar DBT Farmer Registration ID',
      'Land Possession Certificate (LPC) / Current Malguzari Receipt',
      'Aadhaar Card, Caste Certificate (if SC/ST/EBC), Bank Passbook',
    ],
    requiredDocumentsHi: [
      'बिहार DBT किसान पंजीकरण संख्या',
      'अद्यतन लगान रसीद / LPC (ट्रैक्टर चालित यंत्र हेतु अतिरिक्त दस्तावेज)',
      'आधार कार्ड, जाति प्रमाण पत्र (आरक्षित वर्ग हेतु) और बैंक खाता',
    ],
    howToApply: [
      'Apply online at farmech.bih.nic.in (or via dbtagriculture.bihar.gov.in) selecting your district & machine.',
      'After permit generation via online lottery, purchase machine from empaneled vendor after paying farmer share.',
    ],
    howToApplyHi: [
      'dbtagriculture.bihar.gov.in या farmech.bih.nic.in पर किसान पंजीकरण से यंत्र का चयन कर आवेदन करें।',
      'लॉटरी में परमिट निकलने पर सूचीबद्ध विक्रेता से यंत्र खरीदें और अनुदान राशि खाते में/बिल कटौती से पाएं।',
    ],
    officialUrl: 'https://farmech.bih.nic.in/',
    applyUrl: 'https://farmech.bih.nic.in/',
    statusCheckUrl: 'https://farmech.bih.nic.in/',
    sourceName: 'farmech.bih.nic.in / dbtagriculture.bihar.gov.in',
    lastUpdated: '2026-12-09',
  },
  {
    id: 'bihar-beej-anudan',
    name: 'Bihar Rajya Beej Anudan & Home Delivery (BRBN)',
    nameHi: 'बिहार राज्य बीज अनुदान एवं होम डिलीवरी योजना (BRBN)',
    governmentLevel: 'State',
    stateName: 'Bihar',
    districts: ['All Districts'],
    crops: ['Paddy / Rice', 'Wheat', 'Maize', 'Pulses', 'Mustard'],
    ministry: 'Bihar Rajya Beej Nigam (BRBN) & Dept. of Agriculture',
    ministryHi: 'बिहार राज्य बीज निगम (BRBN) एवं कृषि विभाग',
    category: 'Seeds & Inputs',
    schemeStatus: 'active',
    applicationStart: 'Pre-Kharif & Pre-Rabi Seasonal Booking Window',
    applicationStartHi: 'खरीफ व रबी बुवाई से पहले ऑनलाइन बीज बुकिंग शुरू होती है',
    applicationDeadline: 'Until seasonal seed quota / cut-off date on brbn.bihar.gov.in',
    applicationDeadlineHi: 'सीजनल बीज स्टॉक व अंतिम तिथि तक (brbn.bihar.gov.in पर सक्रिय तिथि देखें)',
    deadlineIso: '',
    benefitSummary:
      '50% to 80% subsidy on certified Paddy, Wheat, Maize, Pulses (Masoor/Gram) & Mustard seeds, plus optional ₹2–₹5/kg doorstep home delivery across Bihar.',
    benefitSummaryHi:
      'धान, गेहूँ, मक्का, दलहन व सरसों के प्रमाणित उन्नत बीजों पर 50% से 80% तक सरकारी सब्सिडी और न्यूनतम शुल्क पर घर तक बीज डिलीवरी सुविधा।',
    eligibility: [
      'Farmers registered on Bihar Agriculture DBT portal.',
      'Subject to maximum per-farmer seasonal seed quota fixed by the department.',
    ],
    eligibilityHi: [
      'बिहार कृषि DBT पोर्टल पर पंजीकृत सभी 38 जिलों के किसान।',
      'प्रति किसान निर्धारित अधिकतम बीज कोटा सीमा के भीतर आवेदन कर सकते हैं।',
    ],
    notEligible: [
      'Farmers without valid Bihar DBT Farmer Registration ID.',
      'Applicants attempting to claim beyond seasonal per-farmer quota.',
    ],
    notEligibleHi: [
      'बिना बिहार DBT किसान पंजीकरण संख्या वाले व्यक्ति।',
      'निर्धारित प्रति किसान अधिकतम बीज सीमा से अधिक बुकिंग अमान्य होगी।',
    ],
    requiredDocuments: [
      'Bihar DBT Farmer Registration ID',
      'Registered Mobile Number for OTP Slip',
      'Aadhaar Card',
    ],
    requiredDocumentsHi: [
      'बिहार DBT किसान पंजीकरण संख्या',
      'OTP प्राप्त करने के लिए पंजीकृत मोबाइल नंबर',
      'आधार कार्ड',
    ],
    howToApply: [
      'Login on dbtagriculture.bihar.gov.in -> "बीज अनुदान आवेदन" or brbn.bihar.gov.in.',
      'Select crop & seed quantity; receive OTP voucher on SMS to collect seeds from block dealer or opt for home delivery.',
    ],
    howToApplyHi: [
      'dbtagriculture.bihar.gov.in पर "बीज अनुदान आवेदन" या brbn.bihar.gov.in पर लॉगिन करें।',
      'फसल व बीज मात्रा चुनें; SMS पर प्राप्त OTP के माध्यम से प्रखंड डीलर या होम डिलीवरी से बीज लें।',
    ],
    officialUrl: 'https://brbn.bihar.gov.in/',
    applyUrl: 'https://dbtagriculture.bihar.gov.in/',
    statusCheckUrl: 'https://brbn.bihar.gov.in/',
    sourceName: 'brbn.bihar.gov.in / dbtagriculture.bihar.gov.in',
    lastUpdated: '2026-12-09',
  },
  {
    id: 'bihar-rajya-fasal-sahayata',
    name: 'Bihar Rajya Fasal Sahayata Yojana (BRFSY)',
    nameHi: 'बिहार राज्य फसल सहायता योजना (निःशुल्क फसल सहायता)',
    governmentLevel: 'State',
    stateName: 'Bihar',
    districts: ['All Districts'],
    crops: ['Paddy / Rice', 'Wheat', 'Maize', 'Potato', 'Mustard', 'Pulses'],
    ministry: 'Cooperative Department, Government of Bihar',
    ministryHi: 'सहकारिता विभाग, बिहार सरकार',
    category: 'Crop Insurance',
    schemeStatus: 'active',
    applicationStart: 'Kharif & Rabi Registration Window Each Season',
    applicationStartHi: 'हर खरीफ व रबी सीजन में निःशुल्क ऑनलाइन पंजीकरण चालू होता है',
    applicationDeadline: 'Seasonal deadline notified on pacsonline.bih.nic.in/fsy/',
    applicationDeadlineHi: 'सीजन अनुसार अंतिम तिथि pacsonline.bih.nic.in/fsy/ पर घोषित होती है',
    deadlineIso: '',
    benefitSummary:
      'Zero-premium crop protection by Govt of Bihar: ₹7,500/hectare assistance for up to 20% yield loss and ₹10,000/hectare for >20% yield loss (max 2 hectares).',
    benefitSummaryHi:
      'बिना कोई प्रीमियम दिए निःशुल्क फसल सहायता: 20% तक उपज नुकसान पर ₹7,500/हेक्टेयर और 20% से अधिक नुकसान पर ₹10,000/हेक्टेयर (अधिकतम 2 हेक्टेयर तक) सीधा DBT भुगतान।',
    eligibility: [
      'Raiyat (landowner), Gair-Raiyat (sharecropper), and mixed farmers cultivating notified crops in Bihar.',
      'Valid Bihar DBT Farmer Registration ID is mandatory.',
    ],
    eligibilityHi: [
      'बिहार में अधिसूचित फसल उगाने वाले रैयत (भू-स्वामी), गैर-रैयत (बटाईदार) और आंशिक दोनों किसान।',
      'बिहार DBT किसान पंजीकरण संख्या होना अनिवार्य है।',
    ],
    notEligible: [
      'Farmers cultivating outside Bihar or failing to register crop area before seasonal cut-off.',
      'False land/crop area declarations or non-notified crops.',
    ],
    notEligibleHi: [
      'बिहार राज्य से बाहर खेती करने वाले या कट-ऑफ तिथि के बाद आवेदन करने वाले किसान।',
      'गलत रकबा/फसल विवरण दर्ज करने पर आवेदन निरस्त कर दिया जाता है।',
    ],
    requiredDocuments: [
      'Bihar DBT Farmer Registration ID',
      'Land Possession Certificate (LPC) / Current Laggan Receipt (for Raiyat)',
      'Self-Declaration Certificate countersigned by Ward Member / Kisan Salahkar (for Gair-Raiyat)',
      'Aadhaar-linked Bank Account',
    ],
    requiredDocumentsHi: [
      'बिहार DBT किसान पंजीकरण संख्या',
      'रैयत किसान हेतु अद्यतन लगान रसीद / LPC',
      'गैर-रैयत (बटाईदार) हेतु वार्ड सदस्य / किसान सलाहकार द्वारा हस्ताक्षरित स्व-घोषणा पत्र',
      'आधार लिंक बैंक पासबुक',
    ],
    howToApply: [
      'Visit pacsonline.bih.nic.in/fsy/ or dbtagriculture.bihar.gov.in -> "सहकारिता विभाग" link.',
      'Enter farmer registration ID, declare sown crop & area, upload required document, and submit.',
    ],
    howToApplyHi: [
      'pacsonline.bih.nic.in/fsy/ या सहकारिता विभाग के पोर्टल पर जाएं।',
      'किसान पंजीकरण संख्या दर्ज कर बोई गई फसल व रकबा भरें और दस्तावेज अपलोड कर सबमिट करें।',
    ],
    officialUrl: 'https://pacsonline.bih.nic.in/fsy/',
    applyUrl: 'https://pacsonline.bih.nic.in/fsy/',
    statusCheckUrl: 'https://pacsonline.bih.nic.in/fsy/',
    sourceName: 'pacsonline.bih.nic.in/fsy/ (Cooperative Dept, Bihar)',
    lastUpdated: '2026-12-09',
  },
];

