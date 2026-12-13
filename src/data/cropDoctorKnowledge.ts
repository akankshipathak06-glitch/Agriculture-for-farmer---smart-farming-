export type LandAreaUnit = 'acre' | 'hectare' | 'bigha' | 'katha' | 'decimal' | 'sqm';

export interface StateLandStandard {
  state: string;
  labelHi: string;
  bighaSqM: number;
  kathaPerBigha: number;
  noteHi: string;
  noteEn: string;
}

export const STATE_LAND_STANDARDS: Record<string, StateLandStandard> = {
  Bihar: {
    state: 'Bihar',
    labelHi: 'बिहार मानक (1 पक्का बीघा = 20 कट्ठा ≈ 0.625 एकड़)',
    bighaSqM: 2529.285,
    kathaPerBigha: 20,
    noteHi: 'बिहार के कई जिलों (जैसे पटना/गया/मगध) में 1 कट्ठा ≈ 1,361 वर्ग फुट (126.46 वर्ग मीटर) माना जाता है। उत्तर बिहार के कुछ क्षेत्रों में स्थानीय लग्गी के अनुसार अंतर हो सकता है।',
    noteEn: 'Standard Bihar Pakka Bigha = 2,529.29 sq.m (20 Katha; 1 Katha ≈ 126.46 sq.m). Local Laggi sizes vary by district.',
  },
  'Uttar Pradesh': {
    state: 'Uttar Pradesh',
    labelHi: 'उत्तर प्रदेश मानक (1 पक्का बीघा = 20 बिस्वा ≈ 0.625 एकड़)',
    bighaSqM: 2529.285,
    kathaPerBigha: 20,
    noteHi: 'यूपी में 1 पक्का बीघा = 2,529.29 वर्ग मीटर (0.625 एकड़) होता है। पश्चिमी यूपी के कुछ भागों में कच्चा बीघा इससे छोटा होता है।',
    noteEn: 'UP Pakka Bigha = 2,529.29 sq.m (0.625 Acre). Kacha Bigha in Western UP is ~843 sq.m.',
  },
  'West Bengal': {
    state: 'West Bengal',
    labelHi: 'पश्चिम बंगाल मानक (1 बीघा = 20 कट्ठा ≈ 0.3306 एकड़)',
    bighaSqM: 1337.804,
    kathaPerBigha: 20,
    noteHi: 'पश्चिम बंगाल में 1 बीघा = 1,337.8 वर्ग मीटर (14,400 वर्ग फुट) और 1 कट्ठा = 66.89 वर्ग मीटर होता है।',
    noteEn: 'West Bengal Bigha = 1,337.80 sq.m (20 Katha; 1 Katha ≈ 66.89 sq.m).',
  },
  Rajasthan: {
    state: 'Rajasthan',
    labelHi: 'राजस्थान मानक (1 पक्का बीघा ≈ 0.625 एकड़)',
    bighaSqM: 2529.285,
    kathaPerBigha: 20,
    noteHi: 'राजस्थान में पक्का बीघा = 2,529.29 वर्ग मीटर (कुछ जिलों में कच्चा बीघा ≈ 1,618.7 वर्ग मीटर)।',
    noteEn: 'Rajasthan Pakka Bigha = 2,529.29 sq.m (some districts use Kacha Bigha ≈ 1,618.7 sq.m).',
  },
  Punjab: {
    state: 'Punjab',
    labelHi: 'पंजाब / हरियाणा मानक (1 बीघा ≈ 0.25 एकड़ / 1008 वर्ग मीटर)',
    bighaSqM: 1008.33,
    kathaPerBigha: 20,
    noteHi: 'पंजाब और हरियाणा में सामान्यतः 4 बीघा ≈ 1 एकड़ (1 बीघा ≈ 1,008 वर्ग मीटर) प्रचलित है।',
    noteEn: 'Punjab/Haryana standard ~4 Bigha per Acre (1 Bigha ≈ 1,008.33 sq.m).',
  },
  Haryana: {
    state: 'Haryana',
    labelHi: 'हरियाणा मानक (1 बीघा ≈ 0.25 एकड़ / 1008 वर्ग मीटर)',
    bighaSqM: 1008.33,
    kathaPerBigha: 20,
    noteHi: 'हरियाणा में सामान्यतः 1 एकड़ ≈ 4 बीघा (1 बीघा ≈ 1,008 वर्ग मीटर)।',
    noteEn: 'Haryana standard ~4 Bigha per Acre (1 Bigha ≈ 1,008.33 sq.m).',
  },
  'Madhya Pradesh': {
    state: 'Madhya Pradesh',
    labelHi: 'मध्य प्रदेश मानक (1 बीघा ≈ 0.275 एकड़ / 1114.8 वर्ग मीटर)',
    bighaSqM: 1114.84,
    kathaPerBigha: 20,
    noteHi: 'एमपी में 1 बीघा ≈ 12,000 वर्ग फुट (1,114.84 वर्ग मीटर) सामान्य मानक है।',
    noteEn: 'Madhya Pradesh Bigha ≈ 12,000 sq.ft (1,114.84 sq.m).',
  },
  Gujarat: {
    state: 'Gujarat',
    labelHi: 'गुजरात मानक (1 बीघा ≈ 0.40 एकड़ / 1618.7 वर्ग मीटर)',
    bighaSqM: 1618.74,
    kathaPerBigha: 20,
    noteHi: 'गुजरात में 1 बीघा ≈ 16 गुंठा = 1,618.74 वर्ग मीटर (सौराष्ट्र क्षेत्र में भिन्न हो सकता है)।',
    noteEn: 'Gujarat Bigha ≈ 1,618.74 sq.m (0.40 Acre).',
  },
  Maharashtra: {
    state: 'Maharashtra',
    labelHi: 'महाराष्ट्र मानक (एकड़ / हेक्टेयर / गुंठा मानक)',
    bighaSqM: 2529.285,
    kathaPerBigha: 20,
    noteHi: 'महाराष्ट्र में मुख्यतः एकड़, हेक्टेयर और गुंठा (1 गुंठा ≈ 101.17 वर्ग मीटर) उपयोग होता है।',
    noteEn: 'Maharashtra primarily uses Acre, Hectare & Guntha; standard Bigha ≈ 2,529 sq.m.',
  },
};

