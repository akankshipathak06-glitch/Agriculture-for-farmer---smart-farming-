import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Calendar,
  Camera,
  CloudSun,
  Droplets,
  Landmark,
  LogIn,
  Mic,
  Scale,
  ScanLine,
  TrendingUp,
  User as UserIcon,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { FarmerProfile, LanguageCode, ModuleId } from '../types';
import { TRANSLATIONS } from '../data/i18n';
import { PRODUCT_IMAGES } from '../data/agriCatalog';
import { BrandLogo } from './BrandLogo';
import { ResilientImage } from './ResilientImage';

export function HomeWorkspace({
  language,
  userLoggedIn = false,
  profile = null,
  onSelectModule,
  onStartVoiceNav,
  onOpenAuth,
}: {
  language: LanguageCode;
  userLoggedIn?: boolean;
  profile?: FarmerProfile | null;
  onSelectModule: (mod: ModuleId, doctorSec?: 'scanner' | 'water' | 'fertilizer') => void;
  onStartVoiceNav: () => void;
  onOpenAuth?: (mode: 'login' | 'register') => void;
}) {
  const t = TRANSLATIONS[language];
  const isHi = language === 'hi' || language === 'bho';

  // Part 10: Exact 10 Core Dashboard Features (Zero shopping or selling features)
  const tenDashboardFeatures: Array<{
    key: string;
    mod: ModuleId;
    doctorSec?: 'scanner' | 'water' | 'fertilizer';
    titleHi: string;
    titleEn: string;
    descHi: string;
    descEn: string;
    kickerHi: string;
    kickerEn: string;
    icon: typeof Bot;
    featured?: boolean;
  }> = [
    {
      key: 'assistant',
      mod: 'assistant',
      titleHi: '1. AI खेती सहायक (AI Farming Assistant)',
      titleEn: '1. AI Farming Assistant',
      descHi: 'बुवाई, खाद, सिंचाई, मौसम व फसल देखभाल पर अपनी भाषा में बोलकर या लिखकर 24×7 सलाह लें।',
      descEn: 'Ask any farming question by voice or text in Hindi, Bhojpuri, or English.',
      kickerHi: 'प्रमुख सेवा',
      kickerEn: '24×7 AI Advisor',
      icon: Bot,
      featured: true,
    },
    {
      key: 'crop-doctor',
      mod: 'crop-doctor',
      doctorSec: 'scanner',
      titleHi: '2. AI फसल डॉक्टर (AI Crop Doctor)',
      titleEn: '2. AI Crop Doctor',
      descHi: 'संपूर्ण फसल स्वास्थ्य जांच, पानी-खाद मूल्यांकन, दवा कैलकुलेटर और KVK सुरक्षित मार्गदर्शन।',
      descEn: 'Full crop health doctor with water, nutrition, dosage calculator & IPM recovery plan.',
      kickerHi: 'स्मार्ट डॉक्टर',
      kickerEn: '9-in-1 Doctor',
      icon: Camera,
    },
    {
      key: 'disease-detection',
      mod: 'crop-doctor',
      doctorSec: 'scanner',
      titleHi: '3. फसल रोग पहचान (Crop Disease Detection)',
      titleEn: '3. Crop Disease Detection',
      descHi: 'पत्ती, तना, जड़, फल या कीड़े की फोटो खींचकर तुरंत रोग, कीट और गंभीरता की पहचान करें।',
      descEn: 'Upload leaf, stem, root, fruit, or insect photos to identify diseases & pests.',
      kickerHi: 'फोटो स्कैनर',
      kickerEn: 'Leaf & Pest Scan',
      icon: ScanLine,
    },
    {
      key: 'water-fertilizer',
      mod: 'fertilizers',
      titleHi: '4. पानी और खाद मार्गदर्शन (Water & Fertilizer)',
      titleEn: '4. Water & Fertilizer Guidance',
      descHi: 'NPK, यूरिया, DAP, पोटाश, जैविक खाद और सिंचाई समय की फसल-वार सही मात्रा (ऑफलाइन भी)।',
      descEn: 'NPK, Urea, DAP, Potash, organic manure & crop irrigation schedules (offline ready).',
      kickerHi: 'पोषण व सिंचाई',
      kickerEn: 'NPK & Irrigation',
      icon: Droplets,
    },
    {
      key: 'seed-compare',
      mod: 'seed-compare',
      titleHi: '5. बीज तुलना और मुनाफा कैलकुलेटर',
      titleEn: '5. Seed Comparison & Profit Calculator',
      descHi: 'Shriram 303, Siddharth 303 या किसी भी बीज की एकड़/बीघा/कट्ठा में लागत, उपज व मुनाफा तुलना।',
      descEn: 'Compare 2+ seed varieties by Acre/Bigha/Katha with Low/Normal/High profit & AI analysis.',
      kickerHi: 'नया कैलकुलेटर',
      kickerEn: 'AI Seed Economics',
      icon: Scale,
      featured: true,
    },
    {
      key: 'weather',
      mod: 'weather',
      titleHi: '6. मौसम की जानकारी (Weather Info)',
      titleEn: '6. Weather Information',
      descHi: 'अपने जिले का तापमान, बारिश की संभावना, हवा की रफ़्तार और 5-दिन का मौसम पूर्वानुमान।',
      descEn: 'Live district temperature, rain probability, humidity, wind speed & 5-day forecast.',
      kickerHi: 'जिला मौसम',
      kickerEn: 'OpenWeather Live',
      icon: CloudSun,
    },
    {
      key: 'mandi',
      mod: 'mandi',
      titleHi: '7. मंडी भाव (Mandi Prices)',
      titleEn: '7. Mandi Prices',
      descHi: 'राज्य, जिला व मंडी के ताज़ा न्यूनतम, अधिकतम व मॉडल भाव और सरकारी MSP से तुलना।',
      descEn: 'Check state, district & mandi-wise min, max, modal crop prices with MSP reference.',
      kickerHi: 'बाजार व MSP',
      kickerEn: 'AGMARKNET',
      icon: TrendingUp,
    },
    {
      key: 'schemes',
      mod: 'schemes',
      titleHi: '8. सरकारी योजनाएँ (Government Schemes)',
      titleEn: '8. Government Schemes',
      descHi: 'केंद्र व बिहार सरकार की कृषि योजनाएँ, सब्सिडी, बीमा, पात्रता व आधिकारिक आवेदन लिंक।',
      descEn: 'Central & Bihar state schemes, subsidies, deadlines, eligibility & official .gov.in links.',
      kickerHi: 'PM-KISAN व सब्सिडी',
      kickerEn: 'Official Portals',
      icon: Landmark,
    },
    {
      key: 'diary',
      mod: 'diary',
      titleHi: '9. खेती डायरी (Farming Diary)',
      titleEn: '9. Farming Diary',
      descHi: 'बुवाई, सिंचाई, खाद-दवा छिड़काव, कटाई व खेत खर्च का तारीख अनुसार रिकॉर्ड और डाउनलोड।',
      descEn: 'Record sowing, irrigation, sprays, harvest notes & expenses locally with text export.',
      kickerHi: 'खेत रिकॉर्ड',
      kickerEn: 'Daily Farm Log',
      icon: Calendar,
    },
    {
      key: 'profile',
      mod: 'profile',
      titleHi: '10. मेरा खेत प्रोफाइल (My Farm Profile)',
      titleEn: '10. My Farm Profile',
      descHi: 'अपना नाम, मोबाइल, राज्य-जिला-गाँव, भूमि क्षेत्रफल, मिट्टी व फसल प्रोफाइल अपडेट रखें।',
      descEn: 'Manage your farmer profile, village, state/district, land size, soil type & alerts.',
      kickerHi: 'किसान खाता',
      kickerEn: 'Farm Identity',
      icon: UserIcon,
    },
  ];

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Editorial Split Hero */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="surface-card rounded-3xl overflow-hidden border border-[#D4AF37]/35"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between space-y-7 bg-gradient-to-br from-white via-[#FAFBF9] to-[#EFF5F0]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs font-medium text-[#445E4E]">
                  <BrandLogo size="md" />
                  <div>
                    <span className="block font-bold text-sm sm:text-base text-[#063B1A] tracking-tight">
                      Agriculture for Farmer – Smart Farming
                    </span>
                    <span className="text-xs text-[#9E781E] font-semibold">
                      {isHi
                        ? 'हिन्दी, भोजपुरी, मराठी, पंजाबी व अंग्रेजी सहायता'
                        : 'Hindi, Bhojpuri, English & Regional Support'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Greeting or Quick Auth Prompt */}
              {userLoggedIn && profile ? (
                <div className="inline-flex flex-wrap items-center gap-2.5 px-4 py-2 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#065F46]">
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {isHi
                      ? `नमस्ते, ${profile.fullName} जी! (${profile.district}, ${profile.state})`
                      : `Welcome, ${profile.fullName} (${profile.district}, ${profile.state})`}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectModule('profile')}
                    className="underline font-bold text-[#063B1A] cursor-pointer"
                  >
                    {isHi ? 'प्रोफाइल देखें' : 'View Profile'}
                  </button>
                </div>
              ) : (
                onOpenAuth && (
                  <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-2xl bg-[#FBF6E8] border border-[#D4AF37]/50">
                    <span className="text-xs font-semibold text-[#063B1A] mr-auto">
                      {isHi
                        ? 'अपना खेत, मिट्टी व रिपोर्ट सुरक्षित रखने के लिए जुड़ें:'
                        : 'Save your farm, soil profile & reports securely:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-[#063B1A] text-[#F3D37A] hover:bg-[#0A4D23] transition-colors cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{isHi ? 'किसान लॉगिन' : 'Farmer Login'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-white text-[#063B1A] border border-[#063B1A]/30 hover:bg-[#F2F6F3] transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{isHi ? 'नया पंजीकरण' : 'Register'}</span>
                    </button>
                  </div>
                )
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#0B2415] leading-[1.15] text-balance">
                {t.heroTitle}
              </h1>

              <p className="text-sm sm:text-[17px] text-[#3E5847] max-w-2xl leading-relaxed">
                {t.heroSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSelectModule('assistant')}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] bg-[#063B1A] text-[#FAF8F2] border border-[#D4AF37]/50 text-sm font-semibold rounded-xl hover:bg-[#0A4D23] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <Bot className="w-4 h-4 text-[#F3D37A]" />
                <span>{isHi ? 'AI खेती सहायक खोलें' : 'Ask AI Farming Assistant'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectModule('seed-compare')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] bg-[#FBF6E8] text-[#063B1A] border border-[#D4AF37]/60 text-sm font-semibold rounded-xl hover:bg-[#F5EBD0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Scale className="w-4 h-4 text-[#9E781E]" />
                <span>{isHi ? 'बीज तुलना व मुनाफा' : 'Compare Seeds & Profit'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectModule('crop-doctor', 'scanner')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] bg-white text-[#063B1A] border border-[#DCE5DD] text-sm font-semibold rounded-xl hover:bg-[#F7FAF7] hover:border-[#C99A2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-[#063B1A]" />
                <span>{isHi ? 'AI फसल डॉक्टर' : 'AI Crop Doctor'}</span>
              </button>

              <button
                type="button"
                onClick={onStartVoiceNav}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[48px] bg-white text-[#063B1A] border border-[#DCE5DD] text-sm font-semibold rounded-xl hover:bg-[#F7FAF7] hover:border-[#C99A2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mic className="w-4 h-4 text-[#C99A2E]" />
                <span>{t.voiceNav}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[420px]">
            <ResilientImage
              src={PRODUCT_IMAGES.farmland_hero}
              alt="Irrigated wheat and mustard fields in northern India at sunrise"
              className="w-full h-full object-cover"
              fallbackTitle="Agriculture for Farmer – Smart Farming"
            />
            <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-[#031C0C]/92 via-[#042410]/65 to-transparent text-white">
              <p className="text-xs font-semibold text-[#F3D37A]">
                {isHi
                  ? 'AI सहायक · फसल डॉक्टर · बीज तुलना व मुनाफा · मौसम · मंडी भाव'
                  : 'AI Assistant · Crop Doctor · Seed Comparison · Weather · Mandi'}
              </p>
              <p className="text-sm font-semibold mt-1">
                {isHi
                  ? 'भारत व बिहार के किसानों के लिए भरोसेमंद डिजिटल खेती साथी'
                  : 'Trusted digital farming companion for Indian farmers'}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Full-Width 4-Column Quick Highlights */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onSelectModule('crop-doctor', 'scanner')}
          className="surface-card-interactive rounded-2xl p-5 text-left cursor-pointer"
        >
          <p className="text-xs font-medium text-[#445E4E]">
            {isHi ? 'बहुभाषी AI फसल डॉक्टर' : 'Multilingual AI Crop Doctor'}
          </p>
          <p className="text-lg font-bold text-[#0B2415] mt-1">
            {isHi ? 'रोग, कीट व सिंचाई जाँच' : 'Disease, Pest & Water Scan'}
          </p>
          <p className="text-xs text-[#063B1A] font-semibold mt-2">
            {isHi ? 'पत्ते की फोटो अपलोड करें →' : 'Upload or capture leaf photo →'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectModule('seed-compare')}
          className="surface-card-interactive rounded-2xl p-5 text-left border border-[#D4AF37]/45 bg-gradient-to-br from-white to-[#F7FBF8] cursor-pointer"
        >
          <p className="text-xs font-medium text-[#445E4E]">
            {isHi ? 'बीज तुलना व मुनाफा कैलकुलेटर' : 'Seed Comparison & Profit'}
          </p>
          <p className="text-lg font-bold text-[#063B1A] mt-1">
            {isHi ? 'एकड़ · बीघा · कट्ठा तुलना' : 'Acre · Bigha · Katha Math'}
          </p>
          <p className="text-xs text-[#063B1A] font-semibold mt-2">
            {isHi ? 'Shriram 303 व अन्य बीज तुलना →' : 'Compare varieties side-by-side →'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectModule('mandi')}
          className="surface-card-interactive rounded-2xl p-5 text-left cursor-pointer"
        >
          <p className="text-xs font-medium text-[#445E4E]">
            {isHi ? 'सरकारी MSP संदर्भ दर' : 'Govt MSP Reference Anchor'}
          </p>
          <p className="text-lg font-bold font-mono tabular-nums text-[#0B2415] mt-1">
            {isHi ? '₹2,425 / क्विंटल गेहूँ' : '₹2,425 / qtl Wheat'}
          </p>
          <p className="text-xs text-[#063B1A] font-semibold mt-2">
            {isHi ? 'जिले के मंडी भाव जांचें →' : 'Check district mandi prices →'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectModule('subscription')}
          className="surface-card-interactive rounded-2xl p-5 text-left bg-gradient-to-br from-white to-[#FBF6E8] cursor-pointer"
        >
          <p className="text-xs font-medium text-[#445E4E]">
            {isHi ? 'किसान प्रो सदस्यता' : 'Farmer Pro Membership'}
          </p>
          <p className="text-lg font-bold font-mono tabular-nums text-[#063B1A] mt-1">
            {isHi ? '₹21 / महीना' : '₹21 / month'}
          </p>
          <p className="text-xs text-[#9E781E] font-semibold mt-2">
            {isHi ? 'असीमित AI फसल जांच →' : 'Unlimited AI diagnostics →'}
          </p>
        </button>
      </section>

      {/* 10 Core Smart Farming Dashboard Features */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#DDE7DF] pb-4">
          <div>
            <p className="text-xs font-semibold text-[#9E781E]">
              {isHi
                ? 'Agriculture for Farmer – Smart Farming डैशबोर्ड'
                : 'Agriculture for Farmer – Smart Farming Dashboard'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2415] mt-0.5">
              {t.modulesHeading}
            </h2>
            <p className="text-sm text-[#445E4E] mt-1">{t.modulesSubheading}</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onSelectModule('crop-recommend')}
              className="text-xs font-semibold text-[#063B1A] hover:underline underline-offset-4 cursor-pointer"
            >
              {isHi ? 'मिट्टी अनुसार फसल सुझाव →' : 'Soil Crop Planner →'}
            </button>
            <button
              type="button"
              onClick={() => onSelectModule('subscription')}
              className="text-xs font-semibold text-[#9E781E] hover:underline underline-offset-4 cursor-pointer"
            >
              {t.proPlanTag} →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-5">
          {tenDashboardFeatures.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectModule(item.mod, item.doctorSec)}
                className={`group surface-card-interactive text-left rounded-2xl p-6 flex flex-col justify-between space-y-5 cursor-pointer min-h-[192px] ${
                  item.featured
                    ? 'border-[#D4AF37]/65 bg-gradient-to-br from-white via-[#FAFBF9] to-[#F3F8F4]'
                    : ''
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                        item.featured
                          ? 'bg-[#063B1A] text-[#F3D37A] border border-[#D4AF37]'
                          : 'bg-[#EFF5F0] border border-[#DCE5DD] text-[#063B1A] group-hover:bg-[#063B1A] group-hover:text-[#F3D37A] group-hover:border-[#D4AF37]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-[#063B1A] bg-[#EFF5F0] px-2.5 py-1 rounded-lg">
                      {isHi ? item.kickerHi : item.kickerEn}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-[#0B2415] group-hover:text-[#063B1A] transition-colors">
                      {isHi ? item.titleHi : item.titleEn}
                    </h3>
                    <p className="text-sm text-[#445E4E] mt-1.5 leading-relaxed">
                      {isHi ? item.descHi : item.descEn}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EEF2EE] flex items-center justify-between text-xs font-semibold text-[#063B1A] group-hover:text-[#9E781E]">
                  <span>{t.openTool}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Visual Showcase: AI Crop Doctor + AI Smart Seed Comparison */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card rounded-3xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
          <div className="sm:col-span-5 min-h-[200px]">
            <ResilientImage
              src={PRODUCT_IMAGES.crop_leaf}
              alt="Farmer inspecting crop leaf health"
              className="w-full h-full object-cover"
              fallbackTitle="Crop Doctor"
            />
          </div>
          <div className="sm:col-span-7 p-6 sm:p-7 flex flex-col justify-between space-y-4">
            <div>
              <p className="text-xs font-medium text-[#4A6153]">
                {isHi ? 'तुरंत पत्ती जाँच · आवाज सहायता' : 'Instant Leaf Scan · Voice Support'}
              </p>
              <h3 className="text-xl font-bold text-[#102116] mt-1">
                {isHi
                  ? 'अपनी भाषा में AI फसल डॉक्टर से जांच कराएं'
                  : 'Diagnose Crops with AI Crop Doctor'}
              </h3>
              <p className="text-sm text-[#4A6153] mt-2">
                {isHi
                  ? 'झुलसा, रतुआ, कीट, पानी और पोषक तत्व की कमी की पहचान व खेत के अनुसार दवा की सही मात्रा हिन्दी या अंग्रेजी में पाएं।'
                  : 'Upload leaf, stem, root, or insect photos to diagnose diseases, water stress, and field-sized dosage safely.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectModule('crop-doctor', 'scanner')}
              className="w-fit inline-flex items-center gap-2 px-4 py-2.5 bg-[#063B1A] text-[#FAF8F2] border border-[#D4AF37]/50 text-xs font-semibold rounded-xl hover:bg-[#0A4D23] cursor-pointer"
            >
              <span>{isHi ? 'फसल डॉक्टर खोलें' : 'Open Crop Doctor'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#F3D37A]" />
            </button>
          </div>
        </div>

        <div className="surface-card rounded-3xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch border border-[#D4AF37]/40">
          <div className="sm:col-span-5 min-h-[200px]">
            <ResilientImage
              src={PRODUCT_IMAGES.hybrid_seeds}
              alt="High-yield wheat and paddy seeds comparison"
              className="w-full h-full object-cover"
              fallbackTitle="Seed Comparison"
            />
          </div>
          <div className="sm:col-span-7 p-6 sm:p-7 flex flex-col justify-between space-y-4">
            <div>
              <p className="text-xs font-medium text-[#9E781E] flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5" />
                <span>
                  {isHi
                    ? 'निष्पक्ष आर्थिक तुलना · एकड़/बीघा/कट्ठा'
                    : 'Impartial Economics · Acre/Bigha/Katha'}
                </span>
              </p>
              <h3 className="text-xl font-bold text-[#0B2415] mt-1">
                {isHi
                  ? 'बीज तुलना और मुनाफा कैलकुलेटर'
                  : 'AI Smart Seed Comparison & Profit'}
              </h3>
              <p className="text-sm text-[#445E4E] mt-2">
                {isHi
                  ? 'Shriram 303, Siddharth 303 या किसी भी कंपनी के बीज की लागत, सिंचाई खर्च और कम/सामान्य/अधिक उपज में मुनाफा जांचें।'
                  : 'Compare Shriram 303, Siddharth 303, or custom seeds with regional Bigha/Katha math and 3 yield scenarios.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectModule('seed-compare')}
                className="w-fit inline-flex items-center gap-2 px-4 py-2.5 bg-[#FBF6E8] text-[#063B1A] border border-[#D4AF37]/60 text-xs font-semibold rounded-xl hover:bg-[#F5EBD0] cursor-pointer"
              >
                <span>{isHi ? 'बीज तुलना शुरू करें' : 'Compare Seeds Now'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSelectModule('diary')}
                className="w-fit inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white text-[#063B1A] border border-[#DCE5DD] text-xs font-semibold rounded-xl hover:bg-[#F7FAF7] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isHi ? 'खेती डायरी' : 'Farming Diary'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
