import { useEffect, useState } from 'react';
import { AlertTriangle, Calculator, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import {
  ApprovedMedicineLabel,
  convertToHectaresAndAcres,
  DEFAULT_LAND_STANDARD,
  LandAreaUnit,
  STATE_LAND_STANDARDS,
  VERIFIED_MEDICINE_LABELS,
} from '../data/cropDoctorKnowledge';
import { INDIAN_STATES_DISTRICTS } from '../data/agriCatalog';
import { LanguageCode } from '../types';
import { SpeakAloudButton } from './VoiceControls';

export interface CalculatorReportSummary {
  farmAreaLabel: string;
  medicineName: string;
  doseSummary: string;
  perTankQty: string;
  totalFieldQty: string;
  totalWaterLitres: string;
  tanksNeeded: number;
  safetySummary: string;
}

const AREA_UNIT_OPTIONS: Array<{ value: LandAreaUnit; hi: string; en: string }> = [
  { value: 'acre', hi: 'एकड़ (Acre)', en: 'Acre' },
  { value: 'hectare', hi: 'हेक्टेयर (Hectare)', en: 'Hectare' },
  { value: 'bigha', hi: 'बीघा (Bigha)', en: 'Bigha' },
  { value: 'katha', hi: 'कट्ठा (Katha)', en: 'Katha' },
  { value: 'decimal', hi: 'डिसमिल (Decimal)', en: 'Decimal' },
  { value: 'sqm', hi: 'वर्ग मीटर (Sq. m)', en: 'Square Metre' },
];

const CROP_OPTIONS = [
  'Paddy',
  'Wheat',
  'Potato',
  'Tomato',
  'Maize',
  'Mustard',
  'Onion',
  'Pulses',
  'Vegetables',
  'Other',
];

export function CropDoctorCalculator({
  language,
  defaultState = 'Bihar',
  defaultCrop = 'Paddy',
  defaultPest = '',
  onCalculatedSummary,
}: {
  language: LanguageCode;
  defaultState?: string;
  defaultCrop?: string;
  defaultPest?: string;
  onCalculatedSummary?: (summary: CalculatorReportSummary) => void;
}) {
  const isHi = language === 'hi' || language === 'bho';

  const [stateName, setStateName] = useState(defaultState || 'Bihar');
  const [cropName, setCropName] = useState(defaultCrop || 'Paddy');
  const [pestOrDisease, setPestOrDisease] = useState(defaultPest);
  const [growthStage, setGrowthStage] = useState('Vegetative / बढ़वार अवस्था');
  const [areaValue, setAreaValue] = useState('1');
  const [areaUnit, setAreaUnit] = useState<LandAreaUnit>('acre');
  const [customBighaSqM, setCustomBighaSqM] = useState('');

  const [selectedMedId, setSelectedMedId] = useState<string>(VERIFIED_MEDICINE_LABELS[0].id);
  const [customMedicineName, setCustomMedicineName] = useState('');
  const [doseMode, setDoseMode] = useState<'per_litre' | 'per_hectare'>('per_litre');
  const [tankCapacityLitres, setTankCapacityLitres] = useState('16');
  const [tanksAvailable, setTanksAvailable] = useState('1');

  useEffect(() => {
    if (defaultState && INDIAN_STATES_DISTRICTS[defaultState]) {
      setStateName(defaultState);
    }
  }, [defaultState]);

  useEffect(() => {
    if (defaultPest) {
      setPestOrDisease(defaultPest);
    }
  }, [defaultPest]);

  const numericArea = Math.max(0, Number(areaValue) || 0);
  const numericTankCap = Math.max(1, Number(tankCapacityLitres) || 16);
  const numericTanksAvail = Math.max(1, Number(tanksAvailable) || 1);

  const rawStd = STATE_LAND_STANDARDS[stateName] || DEFAULT_LAND_STANDARD;
  const customSqMVal = Number(customBighaSqM);
  const effectiveBighaSqM =
    (areaUnit === 'bigha' || areaUnit === 'katha') &&
    Number.isFinite(customSqMVal) &&
    customSqMVal > 200
      ? customSqMVal
      : rawStd.bighaSqM;

  // Compute area cleanly using state/custom standard
  const conversion = convertToHectaresAndAcres(numericArea, areaUnit, stateName);
  const effectiveSqM =
    areaUnit === 'bigha'
      ? numericArea * effectiveBighaSqM
      : areaUnit === 'katha'
        ? numericArea * (effectiveBighaSqM / rawStd.kathaPerBigha)
        : conversion.sqm;
  const effectiveHectares = effectiveSqM / 10000;
  const effectiveAcres = effectiveSqM / 4046.8564;

  const selectedMedicine: ApprovedMedicineLabel | null =
    selectedMedId === 'custom_unverified'
      ? null
      : VERIFIED_MEDICINE_LABELS.find((m) => m.id === selectedMedId) || null;

  const isCropApprovedForMedicine =
    selectedMedicine !== null &&
    (selectedMedicine.approvedCrops.includes(cropName) ||
      (cropName === 'Vegetables' && selectedMedicine.approvedCrops.includes('Vegetables')));

  const canCalculate =
    selectedMedicine !== null && isCropApprovedForMedicine && effectiveHectares > 0 && numericTankCap > 0;

  let totalWaterLitres = 0;
  let exactTanksNeeded = 0;
  let totalMedicineQty = 0;
  let perTankMedicineQty = 0;
  let doseLabel = '';

  if (canCalculate && selectedMedicine) {
    totalWaterLitres = effectiveHectares * selectedMedicine.recommendedWaterLitresPerHectare;
    exactTanksNeeded = Math.max(1, Math.ceil(totalWaterLitres / numericTankCap));

    if (doseMode === 'per_litre' && selectedMedicine.dosePerLitre) {
      perTankMedicineQty = selectedMedicine.dosePerLitre * numericTankCap;
      totalMedicineQty = selectedMedicine.dosePerLitre * totalWaterLitres;
      doseLabel = `${selectedMedicine.dosePerLitre} ${selectedMedicine.doseUnit} / लीटर पानी`;
    } else if (selectedMedicine.dosePerHectare) {
      totalMedicineQty = selectedMedicine.dosePerHectare * effectiveHectares;
      perTankMedicineQty = totalMedicineQty / exactTanksNeeded;
      const perAcreApprox = (selectedMedicine.dosePerHectare / 2.47105).toFixed(1);
      doseLabel = `${selectedMedicine.dosePerHectare} ${selectedMedicine.doseUnit}/हेक्टेयर (≈ ${perAcreApprox} ${selectedMedicine.doseUnit}/एकड़)`;
    }
  }

  const formatQty = (qty: number, unit: 'ml' | 'g') => {
    if (qty >= 1000) {
      return `${(qty / 1000).toFixed(2)} ${unit === 'ml' ? 'लीटर (L)' : 'किलो (kg)'} (${qty.toFixed(0)} ${unit})`;
    }
    return `${qty.toFixed(1)} ${unit}`;
  };

  useEffect(() => {
    if (!onCalculatedSummary) return;
    if (canCalculate && selectedMedicine) {
      onCalculatedSummary({
        farmAreaLabel: `${numericArea} ${areaUnit} (${effectiveAcres.toFixed(2)} एकड़ / ${effectiveHectares.toFixed(3)} हेक्टेयर, ${stateName})`,
        medicineName: isHi ? selectedMedicine.nameHi : selectedMedicine.nameEn,
        doseSummary: doseLabel,
        perTankQty: formatQty(perTankMedicineQty, selectedMedicine.doseUnit),
        totalFieldQty: formatQty(totalMedicineQty, selectedMedicine.doseUnit),
        totalWaterLitres: `${totalWaterLitres.toFixed(0)} लीटर`,
        tanksNeeded: exactTanksNeeded,
        safetySummary: `${selectedMedicine.ppePrecautionsHi} · प्रतीक्षा अवधि (PHI): ${selectedMedicine.phiDays}`,
      });
    }
  }, [
    canCalculate,
    selectedMedicine,
    numericArea,
    areaUnit,
    effectiveAcres,
    effectiveHectares,
    stateName,
    doseLabel,
    perTankMedicineQty,
    totalMedicineQty,
    totalWaterLitres,
    exactTanksNeeded,
    isHi,
    onCalculatedSummary,
  ]);

  return (
    <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EEF2EE]">
        <div>
          <p className="text-xs font-semibold text-[#9E781E]">
            {isHi
              ? 'CIB&RC सत्यापित लेबल आधारित गणना · कोई अनुमानित मात्रा नहीं'
              : 'Verified CIB&RC Label Math · Never Mixes Litre vs Acre Units'}
          </p>
          <h3 className="text-xl sm:text-2xl font-bold text-[#0B2415] mt-1 flex items-center gap-2">
            <Calculator className="w-6 h-6 text-[#063B1A]" />
            <span>
              {isHi ? 'खेत के क्षेत्रफल और दवा की मात्रा का कैलकुलेटर' : 'Farm Area & Medicine Calculator'}
            </span>
          </h3>
        </div>
        {canCalculate && selectedMedicine && (
          <SpeakAloudButton
            language={language}
            label={isHi ? 'हिसाब सुनें' : 'Listen Result'}
            text={`${numericArea} ${areaUnit} खेत के लिए ${selectedMedicine.nameHi} की कुल मात्रा ${formatQty(totalMedicineQty, selectedMedicine.doseUnit)} और कुल पानी ${totalWaterLitres.toFixed(0)} लीटर लगेगा। ${numericTankCap} लीटर की लगभग ${exactTanksNeeded} टंकी बनेंगी, प्रति टंकी ${formatQty(perTankMedicineQty, selectedMedicine.doseUnit)} दवा डालें।`}
          />
        )}
      </div>

      {/* Input Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            {isHi ? 'राज्य (बीघा/कट्ठा मानक हेतु)' : 'State (for Bigha/Katha standard)'}
          </label>
          <select
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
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
            {isHi ? 'फसल चुनें' : 'Crop Name'}
          </label>
          <select
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            {CROP_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            {isHi ? 'रोग या कीट (वैकल्पिक)' : 'Disease or Pest'}
          </label>
          <input
            type="text"
            value={pestOrDisease}
            onChange={(e) => setPestOrDisease(e.target.value)}
            placeholder={isHi ? 'जैसे: झुलसा, माहू, तना छेदक' : 'e.g., Blight, Aphids, Stem Borer'}
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            {isHi ? 'फसल की अवस्था' : 'Crop Growth Stage'}
          </label>
          <select
            value={growthStage}
            onChange={(e) => setGrowthStage(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            <option value="Seedling / अंकुरण">अंकुरण / पौध अवस्था (Seedling)</option>
            <option value="Vegetative / बढ़वार अवस्था">बढ़वार अवस्था (Vegetative)</option>
            <option value="Flowering / फूल व बाली अवस्था">फूल व बाली अवस्था (Flowering)</option>
            <option value="Fruiting / दाना भरने की अवस्था">दाना / फल अवस्था (Grain/Fruit Fill)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            {isHi ? 'खेत का क्षेत्रफल (संख्या लिखें)' : 'Total Farm Area'}
          </label>
          <input
            type="number"
            min="0.01"
            step="0.1"
            value={areaValue}
            onChange={(e) => setAreaValue(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            {isHi ? 'क्षेत्रफल की इकाई' : 'Area Unit'}
          </label>
          <select
            value={areaUnit}
            onChange={(e) => setAreaUnit(e.target.value as LandAreaUnit)}
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            {AREA_UNIT_OPTIONS.map((u) => (
              <option key={u.value} value={u.value}>
                {isHi ? u.hi : u.en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Regional Bigha/Katha standard banner */}
      {(areaUnit === 'bigha' || areaUnit === 'katha') && (
        <div className="p-4 rounded-2xl bg-[#FBF6E8] border border-[#D4AF37]/50 space-y-2.5 text-xs text-[#063B1A]">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9E781E]" />
            <div>
              <p className="font-bold">
                {stateName}: {rawStd.labelHi}
              </p>
              <p className="text-[#3E5847] mt-0.5 leading-relaxed">{rawStd.noteHi}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="font-semibold text-[#1E3B29]">
              {isHi
                ? 'यदि आपके गाँव में बीघा अलग है, तो 1 बीघा का वर्ग मीटर दर्ज करें (वैकल्पिक):'
                : 'Optional local override (1 Bigha in sq. metres):'}
            </label>
            <input
              type="number"
              min="300"
              step="10"
              value={customBighaSqM}
              onChange={(e) => setCustomBighaSqM(e.target.value)}
              placeholder={`${Math.round(rawStd.bighaSqM)} वर्ग मी.`}
              className="w-40 px-3 py-1.5 text-xs font-mono bg-white border border-[#D4AF37]/60 rounded-lg"
            />
          </div>
        </div>
      )}

      {/* Medicine & Sprayer Tank Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            {isHi ? 'CIB&RC प्रमाणित दवा / सक्रिय तत्व चुनें' : 'Verified Medicine / Active Ingredient'}
          </label>
          <select
            value={selectedMedId}
            onChange={(e) => setSelectedMedId(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            {VERIFIED_MEDICINE_LABELS.map((m) => (
              <option key={m.id} value={m.id}>
                {isHi ? m.nameHi : m.nameEn}
              </option>
            ))}
            <option value="custom_unverified">
              {isHi ? 'अन्य दवा (लेबल सत्यापित नहीं)' : 'Other / Unlisted Medicine'}
            </option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            {isHi ? 'स्प्रेयर टंकी क्षमता (लीटर)' : 'Sprayer Tank Capacity (L)'}
          </label>
          <select
            value={tankCapacityLitres}
            onChange={(e) => setTankCapacityLitres(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          >
            <option value="12">12 लीटर (छोटी टंकी)</option>
            <option value="15">15 लीटर (मानक पंप)</option>
            <option value="16">16 लीटर (बैटरी पंप)</option>
            <option value="20">20 लीटर (बड़ा पंप)</option>
            <option value="200">200 लीटर (ट्रैक्टर ड्रम)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            {isHi ? 'उपलब्ध टंकियों की संख्या' : 'Available Sprayer Tanks'}
          </label>
          <input
            type="number"
            min="1"
            max="50"
            value={tanksAvailable}
            onChange={(e) => setTanksAvailable(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>
      </div>

      {selectedMedId === 'custom_unverified' && (
        <div>
          <label className="block text-xs font-semibold text-[#1E3B29] mb-1">
            {isHi ? 'दवा का नाम लिखें (जाँच हेतु)' : 'Enter Medicine Name'}
          </label>
          <input
            type="text"
            value={customMedicineName}
            onChange={(e) => setCustomMedicineName(e.target.value)}
            placeholder={isHi ? 'दवा का नाम...' : 'Medicine name...'}
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
          />
        </div>
      )}

      {/* Explicit Unit Mode Selector (Per Litre vs Per Hectare/Acre) */}
      {selectedMedicine && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#2E4637]">
            {isHi ? 'मात्रा गणना का आधार:' : 'Calculation Basis:'}
          </span>
          <button
            type="button"
            onClick={() => setDoseMode('per_litre')}
            className={`px-3.5 py-2 text-xs font-bold rounded-xl border cursor-pointer ${
              doseMode === 'per_litre'
                ? 'bg-[#063B1A] text-[#F3D37A] border-[#063B1A]'
                : 'bg-white text-[#2E4637] border-[#D8E3DA]'
            }`}
          >
            {isHi ? 'प्रति लीटर पानी के अनुसार' : 'Dose Per Litre of Water'}
          </button>
          <button
            type="button"
            onClick={() => setDoseMode('per_hectare')}
            className={`px-3.5 py-2 text-xs font-bold rounded-xl border cursor-pointer ${
              doseMode === 'per_hectare'
                ? 'bg-[#063B1A] text-[#F3D37A] border-[#063B1A]'
                : 'bg-white text-[#2E4637] border-[#D8E3DA]'
            }`}
          >
            {isHi ? 'प्रति हेक्टेयर / एकड़ लेबल के अनुसार' : 'Dose Per Hectare / Acre'}
          </button>
        </div>
      )}

      {/* Safety Block when Unverified OR Crop Not Approved on Label */}
      {(!selectedMedicine || !isCropApprovedForMedicine) && (
        <div className="p-5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] space-y-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>
              {!selectedMedicine
                ? isHi
                  ? 'इस दवा की आधिकारिक खुराक उपलब्ध नहीं — अनुमानित गणना रोक दी गई है'
                  : 'Verified Label Unavailable — Dosage Estimation Blocked'
                : isHi
                  ? `"${cropName}" फसल के लिए "${selectedMedicine.nameHi}" का लेबल अनुमोदन सूची में नहीं है`
                  : `"${selectedMedicine.nameEn}" does not list "${cropName}" in our verified CIB&RC crop label dataset`}
            </span>
          </div>
          <p className="text-xs leading-relaxed">
            {isHi
              ? 'सुरक्षा नियम: बिना सत्यापित फसल-विशिष्ट लेबल या कृषि विज्ञान केंद्र (KVK) अनुमोदन के दवा की मात्रा नहीं बताई जाती। कृपया बोतल पर छपा आधिकारिक लेबल देखें या नजदीकी कृषि विशेषज्ञ / KVK अधिकारी से संपर्क करें।'
              : 'Safety Rule: Never invent pesticide dosage without an approved crop-specific CIB&RC label. Please check the official product label or consult your nearest Krishi Vigyan Kendra (KVK) agronomist.'}
          </p>
        </div>
      )}

      {/* Verified Calculation Output */}
      {canCalculate && selectedMedicine && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-[#EFF5F0] border border-[#DCE6DE]">
              <p className="text-[11px] font-semibold text-[#445E4E]">
                {isHi ? 'कुल खेत क्षेत्रफल' : 'Converted Field Area'}
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-[#063B1A] mt-1">
                {effectiveAcres.toFixed(2)} एकड़ ({effectiveHectares.toFixed(3)} हेक्टेयर)
              </p>
              <p className="text-[11px] text-[#526B5C] font-mono tabular-nums mt-0.5">
                {Math.round(effectiveSqM).toLocaleString()} वर्ग मीटर
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FBF6E8] border border-[#D4AF37]/60">
              <p className="text-[11px] font-semibold text-[#9E781E]">
                {isHi ? 'एक टंकी में दवा की मात्रा' : 'Medicine Per Tank'}
              </p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#063B1A] mt-1">
                {formatQty(perTankMedicineQty, selectedMedicine.doseUnit)}
              </p>
              <p className="text-[11px] text-[#3E5847] mt-0.5">
                {numericTankCap} लीटर पानी प्रति टंकी
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#063B1A] text-[#FAF8F2] border border-[#D4AF37]/60">
              <p className="text-[11px] font-semibold text-[#F3D37A]">
                {isHi ? 'पूरे खेत के लिए कुल दवा' : 'Total Medicine for Field'}
              </p>
              <p className="text-xl font-bold font-mono tabular-nums text-white mt-1">
                {formatQty(totalMedicineQty, selectedMedicine.doseUnit)}
              </p>
              <p className="text-[11px] text-[#DCEADF] mt-0.5 tabular-nums">
                कुल घोल: {totalWaterLitres.toFixed(0)} लीटर ({exactTanksNeeded} टंकी)
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DDE7DF] space-y-2 text-xs text-[#2E4637]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#063B1A] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0F5C2B]" />
                <span>
                  सत्यापित खुराक ({doseMode === 'per_litre' ? 'प्रति लीटर' : 'प्रति हेक्टेयर/एकड़'}):{' '}
                  {doseLabel}
                </span>
              </span>
              <span className="text-[11px] text-[#526B5C]">
                स्रोत: {selectedMedicine.sourceName} · सत्यापित: {selectedMedicine.lastVerifiedDate}
              </span>
            </div>

            <p>
              <strong>स्प्रे टंकी योजना:</strong> आपके पास {numericTanksAvail} टंकी उपलब्ध हैं; पूरे खेत में छिड़काव के लिए कुल{' '}
              <strong className="font-mono tabular-nums">{exactTanksNeeded} बार टंकी</strong> भरनी होगी।
            </p>

            <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p>
                  <strong>सुरक्षा एवं प्रतीक्षा अवधि (PHI):</strong> {selectedMedicine.phiDays}। {selectedMedicine.ppePrecautionsHi}
                </p>
                <p>
                  <strong>खेत में पुनः प्रवेश:</strong> {selectedMedicine.reEntryNoteHi}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
