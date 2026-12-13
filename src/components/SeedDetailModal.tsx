import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ImageOff,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  BIHAR_MAJOR_DISTRICTS,
  SEED_CROP_LIST,
  SeedCropCategory,
  SeedVarietyCategory,
  SeedVarietyRecord,
} from '../data/seedCatalog';
import { INDIAN_STATES_DISTRICTS } from '../data/agriCatalog';

export function SeedPhotoFrame({
  url,
  alt,
  emptyLabelHi,
  emptyLabelEn,
  hi,
  compact = false,
  size,
}: {
  url: string | null;
  alt: string;
  emptyLabelHi: string;
  emptyLabelEn: string;
  hi: boolean;
  compact?: boolean;
  size?: 'cardTop' | 'modal' | 'compact' | 'table';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const mode = size || (compact ? 'compact' : 'modal');

  const heightCls =
    mode === 'table'
      ? 'h-24'
      : mode === 'compact'
        ? 'h-32'
        : mode === 'cardTop'
          ? 'h-48'
          : 'h-44';

  if (url && !imgFailed) {
    return (
      <img
        src={url}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full ${heightCls} object-cover rounded-2xl border border-[#DCE5DD] bg-white`}
      />
    );
  }

  return (
    <div
      className={`w-full ${heightCls} rounded-2xl border border-dashed border-[#CBD8CE] bg-gradient-to-br from-[#F4F8F5] via-[#FAFBF9] to-[#FBF6E8] flex flex-col items-center justify-center p-3 text-center`}
    >
      <ImageOff className={`${mode === 'table' ? 'w-4 h-4 mb-1' : 'w-6 h-6 mb-1.5'} text-[#64748B]`} />
      <p
        className={`${
          mode === 'table' ? 'text-[10px]' : 'text-xs'
        } font-bold text-[#1E3B29] leading-snug max-w-[260px]`}
      >
        {hi ? 'असली बीज/पैकेट फोटो अभी उपलब्ध नहीं' : 'Real Seed / Packet Photo Not Available'}
      </p>
      {mode !== 'table' && (
        <p className="text-[11px] text-[#4A6153] leading-snug max-w-[270px] mt-1">
          {hi ? emptyLabelHi : emptyLabelEn}
        </p>
      )}
    </div>
  );
}

export function SeedDetailModal({
  seed,
  hi,
  onClose,
  isCompared,
  onToggleCompare,
}: {
  seed: SeedVarietyRecord;
  hi: boolean;
  onClose: () => void;
  isCompared: boolean;
  onToggleCompare: (id: string) => void;
}) {
  const isGovt = seed.varietyCategory === 'public_govt_notified';

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5">
      <div className="max-w-3xl w-full max-h-[90vh] overflow-y-auto bg-white rounded-3xl border border-[#D4AF37]/50 shadow-2xl p-5 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E5ECE6]">
          <div>
            <p className="text-xs font-bold text-[#9E781E]">
              {isGovt
                ? hi
                  ? 'सरकारी / ICAR अधिसूचित सार्वजनिक किस्म'
                  : 'Govt / ICAR Notified Public Variety'
                : hi
                  ? 'निजी कंपनी / व्यावसायिक बीज उत्पाद'
                  : 'Private Seed Company Product'}{' '}
              · {seed.cropTypeHi}
            </p>
            <h3 className="text-xl sm:text-2xl font-bold text-[#0B2415] mt-0.5">
              {hi ? seed.varietyNameHi : seed.varietyName}
            </h3>
            <p className="text-xs text-[#3E5847] mt-0.5">
              {hi ? seed.companyNameHi : seed.companyName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#F2F6F3] text-[#0B2415] hover:bg-[#E4ECE6] cursor-pointer shrink-0"
            aria-label="Close seed details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1 & 6: Real Product Photo & Real Packet Photo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#1E3B29]">
              1. {hi ? 'बीज उत्पाद फोटो (Product Photo)' : 'Real Product Photo'}
            </p>
            <SeedPhotoFrame
              url={seed.productPhotoUrl}
              alt={`${seed.varietyName} product`}
              emptyLabelHi={seed.photoStatusNoteHi}
              emptyLabelEn={seed.photoStatusNoteEn}
              hi={hi}
            />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#1E3B29]">
              6. {hi ? 'असली पैकेट फोटो (Packet Photo)' : 'Real Packet Photo'}
            </p>
            <SeedPhotoFrame
              url={seed.packetPhotoUrl}
              alt={`${seed.varietyName} packet`}
              emptyLabelHi={
                seed.packetPhotoUrl
                  ? seed.photoStatusNoteHi
                  : 'असली पैकेट की तस्वीर अभी उपलब्ध नहीं (Not Verified)'
              }
              emptyLabelEn="Real packet photo not available (Not Verified)"
              hi={hi}
            />
          </div>
        </div>

        {/* All 19 Structured Attributes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD]">
            <p className="text-[#4A6153] font-semibold">
              2. {hi ? 'कंपनी / जारीकर्ता व ब्रांड' : 'Company / Issuer & Brand'}
            </p>
            <p className="font-bold text-[#0B2415] mt-1">
              {hi ? seed.companyNameHi : seed.companyName}
            </p>
            <p className="text-[#4A6153] mt-0.5">{seed.brandName}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD]">
            <p className="text-[#4A6153] font-semibold">
              3–5. {hi ? 'पूरा नाम, वैरायटी नंबर व मॉडल' : 'Full Name, Variety No & Model'}
            </p>
            <p className="font-bold text-[#0B2415] mt-1">
              {seed.varietyName} ({seed.varietyNumber})
            </p>
            <p className="text-[#4A6153] mt-0.5">{seed.productModel}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD]">
            <p className="text-[#4A6153] font-semibold">
              7. {hi ? 'पैकेट का वजन' : 'Packet Weights'}
            </p>
            <p className="font-bold text-[#0B2415] mt-1">
              {seed.packetWeightsKg.length > 0
                ? seed.packetWeightsKg
                    .map((w) => (w < 1 ? `${Math.round(w * 1000)} ग्राम` : `${w} किग्रा`))
                    .join(', ')
                : hi
                  ? 'पैकेट वजन सत्यापित नहीं (Not Verified)'
                  : 'Not Verified'}
            </p>
            <p className="text-[#4A6153] mt-0.5">{seed.packetWeightNoteHi}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FBF6E8] border border-[#D4AF37]/50">
            <p className="text-[#9E781E] font-semibold">
              8–9. {hi ? 'बाज़ार कीमत व प्रति किग्रा मूल्य' : 'Market Price & Per Kg Price'}
            </p>
            {seed.priceVerified && seed.defaultSeedPricePerKg ? (
              <p className="font-bold font-mono tabular-nums text-[#063B1A] mt-1">
                {seed.marketPacketPriceInr ? `₹${seed.marketPacketPriceInr} / पैक · ` : ''}₹
                {seed.defaultSeedPricePerKg} / किग्रा
              </p>
            ) : (
              <p className="font-bold text-[#92400E] mt-1">
                {hi ? 'सत्यापित कीमत उपलब्ध नहीं (Not Verified)' : 'Market Price Not Verified'}
              </p>
            )}
            <p className="text-[#6B4E0F] mt-0.5">
              {seed.priceSource} · {seed.priceUpdatedDate}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD]">
            <p className="text-[#4A6153] font-semibold">
              10–11. {hi ? 'बुवाई का मौसम व फसल अवधि' : 'Sowing Season & Duration'}
            </p>
            <p className="font-bold text-[#0B2415] mt-1">{seed.suitableSeasonHi}</p>
            <p className="text-[#4A6153] mt-0.5">
              {hi ? 'अवधि:' : 'Duration:'} {seed.cropDurationDays}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD]">
            <p className="text-[#4A6153] font-semibold">
              12–13. {hi ? 'बीज दर व अनुमानित उपज/एकड़' : 'Seed Rate & Expected Yield/Acre'}
            </p>
            <p className="font-bold text-[#0B2415] mt-1">{seed.seedRateNoteHi}</p>
            <p className="text-[#4A6153] mt-0.5">
              {seed.expectedYieldRangeHi} ({seed.yieldSource})
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD]">
            <p className="text-[#4A6153] font-semibold">
              14–15. {hi ? 'पानी व मिट्टी की उपयुक्तता' : 'Water & Soil Suitability'}
            </p>
            <p className="font-bold text-[#0B2415] mt-1">{seed.waterRequirementHi}</p>
            <p className="text-[#4A6153] mt-0.5">{seed.suitableSoilHi}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD]">
            <p className="text-[#4A6153] font-semibold">
              16. {hi ? 'रोग व कीट प्रतिरोधक जानकारी' : 'Disease & Pest Resistance'}
            </p>
            <p className="font-bold text-[#0B2415] mt-1">{seed.diseaseResistanceHi}</p>
            <p className="text-[#4A6153] mt-0.5">
              {seed.pestToleranceHi} · ({seed.diseaseResistanceSource})
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD]">
            <p className="text-[#4A6153] font-semibold">
              17–18. {hi ? 'अंकुरण % व उत्पादन/वैधता' : 'Germination % & Lot Validity'}
            </p>
            <p className="font-bold text-[#0B2415] mt-1">{seed.germinationNoteHi}</p>
            <p className="text-[#4A6153] mt-0.5">{seed.productionValidityHi}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#EFF5F0] border border-[#C9DEC9]">
            <p className="text-[#063B1A] font-semibold">
              19. {hi ? 'क्षेत्रीय अनुशंसा व आधिकारिक लिंक' : 'Regional Fit & Official Link'}
            </p>
            <p className="text-[#1E3B29] mt-1">
              <strong>{hi ? 'अनुशंसित राज्य:' : 'Recommended States:'}</strong>{' '}
              {seed.recommendedStates.join(', ')}
            </p>
            {seed.isBiharRecommended && (
              <p className="text-[#065F46] mt-0.5">{seed.biharRecommendationBasis}</p>
            )}
            <a
              href={seed.officialInfoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#063B1A] font-bold underline underline-offset-4 mt-1.5"
            >
              <span>{seed.officialSourceName}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5ECE6]">
          <p className="text-[11px] text-[#4A6153]">
            {seed.salesDataAvailable
              ? hi
                ? 'वास्तविक बिक्री डेटा उपलब्ध'
                : 'Verified sales data available'
              : hi
                ? 'नोट: वास्तविक बिक्री आंकड़े उपलब्ध नहीं हैं (बिना बिक्री डेटा Popular दावा नहीं किया गया)'
                : 'Note: Live retail sales data is not connected.'}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleCompare(seed.id)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#063B1A] text-[#F3D37A] text-xs font-bold cursor-pointer"
            >
              {isCompared
                ? hi
                  ? 'तुलना में शामिल ✓'
                  : 'In Comparison ✓'
                : hi
                  ? '+ तुलना में जोड़ें'
                  : '+ Add to Compare'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminSeedEditorModal({
  user,
  initialSeed,
  defaultCrop,
  hi,
  onClose,
  onSaved,
}: {
  user: User;
  initialSeed?: SeedVarietyRecord | null;
  defaultCrop: SeedCropCategory;
  hi: boolean;
  onClose: () => void;
  onSaved: (saved: SeedVarietyRecord) => void;
}) {
  const [varietyCategory, setVarietyCategory] = useState<SeedVarietyCategory>(
    initialSeed?.varietyCategory || 'public_govt_notified'
  );
  const [cropType, setCropType] = useState<SeedCropCategory>(initialSeed?.cropType || defaultCrop);
  const [companyName, setCompanyName] = useState(initialSeed?.companyName || '');
  const [companyNameHi, setCompanyNameHi] = useState(initialSeed?.companyNameHi || '');
  const [varietyName, setVarietyName] = useState(initialSeed?.varietyName || '');
  const [varietyNameHi, setVarietyNameHi] = useState(initialSeed?.varietyNameHi || '');
  const [varietyNumber, setVarietyNumber] = useState(initialSeed?.varietyNumber || '');
  const [productModel, setProductModel] = useState(initialSeed?.productModel || '');
  const [productPhotoUrl, setProductPhotoUrl] = useState(initialSeed?.productPhotoUrl || '');
  const [packetPhotoUrl, setPacketPhotoUrl] = useState(initialSeed?.packetPhotoUrl || '');
  const [packetWeightKg, setPacketWeightKg] = useState(
    String(initialSeed?.defaultPacketWeightKg || 10)
  );
  const [marketPacketPriceInr, setMarketPacketPriceInr] = useState(
    initialSeed?.marketPacketPriceInr ? String(initialSeed.marketPacketPriceInr) : ''
  );
  const [seedRateKgPerAcre, setSeedRateKgPerAcre] = useState(
    initialSeed?.seedRateKgPerAcre ? String(initialSeed.seedRateKgPerAcre) : '16'
  );
  const [defaultYieldQtlPerAcre, setDefaultYieldQtlPerAcre] = useState(
    initialSeed?.defaultYieldQtlPerAcre ? String(initialSeed.defaultYieldQtlPerAcre) : ''
  );
  const [cropDurationDays, setCropDurationDays] = useState(
    initialSeed?.cropDurationDays || '120–130 दिन'
  );
  const [suitableSeasonHi, setSuitableSeasonHi] = useState(
    initialSeed?.suitableSeasonHi || 'रबी / खरीफ'
  );
  const [waterDemandLevel, setWaterDemandLevel] = useState<'low' | 'medium' | 'high'>(
    initialSeed?.waterDemandLevel || 'medium'
  );
  const [diseaseResistanceHi, setDiseaseResistanceHi] = useState(
    initialSeed?.diseaseResistanceHi || ''
  );
  const [diseaseVerified, setDiseaseVerified] = useState(
    initialSeed?.diseaseResistanceVerified ?? false
  );
  const [officialInfoUrl, setOfficialInfoUrl] = useState(
    initialSeed?.officialInfoUrl || 'https://seednet.gov.in/'
  );
  const [recommendedStatesRaw, setRecommendedStatesRaw] = useState(
    initialSeed?.recommendedStates?.join(', ') || 'Bihar, Uttar Pradesh'
  );
  const [isBiharRecommended, setIsBiharRecommended] = useState(
    initialSeed?.isBiharRecommended ?? true
  );
  const [biharBasis, setBiharBasis] = useState(
    initialSeed?.biharRecommendationBasis || 'बिहार कृषि विभाग / BAU अनुशंसित'
  );
  const [selectedBiharDistricts, setSelectedBiharDistricts] = useState<string[]>(
    initialSeed?.recommendedBiharDistricts || ['East Champaran', 'West Champaran', 'Patna', 'Muzaffarpur']
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleDistrict = (d: string) => {
    setSelectedBiharDistricts((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const handleSave = async () => {
    setError(null);
    if (!companyName.trim() || !varietyName.trim()) {
      setError(hi ? 'कंपनी/संस्थान और किस्म का नाम अनिवार्य है।' : 'Company and variety name required.');
      return;
    }

    setSaving(true);
    try {
      const token = await user.getIdToken();
      const statesList = recommendedStatesRaw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && (INDIAN_STATES_DISTRICTS[s] || s.length >= 2));

      const resp = await fetch('/api/seeds/admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: initialSeed?.id,
          varietyCategory,
          cropType,
          companyName: companyName.trim(),
          companyNameHi: companyNameHi.trim() || companyName.trim(),
          brandName: companyName.trim(),
          varietyName: varietyName.trim(),
          varietyNameHi: varietyNameHi.trim() || varietyName.trim(),
          varietyNumber: varietyNumber.trim() || varietyName.trim(),
          productModel: productModel.trim() || 'सत्यापित उत्पाद',
          productPhotoUrl: productPhotoUrl.trim() || null,
          packetPhotoUrl: packetPhotoUrl.trim() || null,
          defaultPacketWeightKg: Math.max(0.01, Number(packetWeightKg) || 1),
          packetWeightsKg: [Math.max(0.01, Number(packetWeightKg) || 1)],
          packetWeightVerified: Boolean(Number(packetWeightKg) > 0),
          marketPacketPriceInr:
            marketPacketPriceInr.trim() && Number(marketPacketPriceInr) > 0
              ? Number(marketPacketPriceInr)
              : null,
          priceVerified: Boolean(marketPacketPriceInr.trim() && Number(marketPacketPriceInr) > 0),
          seedRateKgPerAcre: Number(seedRateKgPerAcre) || 10,
          defaultYieldQtlPerAcre:
            defaultYieldQtlPerAcre.trim() && Number(defaultYieldQtlPerAcre) > 0
              ? Number(defaultYieldQtlPerAcre)
              : null,
          cropDurationDays: cropDurationDays.trim(),
          suitableSeasonHi: suitableSeasonHi.trim(),
          waterDemandLevel,
          rainfedSuitable: waterDemandLevel === 'low',
          diseaseResistanceHi: diseaseResistanceHi.trim() || 'सत्यापित डेटा अपडेट करें',
          diseaseResistanceVerified: diseaseVerified,
          officialInfoUrl: officialInfoUrl.trim() || 'https://seednet.gov.in/',
          recommendedStates: statesList.length > 0 ? statesList : ['Bihar'],
          isBiharRecommended,
          recommendedBiharDistricts: selectedBiharDistricts,
          biharRecommendationBasis: biharBasis.trim(),
        }),
      });
      const json = await resp.json();
      if (!resp.ok || !json.seed) {
        throw new Error(json.error || 'Failed to save seed to database');
      }
      onSaved(json.seed as SeedVarietyRecord);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save seed record');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5">
      <div className="max-w-3xl w-full max-h-[92vh] overflow-y-auto bg-white rounded-3xl border border-[#D4AF37] shadow-2xl p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5ECE6]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#063B1A]" />
            <h3 className="text-lg font-bold text-[#0B2415]">
              {initialSeed
                ? hi
                  ? 'Admin: सत्यापित बीज डेटा अपडेट करें'
                  : 'Admin: Update Verified Seed'
                : hi
                  ? 'Admin: डेटाबेस में नया सत्यापित बीज जोड़ें'
                  : 'Admin: Add Verified Seed to Database'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#F2F6F3] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">प्रकार (Category)</label>
            <select
              value={varietyCategory}
              onChange={(e) => setVarietyCategory(e.target.value as SeedVarietyCategory)}
              className="w-full px-3 py-2.5 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            >
              <option value="public_govt_notified">सरकारी / ICAR अधिसूचित किस्म</option>
              <option value="private_commercial_brand">निजी कंपनी व्यावसायिक बीज</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">फसल (Crop)</label>
            <select
              value={cropType}
              onChange={(e) => setCropType(e.target.value as SeedCropCategory)}
              className="w-full px-3 py-2.5 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            >
              {SEED_CROP_LIST.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.hi}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">कंपनी / संस्थान (English) *</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="ICAR-IIWBR / Bayer / NSC"
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">कंपनी / संस्थान (हिंदी)</label>
            <input
              type="text"
              value={companyNameHi}
              onChange={(e) => setCompanyNameHi(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">बीज किस्म नाम (English) *</label>
            <input
              type="text"
              value={varietyName}
              onChange={(e) => setVarietyName(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">बीज किस्म नाम (हिंदी)</label>
            <input
              type="text"
              value={varietyNameHi}
              onChange={(e) => setVarietyNameHi(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">वैरायटी / हाइब्रिड नंबर</label>
            <input
              type="text"
              value={varietyNumber}
              onChange={(e) => setVarietyNumber(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">उत्पाद मॉडल / विवरण</label>
            <input
              type="text"
              value={productModel}
              onChange={(e) => setProductModel(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              असली उत्पाद फोटो URL (केवल https:// या खाली)
            </label>
            <input
              type="url"
              value={productPhotoUrl}
              onChange={(e) => setProductPhotoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              असली पैकेट फोटो URL (केवल https:// या खाली)
            </label>
            <input
              type="url"
              value={packetPhotoUrl}
              onChange={(e) => setPacketPhotoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">पैकेट वजन (किग्रा)</label>
            <input
              type="number"
              step="0.05"
              value={packetWeightKg}
              onChange={(e) => setPacketWeightKg(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              सत्यापित पैकेट कीमत (₹ — खाली छोड़ें यदि सत्यापित नहीं)
            </label>
            <input
              type="number"
              value={marketPacketPriceInr}
              onChange={(e) => setMarketPacketPriceInr(e.target.value)}
              placeholder="Not Verified (खाली छोड़ सकते हैं)"
              className="w-full px-3 py-2 min-h-[42px] font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">बीज मात्रा प्रति एकड़ (किग्रा)</label>
            <input
              type="number"
              step="0.05"
              value={seedRateKgPerAcre}
              onChange={(e) => setSeedRateKgPerAcre(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              सत्यापित उपज (क्विं/एकड़ — वैकल्पिक)
            </label>
            <input
              type="number"
              step="0.5"
              value={defaultYieldQtlPerAcre}
              onChange={(e) => setDefaultYieldQtlPerAcre(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">तैयार होने के दिन</label>
            <input
              type="text"
              value={cropDurationDays}
              onChange={(e) => setCropDurationDays(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">पानी की जरूरत</label>
            <select
              value={waterDemandLevel}
              onChange={(e) => setWaterDemandLevel(e.target.value as 'low' | 'medium' | 'high')}
              className="w-full px-3 py-2.5 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            >
              <option value="low">कम पानी (Low / Rainfed)</option>
              <option value="medium">मध्यम सिंचाई (Medium)</option>
              <option value="high">अधिक पानी (High)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-[#1E3B29] mb-1">आधिकारिक लिंक (https://)</label>
            <input
              type="url"
              value={officialInfoUrl}
              onChange={(e) => setOfficialInfoUrl(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-[#1E3B29] mb-1">रोग व कीट प्रतिरोध विवरण</label>
            <input
              type="text"
              value={diseaseResistanceHi}
              onChange={(e) => setDiseaseResistanceHi(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
            <label className="inline-flex items-center gap-2 mt-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={diseaseVerified}
                onChange={(e) => setDiseaseVerified(e.target.checked)}
              />
              <span>ICAR / कृषि विश्वविद्यालय द्वारा सत्यापित रोग रिपोर्ट उपलब्ध</span>
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-[#1E3B29] mb-1">
              अनुशंसित राज्य (कॉमा से अलग लिखें)
            </label>
            <input
              type="text"
              value={recommendedStatesRaw}
              onChange={(e) => setRecommendedStatesRaw(e.target.value)}
              className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div className="sm:col-span-2 space-y-2 p-3 rounded-2xl bg-[#F4F8F5] border border-[#DCE6DE]">
            <label className="inline-flex items-center gap-2 font-semibold text-[#063B1A] cursor-pointer">
              <input
                type="checkbox"
                checked={isBiharRecommended}
                onChange={(e) => setIsBiharRecommended(e.target.checked)}
              />
              <span>बिहार विशेष अनुशंसित सूची में शामिल करें</span>
            </label>
            <input
              type="text"
              value={biharBasis}
              onChange={(e) => setBiharBasis(e.target.value)}
              placeholder="बिहार अनुशंसा आधार (जैसे: BAU सबौर / RPCAU पूसा)"
              className="w-full px-3 py-2 min-h-[38px] bg-white border border-[#D8E3DA] rounded-xl"
            />
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pt-1">
              {BIHAR_MAJOR_DISTRICTS.slice(0, 16).map((d) => {
                const active = selectedBiharDistricts.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDistrict(d)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                      active
                        ? 'bg-[#063B1A] text-[#F3D37A] border-[#063B1A]'
                        : 'bg-white text-[#3E5847] border-[#DCE5DD]'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-[#E5ECE6]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#4A6153] cursor-pointer"
          >
            {hi ? 'रद्द करें' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#063B1A] text-[#F3D37A] text-sm font-bold rounded-xl cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{hi ? 'डेटाबेस में सेव करें' : 'Save to Database'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
