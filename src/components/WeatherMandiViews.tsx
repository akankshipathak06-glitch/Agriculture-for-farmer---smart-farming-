import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudOff,
  CloudRain,
  CloudSun,
  Compass,
  Droplets,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  Sun,
  TrendingDown,
  TrendingUp,
  WifiOff,
  Wind,
} from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import {
  BIHAR_DISTRICT_META,
  DISTRICT_MANDIS_DIRECTORY,
  INDIAN_STATES_DISTRICTS,
  MANDI_CROP_CATALOG,
} from '../data/agriCatalog';
import {
  findLocalIndianPlaceMatches,
  HINDI_STATE_NAMES,
  INDIA_STATES_AND_UTS,
} from '../data/indiaLocations';
import { FarmerProfile, LanguageCode } from '../types';

interface WeatherHourlySlot {
  timeIst: string;
  dateIst: string;
  temperatureC: number;
  rainProbPercent: number;
  rainMm: number;
  windSpeedKmh: number;
  cloudCoverPercent: number;
  weatherCode?: number;
}

interface WeatherDaySlot {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  rainMm: number;
  rainProbPercent: number;
  windMaxKmh: number;
  weatherCode?: number;
  conditionText?: string;
  conditionTextHi?: string;
}

interface WeatherPayload {
  connected?: boolean;
  isLive?: boolean;
  isCachedOldData?: boolean;
  cachedSavedAtIso?: string;
  location: string;
  locationHi?: string;
  state?: string;
  district?: string;
  latitude?: number;
  longitude?: number;
  source: string;
  sourceDetails?: {
    imdStatus?: string;
    openWeatherStatus?: string;
    geocodeSource?: string;
  };
  updatedAt: string;
  current: {
    temperatureC: number;
    feelsLikeC?: number;
    tempMaxTodayC?: number | null;
    tempMinTodayC?: number | null;
    humidityPercent: number;
    precipitationMm: number;
    rainProbTodayPercent?: number | null;
    windSpeedKmh: number;
    windDirectionDeg?: number | null;
    windDirectionLabel?: string;
    windDirectionLabelHi?: string;
    cloudCoverPercent?: number;
    weatherCode: number;
    conditionText?: string;
    conditionTextHi?: string;
  };
  hourly24h?: WeatherHourlySlot[];
  forecast5Day?: WeatherDaySlot[];
  forecast7Day: WeatherDaySlot[];
  alerts: Array<{
    level: 'high' | 'moderate';
    title: string;
    titleHi?: string;
    advice: string;
    adviceHi?: string;
  }>;
  farmingAdvice: string[];
  farmingAdviceHi?: string[];
}

interface SearchSuggestion {
  id: string;
  label: string;
  labelHi: string;
  district: string;
  state: string;
  lat?: number;
  lon?: number;
  source: string;
}

interface AiWeatherAdvicePayload {
  irrigationAdvice: string;
  windSafetyAdvice: string;
  temperatureAdvice: string;
  humidityPrecaution: string;
  favorableWorkWindow: string;
  disclaimer: string;
}

const WEATHER_CACHE_KEY = 'aff_weather_cache_v2';

// Safe HTTP + Content-Type + JSON guard (prevents Unexpected token '<' on HTML/text error responses)
async function safeClientFetchJson<T>(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<{
  ok: boolean;
  status: number;
  data: T | null;
  errorMsg?: string;
  errorCode?: string;
}> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), options.timeoutMs ?? 10000);
  try {
    const resp = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    const rawText = await resp.text();
    const trimmed = rawText.trim();

    if (
      !trimmed ||
      trimmed.startsWith('<!') ||
      trimmed.startsWith('<html') ||
      trimmed.startsWith('<HTML') ||
      (contentType.includes('text/html') && !trimmed.startsWith('{') && !trimmed.startsWith('['))
    ) {
      return {
        ok: false,
        status: resp.status,
        data: null,
        errorCode: 'SERVER_ERROR',
        errorMsg: `सर्वर से अमान्य HTML उत्तर मिला (HTTP ${resp.status})। कृपया पुनः प्रयास करें।`,
      };
    }

    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
      return {
        ok: false,
        status: resp.status,
        data: null,
        errorCode: 'SERVER_ERROR',
        errorMsg: `सर्वर से अमान्य टेक्स्ट उत्तर प्राप्त हुआ (HTTP ${resp.status})।`,
      };
    }

    let parsed: T;
    try {
      parsed = JSON.parse(trimmed) as T;
    } catch {
      return {
        ok: false,
        status: resp.status,
        data: null,
        errorCode: 'INVALID_JSON',
        errorMsg: 'मौसम डेटा पढ़ने (JSON Parse) में समस्या आई।',
      };
    }

    return {
      ok: resp.ok,
      status: resp.status,
      data: parsed,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        data: null,
        errorCode: 'NETWORK_TIMEOUT',
        errorMsg: 'मौसम सर्वर ने समय पर उत्तर नहीं दिया (Timeout)। कृपया इंटरनेट जांचकर पुनः प्रयास करें।',
      };
    }
    return {
      ok: false,
      status: 0,
      data: null,
      errorCode: 'NETWORK_ERROR',
      errorMsg: 'इंटरनेट कनेक्शन नहीं मिल रहा या नेटवर्क अस्थायी रूप से बंद है।',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function isValidWeatherPayload(data: unknown): data is WeatherPayload {
  if (!data || typeof data !== 'object') return false;
  const w = data as WeatherPayload;
  if (!w.current || typeof w.current.temperatureC !== 'number' || !Number.isFinite(w.current.temperatureC)) {
    return false;
  }
  if (typeof w.current.humidityPercent !== 'number' || typeof w.current.windSpeedKmh !== 'number') {
    return false;
  }
  const days = w.forecast5Day || w.forecast7Day || [];
  return Array.isArray(days) && days.length > 0 && typeof w.location === 'string' && w.location.length > 0;
}

function describeWeatherCode(
  code: number | undefined,
  hi: boolean,
  customHi?: string,
  customEn?: string
): string {
  if (hi && customHi && customHi.trim().length > 0) return customHi.trim();
  if (!hi && customEn && customEn.trim().length > 0) return customEn.trim();
  if (code === undefined || code === null) return hi ? 'सामान्य मौसम' : 'Normal Weather';
  if (code === 0) return hi ? 'साफ़ आसमान और धूप' : 'Clear Sky & Sunny';
  if (code === 1) return hi ? 'मुख्यतः साफ़ आसमान' : 'Mainly Clear';
  if (code === 2 || code === 801 || code === 802) return hi ? 'हल्के बादल' : 'Partly Cloudy';
  if (code === 3 || code === 803 || code === 804) return hi ? 'घने बादल' : 'Overcast Clouds';
  if (code === 45 || code === 48 || (code >= 700 && code < 800)) return hi ? 'कोहरा / धुंध' : 'Fog / Haze';
  if ((code >= 51 && code <= 57) || (code >= 300 && code < 400)) return hi ? 'हल्की फुहार' : 'Light Drizzle';
  if ((code >= 61 && code <= 67) || (code >= 500 && code < 600)) return hi ? 'बारिश' : 'Rain';
  if (code >= 80 && code <= 82) return hi ? 'बारिश की बौछारें' : 'Rain Showers';
  if (code >= 95 || (code >= 200 && code < 300)) return hi ? 'गरज-चमक के साथ बारिश' : 'Thunderstorm';
  return hi ? 'सामान्य मौसम' : 'Moderate Weather';
}

function WeatherConditionIcon({
  code,
  className = 'w-6 h-6',
}: {
  code?: number;
  className?: string;
}) {
  if (code === undefined || code === null || code === 0 || code === 1 || code === 800) {
    return <Sun className={`${className} text-[#D97706]`} />;
  }
  if (code >= 95 || (code >= 200 && code < 300)) {
    return <CloudLightning className={`${className} text-[#7C2D12]`} />;
  }
  if (
    (code >= 51 && code <= 86) ||
    (code >= 300 && code < 600)
  ) {
    return <CloudRain className={`${className} text-[#0369A1]`} />;
  }
  if (code === 45 || code === 48 || (code >= 700 && code < 800)) {
    return <CloudFog className={`${className} text-[#64748B]`} />;
  }
  if (code === 2 || code === 801 || code === 802) {
    return <CloudSun className={`${className} text-[#B45309]`} />;
  }
  return <Cloud className={`${className} text-[#475569]`} />;
}

function formatDayLabel(dateStr: string, index: number, hi: boolean): string {
  if (index === 0) return hi ? 'आज' : 'Today';
  if (index === 1) return hi ? 'कल' : 'Tomorrow';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr.slice(5);
  return parsed.toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function readWeatherCacheMap(): Record<string, WeatherPayload> {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, WeatherPayload>) : {};
  } catch {
    return {};
  }
}

