import { useEffect, useState } from 'react';
import { ArrowRight, Sprout, Volume2 } from 'lucide-react';
import { LanguageCode } from '../types';
import { BrandLogo } from './BrandLogo';

export function SplashScreen({
  language,
  onComplete,
}: {
  language: LanguageCode;
  onComplete: () => void;
}) {
  const [progress, setProgress] = useState(18);
  const [speaking, setSpeaking] = useState(false);

  const isHi = language === 'hi' || language === 'bho';

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setProgress(100);
      const t = window.setTimeout(onComplete, 450);
      return () => window.clearTimeout(t);
    }

    const step1 = window.setTimeout(() => setProgress(58), 260);
    const step2 = window.setTimeout(() => setProgress(92), 680);
    const step3 = window.setTimeout(() => setProgress(100), 1050);
    const done = window.setTimeout(onComplete, 1450);

    return () => {
      window.clearTimeout(step1);
      window.clearTimeout(step2);
      window.clearTimeout(step3);
      window.clearTimeout(done);
    };
  }, [onComplete]);

  const handleSpeakIntro = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      isHi
        ? 'Agriculture for Farmer Smart Farming में आपका स्वागत है। स्मार्ट खेती, बेहतर फसल और अधिक मुनाफा।'
        : 'Welcome to Agriculture for Farmer Smart Farming. Smart Farming, Better Harvest, Higher Profit.'
    );
    utter.lang = isHi ? 'hi-IN' : 'en-IN';
    utter.rate = 0.95;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-gradient-to-br from-[#031A0B] via-[#063B1A] to-[#0B4F24] text-[#FAF8F2] flex flex-col items-center justify-between p-6 sm:p-10"
      role="region"
      aria-label="Agriculture for Farmer – Smart Farming Splash Screen"
    >
      <div className="w-full max-w-md flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3D37A]">
          <Sprout className="w-4 h-4" />
          <span>{isHi ? 'भारतीय किसानों का डिजिटल साथी' : 'Indian Farmers Digital Companion'}</span>
        </span>
        <button
          type="button"
          onClick={handleSpeakIntro}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#FAF8F2] border border-[#D4AF37]/40 transition-colors cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-[#F3D37A]" />
          <span>{speaking ? (isHi ? 'बोल रहा है...' : 'Speaking...') : isHi ? 'सुनें' : 'Listen'}</span>
        </button>
      </div>

      <div className="max-w-lg w-full flex flex-col items-center text-center space-y-6 my-auto">
        <div className="p-2 rounded-[28px] bg-[#042410] ring-2 ring-[#D4AF37]/80 shadow-2xl">
          <BrandLogo size="xl" className="ring-0" />
        </div>

        <div className="space-y-2.5">
          <h1 className="font-editorial text-2xl sm:text-4xl font-bold tracking-tight text-[#FAF8F2] text-balance">
            Agriculture for Farmer – Smart Farming
          </h1>
          <p className="text-base sm:text-lg font-semibold text-[#F3D37A]">
            {isHi
              ? 'स्मार्ट खेती, बेहतर फसल, अधिक मुनाफा।'
              : 'Smart Farming, Better Harvest, Higher Profit.'}
          </p>
          <p className="text-xs sm:text-sm text-[#CFE3D5] max-w-md mx-auto leading-relaxed">
            {isHi
              ? 'AI फसल डॉक्टर · मौसम व मंडी भाव · सरकारी योजनाएँ · खेती डायरी'
              : 'AI Crop Doctor · Weather & Mandi Prices · Govt Schemes · Farming Diary'}
          </p>
        </div>

        <div className="w-full max-w-xs space-y-2 pt-2">
          <div className="w-full h-2 rounded-full bg-[#042410] border border-[#D4AF37]/30 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#D4AF37] to-[#F3D37A] transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] font-medium text-[#CFE3D5] tabular-nums">
            {isHi ? `ऐप तैयार हो रहा है (${progress}%)` : `Loading workspace (${progress}%)`}
          </p>
        </div>
      </div>

      <div className="w-full max-w-md flex justify-center pb-2">
        <button
          type="button"
          onClick={onComplete}
          className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#E5C353] text-[#042410] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
        >
          <span>{isHi ? 'आगे बढ़ें' : 'Continue to App'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
