import { useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { LanguageCode } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function getSpeechLang(lang: LanguageCode): string {
  if (lang === 'hi' || lang === 'bho') return 'hi-IN';
  if (lang === 'mr') return 'mr-IN';
  if (lang === 'pa') return 'pa-IN';
  return 'en-IN';
}

export function VoiceDictateButton({
  language,
  onTranscript,
  label = 'Speak',
}: {
  language: LanguageCode;
  onTranscript: (text: string) => void;
  label?: string;
}) {
  const [listening, setListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleToggle = () => {
    setErrorMsg(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      setErrorMsg('Voice input is not supported in this browser.');
      return;
    }

    const recognition = new RecognitionCtor();
    recognition.lang = getSpeechLang(language);
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript || '';
      if (spoken) {
        onTranscript(spoken);
      }
      setListening(false);
    };
    recognition.onerror = () => {
      setListening(false);
      setErrorMsg('Microphone permission denied or no speech detected.');
    };
    recognition.onend = () => {
      setListening(false);
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
      setErrorMsg('Could not start microphone.');
    }
  };

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={handleToggle}
        className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          listening
            ? 'bg-[#B45309] text-white border-[#B45309]'
            : 'bg-white text-[#14241B] border-[#DCE5DD] hover:bg-[#F1F5F2]'
        }`}
        aria-label={label}
      >
        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#0B4F24]" />}
        <span>{listening ? 'Listening...' : label}</span>
      </button>
      {errorMsg && <span className="text-[11px] text-[#B91C1C] mt-1">{errorMsg}</span>}
    </div>
  );
}

export function SpeakAloudButton({
  text,
  language,
  label = 'Listen',
}: {
  text: string;
  language: LanguageCode;
  label?: string;
}) {
  const [speaking, setSpeaking] = useState(false);

  const toggleSpeak = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = getSpeechLang(language);
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={toggleSpeak}
      className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-[#DCE5DD] bg-white text-[#14241B] hover:bg-[#F1F5F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {speaking ? (
        <VolumeX className="w-4 h-4 text-[#B45309]" />
      ) : (
        <Volume2 className="w-4 h-4 text-[#0B4F24]" />
      )}
      <span>{speaking ? 'Stop Audio' : label}</span>
    </button>
  );
}
