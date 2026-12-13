import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  KeyRound,
  Loader2,
  Phone,
  ShieldCheck,
  UserPlus,
  Volume2,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  ConfirmationResult,
  createPhoneRecaptcha,
  RecaptchaVerifier,
  sendMobileOtp,
  sendRecoveryEmail,
} from '../firebase';
import { INDIAN_STATES_DISTRICTS } from '../data/agriCatalog';
import { LANGUAGE_LABELS } from '../data/i18n';
import { LanguageCode } from '../types';
import { BrandLogo } from './BrandLogo';

export interface PendingRegistration {
  fullName: string;
  mobile: string;
  village: string;
  state: string;
  district: string;
  language: LanguageCode;
}

type AuthTabMode = 'login' | 'register' | 'recovery';

function formatPhoneAuthError(err: unknown, isHi: boolean): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');

  if (code.includes('operation-not-allowed') || msg.includes('operation-not-allowed')) {
    return isHi
      ? 'Firebase Console में Mobile OTP (Phone Sign-In) अभी चालू नहीं है। कृपया Firebase Console → Authentication → Sign-in method में Phone चालू करें, या नीचे "Google से सुरक्षित लॉगिन" बटन का उपयोग करें।'
      : 'Mobile OTP (Phone Sign-In) is not enabled in Firebase Console yet. Enable Authentication → Sign-in method → Phone in Firebase Console, or use "Sign In Securely with Google" below.';
  }
  if (code.includes('billing-not-enabled') || msg.includes('billing-not-enabled')) {
    return isHi
      ? 'लाइव SMS OTP के लिए Firebase Console में Phone टेस्ट नंबर जोड़ें (या Phone बिलिंग सक्रिय करें)। आप अभी "Google से सुरक्षित लॉगिन" से तुरंत खाता बना सकते हैं।'
      : 'Add Phone Test Numbers in Firebase Console (or enable SMS billing) to send live SMS OTPs. You can sign in immediately using Google below.';
  }
  if (code.includes('captcha-check-failed') || code.includes('invalid-app-credential')) {
    return isHi
      ? 'सुरक्षा जाँच (reCAPTCHA) पूरी नहीं हो सकी। कृपया अधिकृत डोमेन जाँचें या नीचे Google से लॉगिन करें।'
      : 'Security reCAPTCHA check failed on this preview domain. Please check Firebase Authorized Domains or sign in with Google below.';
  }
  if (code.includes('invalid-verification-code')) {
    return isHi
      ? 'दर्ज किया गया 6-अंकीय OTP गलत है। कृपया सही OTP जांचकर पुनः प्रयास करें।'
      : 'Invalid 6-digit OTP code. Please check and enter the correct code.';
  }
  if (code.includes('code-expired')) {
    return isHi
      ? 'OTP की समय-सीमा समाप्त हो गई है। कृपया नया OTP भेजें।'
      : 'OTP expired. Please request a new OTP.';
  }
  if (code.includes('too-many-requests')) {
    return isHi
      ? 'बहुत अधिक प्रयास हुए हैं। कृपया कुछ मिनट बाद प्रयास करें या Google से लॉगिन करें।'
      : 'Too many OTP attempts. Please wait a few minutes or sign in with Google.';
  }
  return isHi
    ? `सत्यापन पूरा नहीं हो सका: ${msg}`
    : `Verification could not complete: ${msg}`;
}