export const DEFAULT_LAND_STANDARD: StateLandStandard = STATE_LAND_STANDARDS.Bihar;

export function convertToHectaresAndAcres(
  value: number,
  unit: LandAreaUnit,
  stateName: string
): { hectares: number; acres: number; sqm: number; standardUsed: StateLandStandard } {
  const std = STATE_LAND_STANDARDS[stateName] || DEFAULT_LAND_STANDARD;
  const safeVal = Number.isFinite(value) && value > 0 ? value : 0;

  let sqm = 0;
  if (unit === 'sqm') {
    sqm = safeVal;
  } else if (unit === 'hectare') {
    sqm = safeVal * 10000;
  } else if (unit === 'acre') {
    sqm = safeVal * 4046.8564;
  } else if (unit === 'decimal') {
    sqm = safeVal * 40.468564;
  } else if (unit === 'bigha') {
    sqm = safeVal * std.bighaSqM;
  } else if (unit === 'katha') {
    sqm = safeVal * (std.bighaSqM / std.kathaPerBigha);
  }

  return {
    sqm,
    hectares: sqm / 10000,
    acres: sqm / 4046.8564,
    standardUsed: std,
  };
}

export interface ApprovedMedicineLabel {
  id: string;
  activeIngredient: string;
  nameHi: string;
  nameEn: string;
  type: 'organic' | 'fungicide' | 'insecticide' | 'bactericide';
  approvedCrops: string[];
  targetPestsOrDiseasesHi: string[];
  targetPestsOrDiseasesEn: string[];
  dosageBasis: 'per_litre' | 'per_hectare';
  dosePerLitre?: number;
  dosePerHectare?: number;
  doseUnit: 'ml' | 'g';
  recommendedWaterLitresPerHectare: number;
  recommendedWaterLitresPerAcre: number;
  phiDays: string;
  ppePrecautionsHi: string;
  reEntryNoteHi: string;
  sourceName: string;
  lastVerifiedDate: string;
}

