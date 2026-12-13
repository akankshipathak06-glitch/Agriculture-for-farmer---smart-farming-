import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Camera,
  CloudSun,
  Home,
  Menu,
  Mic,
  Scale,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import {
  AgriGuide,
  AppNotification,
  DiagnosisRecord,
  FarmerProfile,
  GovtSchemeRecord,
  LanguageCode,
  ModuleId,
  ProfitCalculation,
  SubscriptionPayment,
} from './types';
import { LANGUAGE_LABELS, TRANSLATIONS } from './data/i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandLogo } from './components/BrandLogo';
import { SplashScreen } from './components/SplashScreen';
import { AuthScreen, PendingRegistration } from './components/AuthScreen';
import { HomeWorkspace } from './components/HomeWorkspace';
import { CropDoctorView } from './components/CropDoctorView';
import { MandiView, WeatherView } from './components/WeatherMandiViews';
import { CropRecommendView, FertilizerGuideView } from './components/GuidesAndRecommendViews';
import {
  AskAiAssistantView,
  GovtSchemesView,
  ProfitCalculatorView,
} from './components/CalculatorAndSchemesViews';
import { SeedComparisonView } from './components/SeedComparisonView';
import { FarmingDiaryView } from './components/FarmingDiaryView';
import {
  AdminDashboardView,
  FarmerProfileView,
  SubscriptionView,
} from './components/ProfileSubscriptionAdminViews';

const FREE_DAILY_AI_LIMIT = 3;

function SmartFarmingApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);

  const [language, setLanguage] = useState<LanguageCode>('hi');
  const [showSplash, setShowSplash] = useState(true);
  const [activeModule, setActiveModule] = useState<ModuleId>('home');
  const [cropDoctorSection, setCropDoctorSection] = useState<'scanner' | 'water' | 'fertilizer'>(
    'scanner'
  );
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'recovery'>('login');
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const pendingRegRef = useRef<PendingRegistration | null>(null);

  // Public & User Collections (shopping & orders permanently removed)
  const [guides, setGuides] = useState<AgriGuide[]>([]);
  const [schemes, setSchemes] = useState<GovtSchemeRecord[]>([]);
  const [diagnoses, setDiagnoses] = useState<DiagnosisRecord[]>([]);
  const [profitCalcs, setProfitCalcs] = useState<ProfitCalculation[]>([]);
  const [payments, setPayments] = useState<SubscriptionPayment[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const loadPublicCatalog = useCallback(async () => {
    try {
      const [gSnap, sSnap] = await Promise.all([
        getDocs(query(collection(db, 'guides'), limit(50))),
        getDocs(query(collection(db, 'schemes'), limit(50))),
      ]);
      setGuides(gSnap.docs.map((d) => d.data() as AgriGuide));
      setSchemes(sSnap.docs.map((d) => d.data() as GovtSchemeRecord));
    } catch {
      // Built-in catalog remains available even offline
    }
  }, []);

  const loadUserRecords = useCallback(async (currentUser: User) => {
    const uid = currentUser.uid;
    try {
      const profileRef = doc(db, 'farmers', uid);
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
        const data = profileSnap.data() as FarmerProfile;
        setProfile(data);
        if (data.language) setLanguage(data.language);
      } else {
        const pendingReg = pendingRegRef.current;
        pendingRegRef.current = null;
        const chosenLang: LanguageCode = pendingReg?.language || 'hi';
        const defaultProfile: FarmerProfile = {
          uid,
          fullName: (pendingReg?.fullName || currentUser.displayName || 'किसान साथी').slice(0, 120),
          mobile: (pendingReg?.mobile || currentUser.phoneNumber || '').slice(0, 20),
          state: pendingReg?.state || 'Bihar',
          district: pendingReg?.district || 'Patna',
          village: (pendingReg?.village || '').slice(0, 80),
          language: chosenLang,
          landSizeAcres: 2,
          soilType: 'Alluvial Soil (जलोढ़ मिट्टी)',
          mainCrops: ['Wheat', 'Rice'],
          farmLat: 0,
          farmLng: 0,
          locationGranted: false,
          subscriptionStatus: 'free',
          subscriptionPlan: 'Free Basic Plan',
          subscriptionExpiresAt: '',
          aiChecksToday: 0,
          aiLastCheckDate: new Date().toISOString().slice(0, 10),
        };
        await setDoc(profileRef, {
          ...defaultProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(defaultProfile);
        setLanguage(chosenLang);
      }

      // Admin check
      if (currentUser.email === ADMIN_EMAIL && currentUser.emailVerified) {
        setIsAdmin(true);
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', uid));
          setIsAdmin(adminSnap.exists());
        } catch {
          setIsAdmin(false);
        }
      }

      const [dSnap, cSnap, subSnap, nAllSnap, nUserSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'diagnoses'),
            where('uid', '==', uid),
            orderBy('createdAt', 'desc'),
            limit(20)
          )
        ),
        getDocs(
          query(
            collection(db, 'profitCalculations'),
            where('uid', '==', uid),
            orderBy('createdAt', 'desc'),
            limit(20)
          )
        ),
        getDocs(
          query(
            collection(db, 'subscriptions'),
            where('uid', '==', uid),
            orderBy('createdAt', 'desc'),
            limit(25)
          )
        ),
        getDocs(
          query(
            collection(db, 'notifications'),
            where('targetUid', '==', 'all'),
            limit(15)
          )
        ),
        getDocs(
          query(
            collection(db, 'notifications'),
            where('targetUid', '==', uid),
            limit(15)
          )
        ),
      ]);

      setDiagnoses(dSnap.docs.map((d) => d.data() as DiagnosisRecord));
      setProfitCalcs(cSnap.docs.map((d) => d.data() as ProfitCalculation));
      setPayments(subSnap.docs.map((d) => d.data() as SubscriptionPayment));
      setNotifications([
        ...nAllSnap.docs.map((d) => d.data() as AppNotification),
        ...nUserSnap.docs.map((d) => d.data() as AppNotification),
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `farmers/${uid}`);
    }
  }, []);

  useEffect(() => {
    void loadPublicCatalog();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        void loadUserRecords(u);
      } else {
        setProfile(null);
        setIsAdmin(false);
        setDiagnoses([]);
        setProfitCalcs([]);
        setPayments([]);
        setNotifications([]);
      }
    });
    return unsub;
  }, [loadPublicCatalog, loadUserRecords]);

  const openAuthModal = (mode: 'login' | 'register' | 'recovery' = 'login') => {
    setAuthError(null);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleSignIn = async (registration?: PendingRegistration) => {
    setAuthError(null);
    if (registration) {
      pendingRegRef.current = registration;
      setLanguage(registration.language);
    }
    try {
      await signInWithGoogle();
      setAuthModalOpen(false);
      setActiveModule('home');
    } catch (err) {
      pendingRegRef.current = null;
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    }
  };

  const handlePhoneAuthComplete = async (
    signedInUser: User,
    registration?: PendingRegistration
  ) => {
    setAuthError(null);
    if (registration) {
      pendingRegRef.current = registration;
      setLanguage(registration.language);
    }
    await loadUserRecords(signedInUser);
    setAuthModalOpen(false);
    setActiveModule('home');
  };

  const handleLogout = async () => {
    await signOutUser();
    setMoreMenuOpen(false);
    setActiveModule('home');
  };

  const handleSelectModule = (
    mod: ModuleId,
    doctorSec?: 'scanner' | 'water' | 'fertilizer'
  ) => {
    if (mod === 'crop-doctor' && doctorSec) {
      setCropDoctorSection(doctorSec);
    } else if (mod === 'crop-doctor') {
      setCropDoctorSection('scanner');
    }
    setActiveModule(mod);
  };

  // Free quota check
  const today = new Date().toISOString().slice(0, 10);
  const usedToday =
    profile && profile.aiLastCheckDate === today ? profile.aiChecksToday || 0 : 0;
  const isPro = profile?.subscriptionStatus === 'active';
  const remainingFreeChecks = isPro ? 999 : Math.max(0, FREE_DAILY_AI_LIMIT - usedToday);
  const canUseAi = isPro || remainingFreeChecks > 0;

  // Voice Navigation across all smart farming modules
  const handleVoiceNavigate = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        start: () => void;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        start: () => void;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
      };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setVoiceStatus('Voice navigation is not supported in this browser.');
      return;
    }

    const recognition = new Rec();
    recognition.lang =
      language === 'hi' || language === 'bho'
        ? 'hi-IN'
        : language === 'mr'
          ? 'mr-IN'
          : language === 'pa'
            ? 'pa-IN'
            : 'en-IN';
    setVoiceStatus(
      'Listening... Say "Crop Doctor", "Seed Compare", "Weather", "Mandi", "Diary", or "Schemes"'
    );
    recognition.onresult = (event) => {
      const phrase = (event.results?.[0]?.[0]?.transcript || '').toLowerCase();
      setVoiceStatus(`Heard: "${phrase}"`);

      if (
        phrase.includes('seed') ||
        phrase.includes('बीज') ||
        phrase.includes('compare') ||
        phrase.includes('तुलना') ||
        phrase.includes('303')
      ) {
        setActiveModule('seed-compare');
      } else if (
        phrase.includes('doctor') ||
        phrase.includes('डॉक्टर') ||
        phrase.includes('leaf') ||
        phrase.includes('disease') ||
        phrase.includes('बीमारी') ||
        phrase.includes('फसल')
      ) {
        setCropDoctorSection('scanner');
        setActiveModule('crop-doctor');
      } else if (phrase.includes('weather') || phrase.includes('मौसम') || phrase.includes('rain')) {
        setActiveModule('weather');
      } else if (phrase.includes('mandi') || phrase.includes('मंडी') || phrase.includes('price') || phrase.includes('भाव')) {
        setActiveModule('mandi');
      } else if (
        phrase.includes('fertilizer') ||
        phrase.includes('खाद') ||
        phrase.includes('पानी') ||
        phrase.includes('water')
      ) {
        setActiveModule('fertilizers');
      } else if (phrase.includes('diary') || phrase.includes('डायरी') || phrase.includes('खर्च')) {
        setActiveModule('diary');
      } else if (phrase.includes('recommend') || phrase.includes('सुझाव')) {
        setActiveModule('crop-recommend');
      } else if (phrase.includes('profit') || phrase.includes('calculator') || phrase.includes('मुनाफा')) {
        setActiveModule('calculator');
      } else if (phrase.includes('scheme') || phrase.includes('योजना') || phrase.includes('kisan')) {
        setActiveModule('schemes');
      } else if (phrase.includes('assistant') || phrase.includes('help') || phrase.includes('सलाह')) {
        setActiveModule('assistant');
      } else if (phrase.includes('profile') || phrase.includes('प्रोफाइल')) {
        setActiveModule('profile');
      } else if (phrase.includes('home') || phrase.includes('होम')) {
        setActiveModule('home');
      }
      setTimeout(() => setVoiceStatus(null), 3500);
    };
    recognition.onerror = () => {
      setVoiceStatus('Could not hear speech. Please try again.');
      setTimeout(() => setVoiceStatus(null), 3000);
    };
    try {
      recognition.start();
    } catch {
      setVoiceStatus(null);
    }
  };

  const t = TRANSLATIONS[language];

  return (
    <div className="min-h-screen bg-[#FAFBF9] text-[#0B2415] flex flex-col pb-20 md:pb-0">
      {showSplash && <SplashScreen language={language} onComplete={() => setShowSplash(false)} />}

      {/* Strict 3-Zone Top Bar Contract — Dark Emerald Green & Gold Branding */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#063B1A] border-b border-[#D4AF37]/45 shadow-sm">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Logo + Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveModule('home')}
            className="flex items-center gap-2.5 sm:gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <BrandLogo size="sm" />
            <div className="flex flex-col leading-none">
              <span className="font-editorial text-sm sm:text-base font-bold tracking-tight text-[#FAF8F2] group-hover:text-[#F3D37A] transition-colors">
                Agriculture for Farmer
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-[#F3D37A] tracking-wide mt-0.5">
                Smart Farming
              </span>
            </div>
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#DCEADF]">
            <button
              type="button"
              onClick={() => setActiveModule('home')}
              className={`hover:text-[#F3D37A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'home'
                  ? 'text-[#F3D37A] font-semibold underline decoration-[#D4AF37] underline-offset-8'
                  : ''
              }`}
            >
              {t.navHome}
            </button>
            <button
              type="button"
              onClick={() => handleSelectModule('crop-doctor', 'scanner')}
              className={`hover:text-[#F3D37A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'crop-doctor'
                  ? 'text-[#F3D37A] font-semibold underline decoration-[#D4AF37] underline-offset-8'
                  : ''
              }`}
            >
              {t.navCropDoctor}
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('seed-compare')}
              className={`hover:text-[#F3D37A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'seed-compare'
                  ? 'text-[#F3D37A] font-semibold underline decoration-[#D4AF37] underline-offset-8'
                  : ''
              }`}
            >
              {t.navSeedCompare}
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('mandi')}
              className={`hover:text-[#F3D37A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'mandi'
                  ? 'text-[#F3D37A] font-semibold underline decoration-[#D4AF37] underline-offset-8'
                  : ''
              }`}
            >
              {t.navMandi}
            </button>
            <button
              type="button"
              onClick={() => setMoreMenuOpen((v) => !v)}
              className="hover:text-[#F3D37A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navMore}
            </button>
          </nav>

          {/* Zone 3: Primary Gold CTA + Mobile Navigation Menu Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => (user ? setActiveModule('profile') : openAuthModal('login'))}
              className="px-3.5 sm:px-4 py-2 min-h-[40px] bg-[#D4AF37] text-[#042410] text-xs font-bold rounded-xl hover:bg-[#E4C252] transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? t.myProfile : t.signIn}
            </button>
            <button
              type="button"
              onClick={() => setMoreMenuOpen((v) => !v)}
              aria-label="Toggle Navigation Menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0B4621] text-[#FAF8F2] border border-[#D4AF37]/40 cursor-pointer"
            >
              {moreMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Navigation Menu Drawer (Desktop More + Full Mobile Navigation) */}
      {moreMenuOpen && (
        <div className="bg-[#042A12] border-b border-[#D4AF37]/35 shadow-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap gap-2">
            {(
              [
                ['home', t.navHome],
                ['assistant', t.modules.assistant.title],
                ['crop-doctor', t.modules.cropDoctor.title],
                ['seed-compare', t.modules.seedCompare.title],
                ['fertilizers', t.modules.fertilizers.title],
                ['weather', t.modules.weather.title],
                ['mandi', t.modules.mandi.title],
                ['schemes', t.modules.schemes.title],
                ['diary', t.modules.diary.title],
                ['calculator', t.modules.calculator.title],
                ['crop-recommend', t.modules.cropRecommend.title],
                ['profile', t.myProfile],
                ['subscription', t.proPlanTag],
              ] as Array<[ModuleId, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  handleSelectModule(id);
                  setMoreMenuOpen(false);
                }}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  activeModule === id
                    ? 'bg-[#D4AF37] text-[#042410] border-[#D4AF37]'
                    : 'bg-[#0B4621] hover:bg-[#115C2D] text-[#FAF8F2] border-[#D4AF37]/30'
                }`}
              >
                {label}
              </button>
            ))}
            {!user ? (
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  openAuthModal('register');
                }}
                className="px-3.5 py-2 text-xs font-bold rounded-xl bg-[#FBF6E8] text-[#063B1A] border border-[#D4AF37] cursor-pointer"
              >
                {language === 'hi' || language === 'bho' ? '+ नया किसान पंजीकरण' : '+ Farmer Register'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="px-3.5 py-2 text-xs font-bold rounded-xl bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] cursor-pointer"
              >
                {language === 'hi' || language === 'bho' ? 'लॉगआउट (Logout)' : 'Logout'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Workspace Controls Strip (Below Header) */}
      <div className="border-b border-[#DDE7DF] bg-[#F1F6F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {activeModule !== 'home' ? (
              <button
                type="button"
                onClick={() => setActiveModule('home')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#063B1A] hover:underline underline-offset-4 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.backHome}</span>
              </button>
            ) : (
              <span className="text-xs font-medium text-[#3C5746]">{t.tagline}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#D8E3DA] rounded-xl text-[#0B2415] hover:border-[#C99A2E] transition-colors cursor-pointer"
            >
              {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleVoiceNavigate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-[#D8E3DA] rounded-xl text-[#063B1A] hover:bg-[#FAFBF9] hover:border-[#C99A2E] transition-colors cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5 text-[#C99A2E]" />
              <span>{t.voiceNav}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('subscription')}
              className="px-3 py-1.5 text-xs font-semibold bg-[#FBF6E8] border border-[#D4AF37]/60 rounded-xl text-[#063B1A] hover:bg-[#F5EBD0] transition-colors cursor-pointer"
            >
              {isPro ? 'Pro Active' : '₹21/mo Pro'}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveModule('admin')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#063B1A] text-[#F3D37A] border border-[#D4AF37]/50 rounded-xl cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Panel</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {voiceStatus && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3">
          <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-medium">
            {voiceStatus}
          </div>
        </div>
      )}

      {authError && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3">
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium">
            {authError}
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {!authReady ? (
          <div className="py-16 text-center text-sm text-[#4A6153]">
            Preparing Agriculture for Farmer workspace...
          </div>
        ) : (
          <motion.div
            key={activeModule}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeModule === 'home' && (
              <HomeWorkspace
                language={language}
                userLoggedIn={Boolean(user)}
                profile={profile}
                onSelectModule={handleSelectModule}
                onStartVoiceNav={handleVoiceNavigate}
                onOpenAuth={(mode) => openAuthModal(mode)}
              />
            )}
            {activeModule === 'crop-doctor' && (
              <CropDoctorView
                user={user}
                profile={profile}
                language={language}
                onLanguageChange={(l) => setLanguage(l)}
                diagnoses={diagnoses}
                canUseAi={canUseAi}
                remainingFreeChecks={remainingFreeChecks}
                onOpenSubscription={() => setActiveModule('subscription')}
                onOpenAuth={() => openAuthModal('login')}
                onDiagnosisSaved={() => user && void loadUserRecords(user)}
                initialSection={cropDoctorSection}
              />
            )}
            {activeModule === 'seed-compare' && (
              <SeedComparisonView
                user={user}
                profile={profile}
                language={language}
                canUseAi={canUseAi}
                isAdmin={isAdmin}
                onOpenSubscription={() => setActiveModule('subscription')}
                onOpenAdmin={() => setActiveModule('admin')}
              />
            )}
            {activeModule === 'weather' && <WeatherView profile={profile} language={language} />}
            {activeModule === 'mandi' && (
              <MandiView user={user} profile={profile} language={language} />
            )}
            {activeModule === 'fertilizers' && (
              <FertilizerGuideView guides={guides} language={language} />
            )}
            {activeModule === 'crop-recommend' && (
              <CropRecommendView
                user={user}
                profile={profile}
                language={language}
                canUseAi={canUseAi}
                onOpenSubscription={() => setActiveModule('subscription')}
              />
            )}
            {activeModule === 'calculator' && (
              <ProfitCalculatorView
                user={user}
                savedCalculations={profitCalcs}
                onSaved={() => user && void loadUserRecords(user)}
                onOpenAuth={() => openAuthModal('login')}
              />
            )}
            {activeModule === 'diary' && <FarmingDiaryView language={language} />}
            {activeModule === 'schemes' && (
              <GovtSchemesView
                language={language}
                profile={profile}
                schemes={schemes}
                notifications={notifications}
                isAdmin={isAdmin}
                onOpenAdmin={() => setActiveModule('admin')}
              />
            )}
            {activeModule === 'assistant' && (
              <AskAiAssistantView
                user={user}
                profile={profile}
                language={language}
                canUseAi={canUseAi}
                remainingFreeChecks={remainingFreeChecks}
                onOpenSubscription={() => setActiveModule('subscription')}
              />
            )}
            {activeModule === 'subscription' && (
              <SubscriptionView
                user={user}
                profile={profile}
                payments={payments}
                onUpdated={() => user && void loadUserRecords(user)}
                onOpenAuth={() => openAuthModal('login')}
              />
            )}
            {activeModule === 'profile' && (
              <FarmerProfileView
                user={user}
                profile={profile}
                language={language}
                notifications={notifications}
                onLanguageChange={(l) => setLanguage(l)}
                onSaved={() => user && void loadUserRecords(user)}
                onOpenAuth={(mode) => openAuthModal(mode || 'login')}
                onSignOut={() => void handleLogout()}
              />
            )}
            {activeModule === 'admin' && user && isAdmin && (
              <AdminDashboardView
                user={user}
                onCatalogUpdated={() => void loadPublicCatalog()}
              />
            )}
          </motion.div>
        )}
      </main>

      {/* Branded Farmer Login, OTP & Registration Modal */}
      <AuthScreen
        open={authModalOpen}
        language={language}
        initialMode={authModalMode}
        authError={authError}
        onClose={() => setAuthModalOpen(false)}
        onLanguageChange={(l) => setLanguage(l)}
        onSignIn={handleSignIn}
        onPhoneAuthComplete={handlePhoneAuthComplete}
      />

      {/* Clean Minimal Footer with Brand Logo */}
      <footer className="border-t border-[#D4AF37]/30 bg-[#063B1A] text-[#DCEADF] py-6 px-4 sm:px-6 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <BrandLogo size="xs" />
            <span className="text-[#FAF8F2] font-medium">
              Agriculture for Farmer – Smart Farming · <span className="text-[#F3D37A]">{t.tagline}</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveModule('seed-compare')}
              className="hover:text-[#F3D37A] transition-colors cursor-pointer"
            >
              {language === 'hi' || language === 'bho' ? 'बीज तुलना व मुनाफा' : 'Seed Comparison'}
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('schemes')}
              className="hover:text-[#F3D37A] transition-colors cursor-pointer"
            >
              Govt Schemes
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('fertilizers')}
              className="hover:text-[#F3D37A] transition-colors cursor-pointer"
            >
              Offline Guides
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('subscription')}
              className="text-[#F3D37A] hover:underline transition-colors cursor-pointer"
            >
              Farmer Pro (₹21/mo)
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (Compact <= 15% aggregate height cap, zero store link) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#063B1A]/95 backdrop-blur-md border-t border-[#D4AF37]/40 grid grid-cols-5 items-center">
        {(
          [
            ['home', language === 'hi' || language === 'bho' ? 'होम' : 'Home', Home],
            ['crop-doctor', language === 'hi' || language === 'bho' ? 'डॉक्टर' : 'Doctor', Camera],
            ['seed-compare', language === 'hi' || language === 'bho' ? 'बीज/मुनाफा' : 'Seeds', Scale],
            ['mandi', language === 'hi' || language === 'bho' ? 'मंडी' : 'Mandi', TrendingUp],
            ['weather', language === 'hi' || language === 'bho' ? 'मौसम' : 'Weather', CloudSun],
          ] as Array<[ModuleId, string, typeof Home]>
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => handleSelectModule(id)}
            className={`flex flex-col items-center justify-center h-full text-[10px] font-semibold cursor-pointer ${
              activeModule === id ? 'text-[#F3D37A]' : 'text-[#CFE3D5]'
            }`}
          >
            <Icon className="w-4 h-4 mb-0.5" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SmartFarmingApp />
    </ErrorBoundary>
  );
}
