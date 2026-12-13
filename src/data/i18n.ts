import { LanguageCode } from '../types';

export interface TranslationBundle {
  appTitle: string;
  tagline: string;
  navHome: string;
  navCropDoctor: string;
  navSeedCompare: string;
  navMandi: string;
  navMore: string;
  signIn: string;
  myProfile: string;
  voiceNav: string;
  voiceListening: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  modulesHeading: string;
  modulesSubheading: string;
  openTool: string;
  backHome: string;
  offlineSaved: string;
  proPlanTag: string;
  modules: {
    cropDoctor: { title: string; desc: string };
    weather: { title: string; desc: string };
    mandi: { title: string; desc: string };
    fertilizers: { title: string; desc: string };
    cropRecommend: { title: string; desc: string };
    seedCompare: { title: string; desc: string };
    calculator: { title: string; desc: string };
    diary: { title: string; desc: string };
    schemes: { title: string; desc: string };
    assistant: { title: string; desc: string };
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    appTitle: 'Agriculture for Farmer – Smart Farming',
    tagline: 'Smart Farming, Better Harvest, Higher Profit.',
    navHome: 'Home',
    navCropDoctor: 'AI Crop Doctor',
    navSeedCompare: 'Seed Compare',
    navMandi: 'Mandi Prices',
    navMore: 'More Tools',
    signIn: 'Farmer Sign In',
    myProfile: 'My Farm',
    voiceNav: 'Voice Nav',
    voiceListening: 'Listening...',
    heroTitle: 'Smart Farming, Better Harvest, Higher Profit.',
    heroSubtitle:
      'Diagnose crop diseases with AI Crop Doctor, compare seed varieties and profits by Acre/Bigha/Katha, check live weather and mandi rates, and track your farm diary.',
    heroPrimaryCta: 'Open AI Crop Doctor',
    heroSecondaryCta: 'Compare Seeds & Profit',
    modulesHeading: '10 Essential Smart Farming Services',
    modulesSubheading: 'Choose any farming tool below or tap Voice Nav to speak your request.',
    openTool: 'Open',
    backHome: 'All Services',
    offlineSaved: 'Available Offline',
    proPlanTag: 'Farmer Pro ₹21/mo',
    modules: {
      cropDoctor: {
        title: 'AI Crop Doctor',
        desc: 'Talk in Hindi, English, or Bhojpuri. Upload a crop photo to detect diseases, pests, water and safe treatment.',
      },
      weather: {
        title: 'Weather Information',
        desc: 'Bihar & India district temperatures, rain probability, humidity, wind, 5-day forecast, and Hindi farm advice.',
      },
      mandi: {
        title: 'Mandi Prices',
        desc: 'State, district and mandi-wise crop min, max and modal prices with official MSP comparison.',
      },
      fertilizers: {
        title: 'Water & Fertilizer Guidance',
        desc: 'NPK, Urea, DAP, Potash schedules, organic manure guides, and crop nutrition advice.',
      },
      cropRecommend: {
        title: 'Crop Recommendation',
        desc: 'Best crops and seasonal advisories for your soil type, irrigation, and district climate.',
      },
      seedCompare: {
        title: 'Seed Comparison & Profit Calculator',
        desc: 'Compare Shriram 303, Siddharth 303 & custom seeds side-by-side by Acre, Bigha or Katha with AI profit analysis.',
      },
      calculator: {
        title: 'Farm Budget Calculator',
        desc: 'Calculate total investment, break-even price, expected revenue, and net profit estimates.',
      },
      diary: {
        title: 'Farming Diary',
        desc: 'Log sowing dates, irrigation, fertilizer sprays, crop notes and farm expenses safely by date.',
      },
      schemes: {
        title: 'Government Schemes',
        desc: 'PM-KISAN, PMFBY crop insurance, Bihar state subsidies, KCC loans, and official portal links.',
      },
      assistant: {
        title: 'AI Farming Assistant',
        desc: 'Speak or type any farming question in Hindi, English, Bhojpuri, Marathi, or Punjabi.',
      },
    },
  },
  hi: {
    appTitle: 'Agriculture for Farmer – Smart Farming',
    tagline: 'स्मार्ट खेती, बेहतर फसल, अधिक मुनाफा।',
    navHome: 'होम',
    navCropDoctor: 'AI फसल डॉक्टर',
    navSeedCompare: 'बीज तुलना',
    navMandi: 'मंडी भाव',
    navMore: 'सभी सेवाएँ',
    signIn: 'किसान लॉगिन',
    myProfile: 'मेरा खेत',
    voiceNav: 'बोलकर खोलें',
    voiceListening: 'सुन रहा है...',
    heroTitle: 'स्मार्ट खेती, बेहतर फसल, अधिक मुनाफा।',
    heroSubtitle:
      'AI फसल डॉक्टर से पत्ते की फोटो जांचें, एकड़/बीघा/कट्ठा के अनुसार बीज तुलना और मुनाफा निकालें, लाइव मौसम व मंडी भाव देखें और अपनी खेती डायरी लिखें।',
    heroPrimaryCta: 'AI फसल डॉक्टर खोलें',
    heroSecondaryCta: 'बीज तुलना व मुनाफा कैलकुलेटर',
    modulesHeading: 'खेती की 10 प्रमुख स्मार्ट सेवाएँ',
    modulesSubheading: 'नीचे दी गई किसी भी सेवा को चुनें या बोलकर खोलें।',
    openTool: 'खोलें',
    backHome: 'सभी सेवाएँ',
    offlineSaved: 'ऑफलाइन उपलब्ध',
    proPlanTag: 'किसान प्रो ₹21/माह',
    modules: {
      cropDoctor: {
        title: 'AI फसल डॉक्टर',
        desc: 'फसल की फोटो से बीमारी, कीड़े, पानी व खाद की जरूरत और सुरक्षित इलाज जानें।',
      },
      weather: {
        title: 'मौसम की जानकारी',
        desc: 'बिहार व अन्य जिलों का तापमान, बारिश की संभावना, हवा, 5 दिनों का मौसम और खेती सलाह।',
      },
      mandi: {
        title: 'मंडी भाव',
        desc: 'राज्य, जिला व मंडी अनुसार न्यूनतम, अधिकतम व मॉडल भाव और सरकारी MSP तुलना।',
      },
      fertilizers: {
        title: 'पानी और खाद मार्गदर्शन',
        desc: 'NPK, यूरिया, DAP, पोटाश, जैविक खाद व सिंचाई का सही समय और ऑफलाइन गाइड।',
      },
      cropRecommend: {
        title: 'फसल सुझाव',
        desc: 'आपकी मिट्टी, मौसम और सिंचाई के अनुसार सबसे उपयुक्त फसल योजना।',
      },
      seedCompare: {
        title: 'बीज तुलना और मुनाफा कैलकुलेटर',
        desc: 'Shriram 303, Siddharth 303 या किसी भी बीज की लागत, उपज व मुनाफे की एकड़/बीघा/कट्ठा तुलना करें।',
      },
      calculator: {
        title: 'फसल लागत व मुनाफा बजट',
        desc: 'कुल लागत, ब्रेक-ईवन भाव, संभावित उपज और शुद्ध मुनाफे का अनुमान लगाएं।',
      },
      diary: {
        title: 'खेती डायरी (Farming Diary)',
        desc: 'बुवाई, सिंचाई, खाद-दवा और फसल कटाई के खर्च व नोट्स तारीख के साथ सुरक्षित रखें।',
      },
      schemes: {
        title: 'सरकारी योजनाएँ',
        desc: 'पीएम-किसान, फसल बीमा, बिहार सरकार की कृषि सब्सिडी, पात्रता व आधिकारिक आवेदन लिंक।',
      },
      assistant: {
        title: 'AI कृषि सलाहकार',
        desc: 'हिन्दी, भोजपुरी, अंग्रेजी, मराठी या पंजाबी में बोलकर या लिखकर सवाल पूछें।',
      },
    },
  },
  bho: {
    appTitle: 'Agriculture for Farmer – Smart Farming',
    tagline: 'स्मार्ट खेती, बढ़िया फसल, जादा मुनाफा।',
    navHome: 'होम',
    navCropDoctor: 'AI फसल डॉक्टर',
    navSeedCompare: 'बीज तुलना',
    navMandi: 'मंडी भाव',
    navMore: 'सब सेवा',
    signIn: 'किसान लॉगिन',
    myProfile: 'हमर खेत',
    voiceNav: 'बोल के खोलीं',
    voiceListening: 'सुनत बानी...',
    heroTitle: 'स्मार्ट खेती, बढ़िया फसल, जादा मुनाफा।',
    heroSubtitle:
      'पत्ता के फोटो से फसल के रोग जानीं, एकड़/बीघा/कट्ठा हिसाब से बीज तुलना आ मुनाफा देखीं, ताजा मौसम, मंडी भाव आ खेती डायरी संभालीं।',
    heroPrimaryCta: 'AI फसल डॉक्टर खोलीं',
    heroSecondaryCta: 'बीज तुलना व मुनाफा देखीं',
    modulesHeading: 'खेती के 10 जरूरी स्मार्ट सेवा',
    modulesSubheading: 'नीचे से कवनो सेवा चुनीं या बोल के खोलीं।',
    openTool: 'खोलीं',
    backHome: 'सब सेवा',
    offlineSaved: 'बिना नेट के उपलब्ध',
    proPlanTag: 'किसान प्रो ₹21/महीना',
    modules: {
      cropDoctor: {
        title: 'AI फसल डॉक्टर',
        desc: 'भोजपुरी, हिन्दी आ अंग्रेजी में बात करीं। पत्ता के फोटो से रोग, कीड़ा आ सुरक्षित दवाई जानीं।',
      },
      weather: {
        title: 'मौसम के जानकारी',
        desc: 'बिहार आ बाकी जिला के तापमान, बरखा के अनुमान, नमी, हवा, 5 दिन के मौसम आ सलाह।',
      },
      mandi: {
        title: 'मंडी भाव',
        desc: 'राज्य आ जिला के मंडी में प्रति क्विंटल भाव, सरकारी MSP आ बाजार के हाल।',
      },
      fertilizers: {
        title: 'पानी आ खाद सलाह',
        desc: 'जैविक खाद, NPK, यूरिया, DAP, पोटाश आ सिंचाई के सही तरीका।',
      },
      cropRecommend: {
        title: 'फसल सलाह',
        desc: 'रउआ माटी, मौसम आ पानी के हिसाब से सबसे बढ़िया फसल चुनाव।',
      },
      seedCompare: {
        title: 'बीज तुलना और मुनाफा कैलकुलेटर',
        desc: 'Shriram 303, Siddharth 303 भा कवनो बीज के लागत, उपज आ मुनाफा के साथ-साथ तुलना।',
      },
      calculator: {
        title: 'मुनाफा कैलकुलेटर',
        desc: 'कुल खरचा, उपज, ब्रेक-ईवन भाव आ शुद्ध मुनाफा के हिसाब लगाईं।',
      },
      diary: {
        title: 'खेती डायरी (Farming Diary)',
        desc: 'बुवाई, पटवन, खाद-दवाई आ खरचा के पूरा हिसाब तारीख सहित लिख के रखीं।',
      },
      schemes: {
        title: 'सरकारी योजना',
        desc: 'पीएम-किसान, फसल बीमा, बिहार अनुदान आ सरकारी वेबसाइट के जानकारी।',
      },
      assistant: {
        title: 'AI खेती सलाहकार',
        desc: 'भोजपुरी, हिन्दी या अंग्रेजी में बोल के चाहे लिख के खेती के कवनो सवाल पूछीं।',
      },
    },
  },
  mr: {
    appTitle: 'Agriculture for Farmer – Smart Farming',
    tagline: 'स्मार्ट शेती, उत्तम पीक, अधिक नफा.',
    navHome: 'मुख्यपृष्ठ',
    navCropDoctor: 'AI पीक डॉक्टर',
    navSeedCompare: 'बियाणे तुलना',
    navMandi: 'बाजारभाव',
    navMore: 'इतर सेवा',
    signIn: 'शेतकरी लॉगिन',
    myProfile: 'माझे शेत',
    voiceNav: 'आवाज नेव्हिगेशन',
    voiceListening: 'ऐकत आहे...',
    heroTitle: 'स्मार्ट शेती, उत्तम पीक, अधिक नफा.',
    heroSubtitle:
      'AI पीक डॉक्टरसह रोग ओळखा, एकर/बिघा नुसार बियाणे आणि नफ्याची तुलना करा, थेट हवामान आणि मंडी बाजारभाव पहा.',
    heroPrimaryCta: 'AI पीक डॉक्टर उघडा',
    heroSecondaryCta: 'बियाणे तुलना व नफा',
    modulesHeading: '१० प्रमुख स्मार्ट कृषी सेवा',
    modulesSubheading: 'खालीलपैकी कोणतीही सेवा निवडा किंवा बोलून उघडा.',
    openTool: 'उघडा',
    backHome: 'सर्व सेवा',
    offlineSaved: 'ऑफलाइन उपलब्ध',
    proPlanTag: 'शेतकरी प्रो ₹21/महिना',
    modules: {
      cropDoctor: {
        title: 'AI पीक डॉक्टर',
        desc: 'पानांच्या फोटोवरून रोग, कीड व अन्नद्रव्य कमतरता आणि सुरक्षित औषध मात्रा जाणून घ्या.',
      },
      weather: {
        title: 'हवामान माहिती',
        desc: 'तापमान, पाऊस अंदाज, ५ दिवसांचा हवामान अंदाज आणि फवारणी सल्ला.',
      },
      mandi: {
        title: 'मंडी बाजारभाव',
        desc: 'जिल्ह्यानुसार प्रति क्विंटल बाजारभाव, सरकारी हमीभाव (MSP) आणि कल.',
      },
      fertilizers: {
        title: 'पाणी आणि खत मार्गदर्शन',
        desc: 'सेंद्रिय व रासायनिक खते, NPK, युरिया, DAP वापर वेळापत्रक व ऑफलाइन जतन.',
      },
      cropRecommend: {
        title: 'पीक शिफारस',
        desc: 'माती, हंगाम आणि पाण्यानुसार योग्य पिके आणि नियोजन.',
      },
      seedCompare: {
        title: 'बियाणे तुलना आणि नफा कॅल्क्युलेटर',
        desc: 'दोन किंवा अधिक बियाण्यांची खर्च, उत्पादन आणि नफ्याची शेती क्षेत्रानुसार तुलना करा.',
      },
      calculator: {
        title: 'नफा कॅल्क्युलेटर',
        desc: 'एकूण खर्च, उत्पादन, ब्रेक-ईवन दर आणि अंदाजे नफ्याचा हिशोब करा.',
      },
      diary: {
        title: 'शेती डायरी',
        desc: 'पेरणी, सिंचन, खत आणि खर्चाच्या दैनंदिन नोंदी सुरक्षित ठेवा.',
      },
      schemes: {
        title: 'सरकारी योजना',
        desc: 'पीएम-किसान, पीक विमा, किसान क्रेडिट कार्ड आणि अनुदान माहिती.',
      },
      assistant: {
        title: 'AI कृषी सहाय्यक',
        desc: 'मराठी, हिंदी, भोजपुरी किंवा इंग्रजीमध्ये बोलून किंवा लिहून प्रश्न विचारा.',
      },
    },
  },
  pa: {
    appTitle: 'Agriculture for Farmer – Smart Farming',
    tagline: 'ਸਮਾਰਟ ਖੇਤੀ, ਵਧੀਆ ਝਾੜ, ਵੱਧ ਮੁਨਾਫ਼ਾ।',
    navHome: 'ਹੋਮ',
    navCropDoctor: 'AI ਫ਼ਸਲ ਡਾਕਟਰ',
    navSeedCompare: 'ਬੀਜ ਤੁਲਨਾ',
    navMandi: 'ਮੰਡੀ ਭਾਅ',
    navMore: 'ਹੋਰ ਸੇਵਾਵਾਂ',
    signIn: 'ਕਿਸਾਨ ਲੌਗਇਨ',
    myProfile: 'ਮੇਰਾ ਖੇਤ',
    voiceNav: 'ਬੋਲ ਕੇ ਖੋਲ੍ਹੋ',
    voiceListening: 'ਸੁਣ ਰਿਹਾ ਹੈ...',
    heroTitle: 'ਸਮਾਰਟ ਖੇਤੀ, ਵਧੀਆ ਝਾੜ, ਵੱਧ ਮੁਨਾਫ਼ਾ।',
    heroSubtitle:
      'AI ਫ਼ਸਲ ਡਾਕਟਰ ਨਾਲ ਰੋਗ ਪਛਾਣੋ, ਏਕੜ/ਵਿੱਘੇ ਅਨੁਸਾਰ ਬੀਜ ਤੁਲਨਾ ਅਤੇ ਮੁਨਾਫ਼ਾ ਗਿਣੋ, ਲਾਈਵ ਮੌਸਮ ਅਤੇ ਮੰਡੀ ਭਾਅ ਦੇਖੋ।',
    heroPrimaryCta: 'AI ਫ਼ਸਲ ਡਾਕਟਰ ਖੋਲ੍ਹੋ',
    heroSecondaryCta: 'ਬੀਜ ਤੁਲਨਾ ਤੇ ਮੁਨਾਫ਼ਾ',
    modulesHeading: '10 ਪ੍ਰਮੁੱਖ ਸਮਾਰਟ ਖੇਤੀ ਸੇਵਾਵਾਂ',
    modulesSubheading: 'ਹੇਠਾਂ ਦਿੱਤੀ ਕਿਸੇ ਵੀ ਸੇਵਾ ਨੂੰ ਚੁਣੋ ਜਾਂ ਬੋਲ ਕੇ ਖੋਲ੍ਹੋ।',
    openTool: 'ਖੋਲ੍ਹੋ',
    backHome: 'ਸਾਰੀਆਂ ਸੇਵਾਵਾਂ',
    offlineSaved: 'ਆਫਲਾਈਨ ਉਪਲਬਧ',
    proPlanTag: 'ਕਿਸਾਨ ਪ੍ਰੋ ₹21/ਮਹੀਨਾ',
    modules: {
      cropDoctor: {
        title: 'AI ਫ਼ਸਲ ਡਾਕਟਰ',
        desc: 'ਪੱਤੇ ਦੀ ਫੋਟੋ ਤੋਂ ਬਿਮਾਰੀ, ਕੀੜੇ ਅਤੇ ਖਾਦ ਦੀ ਕਮੀ ਪਛਾਣੋ ਅਤੇ ਸੁਰੱਖਿਅਤ ਦਵਾਈ ਜਾਣੋ।',
      },
      weather: {
        title: 'ਮੌਸਮ ਦੀ ਜਾਣਕਾਰੀ',
        desc: 'ਤਾਪਮਾਨ, ਮੀਂਹ ਦੀ ਭਵਿੱਖਬਾਣੀ, 5-ਦਿਨ ਦਾ ਮੌਸਮ ਅਤੇ ਸਪਰੇਅ ਸਲਾਹ।',
      },
      mandi: {
        title: 'ਮੰਡੀ ਭਾਅ',
        desc: 'ਰਾਜ ਅਤੇ ਜ਼ਿਲ੍ਹੇ ਦੇ ਮੰਡੀ ਰੇਟ, ਸਰਕਾਰੀ MSP ਅਤੇ ਕੀਮਤ ਰੁਝਾਨ।',
      },
      fertilizers: {
        title: 'ਪਾਣੀ ਅਤੇ ਖਾਦ ਗਾਈਡ',
        desc: 'ਜੈਵਿਕ ਖਾਦ, NPK, ਯੂਰੀਆ, DAP, ਪੋਟਾਸ਼ ਦੀ ਸਹੀ ਮਾਤਰਾ ਅਤੇ ਆਫਲਾਈਨ ਸੇਵ।',
      },
      cropRecommend: {
        title: 'ਫ਼ਸਲ ਸਿਫ਼ਾਰਸ਼',
        desc: 'ਮਿੱਟੀ, ਮੌਸਮ ਅਤੇ ਬਜਟ ਮੁਤਾਬਕ ਵਧੀਆ ਫ਼ਸਲ ਚੁਣੋ।',
      },
      seedCompare: {
        title: 'ਬੀਜ ਤੁਲਨਾ ਅਤੇ ਮੁਨਾਫ਼ਾ ਕੈਲਕੁਲੇਟਰ',
        desc: 'Shriram 303, Siddharth 303 ਜਾਂ ਹੋਰ ਬੀਜਾਂ ਦੀ ਲਾਗਤ, ਝਾੜ ਅਤੇ ਮੁਨਾਫ਼ੇ ਦੀ ਤੁਲਨਾ ਕਰੋ।',
      },
      calculator: {
        title: 'ਮੁਨਾਫ਼ਾ ਕੈਲਕੁਲੇਟਰ',
        desc: 'ਕੁੱਲ ਲਾਗਤ, ਬ੍ਰੇਕ-ਈਵਨ ਭਾਅ ਅਤੇ ਅੰਦਾਜ਼ਨ ਸ਼ੁੱਧ ਮੁਨਾਫ਼ੇ ਦਾ ਹਿਸਾਬ।',
      },
      diary: {
        title: 'ਖੇਤੀ ਡਾਇਰੀ',
        desc: 'ਬਿਜਾਈ, ਸਿੰਚਾਈ, ਖਾਦ ਅਤੇ ਖਰਚਿਆਂ ਦਾ ਰੋਜ਼ਾਨਾ ਰਿਕਾਰਡ ਸੁਰੱਖਿਅਤ ਰੱਖੋ।',
      },
      schemes: {
        title: 'ਸਰਕਾਰੀ ਸਕੀਮਾਂ',
        desc: 'ਪੀਐਮ-ਕਿਸਾਨ, ਫ਼ਸਲ ਬੀਮਾ, KCC ਕਰਜ਼ਾ ਅਤੇ ਸਰਕਾਰੀ ਪੋਰਟਲ ਲਿੰਕ।',
      },
      assistant: {
        title: 'AI ਖੇਤੀ ਸਹਾਇਕ',
        desc: 'ਪੰਜਾਬੀ, ਹਿੰਦੀ, ਭੋਜਪੁਰੀ ਜਾਂ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਬੋਲ ਕੇ ਜਾਂ ਲਿਖ ਕੇ ਸਵਾਲ ਪੁੱਛੋ।',
      },
    },
  },
};

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  hi: 'हिन्दी',
  bho: 'भोजपुरी',
  mr: 'मराठी',
  pa: 'ਪੰਜਾਬੀ',
};