// Verified CIB&RC / ICAR registered non-banned formulations for Indian agriculture
export const VERIFIED_MEDICINE_LABELS: ApprovedMedicineLabel[] = [
  {
    id: 'azadirachtin_1500',
    activeIngredient: 'Azadirachtin 0.15% EC (1500 ppm Neem Oil)',
    nameHi: 'नीम तेल (एज़ाडिरेक्टिन 1500 ppm) — जैविक',
    nameEn: 'Neem Oil (Azadirachtin 1500 ppm) — Organic IPM',
    type: 'organic',
    approvedCrops: ['Paddy', 'Wheat', 'Tomato', 'Potato', 'Maize', 'Mustard', 'Vegetables'],
    targetPestsOrDiseasesHi: ['माहू / चेपा (Aphids)', 'सफेद मक्खी (Whitefly)', 'थ्रिप्स', 'शुरुआती इल्ली'],
    targetPestsOrDiseasesEn: ['Aphids', 'Whitefly', 'Thrips', 'Early Caterpillars'],
    dosageBasis: 'per_litre',
    dosePerLitre: 4,
    dosePerHectare: 2000,
    doseUnit: 'ml',
    recommendedWaterLitresPerHectare: 500,
    recommendedWaterLitresPerAcre: 200,
    phiDays: '0–1 दिन (सुरक्षित जैविक विकल्प)',
    ppePrecautionsHi: 'शाम के समय छिड़काव करें; आँखों और त्वचा को बचाएँ।',
    reEntryNoteHi: 'सूखने के बाद खेत में प्रवेश सुरक्षित है।',
    sourceName: 'CIB&RC / ICAR-NCIPM IPM Guidelines',
    lastVerifiedDate: '2026-03-01',
  },
  {
    id: 'trichoderma_viride',
    activeIngredient: 'Trichoderma viride 1% WP (2×10^6 CFU/g)',
    nameHi: 'ट्राइकोडर्मा विरिडी 1% WP — जैविक फफूंदनाशी',
    nameEn: 'Trichoderma viride 1% WP — Bio-Fungicide',
    type: 'organic',
    approvedCrops: ['Paddy', 'Wheat', 'Pulses', 'Tomato', 'Potato', 'Vegetables'],
    targetPestsOrDiseasesHi: ['उकठा रोग (Wilt)', 'जड़ सड़न (Root Rot)', 'शीथ ब्लाइट रोकथाम'],
    targetPestsOrDiseasesEn: ['Wilt', 'Root Rot', 'Damping Off'],
    dosageBasis: 'per_litre',
    dosePerLitre: 5,
    dosePerHectare: 2500,
    doseUnit: 'g',
    recommendedWaterLitresPerHectare: 500,
    recommendedWaterLitresPerAcre: 200,
    phiDays: '0 दिन (जैविक उपचार)',
    ppePrecautionsHi: 'रासायनिक फफूंदनाशी के साथ न मिलाएँ; केवल नमी वाली मिट्टी या जड़ के पास उपयोग करें।',
    reEntryNoteHi: 'तुरंत प्रवेश सुरक्षित; धूप से बचाकर शाम को डालें।',
    sourceName: 'CIB&RC Bio-Pesticide Label / ICAR',
    lastVerifiedDate: '2026-03-01',
  },
  {
    id: 'mancozeb_75wp',
    activeIngredient: 'Mancozeb 75% WP',
    nameHi: 'मैनकोज़ेब 75% WP (संपर्क फफूंदनाशी)',
    nameEn: 'Mancozeb 75% WP',
    type: 'fungicide',
    approvedCrops: ['Potato', 'Tomato', 'Paddy', 'Wheat', 'Maize', 'Onion'],
    targetPestsOrDiseasesHi: ['अगेती व पछेती झुलसा (Blight)', 'भूरा धब्बा (Brown Spot)', 'पत्ती धब्बा'],
    targetPestsOrDiseasesEn: ['Early & Late Blight', 'Brown Spot', 'Leaf Spot'],
    dosageBasis: 'per_hectare',
    dosePerLitre: 2.5,
    dosePerHectare: 1500,
    doseUnit: 'g',
    recommendedWaterLitresPerHectare: 500,
    recommendedWaterLitresPerAcre: 200,
    phiDays: '7–15 दिन (फसल कटाई से पहले प्रतीक्षा अवधि)',
    ppePrecautionsHi: 'मास्क, दस्ताने और पूरे कपड़े पहनकर छिड़काव करें; किसी अन्य अनजान दवा में न मिलाएँ।',
    reEntryNoteHi: 'छिड़काव के 24 घंटे बाद खेत में प्रवेश करें।',
    sourceName: 'CIB&RC Official Label / ICAR',
    lastVerifiedDate: '2026-03-01',
  },
  {
    id: 'tricyclazole_75wp',
    activeIngredient: 'Tricyclazole 75% WP',
    nameHi: 'ट्राइसाइक्लाज़ोल 75% WP (धान झोंका विशेषज्ञ)',
    nameEn: 'Tricyclazole 75% WP',
    type: 'fungicide',
    approvedCrops: ['Paddy'],
    targetPestsOrDiseasesHi: ['धान का झोंका रोग / ब्लास्ट (Paddy Blast)'],
    targetPestsOrDiseasesEn: ['Paddy Blast / Neck Blast'],
    dosageBasis: 'per_hectare',
    dosePerLitre: 0.6,
    dosePerHectare: 300,
    doseUnit: 'g',
    recommendedWaterLitresPerHectare: 500,
    recommendedWaterLitresPerAcre: 200,
    phiDays: '30 दिन (धान कटाई से पहले)',
    ppePrecautionsHi: 'दस्ताने, मास्क और चश्मा पहनें; तेज़ हवा या बारिश से पहले स्प्रे न करें।',
    reEntryNoteHi: '24–48 घंटे तक मवेशियों व बच्चों को खेत से दूर रखें।',
    sourceName: 'CIB&RC / ICAR-NRRI Approved Label',
    lastVerifiedDate: '2026-03-01',
  },
  {
    id: 'propiconazole_25ec',
    activeIngredient: 'Propiconazole 25% EC',
    nameHi: 'प्रोपिकोनाज़ोल 25% EC (रतुआ व शीथ ब्लाइट)',
    nameEn: 'Propiconazole 25% EC',
    type: 'fungicide',
    approvedCrops: ['Wheat', 'Paddy'],
    targetPestsOrDiseasesHi: ['गेहूँ का पीला/भूरा रतुआ (Rust)', 'धान का शीथ ब्लाइट'],
    targetPestsOrDiseasesEn: ['Wheat Yellow/Brown Rust', 'Paddy Sheath Blight'],
    dosageBasis: 'per_hectare',
    dosePerLitre: 1,
    dosePerHectare: 500,
    doseUnit: 'ml',
    recommendedWaterLitresPerHectare: 500,
    recommendedWaterLitresPerAcre: 200,
    phiDays: '30 दिन (कटाई से पहले)',
    ppePrecautionsHi: 'पूरी सुरक्षा पोशाक, मास्क और दस्ताने पहनें; पीने के पानी के स्रोतों से दूर रखें।',
    reEntryNoteHi: 'स्प्रे सूखने और 24 घंटे बीतने के बाद प्रवेश करें।',
    sourceName: 'CIB&RC / ICAR-IIWBR Official Label',
    lastVerifiedDate: '2026-03-01',
  },
  {
    id: 'imidacloprid_178sl',
    activeIngredient: 'Imidacloprid 17.8% SL',
    nameHi: 'इमिडाक्लोप्रिड 17.8% SL (रस चूसक कीट)',
    nameEn: 'Imidacloprid 17.8% SL',
    type: 'insecticide',
    approvedCrops: ['Paddy', 'Wheat', 'Mustard', 'Tomato', 'Vegetables'],
    targetPestsOrDiseasesHi: ['माहू (Aphids)', 'तेला / हरा फुदका (BPH/Jassid)', 'सफेद मक्खी'],
    targetPestsOrDiseasesEn: ['Aphids', 'Brown Plant Hopper', 'Jassids', 'Whitefly'],
    dosageBasis: 'per_hectare',
    dosePerLitre: 0.5,
    dosePerHectare: 125,
    doseUnit: 'ml',
    recommendedWaterLitresPerHectare: 500,
    recommendedWaterLitresPerAcre: 200,
    phiDays: '21–40 दिन (फूल आने के समय मधुमक्खियों से बचाव हेतु स्प्रे टालें)',
    ppePrecautionsHi: 'मधुमक्खियों के लिए हानिकारक—फूल आने की अवस्था में शाम को ही व आवश्यकता होने पर स्प्रे करें। मास्क व दस्ताने अनिवार्य।',
    reEntryNoteHi: '24 घंटे बाद खेत में प्रवेश करें।',
    sourceName: 'CIB&RC Official Registered Label',
    lastVerifiedDate: '2026-03-01',
  },
  {
    id: 'chlorantraniliprole_185sc',
    activeIngredient: 'Chlorantraniliprole 18.5% SC',
    nameHi: 'क्लोरैंट्रानिलिप्रोल 18.5% SC (तना छेदक व इल्ली)',
    nameEn: 'Chlorantraniliprole 18.5% SC',
    type: 'insecticide',
    approvedCrops: ['Paddy', 'Tomato', 'Maize', 'Vegetables'],
    targetPestsOrDiseasesHi: ['तना छेदक (Stem Borer)', 'पत्ती मोड़क', 'फल छेदक इल्ली (Fruit Borer)'],
    targetPestsOrDiseasesEn: ['Stem Borer', 'Leaf Folder', 'Fruit Borer'],
    dosageBasis: 'per_hectare',
    dosePerLitre: 0.3,
    dosePerHectare: 150,
    doseUnit: 'ml',
    recommendedWaterLitresPerHectare: 500,
    recommendedWaterLitresPerAcre: 200,
    phiDays: '3 दिन (टमाटर) से 47 दिन (धान) — बोतल लेबल देखें',
    ppePrecautionsHi: 'दस्ताने व मास्क पहनें; एक ही रसायन बार-बार न छिड़कें।',
    reEntryNoteHi: 'स्प्रे सूखने के 12–24 घंटे बाद सुरक्षित प्रवेश।',
    sourceName: 'CIB&RC Registered Label / SAU',
    lastVerifiedDate: '2026-03-01',
  },
  {
    id: 'copper_oxychloride_50wp',
    activeIngredient: 'Copper Oxychloride 50% WP',
    nameHi: 'कॉपर ऑक्सीक्लोराइड 50% WP (जीवाणु व फफूंदी)',
    nameEn: 'Copper Oxychloride 50% WP',
    type: 'bactericide',
    approvedCrops: ['Paddy', 'Tomato', 'Potato', 'Vegetables'],
    targetPestsOrDiseasesHi: ['जीवाणु झुलसा (Bacterial Blight)', 'पत्ती व फल सड़न'],
    targetPestsOrDiseasesEn: ['Bacterial Leaf Blight', 'Leaf Spot', 'Fruit Rot'],
    dosageBasis: 'per_litre',
    dosePerLitre: 2.5,
    dosePerHectare: 1250,
    doseUnit: 'g',
    recommendedWaterLitresPerHectare: 500,
    recommendedWaterLitresPerAcre: 200,
    phiDays: '7–15 दिन (फसल के अनुसार)',
    ppePrecautionsHi: 'अत्यधिक तेज़ धूप में स्प्रे न करें; दस्ताने व मास्क पहनें।',
    reEntryNoteHi: '24 घंटे बाद खेत में प्रवेश करें।',
    sourceName: 'CIB&RC Registered Label',
    lastVerifiedDate: '2026-03-01',
  },
];

export const CROP_DOCTOR_SAMPLE_QUESTIONS_HI = [
  'क्या मेरी फसल को पानी देना चाहिए?',
  'क्या यूरिया डालना चाहिए?',
  'कौन सी बीमारी है?',
  'कौन सा कीड़ा लगा है?',
  'कौन सी दवा काम करेगी?',
  'मेरे दो एकड़ खेत में कितनी दवा लगेगी?',
  'एक टंकी में कितना पानी और दवा चाहिए?',
  'फसल ठीक होने में कितना समय लग सकता है?',
  'क्या जैविक इलाज संभव है?',
];
