import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  FileText,
  Info,
  Loader2,
  ShieldCheck,
  Sprout,
  Upload,
} from 'lucide-react';
import { INDIAN_STATES_DISTRICTS, SOIL_TYPES } from '../data/agriCatalog';
import { VERIFIED_MEDICINE_LABELS } from '../data/cropDoctorKnowledge';
import { LanguageCode } from '../types';
import { SpeakAloudButton } from './VoiceControls';

export interface FarmerCropContextInfo {
  consentToSave: boolean;
  state: string;
  district: string;
  village: string;
  cropName: string;
  variety: string;
  sowingDate: string;
  cropAgeDays: string;
  landAreaValue: string;
  landAreaUnit: string;
  soilType: string;
  irrigationAvailability: string;
  recentRainfall: string;
  previousInputs: string;
  symptomDuration: string;
}

export interface WaterAssessmentResult {
  decision: 'irrigate_now' | 'delay_irrigation' | 'drain_excess_water' | 'check_soil_first';
  decisionHeadline: string;
  reasoningSummary: string;
  overwateringSigns: string;
  underwateringSigns: string;
  recommendedTiming: string;
  recommendedMethod: string;
  waterConservationAdvice: string[];
  photoLimitationNotice: string;
}

export interface FertilizerAssessmentResult {
  yellowingCautionNote: string;
  nutrientDeficiencyClues: string[];
  ureaRequirement: string;
  dapRequirement: string;
  potashRequirement: string;
  zincSulphurIronAdvice: string;
  organicManureAdvice: string;
  stageSpecificSchedule: string[];
  soilHealthCardAdvice: string;
}