export function AuthScreen({
  open,
  language,
  initialMode = 'login',
  authError,
  onClose,
  onLanguageChange,
  onSignIn,
  onPhoneAuthComplete,
}: {
  open: boolean;
  language: LanguageCode;
  initialMode?: AuthTabMode;
  authError: string | null;
  onClose: () => void;
  onLanguageChange?: (lang: LanguageCode) => void;
  onSignIn: (registration?: PendingRegistration) => Promise<void>;
  onPhoneAuthComplete: (user: User, registration?: PendingRegistration) => Promise<void>;
}) {
  const [mode, setMode] = useState<AuthTabMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [village, setVillage] = useState('');
  const [stateName, setStateName] = useState('Bihar');
  const [district, setDistrict] = useState('Patna');
  const [prefLang, setPrefLang] = useState<LanguageCode>(language);

  const [otpInput, setOtpInput] = useState('');
  const [otpStep, setOtpStep] = useState<'enter-phone' | 'verify-otp'>('enter-phone');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setPrefLang(language);
      setLocalError(null);
      setStatusMessage(null);
      setOtpStep('enter-phone');
      setOtpInput('');
      setConfirmationResult(null);
    }
    return () => {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore cleanup errors
        }
        recaptchaRef.current = null;
      }
    };
  }, [open, initialMode, language]);

  if (!open) return null;

  const isHi = prefLang === 'hi' || prefLang === 'bho';
  const districts = INDIAN_STATES_DISTRICTS[stateName] || ['Patna'];
  const cleanDigits = mobile.replace(/\D/g, '').slice(-10);

  const handleVoiceHelp = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    let script = '';
    if (mode === 'register') {
      script = isHi
        ? 'नया किसान खाता बनाने के लिए अपना पूरा नाम, 10 अंकों का मोबाइल नंबर, राज्य, जिला, गाँव और पसंदीदा भाषा चुनें। फिर मोबाइल ओटीपी या गूगल बटन दबाएँ।'
        : 'To create a farmer account, enter your full name, 10-digit mobile number, state, district, village, and preferred language, then tap Send OTP or Google Sign-In.';
    } else if (mode === 'recovery') {
      script = isHi
        ? 'खाता वापस पाने के लिए अपना 10 अंकों का मोबाइल नंबर डालकर ओटीपी मंगाएँ, या अपना पंजीकृत ईमेल डालकर पासवर्ड रीसेट लिंक भेजें।'
        : 'To recover your account, verify your 10-digit mobile number with OTP or enter your email for a password reset link.';
    } else {
      script = isHi
        ? 'लॉगिन करने के लिए अपना 10 अंकों का मोबाइल नंबर डालकर ओटीपी भेजें बटन दबाएँ, या नीचे गूगल से सुरक्षित लॉगिन करें।'
        : 'To log in, enter your 10-digit mobile number and tap Send OTP, or tap Sign In Securely with Google below.';
    }
    const utter = new SpeechSynthesisUtterance(script);
    utter.lang = isHi ? 'hi-IN' : 'en-IN';
    utter.rate = 0.94;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const buildPendingRegistration = (): PendingRegistration => ({
    fullName: (fullName.trim() || (isHi ? 'किसान साथी' : 'Farmer')).slice(0, 120),
    mobile: cleanDigits ? `+91 ${cleanDigits}` : mobile.trim().slice(0, 20),
    village: village.trim().slice(0, 80),
    state: stateName,
    district,
    language: prefLang,
  });

  const handleSendOtp = async () => {
    setLocalError(null);
    setStatusMessage(null);

    if (mode === 'register' && !fullName.trim()) {
      setLocalError(
        isHi ? 'कृपया पहले किसान का पूरा नाम लिखें।' : 'Please enter the farmer full name first.'
      );
      return;
    }
    if (cleanDigits.length !== 10) {
      setLocalError(
        isHi
          ? 'कृपया सही 10 अंकों का भारतीय मोबाइल नंबर लिखें।'
          : 'Please enter a valid 10-digit Indian mobile number.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore
        }
      }
      const verifier = createPhoneRecaptcha('recaptcha-auth-container');
      recaptchaRef.current = verifier;
      const confirmation = await sendMobileOtp(cleanDigits, verifier);
      setConfirmationResult(confirmation);
      setOtpStep('verify-otp');
      setStatusMessage(
        isHi
          ? `+91 ${cleanDigits} पर 6-अंकीय OTP भेजा गया है। कृपया नीचे दर्ज करें।`
          : `6-digit OTP sent to +91 ${cleanDigits}. Please enter it below.`
      );
    } catch (err) {
      setLocalError(formatPhoneAuthError(err, isHi));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!confirmationResult) return;
    setLocalError(null);
    setStatusMessage(null);

    const code = otpInput.replace(/\D/g, '');
    if (code.length !== 6) {
      setLocalError(
        isHi ? 'कृपया पूरा 6 अंकों का OTP लिखें।' : 'Please enter the complete 6-digit OTP.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const cred = await confirmationResult.confirm(code);
      const reg =
        mode === 'register'
          ? buildPendingRegistration()
          : {
              fullName: '',
              mobile: `+91 ${cleanDigits}`,
              village: '',
              state: stateName,
              district,
              language: prefLang,
            };
      await onPhoneAuthComplete(cred.user, reg);
    } catch (err) {
      setLocalError(formatPhoneAuthError(err, isHi));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSubmit = async () => {
    setLocalError(null);
    setStatusMessage(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await onSignIn(buildPendingRegistration());
      } else {
        await onSignIn({
          fullName: '',
          mobile: cleanDigits ? `+91 ${cleanDigits}` : '',
          village: '',
          state: stateName,
          district,
          language: prefLang,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendPasswordReset = async () => {
    setLocalError(null);
    setStatusMessage(null);
    if (!recoveryEmail.trim() || !recoveryEmail.includes('@')) {
      setLocalError(
        isHi
          ? 'कृपया सही पंजीकृत ईमेल पता लिखें।'
          : 'Please enter a valid registered email address.'
      );
      return;
    }
    setSubmitting(true);
    try {
      await sendRecoveryEmail(recoveryEmail);
      setStatusMessage(
        isHi
          ? `${recoveryEmail.trim()} पर पासवर्ड रीसेट लिंक भेज दिया गया है। अपना इनबॉक्स जाँचें।`
          : `Password reset link sent to ${recoveryEmail.trim()}. Please check your inbox.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setLocalError(
        isHi
          ? `पासवर्ड रीसेट ईमेल नहीं भेजा जा सका: ${msg}`
          : `Could not send password reset email: ${msg}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const combinedError = localError || authError;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#031A0B]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Agriculture for Farmer – Login & Registration"
    >
      <div className="w-full max-w-lg rounded-3xl overflow-hidden bg-white border border-[#D4AF37]/45 shadow-2xl my-auto">
        {/* Dark Emerald & Gold Brand Header */}
        <div className="relative bg-gradient-to-br from-[#042410] via-[#063B1A] to-[#0B4F24] px-6 pt-6 pb-5 text-center border-b border-[#D4AF37]/45">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={handleVoiceHelp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-white/10 hover:bg-white/20 text-[#F3D37A] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{speaking ? (isHi ? 'बोल रहा है...' : 'Speaking...') : isHi ? 'बोलकर सुनें' : 'Voice Help'}</span>
            </button>

            <div className="flex items-center gap-2">
              <select
                aria-label="Preferred Language"
                value={prefLang}
                onChange={(e) => {
                  const next = e.target.value as LanguageCode;
                  setPrefLang(next);
                  onLanguageChange?.(next);
                }}
                className="px-2.5 py-1.5 min-h-[36px] rounded-xl bg-[#042410] text-[#FAF8F2] border border-[#D4AF37]/45 text-xs font-semibold cursor-pointer"
              >
                {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF8F2] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex justify-center">
            <BrandLogo size="lg" className="ring-2 ring-[#D4AF37] shadow-lg" />
          </div>

          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#FAF8F2] mt-3">
            Agriculture for Farmer – Smart Farming
          </h2>
          <p className="text-xs font-semibold tracking-wide text-[#F3D37A] mt-0.5">
            {isHi
              ? 'किसान लॉगिन · नया पंजीकरण · OTP व खाता रिकवरी'
              : 'Farmer Login · Registration · OTP & Account Recovery'}
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {/* 3-Tab Switch: Login / Registration / Account Recovery */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#EFF5F0] border border-[#DCE6DE] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setOtpStep('enter-phone');
                setLocalError(null);
                setStatusMessage(null);
              }}
              className={`py-2.5 px-2 min-h-[44px] text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#063B1A] text-[#F3D37A] shadow-sm'
                  : 'text-[#3F5949] hover:text-[#063B1A]'
              }`}
            >
              {isHi ? 'लॉगिन (OTP)' : 'Login (OTP)'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setOtpStep('enter-phone');
                setLocalError(null);
                setStatusMessage(null);
              }}
              className={`py-2.5 px-2 min-h-[44px] text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#063B1A] text-[#F3D37A] shadow-sm'
                  : 'text-[#3F5949] hover:text-[#063B1A]'
              }`}
            >
              {isHi ? 'नया पंजीकरण' : 'Register'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('recovery');
                setOtpStep('enter-phone');
                setLocalError(null);
                setStatusMessage(null);
              }}
              className={`py-2.5 px-2 min-h-[44px] text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                mode === 'recovery'
                  ? 'bg-[#063B1A] text-[#F3D37A] shadow-sm'
                  : 'text-[#3F5949] hover:text-[#063B1A]'
              }`}
            >
              {isHi ? 'रिकवरी / भूल गए?' : 'Recovery'}
            </button>
          </div>

          {combinedError && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium leading-relaxed">
              {combinedError}
            </div>
          )}

          {statusMessage && (
            <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-medium flex items-start gap-2 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* REGISTRATION DETAILS */}
          {mode === 'register' && otpStep === 'enter-phone' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
                    {isHi ? 'किसान का पूरा नाम *' : 'Farmer Full Name *'}
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isHi ? 'जैसे: रमेश कुमार' : 'e.g., Ramesh Kumar'}
                    className="w-full px-3.5 py-2.5 min-h-[46px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl focus:outline-none focus:border-[#063B1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
                    {isHi ? 'मोबाइल नंबर (+91) *' : 'Mobile Number (+91) *'}
                  </label>
                  <div className="flex items-center bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl overflow-hidden focus-within:border-[#063B1A]">
                    <span className="px-3 py-2.5 text-xs font-bold text-[#063B1A] bg-[#EFF5F0] border-r border-[#D8E3DA]">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="98XXXXXXXX"
                      className="w-full px-3 py-2.5 min-h-[46px] text-sm bg-transparent focus:outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
                    {isHi ? 'राज्य (State)' : 'State'}
                  </label>
                  <select
                    value={stateName}
                    onChange={(e) => {
                      const nextState = e.target.value;
                      setStateName(nextState);
                      setDistrict(INDIAN_STATES_DISTRICTS[nextState]?.[0] || '');
                    }}
                    className="w-full px-3 py-2.5 min-h-[46px] text-xs font-medium bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl focus:outline-none focus:border-[#063B1A]"
                  >
                    {Object.keys(INDIAN_STATES_DISTRICTS).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
                    {isHi ? 'जिला (District)' : 'District'}
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[46px] text-xs font-medium bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl focus:outline-none focus:border-[#063B1A]"
                  >
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
                    {isHi ? 'गाँव / ग्राम (Village)' : 'Village'}
                  </label>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder={isHi ? 'गाँव का नाम' : 'Village name'}
                    className="w-full px-3.5 py-2.5 min-h-[46px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl focus:outline-none focus:border-[#063B1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
                    {isHi ? 'पसंदीदा भाषा' : 'Preferred Language'}
                  </label>
                  <select
                    value={prefLang}
                    onChange={(e) => {
                      const next = e.target.value as LanguageCode;
                      setPrefLang(next);
                      onLanguageChange?.(next);
                    }}
                    className="w-full px-3 py-2.5 min-h-[46px] text-xs font-medium bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl focus:outline-none focus:border-[#063B1A]"
                  >
                    {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                      <option key={code} value={code}>
                        {LANGUAGE_LABELS[code]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* MOBILE NUMBER + OTP LOGIN / RECOVERY */}
          {(mode === 'login' || mode === 'recovery') && otpStep === 'enter-phone' && (
            <div className="p-4 rounded-2xl bg-[#F4F8F4] border border-[#DCE6DE] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#063B1A]">
                <Phone className="w-4 h-4 text-[#0F5C2B]" />
                <span>
                  {mode === 'recovery'
                    ? isHi
                      ? 'विकल्प 1: पंजीकृत मोबाइल नंबर और OTP से खाता वापस पाएँ'
                      : 'Option 1: Recover Account via Mobile Number & OTP'
                    : isHi
                      ? 'मोबाइल नंबर और OTP से तुरंत लॉगिन करें'
                      : 'Sign In with Mobile Number & OTP'}
                </span>
              </div>

              <div className="flex items-center bg-white border border-[#D8E3DA] rounded-xl overflow-hidden focus-within:border-[#063B1A]">
                <span className="px-3.5 py-3 text-sm font-bold text-[#063B1A] bg-[#EFF5F0] border-r border-[#D8E3DA]">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder={isHi ? '10 अंकों का मोबाइल नंबर लिखें' : 'Enter 10-digit mobile number'}
                  className="w-full px-3.5 py-3 min-h-[48px] text-sm bg-transparent focus:outline-none font-mono"
                />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSendOtp()}
                className="w-full min-h-[48px] px-5 py-3 bg-[#063B1A] text-[#F3D37A] hover:bg-[#094D23] font-bold text-sm rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                <span>{isHi ? 'मोबाइल पर OTP भेजें' : 'Send Mobile OTP'}</span>
              </button>
            </div>
          )}

          {/* OTP VERIFICATION STEP (Applies to Login, Register, or Recovery) */}
          {otpStep === 'verify-otp' && (
            <div className="p-4 rounded-2xl bg-[#F4F8F4] border border-[#063B1A]/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#063B1A]">
                  {isHi ? `+91 ${cleanDigits} पर भेजा गया OTP लिखें` : `Enter OTP sent to +91 ${cleanDigits}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep('enter-phone');
                    setOtpInput('');
                    setLocalError(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#063B1A] underline cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>{isHi ? 'नंबर बदलें' : 'Change Number'}</span>
                </button>
              </div>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder={isHi ? '6 अंकों का OTP यहाँ लिखें' : 'Enter 6-digit OTP'}
                className="w-full px-4 py-3 min-h-[48px] text-center tracking-[0.35em] text-lg font-bold font-mono bg-white border border-[#D8E3DA] rounded-xl focus:outline-none focus:border-[#063B1A]"
              />

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleVerifyOtp()}
                className="w-full min-h-[48px] px-5 py-3 bg-[#063B1A] text-[#F3D37A] hover:bg-[#094D23] font-bold text-sm rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>{isHi ? 'OTP सत्यापित करें और लॉगिन करें' : 'Verify OTP & Enter Dashboard'}</span>
              </button>
            </div>
          )}

          {/* REGISTRATION OTP ACTION BUTTON */}
          {mode === 'register' && otpStep === 'enter-phone' && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSendOtp()}
              className="w-full min-h-[48px] px-5 py-3 bg-[#063B1A] text-[#F3D37A] border border-[#D4AF37]/60 hover:bg-[#094D23] font-bold text-sm rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Phone className="w-4 h-4" />
              )}
              <span>
                {isHi ? 'मोबाइल OTP भेजकर पंजीकरण पूरा करें' : 'Verify Mobile OTP & Register'}
              </span>
            </button>
          )}

          {/* EMAIL PASSWORD RESET OPTION IN RECOVERY MODE */}
          {mode === 'recovery' && otpStep === 'enter-phone' && (
            <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DCE6DE] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1E3B29]">
                <HelpCircle className="w-4 h-4 text-[#9E781E]" />
                <span>
                  {isHi
                    ? 'विकल्प 2: ईमेल द्वारा पासवर्ड रीसेट लिंक प्राप्त करें'
                    : 'Option 2: Send Password Reset Email'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="farmer@example.com"
                  className="flex-1 px-3.5 py-2.5 min-h-[44px] text-sm bg-white border border-[#D8E3DA] rounded-xl focus:outline-none focus:border-[#063B1A]"
                />
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSendPasswordReset()}
                  className="px-4 py-2.5 min-h-[44px] bg-[#FBF6E8] border border-[#D4AF37] text-[#063B1A] text-xs font-bold rounded-xl hover:bg-[#F5EBD0] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isHi ? 'रीसेट लिंक भेजें' : 'Send Reset Link'}
                </button>
              </div>
              <p className="text-[11px] text-[#526B5C]">
                {isHi
                  ? 'यदि आपने Google खाते से लॉगिन किया था, तो बिना पासवर्ड के सीधे नीचे दिए "Google से सुरक्षित लॉगिन" बटन का उपयोग करें।'
                  : 'If you signed in with Google previously, simply use "Sign In Securely with Google" below — no password needed.'}
              </p>
            </div>
          )}

          {/* DIVIDER + INSTANT GOOGLE SIGN IN */}
          {otpStep === 'enter-phone' && (
            <>
              <div className="flex items-center gap-3 text-[11px] text-[#6B8273] font-medium">
                <div className="h-px flex-1 bg-[#DCE6DE]" />
                <span>{isHi ? 'या तुरंत प्रवेश करें' : 'OR INSTANT SECURE ACCESS'}</span>
                <div className="h-px flex-1 bg-[#DCE6DE]" />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleGoogleSubmit()}
                className="w-full min-h-[48px] px-5 py-3 bg-[#FBF6E8] text-[#063B1A] border border-[#D4AF37] hover:bg-[#F5EBD0] font-bold text-sm rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#063B1A]" />
                ) : mode === 'register' ? (
                  <UserPlus className="w-4 h-4 text-[#063B1A]" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-[#063B1A]" />
                )}
                <span>
                  {mode === 'register'
                    ? isHi
                      ? 'Google से नया पंजीकरण पूरा करें'
                      : 'Complete Registration with Google'
                    : isHi
                      ? 'Google से सुरक्षित लॉगिन करें'
                      : 'Sign In Securely with Google'}
                </span>
              </button>
            </>
          )}

          {/* Invisible reCAPTCHA anchor */}
          <div id="recaptcha-auth-container" />

          <p className="text-[11px] text-center text-[#526B5C]">
            {isHi
              ? 'Firebase Authentication द्वारा सुरक्षित · आपका खेती डेटा पूरी तरह निजी रहता है'
              : 'Secured by Firebase Authentication · Your farming records stay private'}
          </p>
        </div>
      </div>
    </div>
  );
}