function saveWeatherToCache(cacheKey: string, payload: WeatherPayload) {
  try {
    const currentMap = readWeatherCacheMap();
    const stamped: WeatherPayload = {
      ...payload,
      cachedSavedAtIso: new Date().toISOString(),
    };
    currentMap[cacheKey] = stamped;
    currentMap.__last__ = stamped;
    // Cap stored keys to avoid bloating localStorage
    const keys = Object.keys(currentMap).filter((k) => k !== '__last__');
    if (keys.length > 15) {
      delete currentMap[keys[0]];
    }
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(currentMap));
  } catch {
    // Ignore storage quota issues
  }
}

export function WeatherView({
  profile,
  language = 'en',
}: {
  profile: FarmerProfile | null;
  language?: LanguageCode;
}) {
  const [selectedState, setSelectedState] = useState(profile?.state || 'Bihar');
  const [selectedDistrict, setSelectedDistrict] = useState(profile?.district || 'Patna');
  const [villageName, setVillageName] = useState(profile?.village || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [displayHi, setDisplayHi] = useState(
    language === 'hi' || language === 'bho' || (profile?.state || 'Bihar') === 'Bihar'
  );
  const [gpsPromptOpen, setGpsPromptOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<string | null>(null);
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [aiAdvice, setAiAdvice] = useState<AiWeatherAdvicePayload | null>(null);
  const [aiAdviceLoading, setAiAdviceLoading] = useState(false);
  const [aiAdviceError, setAiAdviceError] = useState<string | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  const buildCacheKey = (opts: {
    state?: string;
    district?: string;
    village?: string;
    place?: string;
    lat?: number;
    lon?: number;
  }) => {
    if (opts.lat !== undefined && opts.lon !== undefined) {
      return `coord_${opts.lat.toFixed(2)}_${opts.lon.toFixed(2)}`;
    }
    return [opts.state || '', opts.district || '', opts.village || '', opts.place || '']
      .join('__')
      .toLowerCase();
  };

  const loadWeather = async (opts: {
    state?: string;
    district?: string;
    village?: string;
    lat?: number;
    lon?: number;
    place?: string;
  }) => {
    setLoading(true);
    setErrorMsg(null);
    setErrorKind(null);
    setAiAdvice(null);
    setAiAdviceError(null);
    setShowSuggestions(false);

    const cacheKey = buildCacheKey(opts);

    try {
      const params = new URLSearchParams();
      if (opts.lat !== undefined && opts.lon !== undefined) {
        params.set('lat', String(opts.lat));
        params.set('lon', String(opts.lon));
      }
      if (opts.state) params.set('state', opts.state);
      if (opts.district) {
        params.set('district', opts.district);
        if (opts.state === 'Bihar' && BIHAR_DISTRICT_META[opts.district]) {
          params.set('geoQuery', BIHAR_DISTRICT_META[opts.district].geoQuery);
        }
      }
      if (opts.village?.trim()) params.set('village', opts.village.trim());
      if (opts.place?.trim()) params.set('place', opts.place.trim());

      const res = await safeClientFetchJson<
        WeatherPayload & { error?: string; errorEn?: string; errorCode?: string }
      >(`/api/weather?${params.toString()}`, { timeoutMs: 11000 });

      if (!res.ok || !res.data || res.data.connected === false) {
        const code = res.data?.errorCode || res.errorCode || 'SERVER_ERROR';
        setErrorKind(code);
        const msg = displayHi
          ? res.data?.error || res.errorMsg || 'लाइव मौसम डेटा लोड नहीं हो सका।'
          : res.data?.errorEn || res.data?.error || res.errorMsg || 'Unable to load weather.';

        // Strictly show cached OLD DATA only on network/server outages (NOT when location name itself is invalid)
        if (code !== 'INVALID_LOCATION') {
          const cacheMap = readWeatherCacheMap();
          const cached = cacheMap[cacheKey] || (!navigator.onLine ? cacheMap.__last__ : null);
          if (cached && isValidWeatherPayload(cached)) {
            setWeather({ ...cached, isLive: false, isCachedOldData: true });
            setErrorMsg(msg);
            return;
          }
        }
        setWeather(null);
        setErrorMsg(msg);
        return;
      }

      if (!isValidWeatherPayload(res.data)) {
        setErrorKind('INVALID_UPSTREAM_DATA');
        setWeather(null);
        setErrorMsg(
          displayHi
            ? 'मौसम सर्वर से अधूरा डेटा मिला है। गलत जानकारी दिखाने के बजाय इसे रोका गया है।'
            : 'Incomplete telemetry returned by server; refusing to show partial values.'
        );
        return;
      }

      const fresh: WeatherPayload = { ...res.data, isLive: true, isCachedOldData: false };
      setWeather(fresh);
      saveWeatherToCache(cacheKey, fresh);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWeather({
      state: selectedState,
      district: selectedDistrict,
      village: villageName,
    });
  }, []);

  // Close search suggestions on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Debounced bilingual All-India autocomplete search
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setSearchLoading(false);
      return;
    }

    // Immediate local bilingual matches while live backend results arrive
    const localImmediate: SearchSuggestion[] = findLocalIndianPlaceMatches(q).map((m, idx) => ({
      id: `local_fast_${idx}_${m.district}`,
      label: m.label,
      labelHi: m.labelHi,
      district: m.district,
      state: m.state,
      lat: m.lat,
      lon: m.lon,
      source: 'India District Directory',
    }));
    if (localImmediate.length > 0) {
      setSuggestions(localImmediate);
      setShowSuggestions(true);
    }

    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      const res = await safeClientFetchJson<{ suggestions?: SearchSuggestion[] }>(
        `/api/weather/search?q=${encodeURIComponent(q)}`,
        { timeoutMs: 6500 }
      );
      setSearchLoading(false);
      if (res.ok && Array.isArray(res.data?.suggestions) && res.data.suggestions.length > 0) {
        setSuggestions(res.data.suggestions);
        setShowSuggestions(true);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectSuggestion = (s: SearchSuggestion) => {
    setSearchQuery(displayHi ? s.labelHi : s.label);
    setShowSuggestions(false);

    // Sync state & district dropdown if present in our 28+8 index
    if (INDIAN_STATES_DISTRICTS[s.state]) {
      setSelectedState(s.state);
      if (INDIAN_STATES_DISTRICTS[s.state].includes(s.district)) {
        setSelectedDistrict(s.district);
      }
    }
    setVillageName('');

    void loadWeather({
      state: s.state,
      district: s.district,
      place: s.label,
      lat: s.lat,
      lon: s.lon,
    });
  };

  const handleManualSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    const localTop = findLocalIndianPlaceMatches(q)[0];
    if (localTop) {
      if (INDIAN_STATES_DISTRICTS[localTop.state]) {
        setSelectedState(localTop.state);
        if (INDIAN_STATES_DISTRICTS[localTop.state].includes(localTop.district)) {
          setSelectedDistrict(localTop.district);
        }
      }
      void loadWeather({
        state: localTop.state,
        district: localTop.district,
        place: localTop.label,
        lat: localTop.lat,
        lon: localTop.lon,
      });
      return;
    }

    void loadWeather({
      place: q,
    });
  };

  const handleUseGps = () => {
    setGpsPromptOpen(false);
    if (!navigator.geolocation) {
      setErrorMsg(
        displayHi
          ? 'आपके ब्राउज़र में GPS लोकेशन उपलब्ध नहीं है।'
          : 'Geolocation is not supported in your browser.'
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void loadWeather({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          place: displayHi ? 'आपके खेत की GPS लोकेशन' : 'Your Farm GPS Location',
        });
      },
      () => {
        setErrorMsg(
          displayHi
            ? 'लोकेशन अनुमति नहीं मिली। कृपया ऊपर से अपना राज्य और जिला चुनें या नाम लिखकर खोजें।'
            : 'Location permission denied. Select your State & District or search above.'
        );
      }
    );
  };

  const handleRequestAiAdvice = async () => {
    if (!weather) return;
    setAiAdviceLoading(true);
    setAiAdviceError(null);
    const res = await safeClientFetchJson<AiWeatherAdvicePayload & { error?: string }>(
      '/api/weather/ai-advice',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: weather.location,
          cropName: profile?.mainCrops?.[0] || '',
          language: displayHi ? 'hi' : 'en',
          current: weather.current,
          forecast5Day: weather.forecast5Day || weather.forecast7Day,
        }),
        timeoutMs: 12000,
      }
    );
    setAiAdviceLoading(false);
    if (!res.ok || !res.data || !res.data.irrigationAdvice) {
      setAiAdviceError(
        res.data?.error ||
          res.errorMsg ||
          (displayHi
            ? 'AI मौसम सलाह अभी लोड नहीं हो सकी। ऊपर दी गई मौसम चेतावनी देखें।'
            : 'Could not load detailed AI advisory right now.')
      );
      return;
    }
    setAiAdvice(res.data);
  };

  const districts = INDIAN_STATES_DISTRICTS[selectedState] || [];
  const visibleForecast = weather
    ? (weather.forecast5Day || weather.forecast7Day || []).slice(0, 5)
    : [];
  const hourlyList = weather?.hourly24h || [];
  const todayRainProb =
    weather?.current.rainProbTodayPercent ?? visibleForecast[0]?.rainProbPercent ?? 0;

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-3xl p-5 sm:p-8 space-y-6 border border-[#D4AF37]/35">
        {/* Header Bar */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#445E4E] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#063B1A]" />
              <span>
                {displayHi
                  ? 'All-India 28 राज्य + 8 केंद्र शासित प्रदेश · सुरक्षित लाइव मौसम प्रणाली'
                  : 'All-India 28 States + 8 UTs · Verified Real-Time Meteorological System'}
              </span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2415] mt-1">
              {displayHi
                ? 'संपूर्ण भारत कृषि Weather Dashboard'
                : 'All-India Smart Agriculture Weather'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGpsPromptOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] bg-[#FBF6E8] text-[#063B1A] border border-[#D4AF37]/60 text-xs font-bold rounded-xl hover:bg-[#F5EBD0] transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#9E781E]" />
              <span>{displayHi ? 'खेत का GPS' : 'Farm GPS'}</span>
            </button>

            <div className="inline-flex p-1 bg-[#EFF5F0] border border-[#DCE5DD] rounded-xl">
              <button
                type="button"
                onClick={() => setDisplayHi(true)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                  displayHi ? 'bg-[#063B1A] text-[#F3D37A]' : 'text-[#445E4E]'
                }`}
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => setDisplayHi(false)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                  !displayHi ? 'bg-[#063B1A] text-[#F3D37A]' : 'text-[#445E4E]'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>

        {/* TOP PROMINENT ALL-INDIA DISTRICT / TOWN / VILLAGE SEARCH BAR */}
        <div ref={searchBoxRef} className="relative">
          <form onSubmit={handleManualSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#445E4E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                placeholder={
                  displayHi
                    ? 'कोई भी जिला, शहर, कस्बा या गाँव खोजें (जैसे: पूर्वी चंपारण, मोतिहारी, पटना, लखनऊ, जयपुर, बेंगलुरु, गुवाहाटी...)'
                    : 'Search any Indian District, City, Town, or Village (e.g., East Champaran, Patna, Lucknow, Jaipur, Bengaluru, Guwahati...)'
                }
                className="w-full pl-10 pr-10 py-3 min-h-[48px] text-sm bg-[#FAFBF9] border-2 border-[#DCE5DD] rounded-xl focus:outline-none focus:border-[#063B1A]"
              />
              {searchLoading && (
                <Loader2 className="w-4 h-4 animate-spin text-[#063B1A] absolute right-3.5 top-1/2 -translate-y-1/2" />
              )}
            </div>
            <button
              type="submit"
              className="px-6 py-3 min-h-[48px] bg-[#063B1A] text-[#FAF8F2] border border-[#D4AF37]/60 text-sm font-bold rounded-xl hover:bg-[#0A4D23] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {displayHi ? 'मौसम खोजें' : 'Search Weather'}
            </button>
          </form>

          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-[#DCE5DD] rounded-2xl shadow-xl max-h-72 overflow-y-auto divide-y divide-[#EEF2EE]">
              {suggestions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectSuggestion(s)}
                  className="w-full px-4 py-3 text-left hover:bg-[#F1F6F2] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0B2415]">
                      {displayHi ? s.labelHi : s.label}
                    </p>
                    <p className="text-xs text-[#445E4E]">
                      {s.district} · {s.state}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-[#9E781E] shrink-0">
                    {s.source}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* All 28 States & 8 UTs Selector + District + Optional Village */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-semibold text-[#3C5746] mb-1">
              {displayHi ? 'राज्य / केंद्र शासित प्रदेश (सभी 36)' : 'State / Union Territory (All 36)'}
            </label>
            <select
              value={selectedState}
              onChange={(e) => {
                const st = e.target.value;
                setSelectedState(st);
                const firstDist = INDIAN_STATES_DISTRICTS[st]?.[0] || '';
                setSelectedDistrict(firstDist);
                setVillageName('');
                void loadWeather({ state: st, district: firstDist });
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#DCE5DD] rounded-xl focus:outline-none focus:border-[#063B1A]"
            >
              {INDIA_STATES_AND_UTS.map((st) => (
                <option key={st.name} value={st.name}>
                  {displayHi
                    ? `${st.nameHi} (${st.name})`
                    : `${st.name}${st.type === 'UT' ? ' (UT)' : ''}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#3C5746] mb-1">
              {displayHi
                ? `जिला चुनें (${HINDI_STATE_NAMES[selectedState] || selectedState})`
                : `Select District (${selectedState})`}
            </label>
            <select
              value={selectedDistrict}
              onChange={(e) => {
                const dist = e.target.value;
                setSelectedDistrict(dist);
                void loadWeather({ state: selectedState, district: dist, village: villageName });
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#DCE5DD] rounded-xl focus:outline-none focus:border-[#063B1A]"
            >
              {districts.map((d) => {
                const biharHi = selectedState === 'Bihar' ? BIHAR_DISTRICT_META[d]?.hi : undefined;
                return (
                  <option key={d} value={d}>
                    {biharHi && displayHi ? `${biharHi} (${d})` : d}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#3C5746] mb-1">
              {displayHi ? 'गाँव / कस्बा / प्रखंड (वैकल्पिक)' : 'Village / Town / Block (Optional)'}
            </label>
            <input
              type="text"
              value={villageName}
              onChange={(e) => setVillageName(e.target.value)}
              placeholder={displayHi ? 'जैसे: रक्सौल, बिहटा, चकिया' : 'e.g., Raxaul, Bihta, Chakia'}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#DCE5DD] rounded-xl focus:outline-none focus:border-[#063B1A]"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                void loadWeather({
                  state: selectedState,
                  district: selectedDistrict,
                  village: villageName,
                })
              }
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#D4AF37] text-[#042410] text-sm font-bold rounded-xl hover:bg-[#E4C252] transition-colors shadow-sm cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{displayHi ? 'ताज़ा मौसम देखें' : 'Refresh Live Weather'}</span>
            </button>
          </div>
        </div>

        {/* Loading State (Timeout guarded, never hangs indefinitely) */}
        {loading && (
          <div className="flex items-center gap-2.5 text-sm text-[#063B1A] bg-[#F1F6F2] p-5 rounded-2xl border border-[#DCE5DD]">
            <Loader2 className="w-5 h-5 animate-spin shrink-0" />
            <span>
              {displayHi
                ? 'वास्तविक मौसम सेवा से लाइव डेटा व पूर्वानुमान प्राप्त किया जा रहा है...'
                : 'Fetching verified real-time meteorological telemetry and forecasts...'}
            </span>
          </div>
        )}

        {/* OLD DATA Cache Notice when offline / upstream unreachable */}
        {weather?.isCachedOldData && !loading && (
          <div className="p-4 rounded-2xl bg-[#FFFBEB] border-2 border-[#F59E0B] text-[#78350F] flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <WifiOff className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <p className="font-bold">
                  {displayHi
                    ? 'OLD DATA · यह पुराना सहेजा गया डेटा है (लाइव मौसम उपलब्ध नहीं)'
                    : 'OLD DATA · Showing Cached Offline Weather (Not Live)'}
                </p>
                <p className="text-xs text-[#92400E]">
                  {errorMsg ||
                    (displayHi
                      ? 'इंटरनेट या मौसम सर्वर से संपर्क नहीं हो पाया, इसलिए पिछली बार सुरक्षित किया गया डेटा दिखाया जा रहा है।'
                      : 'Could not reach live weather server; showing last cached weather for reference.')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                void loadWeather({
                  state: selectedState,
                  district: selectedDistrict,
                  village: villageName,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#063B1A] text-[#FAF8F2] text-xs font-semibold rounded-xl cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#F3D37A]" />
              <span>{displayHi ? 'पुनः लाइव जांचें' : 'Retry Live'}</span>
            </button>
          </div>
        )}

        {/* Honest Error Banner when neither live nor cached data is available */}
        {errorMsg && !weather && !loading && (
          <div className="p-5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] space-y-3">
            <div className="flex items-start gap-3">
              <CloudOff className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold">
                  {displayHi
                    ? 'फिलहाल इस स्थान का वास्तविक मौसम उपलब्ध नहीं है'
                    : 'Real-Time Weather Currently Unavailable for This Location'}
                </p>
                <p className="text-sm">{errorMsg}</p>
                {errorKind && (
                  <p className="text-xs text-[#7F1D1D]">
                    {displayHi ? 'त्रुटि प्रकार:' : 'Error Type:'} {errorKind}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                void loadWeather({
                  state: selectedState,
                  district: selectedDistrict,
                  village: villageName,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-[#FECACA] text-[#991B1B] text-xs font-semibold rounded-xl cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{displayHi ? 'पुनः प्रयास करें' : 'Retry'}</span>
            </button>
          </div>
        )}

        {/* VERIFIED LIVE OR HONESTLY LABELED OLD WEATHER DATA */}
        {weather && !loading && (
          <>
            {/* Today's Weather Hero Card (Dark Emerald & Gold) */}
            <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-[#042410] via-[#063B1A] to-[#0B4F24] text-[#FAF8F2] border border-[#D4AF37]/60 flex flex-wrap items-center justify-between gap-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#F3D37A]">
                  {weather.isCachedOldData
                    ? displayHi
                      ? 'OLD DATA (पुराना कैश्ड मौसम)'
                      : 'OLD DATA (Cached Offline)'
                    : displayHi
                      ? 'आज का वास्तविक लाइव मौसम'
                      : "Today's Live Weather"}
                  {' · '}
                  {displayHi && weather.locationHi ? weather.locationHi : weather.location}
                </p>

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
                    <WeatherConditionIcon code={weather.current.weatherCode} className="w-7 h-7" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold">
                    {describeWeatherCode(
                      weather.current.weatherCode,
                      displayHi,
                      weather.current.conditionTextHi,
                      weather.current.conditionText
                    )}
                  </p>
                </div>

                <p className="text-xs text-[#DCEADF]">
                  {displayHi ? 'स्रोत:' : 'Source:'} {weather.source} ·{' '}
                  {displayHi ? 'अपडेट समय:' : 'Updated:'}{' '}
                  <span className="font-mono tabular-nums">
                    {weather.updatedAt.replace('T', ' ').slice(0, 16)} IST
                  </span>
                </p>

                {weather.latitude !== undefined && weather.longitude !== undefined && (
                  <p className="text-[11px] text-[#CFE3D5] font-mono tabular-nums">
                    Lat: {weather.latitude.toFixed(4)}° · Lon: {weather.longitude.toFixed(4)}°
                    {weather.sourceDetails?.imdStatus ? ` · ${weather.sourceDetails.imdStatus}` : ''}
                  </p>
                )}
              </div>

              <div className="text-left sm:text-right">
                <p className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-[#F3D37A]">
                  {weather.current.temperatureC}°C
                </p>
                {weather.current.feelsLikeC !== undefined && (
                  <p className="text-xs text-[#DCEADF] mt-1 font-mono tabular-nums">
                    {displayHi ? 'महसूस होने वाला तापमान:' : 'Feels like:'}{' '}
                    {weather.current.feelsLikeC}°C
                  </p>
                )}
                {weather.current.tempMaxTodayC !== null &&
                  weather.current.tempMinTodayC !== null && (
                    <p className="text-xs text-[#DCEADF] font-mono tabular-nums mt-0.5">
                      {displayHi ? 'अधिकतम / न्यूनतम:' : 'Max / Min:'}{' '}
                      {Math.round(Number(weather.current.tempMaxTodayC))}° /{' '}
                      {Math.round(Number(weather.current.tempMinTodayC))}°C
                    </p>
                  )}
              </div>
            </div>

            {/* Detailed Live Telemetry Metrics Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
              <div className="p-4 sm:p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD]">
                <div className="flex items-center justify-between text-xs text-[#445E4E]">
                  <span>{displayHi ? 'तापमान' : 'Temperature'}</span>
                  <Sun className="w-4 h-4 text-[#D97706]" />
                </div>
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0B2415] mt-2">
                  {weather.current.temperatureC}°C
                </p>
                <p className="text-xs text-[#445E4E] mt-1 truncate">{weather.district || weather.location}</p>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD]">
                <div className="flex items-center justify-between text-xs text-[#445E4E]">
                  <span>{displayHi ? 'बारिश' : 'Rainfall'}</span>
                  <CloudRain className="w-4 h-4 text-[#0369A1]" />
                </div>
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0B2415] mt-2">
                  {todayRainProb}%
                </p>
                <p className="text-xs text-[#445E4E] mt-1 font-mono tabular-nums">
                  {displayHi
                    ? `वर्तमान वर्षा: ${weather.current.precipitationMm} mm`
                    : `Current: ${weather.current.precipitationMm} mm`}
                </p>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD]">
                <div className="flex items-center justify-between text-xs text-[#445E4E]">
                  <span>{displayHi ? 'नमी (आर्द्रता)' : 'Humidity'}</span>
                  <Droplets className="w-4 h-4 text-[#063B1A]" />
                </div>
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0B2415] mt-2">
                  {weather.current.humidityPercent}%
                </p>
                <p className="text-xs text-[#445E4E] mt-1">
                  {displayHi ? 'सापेक्ष नमी स्तर' : 'Relative humidity'}
                </p>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD]">
                <div className="flex items-center justify-between text-xs text-[#445E4E]">
                  <span>{displayHi ? 'हवा की गति व दिशा' : 'Wind Speed & Dir'}</span>
                  <Compass className="w-4 h-4 text-[#063B1A]" />
                </div>
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0B2415] mt-2">
                  {weather.current.windSpeedKmh}{' '}
                  <span className="text-sm font-normal">km/h</span>
                </p>
                <p className="text-xs text-[#445E4E] mt-1">
                  {displayHi
                    ? `दिशा: ${weather.current.windDirectionLabelHi || weather.current.windDirectionLabel || 'सामान्य'}${
                        weather.current.windDirectionDeg !== null &&
                        weather.current.windDirectionDeg !== undefined
                          ? ` (${weather.current.windDirectionDeg}°)`
                          : ''
                      }`
                    : `Direction: ${weather.current.windDirectionLabel || 'Calm'}${
                        weather.current.windDirectionDeg !== null &&
                        weather.current.windDirectionDeg !== undefined
                          ? ` (${weather.current.windDirectionDeg}°)`
                          : ''
                      }`}
                </p>
              </div>

              <div className="col-span-2 lg:col-span-1 p-4 sm:p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD]">
                <div className="flex items-center justify-between text-xs text-[#445E4E]">
                  <span>{displayHi ? 'बादल स्तर' : 'Cloud Cover'}</span>
                  <Cloud className="w-4 h-4 text-[#475569]" />
                </div>
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0B2415] mt-2">
                  {weather.current.cloudCoverPercent ?? 0}%
                </p>
                <p className="text-xs text-[#445E4E] mt-1">
                  {displayHi ? 'आसमान में बादल' : 'Sky cloud cover'}
                </p>
              </div>
            </div>

            {/* Next 24-Hour Hourly Forecast */}
            {hourlyList.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#0B2415] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#063B1A]" />
                    <span>
                      {displayHi
                        ? 'अगले 24 घंटों का घंटे के अनुसार पूर्वानुमान (IST)'
                        : 'Next 24-Hour Hourly Forecast (IST)'}
                    </span>
                  </h3>
                  <span className="text-xs text-[#445E4E]">{weather.source}</span>
                </div>

                <div className="flex gap-3 overflow-x-auto pb-2">
                  {hourlyList.map((slot, idx) => (
                    <div
                      key={`${slot.dateIst}_${slot.timeIst}_${idx}`}
                      className="min-w-[104px] p-3.5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD] text-center space-y-1.5 shrink-0"
                    >
                      <p className="text-xs font-bold font-mono tabular-nums text-[#063B1A]">
                        {idx === 0 ? (displayHi ? 'अभी' : 'Now') : slot.timeIst}
                      </p>
                      <div className="flex justify-center py-0.5">
                        <WeatherConditionIcon code={slot.weatherCode} className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-bold font-mono tabular-nums text-[#0B2415]">
                        {slot.temperatureC}°C
                      </p>
                      <p className="text-[11px] text-[#0369A1] font-mono tabular-nums font-semibold">
                        {displayHi ? 'बारिश:' : 'Rain:'} {slot.rainProbPercent}%
                      </p>
                      <p className="text-[11px] text-[#445E4E] font-mono tabular-nums">
                        {slot.windSpeedKmh} km/h
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Next 5-Day Forecast */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <h3 className="text-base font-bold text-[#0B2415]">
                  {displayHi
                    ? 'अगले 5 दिनों का मौसम पूर्वानुमान'
                    : 'Next 5-Day Forecast'}
                </h3>
                <span className="text-xs font-medium text-[#445E4E]">
                  {weather.source}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {visibleForecast.map((day, idx) => (
                  <div
                    key={day.date}
                    className="p-4 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD] text-center space-y-2"
                  >
                    <p className="text-xs font-bold text-[#063B1A]">
                      {formatDayLabel(day.date, idx, displayHi)}
                    </p>
                    <div className="flex justify-center">
                      <WeatherConditionIcon code={day.weatherCode} className="w-7 h-7" />
                    </div>
                    <p className="text-[11px] text-[#445E4E] min-h-[28px] flex items-center justify-center">
                      {describeWeatherCode(
                        day.weatherCode,
                        displayHi,
                        day.conditionTextHi,
                        day.conditionText
                      )}
                    </p>
                    <p className="text-base font-bold font-mono tabular-nums text-[#0B2415]">
                      {Math.round(day.tempMaxC)}° / {Math.round(day.tempMinC)}°C
                    </p>
                    <p className="text-xs text-[#0B4F24] font-semibold font-mono tabular-nums">
                      {displayHi ? 'बारिश:' : 'Rain:'} {day.rainProbPercent ?? 0}% ({day.rainMm} mm)
                    </p>
                    <p className="text-[11px] text-[#445E4E] font-mono tabular-nums">
                      {displayHi ? 'हवा:' : 'Wind:'} {Math.round(day.windMaxKmh)} km/h
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* SEPARATE SECTION: Farmer Weather Alerts & AI Advisory (distinct from meteorological telemetry) */}
            <div className="pt-4 border-t border-[#DDE7DF] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#9E781E]">
                    {displayHi
                      ? 'मौसम डेटा से अलग · किसान मार्गदर्शन अनुभाग'
                      : 'Separate Advisory Section · Not Meteorological Telemetry'}
                  </p>
                  <h3 className="text-lg font-bold text-[#0B2415]">
                    {displayHi
                      ? 'किसानों के लिए विशेष मौसम सलाह व सावधानियाँ'
                      : 'Weather-Based Farming Precautions & Advice'}
                  </h3>
                </div>

                <button
                  type="button"
                  disabled={aiAdviceLoading}
                  onClick={() => void handleRequestAiAdvice()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] bg-[#063B1A] text-[#FAF8F2] border border-[#D4AF37]/50 text-xs font-bold rounded-xl hover:bg-[#0A4D23] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {aiAdviceLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#F3D37A]" />
                  ) : (
                    <Bot className="w-4 h-4 text-[#F3D37A]" />
                  )}
                  <span>
                    {displayHi ? 'AI विस्तृत मौसम सलाह पाएं' : 'Get Detailed AI Weather Advice'}
                  </span>
                </button>
              </div>

              {weather.alerts.length > 0 && (
                <div className="space-y-2">
                  {weather.alerts.map((al, i) => (
                    <div
                      key={i}
                      className={`p-4 rounded-xl border flex items-start gap-3 ${
                        al.level === 'high'
                          ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                          : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                      }`}
                    >
                      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div className="text-sm">
                        <p className="font-bold">
                          {displayHi && al.titleHi ? al.titleHi : al.title}
                        </p>
                        <p className="mt-0.5">
                          {displayHi && al.adviceHi ? al.adviceHi : al.advice}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-5 rounded-2xl bg-[#F1F5F2] border border-[#DCE5DD] space-y-2.5">
                <ul className="space-y-1.5 text-sm text-[#2E4637] list-disc pl-5">
                  {(displayHi && weather.farmingAdviceHi?.length
                    ? weather.farmingAdviceHi
                    : weather.farmingAdvice
                  ).map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
                <p className="text-xs text-[#445E4E] pt-1">
                  {displayHi
                    ? 'नोट: यह सलाह मौजूदा मौसम संकेतों पर आधारित सामान्य खेती मार्गदर्शन है; यह किसी बीमारी या फसल नुकसान से 100% सुरक्षा की गारंटी नहीं देती।'
                    : 'Note: This guidance is general agronomic advice based on current weather signals and does not guarantee prevention of crop loss or disease.'}
                </p>
              </div>

              {aiAdviceError && (
                <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs">
                  {aiAdviceError}
                </div>
              )}

              {aiAdvice && (
                <div className="p-5 rounded-2xl bg-[#FBF6E8] border border-[#D4AF37]/60 space-y-3">
                  <p className="text-xs font-bold text-[#063B1A] flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-[#9E781E]" />
                    <span>
                      {displayHi
                        ? 'AI कृषि मौसम सलाह (वास्तविक मौसम डेटा से अलग — केवल सहायक मार्गदर्शन)'
                        : 'AI Agrometeorology Advisory (Separate from Live Weather Telemetry)'}
                    </span>
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-[#0B2415]">
                    <div className="p-3.5 rounded-xl bg-white border border-[#E6DFC8]">
                      <p className="text-xs font-bold text-[#063B1A]">
                        {displayHi ? 'सिंचाई व बारिश सलाह' : 'Irrigation & Rain'}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#3C5746]">
                        {aiAdvice.irrigationAdvice}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white border border-[#E6DFC8]">
                      <p className="text-xs font-bold text-[#063B1A]">
                        {displayHi ? 'तेज हवा से फसल सुरक्षा' : 'Wind Protection'}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#3C5746]">
                        {aiAdvice.windSafetyAdvice}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white border border-[#E6DFC8]">
                      <p className="text-xs font-bold text-[#063B1A]">
                        {displayHi ? 'गर्मी / ठंड सुरक्षा' : 'Temperature Care'}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#3C5746]">
                        {aiAdvice.temperatureAdvice}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white border border-[#E6DFC8]">
                      <p className="text-xs font-bold text-[#063B1A]">
                        {displayHi ? 'नमी सावधानी व अनुकूल दिन' : 'Humidity & Favorable Window'}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#3C5746]">
                        {aiAdvice.humidityPrecaution} {aiAdvice.favorableWorkWindow}
                      </p>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#78350F]">{aiAdvice.disclaimer}</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {gpsPromptOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 border border-[#E1E8E2] shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-[#0B2415]">
              {displayHi ? 'GPS लोकेशन अनुमति' : 'Location Permission Request'}
            </h3>
            <p className="text-sm text-[#445E4E]">
              {displayHi
                ? 'आपके खेत के सही स्थान का लाइव मौसम और बारिश की चेतावनी देखने के लिए GPS लोकेशन की अनुमति दें।'
                : 'Allow GPS access so we can fetch local weather conditions and rainfall alerts for your exact farm coordinates.'}
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setGpsPromptOpen(false)}
                className="px-4 py-2 text-sm font-semibold text-[#445E4E] cursor-pointer"
              >
                {displayHi ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleUseGps}
                className="px-5 py-2 bg-[#063B1A] text-white text-sm font-semibold rounded-xl hover:bg-[#0A4D23] transition-colors cursor-pointer"
              >
                {displayHi ? 'अनुमति दें' : 'Allow GPS'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


interface MandiRow {
  mandiName: string;
  district?: string;
  state?: string;
  commodity: string;
  variety: string;
  grade?: string;
  minPricePerQtl: number;
  maxPricePerQtl: number;
  modalPricePerQtl: number;
  reportedTimeOrDate: string;
  trend: string;
  priceType: string;
}

interface MandiPayload {
  connected?: boolean;
  dataAvailable?: boolean;
  provider?: string;
  state: string;
  district: string;
  commodity: string;
  scopeUsed?: 'district' | 'state';
  latestDate?: string | null;
  officialMsp: {
    msp: number;
    season: string;
    seasonHi?: string;
    note: string;
    noteHi?: string;
  };
  availableMandis?: string[];
  summaryNote: string;
  rows: MandiRow[];
  sources: Array<{ uri: string; title: string }>;
  fetchedAt: string;
}

export function MandiView({
  user,
  profile,
  language,
}: {
  user: User | null;
  profile: FarmerProfile | null;
  language: LanguageCode;
}) {
  const [selectedState, setSelectedState] = useState(profile?.state || 'Bihar');
  const [selectedDistrict, setSelectedDistrict] = useState(profile?.district || 'Patna');
  const [commodity, setCommodity] = useState('Wheat');
  const [selectedMandi, setSelectedMandi] = useState('');
  const [compareScope, setCompareScope] = useState<'district' | 'state'>('district');
  const [displayHi, setDisplayHi] = useState(true);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [notConnected, setNotConnected] = useState(false);
  const [offlineMsp, setOfflineMsp] = useState<MandiPayload['officialMsp'] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mandiData, setMandiData] = useState<MandiPayload | null>(null);

  const getRowKey = (row: MandiRow) =>
    `${row.mandiName}|${row.variety}|${row.reportedTimeOrDate}`;

  const fetchMandi = async (overrides?: {
    state?: string;
    district?: string;
    commodity?: string;
    mandi?: string;
    scope?: 'district' | 'state';
  }) => {
    const st = overrides?.state ?? selectedState;
    const dist = overrides?.district ?? selectedDistrict;
    const crop = overrides?.commodity ?? commodity;
    const market = overrides?.mandi ?? selectedMandi;
    const scope = overrides?.scope ?? compareScope;

    setLoading(true);
    setErrorMsg(null);
    setNotConnected(false);

    try {
      const params = new URLSearchParams({
        state: st,
        district: dist,
        commodity: crop,
        scope,
      });
      if (market.trim()) params.set('mandi', market.trim());

      const resp = await fetch(`/api/mandi-prices?${params.toString()}`);
      const data = await resp.json();

      if (!resp.ok) {
        if (data?.officialMsp) setOfflineMsp(data.officialMsp);
        if (
          data?.connected === false ||
          data?.errorCode === 'MANDI_API_NOT_CONNECTED' ||
          data?.errorCode === 'DATA_GOV_INVALID_KEY'
        ) {
          setNotConnected(true);
        }
        throw new Error(
          displayHi
            ? data?.error || 'लाइव मंडी भाव लोड नहीं हो सके।'
            : data?.errorEn || data?.error || 'Mandi lookup failed'
        );
      }

      const payload = data as MandiPayload;
      setNotConnected(false);
      setOfflineMsp(payload.officialMsp || null);
      setMandiData(payload);

      // Auto-pick up to 3 mandis for immediate comparison if available
      const defaultCompare = (payload.rows || []).slice(0, 3).map(getRowKey);
      setCompareIds(defaultCompare);

      if (user) {
        const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        try {
          await addDoc(collection(db, 'aiUsageLogs'), {
            id: logId,
            uid: user.uid,
            feature: 'mandi_search',
            language,
            status: 'success',
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking
        }
      }
    } catch (err) {
      setMandiData(null);
      setCompareIds([]);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : displayHi
            ? 'लाइव मंडी डेटा अभी उपलब्ध नहीं है।'
            : 'Unable to fetch mandi prices.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchMandi();
  }, []);

  const districts = INDIAN_STATES_DISTRICTS[selectedState] || ['Patna'];
  const curatedMandis = DISTRICT_MANDIS_DIRECTORY[selectedDistrict] || [];
  const liveMandis = mandiData?.availableMandis || [];
  const mandiOptions = Array.from(new Set([...liveMandis, ...curatedMandis]));

  const toggleCompare = (key: string) => {
    setCompareIds((prev) => {
      if (prev.includes(key)) return prev.filter((id) => id !== key);
      if (prev.length >= 4) return [...prev.slice(1), key];
      return [...prev, key];
    });
  };

  const rows = mandiData?.rows || [];
  const comparedRows = rows.filter((r) => compareIds.includes(getRowKey(r)));
  const maxModalInCompare =
    comparedRows.length > 0
      ? Math.max(...comparedRows.map((r) => r.modalPricePerQtl || r.maxPricePerQtl || 0))
      : 0;
  const minModalInCompare =
    comparedRows.length > 0
      ? Math.min(...comparedRows.map((r) => r.modalPricePerQtl || r.minPricePerQtl || 0))
      : 0;
  const bestCompareMandi = comparedRows.find((r) => r.modalPricePerQtl === maxModalInCompare);
  const selectedCropMeta = MANDI_CROP_CATALOG.find((c) => c.key === commodity);

  const handleQuickBihar = () => {
    const nextDist = selectedState === 'Bihar' ? selectedDistrict : 'Patna';
    setSelectedState('Bihar');
    setSelectedDistrict(nextDist);
    setSelectedMandi('');
    setDisplayHi(true);
    void fetchMandi({ state: 'Bihar', district: nextDist, mandi: '' });
  };

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-3xl p-5 sm:p-8 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#445E4E] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#063B1A]" />
              <span>
                {displayHi
                  ? 'AGMARKNET · data.gov.in आधिकारिक सरकारी डेटा (कोई नकली भाव नहीं)'
                  : 'Official AGMARKNET / data.gov.in Live Rates · Zero Fake Data'}
              </span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2415] mt-1">
              {displayHi
                ? 'सरकारी मंडी भाव डैशबोर्ड (₹ / क्विंटल)'
                : 'Live Mandi Bhav Dashboard (₹ / Quintal)'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleQuickBihar}
              className={`px-3.5 py-2 min-h-[40px] text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                selectedState === 'Bihar'
                  ? 'bg-[#063B1A] text-[#F3D37A] border-[#D4AF37]'
                  : 'bg-[#FBF6E8] text-[#063B1A] border-[#D4AF37]/60 hover:bg-[#F5EBD0]'
              }`}
            >
              बिहार की मंडियाँ
            </button>
            <div className="inline-flex p-1 bg-[#EFF5F0] border border-[#DCE5DD] rounded-xl">
              <button
                type="button"
                onClick={() => setDisplayHi(true)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                  displayHi ? 'bg-[#063B1A] text-[#F3D37A]' : 'text-[#445E4E]'
                }`}
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => setDisplayHi(false)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                  !displayHi ? 'bg-[#063B1A] text-[#F3D37A]' : 'text-[#445E4E]'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>

        {/* Crop Quick-Select Chips (धान, गेहूँ, मक्का, आलू, प्याज व अन्य) */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#3C5746]">
            {displayHi ? 'फसल चुनें:' : 'Select Crop:'}
          </p>
          <div className="flex flex-wrap gap-2">
            {MANDI_CROP_CATALOG.map((cropItem) => {
              const active = commodity === cropItem.key;
              return (
                <button
                  key={cropItem.key}
                  type="button"
                  onClick={() => {
                    setCommodity(cropItem.key);
                    void fetchMandi({ commodity: cropItem.key });
                  }}
                  className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#063B1A] text-[#F3D37A] border-[#D4AF37] shadow-sm'
                      : 'bg-[#F8FAF8] text-[#1A3524] border-[#DCE5DD] hover:border-[#063B1A]/50'
                  }`}
                >
                  {displayHi ? cropItem.labelHi : cropItem.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* State, District, Mandi, Scope Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#3C5746] mb-1">
              {displayHi ? 'राज्य चुनें' : 'State'}
            </label>
            <select
              value={selectedState}
              onChange={(e) => {
                const st = e.target.value;
                const firstDist = INDIAN_STATES_DISTRICTS[st]?.[0] || '';
                setSelectedState(st);
                setSelectedDistrict(firstDist);
                setSelectedMandi('');
                void fetchMandi({ state: st, district: firstDist, mandi: '' });
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#DCE5DD] rounded-xl focus:outline-none focus:border-[#063B1A]"
            >
              {Object.keys(INDIAN_STATES_DISTRICTS).map((st) => (
                <option key={st} value={st}>
                  {st === 'Bihar' && displayHi ? 'Bihar (बिहार)' : st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#3C5746] mb-1">
              {displayHi ? 'जिला चुनें' : 'District'}
            </label>
            <select
              value={selectedDistrict}
              onChange={(e) => {
                const dist = e.target.value;
                setSelectedDistrict(dist);
                setSelectedMandi('');
                void fetchMandi({ district: dist, mandi: '' });
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#DCE5DD] rounded-xl focus:outline-none focus:border-[#063B1A]"
            >
              {districts.map((d) => {
                const biharHi = selectedState === 'Bihar' ? BIHAR_DISTRICT_META[d]?.hi : undefined;
                return (
                  <option key={d} value={d}>
                    {biharHi && displayHi ? `${biharHi} (${d})` : d}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#3C5746] mb-1">
              {displayHi ? 'मंडी का नाम चुनें' : 'Select Mandi'}
            </label>
            <select
              value={selectedMandi}
              onChange={(e) => {
                const nextMandi = e.target.value;
                setSelectedMandi(nextMandi);
                void fetchMandi({ mandi: nextMandi });
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#DCE5DD] rounded-xl focus:outline-none focus:border-[#063B1A]"
            >
              <option value="">
                {displayHi ? 'सभी मंडियाँ (तुलना करें)' : 'All Mandis (Compare)'}
              </option>
              {mandiOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#3C5746] mb-1">
              {displayHi ? 'खोज का दायरा' : 'Search Scope'}
            </label>
            <select
              value={compareScope}
              onChange={(e) => {
                const nextScope = e.target.value as 'district' | 'state';
                setCompareScope(nextScope);
                void fetchMandi({ scope: nextScope });
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#DCE5DD] rounded-xl focus:outline-none focus:border-[#063B1A]"
            >
              <option value="district">
                {displayHi ? 'जिला + नजदीकी मंडियाँ' : 'District + Nearby'}
              </option>
              <option value="state">
                {displayHi ? 'पूरे राज्य की मंडियाँ' : 'All State Mandis'}
              </option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              disabled={loading}
              onClick={() => void fetchMandi()}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#063B1A] text-[#FAF8F2] border border-[#D4AF37]/50 text-sm font-semibold rounded-xl hover:bg-[#0A4D23] transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#F3D37A]" />
              ) : (
                <RefreshCw className="w-4 h-4 text-[#F3D37A]" />
              )}
              <span>{displayHi ? 'ताज़ा भाव देखें' : 'Check Live Rates'}</span>
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center gap-2.5 text-sm text-[#445E4E] py-8">
            <Loader2 className="w-5 h-5 animate-spin text-[#063B1A]" />
            <span>
              {displayHi
                ? 'AGMARKNET और data.gov.in से वास्तविक मंडी भाव लोड हो रहे हैं...'
                : 'Fetching verified rates from AGMARKNET / data.gov.in...'}
            </span>
          </div>
        )}

        {/* Not Connected / API Key Missing Notice (Zero Fake Prices) */}
        {notConnected && !loading && (
          <div className="space-y-4">
            <div className="p-6 rounded-2xl bg-[#FFFBEB] border border-[#F59E0B]/50 text-[#78350F] space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] border border-[#F59E0B]/40 flex items-center justify-center shrink-0">
                  <CloudOff className="w-6 h-6 text-[#B45309]" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-[#78350F]">
                    {displayHi
                      ? 'लाइव मंडी डेटा अभी उपलब्ध नहीं है (AGMARKNET / data.gov.in कनेक्ट नहीं है)'
                      : 'Live Mandi Data Unavailable (AGMARKNET / data.gov.in Not Connected)'}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#92400E]">
                    {errorMsg ||
                      (displayHi
                        ? 'सरकारी data.gov.in / AGMARKNET से वास्तविक मंडी भाव लाने के लिए सर्वर पर सुरक्षित DATA_GOV_IN_API_KEY सेट होना आवश्यक है।'
                        : 'Configure DATA_GOV_IN_API_KEY securely on the server to pull live rates from AGMARKNET.')}
                  </p>
                  <p className="text-xs text-[#92400E]/90">
                    {displayHi
                      ? 'किसानों के भरोसे के लिए कोई नकली या अनुमानित लाइव मंडी भाव नहीं दिखाया जा रहा है।'
                      : 'No synthetic or fake mandi prices are shown when live data is unavailable.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void fetchMandi()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#063B1A] text-[#FAF8F2] text-xs font-semibold rounded-xl hover:bg-[#0A4D23] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#F3D37A]" />
                  <span>{displayHi ? 'कनेक्शन पुनः जाँचें' : 'Retry Connection'}</span>
                </button>
                <a
                  href="https://agmarknet.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-[#F59E0B]/40 text-[#78350F] text-xs font-semibold rounded-xl hover:bg-[#FEF3C7]"
                >
                  <span>AGMARKNET पोर्टल देखें</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://enam.gov.in/web/dashboard/trade-data"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-[#F59E0B]/40 text-[#78350F] text-xs font-semibold rounded-xl hover:bg-[#FEF3C7]"
                >
                  <span>e-NAM भाव देखें</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {offlineMsp && (
              <div className="p-4 rounded-2xl bg-[#F8FAF8] border border-[#DCE5DD] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#445E4E]">
                    {displayHi
                      ? `आधिकारिक सरकारी MSP संदर्भ (${selectedCropMeta?.labelHi || commodity})`
                      : `Official Govt CACP MSP Reference (${commodity})`}
                  </p>
                  <p className="text-xs text-[#526B5C] mt-0.5">
                    {displayHi
                      ? 'नोट: यह भारत सरकार का घोषित न्यूनतम समर्थन मूल्य (MSP) है, आज का लाइव मंडी भाव नहीं।'
                      : 'Note: This is official Govt MSP baseline, not a live market price.'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold font-mono tabular-nums text-[#063B1A]">
                    {offlineMsp.msp > 0
                      ? `₹${offlineMsp.msp.toLocaleString('en-IN')} / क्विंटल`
                      : displayHi
                        ? 'MSP लागू नहीं (बाजार फसल)'
                        : 'No MSP (Market Crop)'}
                  </p>
                  <p className="text-xs text-[#445E4E]">
                    {displayHi ? offlineMsp.seasonHi || offlineMsp.season : offlineMsp.season}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Generic Upstream Error */}
        {errorMsg && !notConnected && !loading && (
          <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm flex flex-wrap items-center justify-between gap-3">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => void fetchMandi()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#FECACA] text-[#991B1B] text-xs font-semibold rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{displayHi ? 'पुनः प्रयास करें' : 'Retry'}</span>
            </button>
          </div>
        )}

        {/* Connected Live AGMARKNET Dashboard */}
        {mandiData && !loading && (
          <div className="space-y-6">
            {/* Key Metrics Strip: Govt MSP, Date of Rates, Best Mandi Modal Rate */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-[#042410] via-[#063B1A] to-[#0B4F24] text-[#FAF8F2] border border-[#D4AF37]/50">
                <div className="flex items-center justify-between text-xs text-[#F3D37A]">
                  <span>{displayHi ? 'भाव की तारीख' : 'Reported Price Date'}</span>
                  <Calendar className="w-4 h-4" />
                </div>
                <p className="text-2xl font-bold font-mono tabular-nums mt-2 text-white">
                  {mandiData.latestDate ||
                    (displayHi ? 'आज डेटा उपलब्ध नहीं' : 'No Date Available')}
                </p>
                <p className="text-xs text-[#DCEADF] mt-1">
                  {displayHi
                    ? `स्रोत: ${mandiData.provider || 'AGMARKNET / data.gov.in'}`
                    : `Source: ${mandiData.provider || 'AGMARKNET / data.gov.in'}`}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#F8FAF8] border border-[#DCE5DD]">
                <p className="text-xs font-medium text-[#445E4E]">
                  {displayHi
                    ? `सरकारी MSP (${selectedCropMeta?.labelHi || commodity})`
                    : `Official Govt MSP (${commodity})`}
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0B2415] mt-2">
                  {mandiData.officialMsp.msp > 0
                    ? `₹${mandiData.officialMsp.msp.toLocaleString('en-IN')}/क्विंटल`
                    : displayHi
                      ? 'MSP नहीं (बाजार भाव)'
                      : 'No MSP (Market Crop)'}
                </p>
                <p className="text-xs text-[#445E4E] mt-1">
                  {displayHi
                    ? mandiData.officialMsp.seasonHi || mandiData.officialMsp.season
                    : mandiData.officialMsp.season}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#FBF6E8] border border-[#D4AF37]/50">
                <p className="text-xs font-medium text-[#78530A]">
                  {displayHi ? 'सबसे ऊँचा मॉडल भाव' : 'Top Modal Price'}
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#063B1A] mt-2">
                  {rows.length > 0
                    ? `₹${rows[0].modalPricePerQtl.toLocaleString('en-IN')}/क्विंटल`
                    : displayHi
                      ? 'उपलब्ध नहीं'
                      : 'Unavailable'}
                </p>
                <p className="text-xs text-[#78530A] mt-1 truncate">
                  {rows.length > 0
                    ? `${rows[0].mandiName} (${rows[0].district || selectedDistrict})`
                    : mandiData.summaryNote}
                </p>
              </div>
            </div>

            {rows.length > 0 ? (
              <>
                {/* अलग-अलग मंडियों के भाव की तुलना (Mandi Comparison Section) */}
                {comparedRows.length > 0 && (
                  <div className="p-5 rounded-2xl bg-[#F2F6F3] border border-[#DCE5DD] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Scale className="w-5 h-5 text-[#063B1A]" />
                        <h3 className="text-base font-bold text-[#0B2415]">
                          {displayHi
                            ? `मंडियों के भाव की तुलना (${comparedRows.length} मंडी चयनित)`
                            : `Mandi Price Comparison (${comparedRows.length} Selected)`}
                        </h3>
                      </div>
                      {comparedRows.length >= 2 && bestCompareMandi && (
                        <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#063B1A] text-[#F3D37A]">
                          {displayHi
                            ? `सर्वोत्तम: ${bestCompareMandi.mandiName} (+₹${(
                                maxModalInCompare - minModalInCompare
                              ).toLocaleString('en-IN')}/क्विंटल अंतर)`
                            : `Best: ${bestCompareMandi.mandiName} (+₹${(
                                maxModalInCompare - minModalInCompare
                              ).toLocaleString('en-IN')}/qtl spread)`}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {comparedRows.map((row) => {
                        const isBest =
                          comparedRows.length >= 2 && row.modalPricePerQtl === maxModalInCompare;
                        const pct =
                          maxModalInCompare > 0
                            ? Math.max(
                                20,
                                Math.round((row.modalPricePerQtl / maxModalInCompare) * 100)
                              )
                            : 50;
                        return (
                          <div
                            key={getRowKey(row)}
                            className={`p-4 rounded-xl bg-white border space-y-2 ${
                              isBest
                                ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]/40'
                                : 'border-[#DCE5DD]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold text-[#0B2415]">{row.mandiName}</p>
                                <p className="text-[11px] text-[#445E4E]">
                                  {row.district} · {row.reportedTimeOrDate}
                                </p>
                              </div>
                              {isBest && (
                                <CheckCircle2 className="w-4 h-4 text-[#063B1A] shrink-0" />
                              )}
                            </div>

                            <p className="text-lg font-bold font-mono tabular-nums text-[#063B1A]">
                              ₹{row.modalPricePerQtl.toLocaleString('en-IN')}{' '}
                              <span className="text-[11px] font-normal text-[#445E4E]">
                                {displayHi ? 'मॉडल/क्विंटल' : 'Modal/qtl'}
                              </span>
                            </p>

                            <div className="w-full h-2 bg-[#E9EFEA] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#063B1A] rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>

                            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#445E4E]">
                              <span>
                                {displayHi ? 'न्यूनतम:' : 'Min:'} ₹
                                {row.minPricePerQtl.toLocaleString('en-IN')}
                              </span>
                              <span>
                                {displayHi ? 'अधिकतम:' : 'Max:'} ₹
                                {row.maxPricePerQtl.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Mobile Cards View (सुंदर मोबाइल कार्ड्स) */}
                <div className="grid grid-cols-1 gap-3 md:hidden">
                  {rows.map((row) => {
                    const key = getRowKey(row);
                    const checked = compareIds.includes(key);
                    return (
                      <div
                        key={key}
                        className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD] space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-base font-bold text-[#0B2415]">{row.mandiName}</h4>
                            <p className="text-xs text-[#445E4E]">
                              {row.district} · {row.variety}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-[#EFF5F0] text-[#063B1A] text-[11px] font-semibold font-mono">
                            {row.reportedTimeOrDate}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                          <div className="p-2.5 rounded-xl bg-white border border-[#E5ECE6]">
                            <p className="text-[10px] text-[#445E4E]">
                              {displayHi ? 'न्यूनतम भाव' : 'Min'}
                            </p>
                            <p className="text-sm font-bold font-mono tabular-nums text-[#0B2415]">
                              ₹{row.minPricePerQtl.toLocaleString('en-IN')}
                            </p>
                          </div>
                          <div className="p-2.5 rounded-xl bg-[#063B1A] text-white">
                            <p className="text-[10px] text-[#F3D37A]">
                              {displayHi ? 'मॉडल भाव' : 'Modal'}
                            </p>
                            <p className="text-sm font-bold font-mono tabular-nums">
                              ₹{row.modalPricePerQtl.toLocaleString('en-IN')}
                            </p>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white border border-[#E5ECE6]">
                            <p className="text-[10px] text-[#445E4E]">
                              {displayHi ? 'अधिकतम भाव' : 'Max'}
                            </p>
                            <p className="text-sm font-bold font-mono tabular-nums text-[#0B2415]">
                              ₹{row.maxPricePerQtl.toLocaleString('en-IN')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-[#063B1A] font-semibold">
                            AGMARKNET Live
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCompare(key)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                              checked
                                ? 'bg-[#063B1A] text-[#F3D37A] border-[#063B1A]'
                                : 'bg-white text-[#063B1A] border-[#DCE5DD]'
                            }`}
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                            <span>
                              {checked
                                ? displayHi
                                  ? 'तुलना में शामिल'
                                  : 'Comparing'
                                : displayHi
                                  ? 'तुलना करें'
                                  : 'Compare'}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto border border-[#DCE5DD] rounded-2xl">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F8FAF8] border-b border-[#DCE5DD] text-xs font-semibold text-[#445E4E]">
                      <tr>
                        <th className="py-3.5 px-4">{displayHi ? 'मंडी व जिला' : 'Mandi & District'}</th>
                        <th className="py-3.5 px-4">{displayHi ? 'भाव की तारीख' : 'Price Date'}</th>
                        <th className="py-3.5 px-4">{displayHi ? 'किस्म' : 'Variety'}</th>
                        <th className="py-3.5 px-4 text-right">
                          {displayHi ? 'न्यूनतम (₹/क्विं)' : 'Min (₹/qtl)'}
                        </th>
                        <th className="py-3.5 px-4 text-right">
                          {displayHi ? 'अधिकतम (₹/क्विं)' : 'Max (₹/qtl)'}
                        </th>
                        <th className="py-3.5 px-4 text-right">
                          {displayHi ? 'मॉडल भाव (₹/क्विं)' : 'Modal (₹/qtl)'}
                        </th>
                        <th className="py-3.5 px-4 text-center">
                          {displayHi ? 'तुलना' : 'Compare'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5ECE6]">
                      {rows.map((row) => {
                        const key = getRowKey(row);
                        const checked = compareIds.includes(key);
                        const isDown = row.trend?.toLowerCase().includes('down');
                        return (
                          <tr key={key} className="hover:bg-[#F8FAF8]">
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#0B2415]">{row.mandiName}</p>
                              <p className="text-xs text-[#445E4E]">
                                {row.district} · {row.state}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#063B1A]">
                              {row.reportedTimeOrDate}
                            </td>
                            <td className="py-3.5 px-4 text-[#2E4637]">{row.variety}</td>
                            <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                              ₹{Number(row.minPricePerQtl || 0).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                              ₹{Number(row.maxPricePerQtl || 0).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 text-right font-bold font-mono tabular-nums text-[#063B1A]">
                              <span className="inline-flex items-center gap-1">
                                {isDown ? (
                                  <TrendingDown className="w-3.5 h-3.5 text-[#B45309]" />
                                ) : (
                                  <TrendingUp className="w-3.5 h-3.5 text-[#063B1A]" />
                                )}
                                ₹{Number(row.modalPricePerQtl || 0).toLocaleString('en-IN')}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                type="button"
                                onClick={() => toggleCompare(key)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer ${
                                  checked
                                    ? 'bg-[#063B1A] text-[#F3D37A] border-[#063B1A]'
                                    : 'bg-white text-[#063B1A] border-[#DCE5DD]'
                                }`}
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                                <span>{checked ? (displayHi ? 'शामिल' : 'Added') : displayHi ? 'तुलना' : 'Compare'}</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="p-6 rounded-2xl bg-[#FFFBEB] border border-[#F59E0B]/40 text-[#78350F] space-y-3">
                <p className="font-bold text-base">
                  {displayHi
                    ? `चुनी गई फसल (${selectedCropMeta?.labelHi || commodity}) के लिए आज लाइव मंडी डेटा उपलब्ध नहीं है`
                    : `Live market data is currently unavailable for ${commodity} in ${selectedDistrict}`}
                </p>
                <p className="text-sm text-[#92400E]">
                  {displayHi
                    ? 'सरकारी AGMARKNET / data.gov.in पोर्टल पर आज इस मंडी की एंट्री नहीं मिली है। हम कोई भी नकली या काल्पनिक भाव नहीं दिखाते।'
                    : 'No live AGMARKNET records were published for this selection today. We never display synthetic market prices.'}
                </p>
                {compareScope !== 'state' && (
                  <button
                    type="button"
                    onClick={() => {
                      setCompareScope('state');
                      setSelectedMandi('');
                      void fetchMandi({ scope: 'state', mandi: '' });
                    }}
                    className="px-4 py-2 bg-[#063B1A] text-[#F3D37A] text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    {displayHi
                      ? `पूरे ${selectedState} राज्य की मंडियों में खोजें`
                      : `Search Across All ${selectedState} Mandis`}
                  </button>
                )}
              </div>
            )}

            {mandiData.sources.length > 0 && (
              <div className="text-xs text-[#445E4E] space-y-1 pt-2 border-t border-[#E5ECE6]">
                <p className="font-semibold text-[#0B2415]">
                  {displayHi ? 'आधिकारिक सरकारी स्रोत:' : 'Official Government Sources:'}
                </p>
                <div className="flex flex-wrap gap-3">
                  {mandiData.sources.map((src, i) => (
                    <a
                      key={i}
                      href={src.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#063B1A] underline underline-offset-2"
                    >
                      <span>{src.title || src.uri}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