export function FarmerInformationForm({
  language,
  info,
  onChange,
  onSaveConsentProfile,
  savedNotice,
}: {
  language: LanguageCode;
  info: FarmerCropContextInfo;
  onChange: (next: FarmerCropContextInfo) => void;
  onSaveConsentProfile: () => void;
  savedNotice: boolean;
}) {
  const isHi = language === 'hi' || language === 'bho';
  const districts = INDIAN_STATES_DISTRICTS[info.state] || ['Patna'];

  return (
    <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4 border border-[#DCE5DD]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EEF2EE]">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#0B2415] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#063B1A]" />
            <span>
              {isHi
                ? 'किसान एवं फसल विवरण फॉर्म (एक बार सेव करें)'
                : 'Farmer & Crop Information Form'}
            </span>
          </h3>
          <p className="text-xs text-[#4A6153] mt-0.5">
            {isHi
              ? 'सही खाद, सिंचाई और राज्य-आधारित सलाह के लिए फसल की बुनियादी जानकारी भरें।'
              : 'Provide farm context once; saved in your crop profile with consent.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onSaveConsentProfile}
          className="px-4 py-2 min-h-[40px] rounded-xl bg-[#FBF6E8] border border-[#D4AF37] text-[#063B1A] text-xs font-bold hover:bg-[#F5EBD0] cursor-pointer"
        >
          {savedNotice
            ? isHi
              ? 'सेव हो गया ✓'
              : 'Saved ✓'
            : isHi
              ? 'फसल प्रोफ़ाइल में सेव करें'
              : 'Save Crop Profile'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'राज्य (State)' : 'State'}
          </label>
          <select
            value={info.state}
            onChange={(e) => {
              const nextSt = e.target.value;
              onChange({
                ...info,
                state: nextSt,
                district: INDIAN_STATES_DISTRICTS[nextSt]?.[0] || '',
              });
            }}
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            {Object.keys(INDIAN_STATES_DISTRICTS).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'जिला (District)' : 'District'}
          </label>
          <select
            value={info.district}
            onChange={(e) => onChange({ ...info, district: e.target.value })}
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'गाँव / ग्राम' : 'Village'}
          </label>
          <input
            type="text"
            value={info.village}
            onChange={(e) => onChange({ ...info, village: e.target.value })}
            placeholder={isHi ? 'गाँव का नाम' : 'Village name'}
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'फसल व किस्म (Variety)' : 'Crop & Variety'}
          </label>
          <input
            type="text"
            value={info.variety}
            onChange={(e) => onChange({ ...info, variety: e.target.value })}
            placeholder={isHi ? 'जैसे: धान स्वर्णा / गेहूँ HD-2967' : 'e.g., Wheat HD-2967'}
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'बुवाई की तारीख' : 'Sowing Date'}
          </label>
          <input
            type="date"
            value={info.sowingDate}
            onChange={(e) => onChange({ ...info, sowingDate: e.target.value })}
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'फसल की उम्र (दिन)' : 'Crop Age (Days)'}
          </label>
          <input
            type="number"
            min="1"
            max="365"
            value={info.cropAgeDays}
            onChange={(e) => onChange({ ...info, cropAgeDays: e.target.value })}
            placeholder={isHi ? 'जैसे: 35 दिन' : 'e.g., 35'}
            className="w-full px-3 py-2 min-h-[42px] text-xs font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'मिट्टी का प्रकार' : 'Soil Type'}
          </label>
          <select
            value={info.soilType}
            onChange={(e) => onChange({ ...info, soilType: e.target.value })}
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            {SOIL_TYPES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'सिंचाई सुविधा' : 'Irrigation Availability'}
          </label>
          <select
            value={info.irrigationAvailability}
            onChange={(e) => onChange({ ...info, irrigationAvailability: e.target.value })}
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            <option value="बोरवेल / पंप उपलब्ध">बोरवेल / पंप उपलब्ध</option>
            <option value="नहर सिंचाई">नहर सिंचाई</option>
            <option value="ड्रिप / स्प्रिंकलर">ड्रिप / स्प्रिंकलर</option>
            <option value="केवल बारिश आधारित">केवल बारिश आधारित</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'हाल में बारिश हुई?' : 'Recent Rainfall'}
          </label>
          <select
            value={info.recentRainfall}
            onChange={(e) => onChange({ ...info, recentRainfall: e.target.value })}
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            <option value="नहीं (सूखा मौसम)">नहीं (पिछले 7 दिन सूखा)</option>
            <option value="हल्की बारिश (1-2 दिन पहले)">हल्की बारिश (1–2 दिन पहले)</option>
            <option value="तेज़ बारिश / खेत में पानी भरा">तेज़ बारिश / खेत में पानी भरा</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'लक्षण कितने दिन से हैं?' : 'Symptom Duration'}
          </label>
          <input
            type="text"
            value={info.symptomDuration}
            onChange={(e) => onChange({ ...info, symptomDuration: e.target.value })}
            placeholder={isHi ? 'जैसे: 3–4 दिन से' : 'e.g., 4 days'}
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            {isHi ? 'पहले डाली गई खाद / दवा (यदि कोई हो)' : 'Previous Fertilizers & Pesticides'}
          </label>
          <input
            type="text"
            value={info.previousInputs}
            onChange={(e) => onChange({ ...info, previousInputs: e.target.value })}
            placeholder={isHi ? 'जैसे: 15 दिन पहले यूरिया और DAP डाला था' : 'e.g., Urea 15 days ago'}
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs text-[#3E5847] cursor-pointer">
        <input
          type="checkbox"
          checked={info.consentToSave}
          onChange={(e) => onChange({ ...info, consentToSave: e.target.checked })}
          className="rounded border-[#063B1A]"
        />
        <span>
          {isHi
            ? 'मेरी सहमति से यह जानकारी मेरी फसल प्रोफ़ाइल में सेव रखें ताकि हर बार दोबारा न भरनी पड़े।'
            : 'Save this crop profile locally with my consent so I do not need to re-enter it every time.'}
        </span>
      </label>
    </div>
  );
}

export function WaterRequirementPanel({
  language,
  farmContext,
  imageBase64,
  mimeType,
  onAssessmentReady,
}: {
  language: LanguageCode;
  farmContext: FarmerCropContextInfo;
  imageBase64: string | null;
  mimeType: string;
  onAssessmentReady?: (res: WaterAssessmentResult) => void;
}) {
  const isHi = language === 'hi' || language === 'bho';
  const [cropName, setCropName] = useState(farmContext.cropName || 'गेहूँ / धान');
  const [growthStage, setGrowthStage] = useState('बढ़वार / कल्ले निकलने की अवस्था');
  const [soilMoistureFeel, setSoilMoistureFeel] = useState(
    'मिट्टी 3–4 इंच नीचे से हल्की सूखी महसूस हो रही है'
  );
  const [lastIrrigationDaysAgo, setLastIrrigationDaysAgo] = useState('12');
  const [visibleStressSigns, setVisibleStressSigns] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WaterAssessmentResult | null>(null);

  const handleCheckWater = async () => {
    setError(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/ai/crop-water-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropName,
          cropAgeDays: farmContext.cropAgeDays,
          growthStage,
          soilType: farmContext.soilType,
          soilMoistureFeel,
          recentRainfall: farmContext.recentRainfall,
          lastIrrigationDaysAgo,
          visibleStressSigns,
          imageBase64,
          mimeType,
          language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Water assessment failed');
      setResult(data as WaterAssessmentResult);
      onAssessmentReady?.(data as WaterAssessmentResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to assess water requirement.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
      <div className="pb-4 border-b border-[#EEF2EE]">
        <p className="text-xs font-semibold text-[#9E781E]">
          {isHi
            ? 'सिंचाई व नमी विश्लेषण · केवल फोटो से सिंचाई तय नहीं की जाती'
            : 'Irrigation Assessment · Grounded on Soil Moisture & Weather'}
        </p>
        <h3 className="text-xl sm:text-2xl font-bold text-[#0B2415] mt-1 flex items-center gap-2">
          <Droplets className="w-6 h-6 text-[#0284C7]" />
          <span>क्या मेरी फसल को पानी चाहिए?</span>
        </h3>
      </div>

      <div className="p-3.5 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E3A8A] flex items-start gap-2">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          {isHi
            ? 'जरूरी नियम: केवल पत्ते की फोटो देखकर पानी देना तय नहीं किया जा सकता। जड़ के पास 3–4 इंच गहराई की मिट्टी हाथ से छूकर नमी की स्थिति चुनें।'
            : 'Important: Water need cannot be determined from a leaf photo alone. Check soil moisture 3–4 inches deep and select below.'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">फसल का नाम</label>
          <input
            type="text"
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">फसल की अवस्था</label>
          <select
            value={growthStage}
            onChange={(e) => setGrowthStage(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            <option value="अंकुरण / रोपाई अवस्था">अंकुरण / रोपाई अवस्था</option>
            <option value="बढ़वार / कल्ले निकलने की अवस्था">बढ़वार / कल्ले निकलने की अवस्था</option>
            <option value="फूल आने की संवेदनशील अवस्था">फूल आने की संवेदनशील अवस्था (CRI/Flowering)</option>
            <option value="दाना / फल पकने की अवस्था">दाना / फल पकने की अवस्था</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            मिट्टी की नमी (3–4 इंच गहराई में हाथ से जाँचें) *
          </label>
          <select
            value={soilMoistureFeel}
            onChange={(e) => setSoilMoistureFeel(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            <option value="सूखी और दरार वाली मिट्टी (हाथ से लड्डू नहीं बनता)">
              पूरी तरह सूखी / दरार वाली (लड्डू नहीं बनता)
            </option>
            <option value="मिट्टी 3–4 इंच नीचे से हल्की सूखी महसूस हो रही है">
              हल्की सूखी महसूस हो रही है
            </option>
            <option value="हल्की नमी है (मिट्टी हाथ में जुड़ती है)">
              ठीक नमी मौजूद है (हाथ में जुड़ती है)
            </option>
            <option value="खेत में बहुत गीली मिट्टी या पानी जमा है">
              अत्यधिक गीली / पानी भरा हुआ है
            </option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            पिछली सिंचाई कितने दिन पहले हुई थी?
          </label>
          <input
            type="number"
            min="0"
            value={lastIrrigationDaysAgo}
            onChange={(e) => setLastIrrigationDaysAgo(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            दिख रहे लक्षण (जैसे दोपहर में पत्ते मुड़ना, निचले पत्ते पीले होना)
          </label>
          <input
            type="text"
            value={visibleStressSigns}
            onChange={(e) => setVisibleStressSigns(e.target.value)}
            placeholder="जैसे: दोपहर में पत्तियाँ मुरझा रही हैं..."
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs">
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={loading}
        onClick={() => void handleCheckWater()}
        className="min-h-[48px] px-6 py-3 rounded-xl bg-[#063B1A] text-[#F3D37A] font-bold text-sm hover:bg-[#0A4D23] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Droplets className="w-4 h-4" />}
        <span>{loading ? 'जाँच हो रही है...' : 'सिंचाई की जरूरत जाँचें'}</span>
      </button>

      {result && (
        <div className="p-5 rounded-2xl bg-[#FAFBF9] border border-[#D8E3DA] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-base sm:text-lg font-bold text-[#063B1A]">
              {result.decisionHeadline}
            </span>
            <SpeakAloudButton
              language={language}
              label="सलाह सुनें"
              text={`${result.decisionHeadline}. ${result.reasoningSummary}. सही समय: ${result.recommendedTiming}`}
            />
          </div>
          <p className="text-sm text-[#2E4637] leading-relaxed">{result.reasoningSummary}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-white border border-[#E1E8E2]">
              <p className="font-bold text-[#063B1A]">अधिक पानी (Overwatering) के लक्षण</p>
              <p className="text-[#3E5847] mt-1">{result.overwateringSigns}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#E1E8E2]">
              <p className="font-bold text-[#9E781E]">पानी की कमी (Underwatering) के लक्षण</p>
              <p className="text-[#3E5847] mt-1">{result.underwateringSigns}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#E1E8E2]">
              <p className="font-bold text-[#063B1A]">सही समय व तरीका</p>
              <p className="text-[#3E5847] mt-1">
                {result.recommendedTiming} · {result.recommendedMethod}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#E1E8E2]">
              <p className="font-bold text-[#063B1A]">जल संरक्षण सलाह</p>
              <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[#3E5847]">
                {result.waterConservationAdvice.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-[11px] text-[#526B5C] italic">{result.photoLimitationNotice}</p>
        </div>
      )}
    </div>
  );
}

export function FertilizerRequirementPanel({
  language,
  farmContext,
  imageBase64,
  mimeType,
  onAssessmentReady,
}: {
  language: LanguageCode;
  farmContext: FarmerCropContextInfo;
  imageBase64: string | null;
  mimeType: string;
  onAssessmentReady?: (res: FertilizerAssessmentResult) => void;
}) {
  const [cropName, setCropName] = useState(farmContext.cropName || 'गेहूँ / धान');
  const [growthStage, setGrowthStage] = useState('बुवाई के 25–35 दिन बाद');
  const [soilHealthCardInfo, setSoilHealthCardInfo] = useState('');
  const [visibleSymptoms, setVisibleSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FertilizerAssessmentResult | null>(null);

  const handleCheckFertilizer = async () => {
    setError(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/ai/crop-fertilizer-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropName,
          growthStage,
          soilType: farmContext.soilType,
          soilHealthCardInfo,
          previousFertilizers: farmContext.previousInputs,
          visibleDeficiencySymptoms: visibleSymptoms,
          irrigationCondition: farmContext.irrigationAvailability,
          state: farmContext.state,
          imageBase64,
          mimeType,
          language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Fertilizer check failed');
      setResult(data as FertilizerAssessmentResult);
      onAssessmentReady?.(data as FertilizerAssessmentResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to assess fertilizer requirement.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
      <div className="pb-4 border-b border-[#EEF2EE]">
        <p className="text-xs font-semibold text-[#9E781E]">
          मृदा स्वास्थ्य कार्ड एवं फसल अवस्था आधारित पोषण सलाह
        </p>
        <h3 className="text-xl sm:text-2xl font-bold text-[#0B2415] mt-1 flex items-center gap-2">
          <Sprout className="w-6 h-6 text-[#063B1A]" />
          <span>फसल को कौन सी खाद चाहिए?</span>
        </h3>
      </div>

      <div className="p-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          सावधानी: पत्तियाँ पीली दिखने का कारण हमेशा यूरिया (नाइट्रोजन) की कमी नहीं होता—जलभराव, जड़ सड़न, ज़िंक/सल्फर की कमी या फफूंदी रोग से भी पत्ते पीले पड़ते हैं।
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">फसल का नाम</label>
          <input
            type="text"
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">फसल की अवस्था</label>
          <input
            type="text"
            value={growthStage}
            onChange={(e) => setGrowthStage(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            Soil Health Card (मृदा कार्ड) रिपोर्ट — यदि उपलब्ध हो
          </label>
          <input
            type="text"
            value={soilHealthCardInfo}
            onChange={(e) => setSoilHealthCardInfo(e.target.value)}
            placeholder="जैसे: pH 7.4, N कम, P मध्यम, Zn की कमी"
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            दिख रहे पीलेपन / कमी के लक्षण
          </label>
          <input
            type="text"
            value={visibleSymptoms}
            onChange={(e) => setVisibleSymptoms(e.target.value)}
            placeholder="जैसे: नई पत्तियाँ पीली हैं या किनारों पर सूख रही हैं"
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs">
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={loading}
        onClick={() => void handleCheckFertilizer()}
        className="min-h-[48px] px-6 py-3 rounded-xl bg-[#063B1A] text-[#F3D37A] font-bold text-sm hover:bg-[#0A4D23] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sprout className="w-4 h-4" />}
        <span>{loading ? 'खाद विश्लेषण हो रहा है...' : 'सही खाद व पोषण की जाँच करें'}</span>
      </button>

      {result && (
        <div className="p-5 rounded-2xl bg-[#FAFBF9] border border-[#D8E3DA] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-bold text-[#063B1A]">पोषक तत्व एवं खाद मूल्यांकन</h4>
            <SpeakAloudButton
              language={language}
              label="सलाह सुनें"
              text={`${result.yellowingCautionNote}. यूरिया सलाह: ${result.ureaRequirement}. जैविक खाद: ${result.organicManureAdvice}`}
            />
          </div>

          <p className="text-xs font-medium text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] p-3 rounded-xl">
            {result.yellowingCautionNote}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-white border border-[#E1E8E2]">
              <p className="font-bold text-[#063B1A]">नाइट्रोजन / यूरिया (Urea)</p>
              <p className="text-[#3E5847] mt-1">{result.ureaRequirement}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#E1E8E2]">
              <p className="font-bold text-[#063B1A]">फॉस्फोरस / DAP व पोटाश (MOP)</p>
              <p className="text-[#3E5847] mt-1">
                {result.dapRequirement} · {result.potashRequirement}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#E1E8E2]">
              <p className="font-bold text-[#063B1A]">सल्फर, ज़िंक, आयरन व सूक्ष्म तत्व</p>
              <p className="text-[#3E5847] mt-1">{result.zincSulphurIronAdvice}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#E1E8E2]">
              <p className="font-bold text-[#063B1A]">जैविक खाद / गोबर खाद / वर्मीकम्पोस्ट</p>
              <p className="text-[#3E5847] mt-1">{result.organicManureAdvice}</p>
            </div>
          </div>

          <div className="text-xs text-[#2E4637]">
            <p className="font-bold text-[#063B1A] mb-1">संभावित पोषक कमी व चरणबद्ध सलाह:</p>
            <ul className="list-disc pl-5 space-y-1">
              {result.nutrientDeficiencyClues.map((c, i) => (
                <li key={`n-${i}`}>{c}</li>
              ))}
              {result.stageSpecificSchedule.map((s, i) => (
                <li key={`s-${i}`}>{s}</li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-[#526B5C]">{result.soilHealthCardAdvice}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function VerifiedMedicineDirectoryPanel({
  language,
  onSelectForCalculator,
}: {
  language: LanguageCode;
  onSelectForCalculator?: () => void;
}) {
  const isHi = language === 'hi' || language === 'bho';
  const [search, setSearch] = useState('');

  const filtered = VERIFIED_MEDICINE_LABELS.filter((m) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      m.nameHi.toLowerCase().includes(q) ||
      m.nameEn.toLowerCase().includes(q) ||
      m.approvedCrops.some((c) => c.toLowerCase().includes(q)) ||
      m.targetPestsOrDiseasesHi.some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF2EE]">
        <div>
          <p className="text-xs font-semibold text-[#9E781E]">
            CIB&RC पंजीकृत एवं ICAR अनुमोदित सुरक्षित दवा सूची (प्रतिबंधित रसायन शामिल नहीं)
          </p>
          <h3 className="text-xl sm:text-2xl font-bold text-[#0B2415] mt-1 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#063B1A]" />
            <span>दवा की आधिकारिक जानकारी (Verified Medicine Directory)</span>
          </h3>
        </div>
        {onSelectForCalculator && (
          <button
            type="button"
            onClick={onSelectForCalculator}
            className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#063B1A] text-[#F3D37A] text-xs font-bold cursor-pointer"
          >
            खेत कैलकुलेटर में मात्रा निकालें →
          </button>
        )}
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={isHi ? 'फसल (धान, गेहूँ, आलू) या बीमारी से खोजें...' : 'Search by crop, medicine, or pest...'}
        className="w-full px-4 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((med) => (
          <div
            key={med.id}
            className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DDE7DF] space-y-2 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <h4 className="text-sm font-bold text-[#063B1A]">
                {isHi ? med.nameHi : med.nameEn}
              </h4>
              <span className="font-semibold text-[#9E781E] whitespace-nowrap">
                {med.type === 'organic' ? 'जैविक / IPM' : med.type.toUpperCase()}
              </span>
            </div>
            <p className="text-[#2E4637]">
              <strong>अनुमोदित फसलें:</strong> {med.approvedCrops.join(', ')}
            </p>
            <p className="text-[#2E4637]">
              <strong>नियंत्रित रोग/कीट:</strong> {med.targetPestsOrDiseasesHi.join(', ')}
            </p>
            <p className="text-[#0B2415] font-mono">
              <strong>मात्रा:</strong>{' '}
              {med.dosePerLitre ? `${med.dosePerLitre} ${med.doseUnit}/लीटर` : ''}{' '}
              {med.dosePerHectare ? `(${med.dosePerHectare} ${med.doseUnit}/हेक्टेयर)` : ''}
            </p>
            <p className="text-[#92400E]">
              <strong>प्रतीक्षा अवधि (PHI):</strong> {med.phiDays}
            </p>
            <p className="text-[#4A6153]">{med.ppePrecautionsHi}</p>
            <p className="text-[11px] text-[#526B5C]">
              स्रोत: {med.sourceName} · सत्यापन: {med.lastVerifiedDate}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FollowUpComparisonPanel({
  language,
  previousImageBase64,
  previousMimeType,
  previousIssueSummary,
}: {
  language: LanguageCode;
  previousImageBase64: string | null;
  previousMimeType: string;
  previousIssueSummary: string;
}) {
  const [newPreview, setNewPreview] = useState<string | null>(null);
  const [newBase64, setNewBase64] = useState<string | null>(null);
  const [newMime, setNewMime] = useState('image/jpeg');
  const [daysSince, setDaysSince] = useState('5');
  const [treatmentApplied, setTreatmentApplied] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<{
    comparisonStatus: string;
    statusLabelHi: string;
    visualChangesObserved: string[];
    comparisonSummary: string;
    expertInspectionNeeded: boolean;
    nextActionAdvice: string;
  } | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setComparison(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setNewPreview(dataUrl);
      const idx = dataUrl.indexOf(',');
      if (idx !== -1) setNewBase64(dataUrl.slice(idx + 1));
      setNewMime(file.type || 'image/jpeg');
    };
    reader.readAsDataURL(file);
  };

  const handleCompare = async () => {
    if (!newBase64) {
      setError('कृपया उपचार के बाद की नई फसल फोटो चुनें।');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/ai/crop-doctor-compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          previousImageBase64,
          previousMimeType,
          newImageBase64: newBase64,
          newMimeType: newMime,
          previousIssueSummary,
          treatmentApplied,
          daysSinceTreatment: daysSince,
          language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Comparison failed');
      setComparison(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Follow-up comparison failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-base font-bold text-[#0B2415]">
            उपचार के बाद फॉलो-अप फोटो तुलना (Before vs After Follow-up)
          </h4>
          <p className="text-xs text-[#4A6153]">
            सुधार जाँचने के लिए नई फोटो अपलोड करें (केवल फोटो के अंतर से पूरी तरह ठीक होने की गारंटी नहीं दी जाती)।
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            उपचार के कितने दिन बाद?
          </label>
          <input
            type="number"
            min="1"
            value={daysSince}
            onChange={(e) => setDaysSince(e.target.value)}
            className="w-full px-3 py-2 min-h-[42px] text-xs font-mono bg-white border border-[#D8E3DA] rounded-xl"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-semibold text-[#2E4637] mb-1">
            कौन सा उपचार / दवा / खाद डाली गई?
          </label>
          <input
            type="text"
            value={treatmentApplied}
            onChange={(e) => setTreatmentApplied(e.target.value)}
            placeholder="जैसे: नीम तेल छिड़काव या ट्राइकोडर्मा..."
            className="w-full px-3 py-2 min-h-[42px] text-xs bg-white border border-[#D8E3DA] rounded-xl"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white border border-[#063B1A]/35 text-xs font-bold text-[#063B1A] cursor-pointer hover:bg-[#F2F6F3]">
          <Upload className="w-4 h-4" />
          <span>{newPreview ? 'नई फोटो बदलें' : 'फॉलो-अप नई फोटो चुनें'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </label>

        <button
          type="button"
          disabled={loading || !newBase64}
          onClick={() => void handleCompare()}
          className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#063B1A] text-[#F3D37A] text-xs font-bold disabled:opacity-50 cursor-pointer inline-flex items-center gap-2"
        >
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>फोटो तुलना करें</span>
        </button>
      </div>

      {newPreview && (
        <div className="grid grid-cols-2 gap-3 max-w-md">
          {previousImageBase64 && (
            <div>
              <p className="text-[11px] font-semibold text-[#4A6153] mb-1">पहले की फोटो</p>
              <img
                src={`data:${previousMimeType};base64,${previousImageBase64}`}
                alt="Before treatment"
                className="w-full h-28 object-cover rounded-xl border border-[#DCE5DD]"
              />
            </div>
          )}
          <div>
            <p className="text-[11px] font-semibold text-[#063B1A] mb-1">नई फॉलो-अप फोटो</p>
            <img
              src={newPreview}
              alt="After treatment follow-up"
              className="w-full h-28 object-cover rounded-xl border border-[#063B1A]/40"
            />
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs">
          {error}
        </div>
      )}

      {comparison && (
        <div className="p-4 rounded-xl bg-white border border-[#DCE5DD] space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-sm text-[#063B1A] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{comparison.statusLabelHi}</span>
            </span>
            <SpeakAloudButton
              language={language}
              label="तुलना सुनें"
              text={`${comparison.statusLabelHi}. ${comparison.comparisonSummary}. ${comparison.nextActionAdvice}`}
            />
          </div>
          <p className="text-[#2E4637] leading-relaxed">{comparison.comparisonSummary}</p>
          <ul className="list-disc pl-4 text-[#4A6153] space-y-0.5">
            {comparison.visualChangesObserved.map((v, i) => (
              <li key={i}>{v}</li>
            ))}
          </ul>
          <p className="font-semibold text-[#063B1A]">अगला कदम: {comparison.nextActionAdvice}</p>
          {comparison.expertInspectionNeeded && (
            <p className="text-[#92400E] font-semibold">
              कृषि विशेषज्ञ (KVK) द्वारा खेत निरीक्षण की सलाह दी जाती है।
            </p>
          )}
        </div>
      )}
    </div>
  );
}
