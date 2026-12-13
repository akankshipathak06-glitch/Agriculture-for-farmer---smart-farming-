import { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  AlertTriangle,
  BarChart3,
  Bot,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  Database,
  Edit3,
  ExternalLink,
  Filter,
  Info,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { db } from '../firebase';
import { INDIAN_STATES_DISTRICTS, SOIL_TYPES } from '../data/agriCatalog';
import { LandAreaUnit } from '../data/cropDoctorKnowledge';
import {
  BUILTIN_SEED_CATALOG,
  calculateSeedEconomics,
  computeFieldAreaBreakdown,
  CROP_MSP_BENCHMARKS,
  EconomicsResult,
  getDefaultCultivationCostsPerAcre,
  LOCAL_KATHA_BIGHA_PRESETS,
  SEED_CROP_LIST,
  SeedComparisonInputPerAcre,
  SeedCropCategory,
  SeedVarietyRecord,
  SowingSeasonType,
} from '../data/seedCatalog';
import { FarmerProfile, LanguageCode } from '../types';
import { AdminSeedEditorModal, SeedDetailModal, SeedPhotoFrame } from './SeedDetailModal';
import { SpeakAloudButton } from './VoiceControls';

interface SeedAiAnalysisResult {
  lowestInitialCostSeed: string;
  highestProductionSeed: string;
  higherEstimatedProfitSeed: string;
  higherInvestmentSeed: string;
  higherIrrigationNeedSeed: string;
  betterVerifiedDiseaseResistanceSeed: string;
  lowerFinancialRiskOption: string;
  balancedRecommendationSummary: string;
  scenarioGuidance: {
    lowScenarioAdvice: string;
    normalScenarioAdvice: string;
    highScenarioAdvice: string;
  };
  keyChecksBeforeBuying: string[];
  disclaimerNotice: string;
}

interface BackendRecommendationItem {
  seedId: string;
  varietyNameHi: string;
  varietyCategory: string;
  fitScore: number;
  recommended: boolean;
  reasonsHi: string[];
  cautionsHi: string[];
}

type ViewBasis = 'actual' | 'acre' | 'bigha' | 'katha';
type SortMode = 'recommended' | 'low_price' | 'high_yield' | 'low_water' | 'early_maturity';

const FARM_FORM_STORAGE_KEY = 'aff_seed_farmer_field_v2';

const AREA_UNITS: Array<{ value: LandAreaUnit; hi: string; en: string }> = [
  { value: 'katha', hi: 'कट्ठा (Katha)', en: 'Katha' },
  { value: 'bigha', hi: 'बीघा (Bigha)', en: 'Bigha' },
  { value: 'acre', hi: 'एकड़ (Acre)', en: 'Acre' },
  { value: 'hectare', hi: 'हेक्टेयर (Hectare)', en: 'Hectare' },
  { value: 'decimal', hi: 'डिसमिल (Decimal)', en: 'Decimal' },
  { value: 'sqm', hi: 'वर्ग मीटर (Sq.m)', en: 'Square Metre' },
];

const IRRIGATION_OPTIONS = [
  {
    value: 'सिंचित (बोरवेल / नहर उपलब्ध)',
    hi: 'सिंचित — बोरवेल / नहर सुविधा उपलब्ध',
    en: 'Irrigated (Borewell / Canal Available)',
  },
  {
    value: 'आंशिक सिंचित (1-2 पानी संभव)',
    hi: 'आंशिक सिंचित (केवल 1–2 पानी संभव)',
    en: 'Limited Irrigation (1-2 waterings)',
  },
  {
    value: 'पूर्णतः वर्षा आधारित',
    hi: 'केवल वर्षा आधारित (Rainfed)',
    en: 'Rainfed Only',
  },
  {
    value: 'निचली / जलभराव संभावित भूमि',
    hi: 'निचली / बाढ़ या जलभराव संभावित भूमि',
    en: 'Lowland / Waterlogging Prone',
  },
];

const BUDGET_PRESETS = [
  { value: 5000, hi: '₹5,000 तक (सीमांत / छोटा खेत)', en: 'Up to ₹5,000' },
  { value: 12000, hi: '₹12,000 तक', en: 'Up to ₹12,000' },
  { value: 25000, hi: '₹25,000 तक', en: 'Up to ₹25,000' },
  { value: 50000, hi: '₹50,000 तक', en: 'Up to ₹50,000' },
  { value: 100000, hi: '₹1,00,000 तक', en: 'Up to ₹1,00,000' },
  { value: 0, hi: 'कस्टम राशि दर्ज करें', en: 'Enter Custom Amount' },
];

const formatInr = (val: number) => `₹${Math.round(val).toLocaleString('en-IN')}`;

function pickDefaultKathaPreset(stateName: string, districtName: string): string {
  const st = stateName.toLowerCase();
  const dist = districtName.toLowerCase();
  if (st === 'bihar') {
    if (dist.includes('champaran')) return 'bihar_champaran_6hath';
    if (dist.includes('muzaffarpur') || dist.includes('vaishali') || dist.includes('samastipur') || dist.includes('sitamarhi')) {
      return 'bihar_tirhut_muzaffarpur';
    }
    if (dist.includes('darbhanga') || dist.includes('madhubani')) return 'bihar_mithila_darbhanga';
    if (dist.includes('purnia') || dist.includes('katihar') || dist.includes('araria') || dist.includes('kishanganj')) {
      return 'bihar_seemanchal_kosi';
    }
    return 'bihar_pakka_patna';
  }
  if (st === 'uttar pradesh') return 'up_pakka_standard';
  if (st === 'west bengal') return 'wb_standard';
  if (st === 'punjab' || st === 'haryana') return 'punjab_haryana_standard';
  return 'bihar_pakka_patna';
}

export function SeedComparisonView({
  user = null,
  profile,
  language,
  canUseAi,
  isAdmin = false,
  onOpenSubscription,
  onOpenAdmin,
}: {
  user?: User | null;
  profile: FarmerProfile | null;
  language: LanguageCode;
  canUseAi: boolean;
  isAdmin?: boolean;
  onOpenSubscription: () => void;
  onOpenAdmin?: () => void;
}) {
  const [uiLang, setUiLang] = useState<'hi' | 'en'>(
    language === 'en' ? 'en' : 'hi'
  );
  const hi = uiLang === 'hi';

  // PART 1: Farmer Field Info Form State
  const [stateName, setStateName] = useState(profile?.state || 'Bihar');
  const [district, setDistrict] = useState(profile?.district || 'East Champaran');
  const [village, setVillage] = useState(profile?.village || '');
  const [sowingSeason, setSowingSeason] = useState<'Kharif' | 'Rabi' | 'Zaid'>('Rabi');
  const [selectedCrop, setSelectedCrop] = useState<SeedCropCategory>('Wheat');
  const [areaValue, setAreaValue] = useState(
    profile?.landSizeAcres ? String(profile.landSizeAcres) : '2'
  );
  const [areaUnit, setAreaUnit] = useState<LandAreaUnit>('katha');
  const [kathaPresetId, setKathaPresetId] = useState(() =>
    pickDefaultKathaPreset(profile?.state || 'Bihar', profile?.district || 'East Champaran')
  );
  const [customKathaSqFt, setCustomKathaSqFt] = useState('1361.25');
  const [localUnitConfirmed, setLocalUnitConfirmed] = useState(true);
  const [irrigationType, setIrrigationType] = useState(IRRIGATION_OPTIONS[0].value);
  const [soilType, setSoilType] = useState(profile?.soilType || SOIL_TYPES[0]);
  const [budgetInr, setBudgetInr] = useState('12000');
  const [formSubmitted, setFormSubmitted] = useState(true);
  const [formSaveMsg, setFormSaveMsg] = useState<string | null>(null);
  const [formSaving, setFormSaving] = useState(false);

  // PART 2: Real Seed Database State
  const [seedCatalog, setSeedCatalog] = useState<SeedVarietyRecord[]>(BUILTIN_SEED_CATALOG);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogMetaNote, setCatalogMetaNote] = useState<string>('');
  const [customSeeds, setCustomSeeds] = useState<SeedVarietyRecord[]>([]);

  // Search & Filter Controls (PART 8)
  const [searchText, setSearchText] = useState('');
  const [regionFilter, setRegionFilter] = useState<'my_region' | 'bihar_special' | 'all_india'>(
    'my_region'
  );
  const [packetWeightFilter, setPacketWeightFilter] = useState<string>('all');
  const [maxPricePerKgFilter, setMaxPricePerKgFilter] = useState<string>('');
  const [sortMode, setSortMode] = useState<SortMode>('recommended');

  // Selection, Comparison & Profit Calculator (PART 5 & 6)
  const [comparedIds, setComparedIds] = useState<string[]>(['icar_dbw187', 'bau_sabour_samridhi']);
  const [viewBasis, setViewBasis] = useState<ViewBasis>('actual');
  const [detailSeed, setDetailSeed] = useState<SeedVarietyRecord | null>(null);
  const [adminEditingSeed, setAdminEditingSeed] = useState<SeedVarietyRecord | null>(null);
  const [adminAddOpen, setAdminAddOpen] = useState(false);

  // Recommender & Live Mandi Fetch State
  const [recommendations, setRecommendations] = useState<BackendRecommendationItem[]>([]);
  const [recDisclaimer, setRecDisclaimer] = useState<string>('');
  const [mandiFetching, setMandiFetching] = useState(false);
  const [mandiPriceInfo, setMandiPriceInfo] = useState<string | null>(null);
  const [savingComparison, setSavingComparison] = useState(false);
  const [saveComparisonMsg, setSaveComparisonMsg] = useState<string | null>(null);

  // Custom Local Seed Entry Modal
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [cCompany, setCCompany] = useState('');
  const [cVariety, setCVariety] = useState('');
  const [cPacketPrice, setCPacketPrice] = useState('');
  const [cPacketWeight, setCPacketWeight] = useState('10');
  const [cQtyPerAcre, setCQtyPerAcre] = useState('16');
  const [cExpectedYield, setCExpectedYield] = useState('20');
  const [cNotes, setCNotes] = useState('');
  const [cError, setCError] = useState<string | null>(null);

  // AI Analysis State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<SeedAiAnalysisResult | null>(null);

  const [inputsBySeed, setInputsBySeed] = useState<Record<string, SeedComparisonInputPerAcre>>({});

  // Load saved farmer field profile from localStorage or server on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(FARM_FORM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        if (typeof parsed.stateName === 'string' && INDIAN_STATES_DISTRICTS[parsed.stateName]) {
          setStateName(parsed.stateName);
        }
        if (typeof parsed.district === 'string') setDistrict(parsed.district);
        if (typeof parsed.village === 'string') setVillage(parsed.village);
        if (typeof parsed.selectedCrop === 'string') {
          setSelectedCrop(parsed.selectedCrop as SeedCropCategory);
        }
        if (typeof parsed.areaValue === 'string') setAreaValue(parsed.areaValue);
        if (typeof parsed.areaUnit === 'string') setAreaUnit(parsed.areaUnit as LandAreaUnit);
        if (typeof parsed.kathaPresetId === 'string') setKathaPresetId(parsed.kathaPresetId);
        if (typeof parsed.customKathaSqFt === 'string') setCustomKathaSqFt(parsed.customKathaSqFt);
        if (typeof parsed.irrigationType === 'string') setIrrigationType(parsed.irrigationType);
        if (typeof parsed.soilType === 'string') setSoilType(parsed.soilType);
        if (
          parsed.sowingSeason === 'Kharif' ||
          parsed.sowingSeason === 'Rabi' ||
          parsed.sowingSeason === 'Zaid'
        ) {
          setSowingSeason(parsed.sowingSeason);
        }
        if (typeof parsed.budgetInr === 'string') setBudgetInr(parsed.budgetInr);
      } else if (profile?.state && INDIAN_STATES_DISTRICTS[profile.state]) {
        setStateName(profile.state);
        setDistrict(profile.district || INDIAN_STATES_DISTRICTS[profile.state][0]);
        setVillage(profile.village || '');
        if (profile.soilType) setSoilType(profile.soilType);
        setKathaPresetId(pickDefaultKathaPreset(profile.state, profile.district || ''));
      }
    } catch {
      // ignore cache parse errors
    }
  }, [profile]);

  // Fetch seed catalog & official portal disclosure from server
  const loadSeedCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [seedsRes, metaRes] = await Promise.all([
        fetch('/api/seeds'),
        fetch('/api/seeds/meta'),
      ]);
      if (seedsRes.ok) {
        const data = (await seedsRes.json()) as { seeds?: SeedVarietyRecord[] };
        if (Array.isArray(data.seeds) && data.seeds.length > 0) {
          setSeedCatalog(data.seeds);
        }
      }
      if (metaRes.ok) {
        const meta = (await metaRes.json()) as {
          liveFeedDisclosure?: { noteHi?: string; noteEn?: string };
        };
        setCatalogMetaNote(
          hi
            ? meta.liveFeedDisclosure?.noteHi || ''
            : meta.liveFeedDisclosure?.noteEn || ''
        );
      }
    } catch {
      // Keep built-in verified catalog as resilient fallback
    } finally {
      setCatalogLoading(false);
    }
  }, [hi]);

  useEffect(() => {
    void loadSeedCatalog();
  }, [loadSeedCatalog]);

  // Initialize editable cost inputs whenever seedCatalog grows
  useEffect(() => {
    setInputsBySeed((prev) => {
      const next = { ...prev };
      for (const s of seedCatalog) {
        if (!next[s.id]) {
          const defs = getDefaultCultivationCostsPerAcre(s.cropType);
          const pkgWt = s.defaultPacketWeightKg || 1;
          const pkgPrice =
            s.marketPacketPriceInr ??
            (s.defaultSeedPricePerKg ? Math.round(s.defaultSeedPricePerKg * pkgWt) : 0);
          next[s.id] = {
            seedId: s.id,
            packetWeightKg: pkgWt,
            packetPriceInr: pkgPrice,
            seedQtyKgPerAcre: s.seedRateKgPerAcre ?? 10,
            seedPricePerKg: s.defaultSeedPricePerKg ?? 0,
            fertilizerCostPerAcre: defs.fertilizer,
            irrigationCostPerAcre: defs.irrigation,
            labourCostPerAcre: defs.labour,
            pesticideCostPerAcre: defs.pesticide,
            otherCostPerAcre: defs.other,
            expectedYieldQtlPerAcre: s.defaultYieldQtlPerAcre ?? 0,
            expectedSellingPricePerQtl: CROP_MSP_BENCHMARKS[s.cropType]?.pricePerQtl || 2000,
          };
        }
      }
      return next;
    });
  }, [seedCatalog]);

  const activePreset = useMemo(
    () =>
      LOCAL_KATHA_BIGHA_PRESETS.find((p) => p.id === kathaPresetId) ||
      LOCAL_KATHA_BIGHA_PRESETS[0],
    [kathaPresetId]
  );

  const effectiveBighaSqM = useMemo(() => {
    if (kathaPresetId === 'custom_village_laggi') {
      const sqFt = Number(customKathaSqFt);
      if (Number.isFinite(sqFt) && sqFt >= 100) {
        const kathaSqM = sqFt / 10.7639104;
        return kathaSqM * 20;
      }
    }
    return activePreset.bighaSqM;
  }, [kathaPresetId, customKathaSqFt, activePreset]);

  const areaBreakdown = useMemo(
    () =>
      computeFieldAreaBreakdown(
        Number(areaValue) || 0,
        areaUnit,
        stateName,
        effectiveBighaSqM,
        activePreset.kathaPerBigha
      ),
    [areaValue, areaUnit, stateName, effectiveBighaSqM, activePreset.kathaPerBigha]
  );

  const fetchBackendRecommendations = useCallback(
    async (cropToRun: SeedCropCategory) => {
      try {
        const res = await fetch('/api/seeds/recommend', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            state: stateName,
            district,
            cropType: cropToRun,
            irrigationType,
            soilType,
            sowingSeason,
            budgetInr: Number(budgetInr) || 0,
            acres: areaBreakdown.actualAcres || 1,
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            recommendations?: BackendRecommendationItem[];
            ruleDisclaimerHi?: string;
          };
          setRecommendations(json.recommendations || []);
          setRecDisclaimer(json.ruleDisclaimerHi || '');
        }
      } catch {
        // non-blocking
      }
    },
    [stateName, district, irrigationType, soilType, sowingSeason, budgetInr, areaBreakdown.actualAcres]
  );

  const seasonFilteredCrops = useMemo(
    () => SEED_CROP_LIST.filter((c) => c.suitableSeasons.includes(sowingSeason)),
    [sowingSeason]
  );

  const handleSeasonSelect = (season: 'Kharif' | 'Rabi' | 'Zaid') => {
    setSowingSeason(season);
    setAiAnalysis(null);
    setMandiPriceInfo(null);
    const cropsInSeason = SEED_CROP_LIST.filter((c) => c.suitableSeasons.includes(season));
    const currentStillValid = cropsInSeason.some((c) => c.value === selectedCrop);
    const nextCrop = currentStillValid ? selectedCrop : cropsInSeason[0]?.value || 'Wheat';
    if (!currentStillValid) {
      setSelectedCrop(nextCrop);
      const allMerged = [...seedCatalog, ...customSeeds];
      const matches = allMerged.filter((s) => s.cropType === nextCrop);
      setComparedIds(matches.slice(0, 3).map((m) => m.id));
    }
  };

  useEffect(() => {
    void fetchBackendRecommendations(selectedCrop);
  }, [fetchBackendRecommendations, selectedCrop]);

  const handleCropChange = (crop: SeedCropCategory) => {
    setSelectedCrop(crop);
    setAiAnalysis(null);
    setMandiPriceInfo(null);
    const allMerged = [...seedCatalog, ...customSeeds];
    const matches = allMerged.filter((s) => s.cropType === crop);
    setComparedIds(matches.slice(0, 3).map((m) => m.id));
  };

  const handleSaveFieldForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSaving(true);
    setFormSaveMsg(null);

    const payload = {
      stateName,
      district,
      village,
      selectedCrop,
      areaValue,
      areaUnit,
      kathaPresetId,
      customKathaSqFt,
      irrigationType,
      soilType,
      sowingSeason,
      budgetInr,
    };

    try {
      localStorage.setItem(FARM_FORM_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota
    }

    if (user) {
      try {
        const token = await user.getIdToken();
        await fetch('/api/seeds/farmer-profile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            state: stateName,
            district,
            village,
            cropType: selectedCrop,
            areaValue: Number(areaValue) || 1,
            areaUnit,
            kathaPresetId,
            customKathaSqFt: Number(customKathaSqFt) || 1361.25,
            irrigationType,
            soilType,
            sowingSeason,
            budgetInr: Number(budgetInr) || 0,
          }),
        });
      } catch {
        // keep local save working
      }
    }

    // Ensure default comparison pair exists for chosen crop
    const allMerged = [...seedCatalog, ...customSeeds];
    const cropMatches = allMerged.filter((s) => s.cropType === selectedCrop);
    if (!comparedIds.some((id) => cropMatches.some((m) => m.id === id))) {
      setComparedIds(cropMatches.slice(0, 2).map((m) => m.id));
    }

    await fetchBackendRecommendations(selectedCrop);
    setFormSubmitted(true);
    setFormSaving(false);
    setFormSaveMsg(
      hi
        ? `खेत विवरण सेव हो गया (${areaBreakdown.actualAcres.toFixed(3)} एकड़ / ${Math.round(areaBreakdown.actualSqM)} वर्ग मी.) — नीचे अनुशंसित बीज देखें।`
        : `Field info saved (${areaBreakdown.actualAcres.toFixed(3)} acres) — view verified seeds below.`
    );
  };

  const allSeedsCombined = useMemo(
    () => [...seedCatalog, ...customSeeds],
    [seedCatalog, customSeeds]
  );

  // Filter & Sort Seeds for Step 2
  const filteredSeeds = useMemo(() => {
    let list = allSeedsCombined.filter((s) => s.cropType === selectedCrop);

    if (regionFilter === 'bihar_special') {
      list = list.filter((s) => s.isBiharRecommended);
    } else if (regionFilter === 'my_region') {
      const regional = list.filter((s) =>
        s.recommendedStates.some((st) => st.toLowerCase() === stateName.toLowerCase())
      );
      if (regional.length > 0) list = regional;
    }

    if (packetWeightFilter !== 'all') {
      if (packetWeightFilter === 'small_pack') {
        list = list.filter((s) => s.defaultPacketWeightKg <= 2);
      } else if (packetWeightFilter === 'medium_pack') {
        list = list.filter((s) => s.defaultPacketWeightKg > 2 && s.defaultPacketWeightKg <= 10);
      } else if (packetWeightFilter === 'large_pack') {
        list = list.filter((s) => s.defaultPacketWeightKg > 10);
      }
    }

    const maxP = Number(maxPricePerKgFilter);
    if (Number.isFinite(maxP) && maxP > 0) {
      list = list.filter((s) => {
        const userP = inputsBySeed[s.id]?.seedPricePerKg || s.defaultSeedPricePerKg || 0;
        return userP === 0 || userP <= maxP;
      });
    }

    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      list = list.filter((s) =>
        [
          s.companyName,
          s.companyNameHi,
          s.brandName,
          s.varietyName,
          s.varietyNameHi,
          s.varietyNumber,
          s.biharRecommendationBasis,
          ...s.recommendedStates,
          ...s.recommendedBiharDistricts,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }

    const recMap = new Map(recommendations.map((r) => [r.seedId, r.fitScore]));

    if (sortMode === 'low_price') {
      list = [...list].sort((a, b) => {
        const pa = inputsBySeed[a.id]?.seedPricePerKg || a.defaultSeedPricePerKg || 999999;
        const pb = inputsBySeed[b.id]?.seedPricePerKg || b.defaultSeedPricePerKg || 999999;
        return pa - pb;
      });
    } else if (sortMode === 'high_yield') {
      list = [...list].sort(
        (a, b) => (b.defaultYieldQtlPerAcre ?? 0) - (a.defaultYieldQtlPerAcre ?? 0)
      );
    } else if (sortMode === 'low_water') {
      const rank = { low: 0, medium: 1, high: 2 };
      list = [...list].sort((a, b) => rank[a.waterDemandLevel] - rank[b.waterDemandLevel]);
    } else if (sortMode === 'early_maturity') {
      list = [...list].sort((a, b) => a.durationMinDays - b.durationMinDays);
    } else {
      list = [...list].sort((a, b) => (recMap.get(b.id) ?? 0) - (recMap.get(a.id) ?? 0));
    }

    return list;
  }, [
    allSeedsCombined,
    selectedCrop,
    regionFilter,
    stateName,
    packetWeightFilter,
    maxPricePerKgFilter,
    searchText,
    sortMode,
    recommendations,
    inputsBySeed,
  ]);

  // Bihar District Special Recommendations across selected crop (or all crops if none)
  const biharDistrictSeeds = useMemo(() => {
    return allSeedsCombined.filter(
      (s) =>
        s.cropType === selectedCrop &&
        s.isBiharRecommended &&
        (s.recommendedBiharDistricts.length === 0 ||
          s.recommendedBiharDistricts.some((d) => d.toLowerCase() === district.toLowerCase()))
    );
  }, [allSeedsCombined, selectedCrop, district]);

  const comparedSeeds = useMemo(
    () =>
      comparedIds
        .map((id) => allSeedsCombined.find((s) => s.id === id))
        .filter((s): s is SeedVarietyRecord => Boolean(s)),
    [comparedIds, allSeedsCombined]
  );

  const activeMultiplierAcres =
    viewBasis === 'acre'
      ? 1
      : viewBasis === 'bigha'
        ? areaBreakdown.oneBighaSqM / areaBreakdown.oneAcreSqM
        : viewBasis === 'katha'
          ? areaBreakdown.oneKathaSqM / areaBreakdown.oneAcreSqM
          : areaBreakdown.actualAcres;

  const basisLabel =
    viewBasis === 'acre'
      ? hi
        ? 'प्रति 1 एकड़'
        : 'Per 1 Acre'
      : viewBasis === 'bigha'
        ? hi
          ? `प्रति 1 बीघा (${Math.round(areaBreakdown.oneBighaSqM)} वर्ग मी.)`
          : 'Per 1 Bigha'
        : viewBasis === 'katha'
          ? hi
            ? `प्रति 1 कट्ठा (${areaBreakdown.oneKathaSqM.toFixed(1)} वर्ग मी.)`
            : 'Per 1 Katha'
          : hi
            ? `आपका पूरा खेत (${areaValue || 0} ${areaUnit} = ${areaBreakdown.actualAcres.toFixed(3)} एकड़)`
            : `Your Field (${areaValue || 0} ${areaUnit} = ${areaBreakdown.actualAcres.toFixed(3)} acres)`;

  const updateSeedInput = (
    seed: SeedVarietyRecord,
    field: keyof SeedComparisonInputPerAcre,
    value: number
  ) => {
    const cleanVal = Number.isFinite(value) ? Math.max(0, value) : 0;
    const defs = getDefaultCultivationCostsPerAcre(seed.cropType);

    setInputsBySeed((prev) => {
      const cur: SeedComparisonInputPerAcre = prev[seed.id] || {
        seedId: seed.id,
        packetWeightKg: seed.defaultPacketWeightKg || 1,
        packetPriceInr: seed.marketPacketPriceInr || 0,
        seedQtyKgPerAcre: seed.seedRateKgPerAcre ?? 10,
        seedPricePerKg: seed.defaultSeedPricePerKg ?? 0,
        fertilizerCostPerAcre: defs.fertilizer,
        irrigationCostPerAcre: defs.irrigation,
        labourCostPerAcre: defs.labour,
        pesticideCostPerAcre: defs.pesticide,
        otherCostPerAcre: defs.other,
        expectedYieldQtlPerAcre: seed.defaultYieldQtlPerAcre ?? 0,
        expectedSellingPricePerQtl: CROP_MSP_BENCHMARKS[seed.cropType]?.pricePerQtl || 2000,
      };

      const updated: SeedComparisonInputPerAcre = { ...cur, [field]: cleanVal };

      // Keep packetPriceInr and seedPricePerKg synchronized accurately
      if (field === 'packetPriceInr' && updated.packetWeightKg > 0) {
        updated.seedPricePerKg = Number((cleanVal / updated.packetWeightKg).toFixed(2));
      } else if (field === 'seedPricePerKg' && updated.packetWeightKg > 0) {
        updated.packetPriceInr = Math.round(cleanVal * updated.packetWeightKg);
      } else if (field === 'packetWeightKg' && cleanVal > 0 && updated.seedPricePerKg > 0) {
        updated.packetPriceInr = Math.round(updated.seedPricePerKg * cleanVal);
      }

      return { ...prev, [seed.id]: updated };
    });
  };

  const toggleSeedInComparison = (id: string) => {
    setAiAnalysis(null);
    setComparedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const calculatedRows = useMemo(() => {
    return comparedSeeds.map((seed) => {
      const defs = getDefaultCultivationCostsPerAcre(seed.cropType);
      const inp: SeedComparisonInputPerAcre = inputsBySeed[seed.id] || {
        seedId: seed.id,
        packetWeightKg: seed.defaultPacketWeightKg || 1,
        packetPriceInr: seed.marketPacketPriceInr || 0,
        seedQtyKgPerAcre: seed.seedRateKgPerAcre ?? 10,
        seedPricePerKg: seed.defaultSeedPricePerKg ?? 0,
        fertilizerCostPerAcre: defs.fertilizer,
        irrigationCostPerAcre: defs.irrigation,
        labourCostPerAcre: defs.labour,
        pesticideCostPerAcre: defs.pesticide,
        otherCostPerAcre: defs.other,
        expectedYieldQtlPerAcre: seed.defaultYieldQtlPerAcre ?? 0,
        expectedSellingPricePerQtl: CROP_MSP_BENCHMARKS[seed.cropType]?.pricePerQtl || 2000,
      };
      const econ: EconomicsResult = calculateSeedEconomics(inp, activeMultiplierAcres);
      const actualFieldEcon: EconomicsResult = calculateSeedEconomics(
        inp,
        areaBreakdown.actualAcres
      );
      return { seed, inp, econ, actualFieldEcon };
    });
  }, [comparedSeeds, inputsBySeed, activeMultiplierAcres, areaBreakdown.actualAcres]);

  // Fetch real live AGMARKNET Mandi Price into Profit Calculator
  const handleFetchLiveMandiRate = async () => {
    setMandiFetching(true);
    setMandiPriceInfo(null);
    const meta = SEED_CROP_LIST.find((c) => c.value === selectedCrop);
    const commodity = meta?.agmarknetCommodity || selectedCrop;
    try {
      const resp = await fetch(
        `/api/mandi-prices?state=${encodeURIComponent(stateName)}&district=${encodeURIComponent(district)}&commodity=${encodeURIComponent(commodity)}&compareScope=state`
      );
      const data = (await resp.json()) as {
        dataAvailable?: boolean;
        rows?: Array<{ modalPriceInr?: number; mandiName?: string; district?: string }>;
        error?: string;
      };
      if (resp.ok && data.dataAvailable && Array.isArray(data.rows) && data.rows.length > 0) {
        const top = data.rows[0];
        const modal = Number(top.modalPriceInr);
        if (Number.isFinite(modal) && modal > 0) {
          for (const { seed } of calculatedRows) {
            updateSeedInput(seed, 'expectedSellingPricePerQtl', modal);
          }
          setMandiPriceInfo(
            hi
              ? `लाइव AGMARKNET मंडी भाव लागू किया गया: ₹${modal}/क्विंटल (${top.mandiName || district})`
              : `Applied live AGMARKNET mandi price: ₹${modal}/qtl (${top.mandiName || district})`
          );
          setMandiFetching(false);
          return;
        }
      }
      setMandiPriceInfo(
        hi
          ? `आज ${district} मंडी में ${selectedCrop} का लाइव AGMARKNET भाव उपलब्ध नहीं है — कृपया सरकारी MSP या स्थानीय मंडी भाव स्वयं भरें।`
          : `No live AGMARKNET rate available today for ${selectedCrop} in ${district}. Use Govt MSP or local rate.`
      );
    } catch {
      setMandiPriceInfo(
        hi ? 'मंडी API से कनेक्शन नहीं हो सका — कृपया स्थानीय भाव दर्ज करें।' : 'Could not fetch mandi price.'
      );
    } finally {
      setMandiFetching(false);
    }
  };

  const handleSaveComparisonToFirestore = async () => {
    if (!user || calculatedRows.length === 0) return;
    setSavingComparison(true);
    setSaveComparisonMsg(null);
    const top = calculatedRows[0];
    try {
      const calcId = `seedcalc_${Date.now()}`;
      await setDoc(doc(db, 'profitCalculations', calcId), {
        id: calcId,
        uid: user.uid,
        cropName: `${selectedCrop} (${top.seed.varietyName})`,
        landSizeAcres: Number(areaBreakdown.actualAcres.toFixed(4)) || 0.1,
        totalInvestment: Math.round(top.actualFieldEcon.totalCultivationCost),
        estimatedProductionQtl: Number(top.actualFieldEcon.expectedProductionQtl.toFixed(2)),
        expectedPricePerQtl: Math.round(top.inp.expectedSellingPricePerQtl),
        totalRevenue: Math.round(top.actualFieldEcon.estimatedRevenue),
        estimatedProfit: Math.round(top.actualFieldEcon.estimatedProfit),
        breakEvenPrice:
          top.actualFieldEcon.expectedProductionQtl > 0
            ? Math.round(
                top.actualFieldEcon.totalCultivationCost /
                  top.actualFieldEcon.expectedProductionQtl
              )
            : 0,
        createdAt: serverTimestamp(),
      });
      setSaveComparisonMsg(
        hi ? 'आपकी बीज तुलना व मुनाफा गणना सुरक्षित सेव हो गई।' : 'Saved comparison to your account.'
      );
    } catch {
      setSaveComparisonMsg(
        hi
          ? 'क्लाउड सेव उपलब्ध नहीं — आपकी जानकारी स्थानीय रूप से सुरक्षित है।'
          : 'Cloud save unavailable; saved locally.'
      );
    } finally {
      setSavingComparison(false);
    }
  };

  const handleRunAiAnalysis = async () => {
    setAiError(null);
    if (!canUseAi) {
      onOpenSubscription();
      return;
    }
    if (calculatedRows.length < 2) {
      setAiError(hi ? 'तुलना के लिए कम से कम 2 बीज चुनें।' : 'Select at least 2 seeds to compare.');
      return;
    }

    setAiLoading(true);
    try {
      const resp = await fetch('/api/ai/seed-comparison-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: stateName,
          district,
          soilType,
          waterAvailability: irrigationType,
          areaSummary: `${areaValue} ${areaUnit} (${areaBreakdown.actualAcres.toFixed(3)} acres / ${Math.round(areaBreakdown.actualSqM)} sq.m)`,
          cropType: selectedCrop,
          language,
          seedsSummary: calculatedRows.map(({ seed, inp, actualFieldEcon }) => ({
            varietyName: seed.varietyNameHi,
            companyName: seed.companyNameHi,
            category: seed.varietyCategory,
            priceVerified: seed.priceVerified,
            diseaseResistanceVerified: seed.diseaseResistanceVerified,
            diseaseResistanceInfo: seed.diseaseResistanceHi,
            waterRequirement: seed.waterRequirementHi,
            seedQtyKg: Number(actualFieldEcon.seedQtyKg.toFixed(2)),
            packetsToBuy: actualFieldEcon.packetsNeededWhole,
            packetWeightKg: inp.packetWeightKg,
            seedPricePerKg: inp.seedPricePerKg,
            seedCostInr: Math.round(actualFieldEcon.seedCost),
            totalCultivationCostInr: Math.round(actualFieldEcon.totalCultivationCost),
            expectedProductionQtl: Number(actualFieldEcon.expectedProductionQtl.toFixed(2)),
            estimatedRevenueInr: Math.round(actualFieldEcon.estimatedRevenue),
            estimatedProfitInr: Math.round(actualFieldEcon.estimatedProfit),
            farmerBudgetInr: Number(budgetInr) || 0,
            lowScenarioProfitInr: Math.round(actualFieldEcon.scenarios.low.profit),
            highScenarioProfitInr: Math.round(actualFieldEcon.scenarios.high.profit),
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'AI seed analysis failed');
      setAiAnalysis(data as SeedAiAnalysisResult);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to analyze seed comparison.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddCustomLocalSeed = () => {
    setCError(null);
    if (!cCompany.trim() || !cVariety.trim()) {
      setCError(hi ? 'कंपनी और बीज का नाम भरें।' : 'Company and seed name are required.');
      return;
    }
    const pktWt = Math.max(0.05, Number(cPacketWeight) || 1);
    const pktPrice = Math.max(0, Number(cPacketPrice) || 0);
    const pricePerKg = pktPrice > 0 ? Number((pktPrice / pktWt).toFixed(2)) : 0;
    const qtyAcre = Math.max(0.05, Number(cQtyPerAcre) || 1);
    const yieldAcre = Math.max(0.1, Number(cExpectedYield) || 1);
    const defs = getDefaultCultivationCostsPerAcre(selectedCrop);
    const cropMeta = SEED_CROP_LIST.find((c) => c.value === selectedCrop)!;

    const id = `local_custom_${Date.now()}`;
    const newSeed: SeedVarietyRecord = {
      id,
      varietyCategory: 'private_commercial_brand',
      productPhotoUrl: null,
      packetPhotoUrl: null,
      photoStatusNoteHi: 'किसान द्वारा जोड़ा गया स्थानीय डीलर बीज — फोटो उपलब्ध नहीं',
      photoStatusNoteEn: 'Farmer local entry — no photo',
      companyName: cCompany.trim(),
      companyNameHi: cCompany.trim(),
      brandName: cCompany.trim(),
      varietyName: cVariety.trim(),
      varietyNameHi: `${cVariety.trim()} (${cCompany.trim()})`,
      varietyNumber: cVariety.trim(),
      productModel: 'किसान स्थानीय डीलर प्रविष्टि',
      cropType: selectedCrop,
      cropTypeHi: cropMeta.hi,
      packetWeightsKg: [pktWt],
      packetWeightVerified: false,
      packetWeightNoteHi: `${pktWt} किग्रा (किसान द्वारा दर्ज)`,
      defaultPacketWeightKg: pktWt,
      marketPacketPriceInr: pktPrice > 0 ? pktPrice : null,
      defaultSeedPricePerKg: pricePerKg > 0 ? pricePerKg : null,
      priceVerified: false,
      priceSource:
        pktPrice > 0
          ? `किसान स्थानीय डीलर भाव (₹${pktPrice} / ${pktWt} किग्रा)`
          : 'मूल्य दर्ज नहीं',
      priceUpdatedDate: new Date().toISOString().slice(0, 10),
      sowingSeason: cropMeta.defaultSeason,
      suitableSeasonHi: sowingSeason,
      cropDurationDays: 'पैकेट लेबल देखें',
      durationMinDays: 110,
      durationMaxDays: 130,
      seedRateKgPerAcre: qtyAcre,
      seedRateNoteHi: `${qtyAcre} किग्रा / एकड़ (किसान द्वारा दर्ज)`,
      expectedYieldRangeHi: `${yieldAcre} क्विं / एकड़ (किसान अनुमान)`,
      defaultYieldQtlPerAcre: yieldAcre,
      yieldSource: 'किसान स्थानीय अनुमान',
      waterRequirementHi: irrigationType,
      waterDemandLevel: 'medium',
      rainfedSuitable: false,
      suitableSoilHi: soilType,
      suitableSoils: [soilType],
      diseaseResistanceHi: cNotes.trim() || 'पैकेट टैग जांचें (ICAR सत्यापित नहीं)',
      pestToleranceHi: 'सामान्य निगरानी',
      diseaseResistanceVerified: false,
      diseaseResistanceSource: 'किसान प्रविष्टि',
      germinationPercentMin: null,
      germinationNoteHi: cropMeta.imscsMinGerminationNoteHi,
      productionValidityHi: 'पैकेट पर लॉट नंबर व वैधता तिथि अवश्य जांचें',
      officialInfoUrl: 'https://seednet.gov.in/',
      officialSourceName: 'SeedNet India Portal',
      recommendedStates: [stateName],
      isBiharRecommended: stateName === 'Bihar',
      recommendedBiharDistricts: [district],
      biharRecommendationBasis: 'किसान द्वारा स्थानीय तुलना हेतु जोड़ा गया',
      salesDataAvailable: false,
      isCustom: true,
    };

    setCustomSeeds((prev) => [...prev, newSeed]);
    setInputsBySeed((prev) => ({
      ...prev,
      [id]: {
        seedId: id,
        packetWeightKg: pktWt,
        packetPriceInr: pktPrice,
        seedQtyKgPerAcre: qtyAcre,
        seedPricePerKg: pricePerKg,
        fertilizerCostPerAcre: defs.fertilizer,
        irrigationCostPerAcre: defs.irrigation,
        labourCostPerAcre: defs.labour,
        pesticideCostPerAcre: defs.pesticide,
        otherCostPerAcre: defs.other,
        expectedYieldQtlPerAcre: yieldAcre,
        expectedSellingPricePerQtl: CROP_MSP_BENCHMARKS[selectedCrop]?.pricePerQtl || 2000,
      },
    }));
    setComparedIds((prev) => [...prev, id]);
    setCCompany('');
    setCVariety('');
    setCPacketPrice('');
    setCNotes('');
    setShowCustomModal(false);
  };

  const districts = INDIAN_STATES_DISTRICTS[stateName] || ['Patna'];
  const maxInvestment = Math.max(1, ...calculatedRows.map((r) => r.econ.totalCultivationCost));
  const maxYield = Math.max(1, ...calculatedRows.map((r) => r.econ.expectedProductionQtl));
  const maxRevenue = Math.max(1, ...calculatedRows.map((r) => r.econ.estimatedRevenue));
  const maxAbsProfit = Math.max(1, ...calculatedRows.map((r) => Math.abs(r.econ.estimatedProfit)));

  return (
    <div className="space-y-6">
      {/* Header Banner (Premium Green & Gold Theme) */}
      <div className="surface-card rounded-3xl p-6 sm:p-8 border border-[#D4AF37]/50 bg-gradient-to-br from-white via-[#FAFBF9] to-[#FBF6E8] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold text-[#9E781E]">
              सत्यापित भारतीय बीज डेटाबेस · ICAR / SeedNet / BAU सबौर / RPCAU पूसा · कोई नकली कीमत या प्रचार नहीं
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2415] mt-1 flex items-center gap-2.5">
              <Scale className="w-7 h-7 text-[#063B1A] shrink-0" />
              <span>
                {hi
                  ? 'बीज तुलना और मुनाफा कैलकुलेटर (Real Seed Database)'
                  : 'Verified Indian Seed Database, Comparison & Profit Calculator'}
              </span>
            </h2>
            <p className="text-sm text-[#3E5847] mt-1.5 leading-relaxed">
              {hi
                ? `पहले खरीफ, रबी या जायद सीजन चुनें, फिर राज्य, जिला (बिहार कट्ठा/बीघा माप सहित) व खेत की जानकारी भरकर ${SEED_CROP_LIST.length} फसलों की सरकारी (ICAR/NSC/राज्य बीज निगम) व कंपनी किस्मों की निष्पक्ष तुलना देखें।`
                : 'Choose your sowing season first, then select state, district, local land unit, and crop to compare verified Indian public and company seed varieties.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-[#EFF5F0] rounded-xl border border-[#DCE6DE]">
              <button
                type="button"
                onClick={() => setUiLang('hi')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                  hi ? 'bg-[#063B1A] text-[#F3D37A]' : 'text-[#3E5847]'
                }`}
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => setUiLang('en')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                  !hi ? 'bg-[#063B1A] text-[#F3D37A]' : 'text-[#3E5847]'
                }`}
              >
                English
              </button>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setAdminAddOpen(true)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#9E781E] text-white text-xs font-bold hover:bg-[#826115] cursor-pointer"
              >
                <Database className="w-4 h-4" />
                <span>{hi ? 'Admin: बीज जोड़ें/सुधारें' : 'Admin: Manage Seeds'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowCustomModal(true)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#063B1A] text-[#F3D37A] text-xs font-bold hover:bg-[#0A4D23] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{hi ? 'स्थानीय डीलर बीज जोड़ें' : 'Add Dealer Seed'}</span>
            </button>
          </div>
        </div>

        {/* Data Source Honesty Notice */}
        <div className="p-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>
              <strong>{hi ? 'डेटा सत्यता व पारदर्शिता नियम:' : 'Data Integrity Disclosure:'}</strong>{' '}
              {catalogMetaNote ||
                'सरकारी अधिसूचित किस्मों और निजी कंपनी उत्पादों को अलग-अलग स्पष्ट दिखाया गया है। जहाँ वास्तविक बाज़ार कीमत, पैकेट वजन या असली पैकेट फोटो केंद्रीय डेटाबेस में सत्यापित नहीं है, वहाँ "सत्यापित नहीं (Not Verified)" लिखा गया है। सभी मुनाफा गणनाएँ केवल अनुमानित हैं।'}
            </p>
          </div>
        </div>
      </div>

      {/* PART 1: SEASON-FIRST + CROPS + FARMER FIELD INFORMATION FORM */}
      <form
        onSubmit={handleSaveFieldForm}
        className="surface-card rounded-3xl p-6 sm:p-7 space-y-5 border border-[#063B1A]/25"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5ECE6]">
          <div>
            <p className="text-xs font-semibold text-[#9E781E]">
              {hi ? 'चरण 1 · बुवाई सीजन, फसल और खेत विवरण' : 'Step 1 · Season, Crop & Field Setup'}
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-[#0B2415] flex items-center gap-2 mt-0.5">
              <Calculator className="w-5 h-5 text-[#063B1A]" />
              <span>
                {hi
                  ? '1. सबसे पहले सीजन चुनें, फिर फसल, राज्य, जिला व खेत का माप चुनें'
                  : '1. Choose Season First, Then Crop, Location & Field Area'}
              </span>
            </h3>
          </div>
          <span className="text-xs font-bold text-[#065F46]">
            {sowingSeason === 'Rabi'
              ? 'रबी सीजन सक्रिय'
              : sowingSeason === 'Kharif'
                ? 'खरीफ सीजन सक्रिय'
                : 'जायद सीजन सक्रिय'}
          </span>
        </div>

        {/* 1A: SEASON SELECTOR FIRST */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#063B1A]">
            {hi ? 'कदम 1A: बुवाई का सीजन चुनें *' : 'Step 1A: Choose Sowing Season *'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                {
                  id: 'Kharif',
                  titleHi: 'खरीफ सीजन (Kharif)',
                  subHi: 'जून–सितंबर · धान, मक्का, बाजरा, अरहर, सोयाबीन, मूंगफली',
                },
                {
                  id: 'Rabi',
                  titleHi: 'रबी सीजन (Rabi)',
                  subHi: 'अक्टूबर–मार्च · गेहूँ, सरसों, चना, मटर, मसूर, जौ, आलू',
                },
                {
                  id: 'Zaid',
                  titleHi: 'जायद / गरमा सीजन (Zaid)',
                  subHi: 'मार्च–जून · मूंग, उड़द, गर्मी का मक्का, मूंगफली, सब्जियाँ',
                },
              ] as const
            ).map((s) => {
              const active = sowingSeason === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSeasonSelect(s.id)}
                  className={`text-left p-4 rounded-2xl border transition-colors min-h-[72px] cursor-pointer ${
                    active
                      ? 'bg-[#063B1A] text-[#FAF8F2] border-[#063B1A] shadow-sm'
                      : 'bg-[#FAFBF9] text-[#0B2415] border-[#D8E3DA] hover:bg-[#EFF5F0]'
                  }`}
                >
                  <p className={`text-sm font-bold ${active ? 'text-[#F3D37A]' : 'text-[#063B1A]'}`}>
                    {s.titleHi}
                  </p>
                  <p className={`text-[11px] mt-1 ${active ? 'text-[#E5EDE7]' : 'text-[#4A6153]'}`}>
                    {s.subHi}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 1B: SEASON-FILTERED CROP BUTTONS */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#063B1A]">
              {hi
                ? `कदम 1B: ${sowingSeason === 'Rabi' ? 'रबी' : sowingSeason === 'Kharif' ? 'खरीफ' : 'जायद'} सीजन की फसल चुनें (${seasonFilteredCrops.length} फसलें) *`
                : `Step 1B: Select Crop for ${sowingSeason} Season *`}
            </p>
            <span className="text-[11px] text-[#4A6153]">
              {stateName} ({district}) के लिए उपयुक्त किस्में नीचे दिखेंगी
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {seasonFilteredCrops.map((c) => {
              const active = selectedCrop === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => handleCropChange(c.value)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#063B1A] text-[#F3D37A] border-[#063B1A]'
                      : 'bg-[#FAFBF9] text-[#0B2415] border-[#D8E3DA] hover:bg-[#EFF5F0]'
                  }`}
                >
                  {hi ? c.hi : c.en}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs pt-2 border-t border-[#E5ECE6]">
          {/* State */}
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              {hi ? 'राज्य (State) *' : 'State *'}
            </label>
            <select
              value={stateName}
              onChange={(e) => {
                const st = e.target.value;
                const firstDist = INDIAN_STATES_DISTRICTS[st]?.[0] || '';
                setStateName(st);
                setDistrict(firstDist);
                setKathaPresetId(pickDefaultKathaPreset(st, firstDist));
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            >
              {Object.keys(INDIAN_STATES_DISTRICTS).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* District */}
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              {hi ? 'जिला (District) *' : 'District *'}
            </label>
            <select
              value={district}
              onChange={(e) => {
                const d = e.target.value;
                setDistrict(d);
                setKathaPresetId(pickDefaultKathaPreset(stateName, d));
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            >
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Village */}
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              {hi ? 'गाँव / प्रखंड (Village / Block)' : 'Village / Block'}
            </label>
            <input
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder={hi ? 'जैसे: तुरकौलिया / हरसिद्धि' : 'Enter village name'}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>

          {/* Selected Crop Confirmation Dropdown */}
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              {hi ? 'चयनित फसल (Season अनुसार) *' : 'Selected Crop *'}
            </label>
            <select
              value={selectedCrop}
              onChange={(e) => handleCropChange(e.target.value as SeedCropCategory)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-semibold bg-[#EFF5F0] border border-[#063B1A]/35 rounded-xl text-[#063B1A]"
            >
              {seasonFilteredCrops.map((c) => (
                <option key={c.value} value={c.value}>
                  {hi ? c.hi : c.en}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Field Size Presets */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-1.5">
            <label className="block font-semibold text-[#1E3B29]">
              {hi
                ? 'खेत कितना है? (जल्दी चुनें या नीचे कस्टम संख्या डालें) *'
                : 'Quick Field Area Presets *'}
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { v: '0.5', u: 'katha', label: 'आधा कट्ठा (0.5)' },
                  { v: '1', u: 'katha', label: '1 कट्ठा' },
                  { v: '2', u: 'katha', label: '2 कट्ठा' },
                  { v: '5', u: 'katha', label: '5 कट्ठा' },
                  { v: '10', u: 'katha', label: '10 कट्ठा' },
                  { v: '1', u: 'bigha', label: '1 बीघा' },
                  { v: '1', u: 'acre', label: '1 एकड़' },
                ] as const
              ).map((preset) => {
                const isSelectedPreset = areaValue === preset.v && areaUnit === preset.u;
                return (
                  <button
                    key={`${preset.v}-${preset.u}`}
                    type="button"
                    onClick={() => {
                      setAreaValue(preset.v);
                      setAreaUnit(preset.u);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      isSelectedPreset
                        ? 'bg-[#063B1A] text-[#F3D37A] border-[#063B1A]'
                        : 'bg-[#FAFBF9] text-[#0B2415] border-[#D8E3DA] hover:bg-[#EFF5F0]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Area Number */}
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              {hi ? 'खेत का क्षेत्रफल (संख्या) *' : 'Field Area (Value) *'}
            </label>
            <input
              type="number"
              min="0.05"
              step="0.05"
              value={areaValue}
              onChange={(e) => setAreaValue(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono tabular-nums bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>

          {/* Local Unit */}
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              {hi ? 'खेत की इकाई (Unit) *' : 'Area Unit *'}
            </label>
            <select
              value={areaUnit}
              onChange={(e) => setAreaUnit(e.target.value as LandAreaUnit)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            >
              {AREA_UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {hi ? u.hi : u.en}
                </option>
              ))}
            </select>
          </div>

          {/* Local Katha / Bigha Standard Verification */}
          <div className="sm:col-span-2">
            <label className="block font-semibold text-[#1E3B29] mb-1">
              {hi
                ? 'स्थानीय कट्ठा / बीघा का वास्तविक माप चुनें (लग्गी पुष्टि) *'
                : 'Confirm Local Katha / Bigha Standard *'}
            </label>
            <select
              value={kathaPresetId}
              onChange={(e) => setKathaPresetId(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-xs sm:text-sm bg-[#FBF6E8] border border-[#D4AF37]/60 rounded-xl text-[#0B2415]"
            >
              {LOCAL_KATHA_BIGHA_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {hi ? p.labelHi : p.labelEn}
                </option>
              ))}
            </select>
          </div>

          {kathaPresetId === 'custom_village_laggi' && (
            <div className="sm:col-span-2">
              <label className="block font-semibold text-[#92400E] mb-1">
                {hi
                  ? 'आपके गाँव में 1 कट्ठा कितने वर्ग फुट (Sq.Ft) का है? (1 बीघा = 20 कट्ठा मानकर)'
                  : 'Exact Square Feet per 1 Katha in your village'}
              </label>
              <input
                type="number"
                min="200"
                step="1"
                value={customKathaSqFt}
                onChange={(e) => setCustomKathaSqFt(e.target.value)}
                placeholder="जैसे: 1361.25 या 1760 या 1901"
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono bg-[#FFFBEB] border border-[#F59E0B] rounded-xl"
              />
            </div>
          )}

          {/* Irrigation */}
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              {hi ? 'सिंचाई की सुविधा *' : 'Irrigation Facility *'}
            </label>
            <select
              value={irrigationType}
              onChange={(e) => setIrrigationType(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            >
              {IRRIGATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {hi ? opt.hi : opt.en}
                </option>
              ))}
            </select>
          </div>

          {/* Soil Type */}
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">
              {hi ? 'मिट्टी का प्रकार *' : 'Soil Type *'}
            </label>
            <select
              value={soilType}
              onChange={(e) => setSoilType(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            >
              {SOIL_TYPES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* Budget */}
          <div className="sm:col-span-2">
            <label className="block font-semibold text-[#1E3B29] mb-1">
              {hi ? 'अनुमानित खेती बजट (₹)' : 'Estimated Budget (₹)'}
            </label>
            <div className="flex gap-1.5">
              <select
                value={BUDGET_PRESETS.some((b) => String(b.value) === budgetInr) ? budgetInr : '0'}
                onChange={(e) => {
                  if (e.target.value !== '0') setBudgetInr(e.target.value);
                }}
                className="w-1/2 px-2.5 py-2.5 min-h-[44px] text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
              >
                {BUDGET_PRESETS.map((b) => (
                  <option key={b.value} value={String(b.value)}>
                    {hi ? b.hi : b.en}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                step="500"
                value={budgetInr}
                onChange={(e) => setBudgetInr(e.target.value)}
                placeholder="₹ राशि"
                className="w-1/2 px-3 py-2.5 min-h-[44px] text-sm font-mono tabular-nums bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* Regional Area Verification & Exact Conversion Readout */}
        <div className="p-4 rounded-2xl bg-[#F4F8F5] border border-[#DCE6DE] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#063B1A]">
              {hi ? 'सटीक क्षेत्रफल रूपांतरण (सत्यापित मानक):' : 'Exact Area Conversion:'}{' '}
              {activePreset.regionsNoteHi}
            </span>
            <label className="inline-flex items-center gap-2 font-semibold text-[#1E3B29] cursor-pointer">
              <input
                type="checkbox"
                checked={localUnitConfirmed}
                onChange={(e) => setLocalUnitConfirmed(e.target.checked)}
              />
              <span>
                {hi ? 'स्थानीय कट्ठा/बीघा माप की पुष्टि की गई' : 'Local Katha/Bigha confirmed'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white border border-[#DDE7DF]">
              <p className="text-[#4A6153]">वर्ग मीटर (Sq.m)</p>
              <p className="font-mono tabular-nums font-bold text-sm text-[#063B1A] mt-0.5">
                {Math.round(areaBreakdown.actualSqM).toLocaleString('en-IN')} m²
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#DDE7DF]">
              <p className="text-[#4A6153]">वर्ग फुट (Sq.ft)</p>
              <p className="font-mono tabular-nums font-bold text-sm text-[#0B2415] mt-0.5">
                {Math.round(areaBreakdown.actualSqFt).toLocaleString('en-IN')} ft²
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#DDE7DF]">
              <p className="text-[#4A6153]">एकड़ (Acre)</p>
              <p className="font-mono tabular-nums font-bold text-sm text-[#063B1A] mt-0.5">
                {areaBreakdown.actualAcres.toFixed(4)} एकड़
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#DDE7DF]">
              <p className="text-[#4A6153]">हेक्टेयर (Hectare)</p>
              <p className="font-mono tabular-nums font-bold text-sm text-[#0B2415] mt-0.5">
                {areaBreakdown.actualHectares.toFixed(4)} हेक्टेयर
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#FBF6E8] border border-[#D4AF37]/50 col-span-2 sm:col-span-1">
              <p className="text-[#9E781E]">कट्ठा / बीघा</p>
              <p className="font-mono tabular-nums font-bold text-sm text-[#063B1A] mt-0.5">
                {areaBreakdown.actualKathas.toFixed(2)} कट्ठा ({areaBreakdown.actualBighas.toFixed(3)} बीघा)
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {formSaveMsg ? (
            <p className="text-xs font-semibold text-[#065F46] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{formSaveMsg}</span>
            </p>
          ) : (
            <p className="text-xs text-[#4A6153]">
              {hi
                ? 'नीचे चयनित सीजन, फसल और जिले के अनुसार सत्यापित किस्में व तुलना लाइव दिखाई दे रही हैं।'
                : 'Verified seeds and comparisons below update live for your chosen season, crop & district.'}
            </p>
          )}
          <button
            type="submit"
            disabled={formSaving || !localUnitConfirmed}
            className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#063B1A] text-[#F3D37A] text-sm font-bold hover:bg-[#0A4D23] cursor-pointer disabled:opacity-50"
          >
            {formSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>
              {hi ? 'खेत जानकारी सहेजें व अनुशंसा रिफ्रेश करें' : 'Save Field Info & Refresh Recommendations'}
            </span>
          </button>
        </div>
      </form>

      {/* STEPS 2–4: SHOWN AFTER FARMER SUBMITS FARM DETAILS */}
      {formSubmitted && (
        <>
          {/* PART 7: BIHAR SPECIAL DISTRICT RECOMMENDATION SECTION */}
          {stateName === 'Bihar' && (
            <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-4 border border-[#D4AF37]/60 bg-gradient-to-br from-[#FBF6E8] to-white">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#9E781E]">
                    बिहार कृषि विभाग · BAU सबौर · RPCAU पूसा · ICAR-RCER पटना अनुशंसा
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold text-[#0B2415] mt-0.5">
                    {hi
                      ? `बिहार विशेष बीज अनुभाग — ${district} जिला (${SEED_CROP_LIST.find((c) => c.value === selectedCrop)?.hi})`
                      : `Bihar Special District Seeds — ${district}`}
                  </h3>
                  <p className="text-xs text-[#4A6153] mt-0.5">
                    नोट: वास्तविक खुदरा बिक्री डेटा उपलब्ध नहीं है, इसलिए केवल कृषि विश्वविद्यालय/ICAR द्वारा आपके जिले के लिए अनुशंसित किस्में दिखाई जा रही हैं।
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#063B1A]">
                  {biharDistrictSeeds.length} {hi ? 'जिला-अनुकूल किस्में' : 'district matches'}
                </span>
              </div>

              {biharDistrictSeeds.length === 0 ? (
                <p className="text-xs text-[#92400E] bg-white p-3.5 rounded-xl border border-[#FDE68A]">
                  {hi
                    ? `${district} जिले के लिए इस फसल की विशेष बिहार अनुशंसा सूची में अभी कम प्रविष्टियाँ हैं — नीचे अखिल भारतीय सूची देखें या अपने नजदीकी KVK से पुष्टि करें।`
                    : `No district-specific Bihar listing yet for ${selectedCrop} in ${district}.`}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {biharDistrictSeeds.map((seed) => {
                    const isSelected = comparedIds.includes(seed.id);
                    return (
                      <div
                        key={seed.id}
                        className="p-4 rounded-2xl bg-white border border-[#D4AF37]/45 space-y-2.5 flex flex-col"
                      >
                        <SeedPhotoFrame
                          url={seed.productPhotoUrl || seed.packetPhotoUrl}
                          alt={seed.varietyName}
                          emptyLabelHi={seed.photoStatusNoteHi}
                          emptyLabelEn={seed.photoStatusNoteEn}
                          hi={hi}
                          size="compact"
                        />
                        <p className="text-[11px] font-semibold text-[#9E781E]">
                          {seed.biharRecommendationBasis}
                        </p>
                        <h4 className="text-sm font-bold text-[#0B2415]">{seed.varietyNameHi}</h4>
                        <p className="text-xs text-[#3E5847]">{seed.companyNameHi}</p>
                        <p className="text-[11px] text-[#4A6153]">
                          अवधि: {seed.cropDurationDays} · बीज/एकड़:{' '}
                          {seed.seedRateKgPerAcre ? `${seed.seedRateKgPerAcre} किग्रा` : 'पैकेट अनुसार'}
                        </p>
                        <div className="flex items-center gap-2 pt-1 mt-auto">
                          <button
                            type="button"
                            onClick={() => toggleSeedInComparison(seed.id)}
                            className={`px-3 py-2 min-h-[40px] text-xs font-bold rounded-xl cursor-pointer ${
                              isSelected
                                ? 'bg-[#063B1A] text-[#F3D37A]'
                                : 'bg-[#EFF5F0] text-[#063B1A]'
                            }`}
                          >
                            {isSelected ? 'तुलना में शामिल ✓' : '+ तुलना में जोड़ें'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetailSeed(seed)}
                            className="px-3 py-1.5 min-h-[36px] text-xs font-semibold text-[#063B1A] underline underline-offset-4 cursor-pointer"
                          >
                            पूरा विवरण देखें
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PART 2, 3, 8: SEARCH, FILTERS & REAL SEED CARDS */}
          <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-5 border border-[#DCE5DD]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#9E781E]">
                  {CROP_MSP_BENCHMARKS[selectedCrop]?.labelHi} ·{' '}
                  {CROP_MSP_BENCHMARKS[selectedCrop]?.source}
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-[#0B2415] mt-0.5">
                  {hi
                    ? `2. सत्यापित बीज डेटाबेस — ${SEED_CROP_LIST.find((c) => c.value === selectedCrop)?.hi}`
                    : `2. Verified Seed Database — ${selectedCrop}`}
                </h3>
              </div>

              {/* Region Filter Segmented Buttons */}
              <div className="flex flex-wrap gap-1 p-1 bg-[#EFF5F0] rounded-xl border border-[#DCE6DE]">
                {(
                  [
                    ['my_region', `${stateName} अनुकूल`],
                    ['bihar_special', 'बिहार विशेष'],
                    ['all_india', 'पूरा भारत (सभी राज्य)'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setRegionFilter(val)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer whitespace-nowrap ${
                      regionFilter === val
                        ? 'bg-[#063B1A] text-[#F3D37A]'
                        : 'text-[#3E5847] hover:text-[#0B2415]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search & Filters Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-[#4A6153] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={
                    hi
                      ? 'कंपनी, बीज नाम, नंबर या जिला लिखकर खोजें...'
                      : 'Search by company, variety, number, or district...'
                  }
                  className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl text-sm"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#4A6153] shrink-0" />
                <select
                  value={packetWeightFilter}
                  onChange={(e) => setPacketWeightFilter(e.target.value)}
                  className="w-full px-3 py-2.5 min-h-[44px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl text-xs"
                >
                  <option value="all">सभी पैकेट वजन (All Weights)</option>
                  <option value="small_pack">छोटा पैक (250g – 2 किग्रा)</option>
                  <option value="medium_pack">मध्यम पैक (3 – 10 किग्रा)</option>
                  <option value="large_pack">बड़ी बोरी (20 – 50 किग्रा)</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="w-full px-3 py-2.5 min-h-[44px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl text-xs font-semibold"
                >
                  <option value="recommended">छांटें: मेरे खेत के लिए उपयुक्त</option>
                  <option value="low_price">कम कीमत (Low Price)</option>
                  <option value="high_yield">ज्यादा उत्पादन क्षमता (High Yield)</option>
                  <option value="low_water">कम पानी की जरूरत (Low Water)</option>
                  <option value="early_maturity">कम अवधि / अगेती (Early Maturity)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A6153]">
              <span>
                {catalogLoading
                  ? hi
                    ? 'बीज डेटाबेस लोड हो रहा है...'
                    : 'Loading seed database...'
                  : `${filteredSeeds.length} ${hi ? 'सत्यापित बीज प्रविष्टियाँ मिलीं' : 'verified entries found'}`}
              </span>
              <div className="flex items-center gap-2">
                <label className="text-xs">अधिकतम कीमत (₹/किग्रा):</label>
                <input
                  type="number"
                  min="0"
                  value={maxPricePerKgFilter}
                  onChange={(e) => setMaxPricePerKgFilter(e.target.value)}
                  placeholder="कोई सीमा नहीं"
                  className="w-28 px-2.5 py-1.5 font-mono text-xs bg-[#FAFBF9] border border-[#D8E3DA] rounded-lg"
                />
              </div>
            </div>

            {/* Seed Cards Grid */}
            {filteredSeeds.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD] text-center space-y-2">
                <p className="text-sm font-bold text-[#0B2415]">
                  {hi
                    ? 'इस फ़िल्टर के अनुसार कोई किस्म नहीं मिली।'
                    : 'No varieties matched these filters.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRegionFilter('all_india');
                    setPacketWeightFilter('all');
                    setMaxPricePerKgFilter('');
                    setSearchText('');
                  }}
                  className="px-4 py-2 text-xs font-bold text-[#063B1A] bg-[#EFF5F0] rounded-xl cursor-pointer"
                >
                  {hi ? 'सभी राज्य और फ़िल्टर रीसेट करें' : 'Reset All Filters'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSeeds.map((seed) => {
                  const isSelected = comparedIds.includes(seed.id);
                  const isGovt = seed.varietyCategory === 'public_govt_notified';
                  const recInfo = recommendations.find((r) => r.seedId === seed.id);
                  const regionSuitability = seed.recommendedStates.some(
                    (st) => st.toLowerCase() === stateName.toLowerCase()
                  );

                  return (
                    <div
                      key={seed.id}
                      className={`p-4 sm:p-5 rounded-2xl border transition-colors space-y-3.5 flex flex-col ${
                        isSelected
                          ? 'bg-[#EFF5F0] border-[#063B1A]'
                          : 'bg-[#FAFBF9] border-[#DDE7DF]'
                      }`}
                    >
                      {/* 1. REAL SEED / PACKET PHOTO AT VERY TOP OF CARD */}
                      <SeedPhotoFrame
                        url={seed.productPhotoUrl || seed.packetPhotoUrl}
                        alt={`${seed.varietyName} official seed photo`}
                        emptyLabelHi={seed.photoStatusNoteHi}
                        emptyLabelEn={seed.photoStatusNoteEn}
                        hi={hi}
                        size="cardTop"
                      />

                      {/* Clean Metadata & Variety Header Below Top Photo */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#9E781E]">
                            {isGovt
                              ? 'सरकारी / ICAR / NSC अधिसूचित किस्म'
                              : 'प्रमाणित निजी कंपनी बीज'}{' '}
                            · {seed.companyNameHi}
                          </p>
                          <h4 className="text-base sm:text-lg font-bold text-[#0B2415] mt-0.5">
                            {seed.varietyNameHi}
                          </h4>
                          <p className="text-[11px] text-[#4A6153]">
                            किस्म नं.: {seed.varietyNumber} · {seed.productModel}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSeedInComparison(seed.id)}
                          className={`px-3.5 py-2.5 min-h-[44px] text-xs font-bold rounded-xl cursor-pointer shrink-0 ${
                            isSelected
                              ? 'bg-[#063B1A] text-[#F3D37A]'
                              : 'bg-white border border-[#063B1A]/40 text-[#063B1A]'
                          }`}
                        >
                          {isSelected ? 'तुलना में शामिल ✓' : 'तुलना में जोड़ें'}
                        </button>
                      </div>

                      {/* All Required Card Fields Below Photo */}
                      <div className="grid grid-cols-2 gap-2 text-xs text-[#2E4637]">
                        <p>
                          <strong>पैकेट वजन:</strong>{' '}
                          {seed.packetWeightsKg.length > 0
                            ? seed.packetWeightsKg
                                .map((w) => (w < 1 ? `${Math.round(w * 1000)} ग्राम` : `${w} किग्रा`))
                                .join(' / ')
                            : 'जानकारी उपलब्ध नहीं'}
                        </p>
                        <p className="font-mono tabular-nums">
                          <strong>पैकेट कीमत:</strong>{' '}
                          {seed.priceVerified && seed.marketPacketPriceInr
                            ? `₹${seed.marketPacketPriceInr} (${seed.defaultPacketWeightKg}kg)`
                            : seed.priceVerified && seed.defaultSeedPricePerKg
                              ? `₹${seed.defaultSeedPricePerKg}/किग्रा`
                              : 'अभी सत्यापित नहीं'}
                        </p>
                        <p>
                          <strong>प्रति एकड़ बीज:</strong>{' '}
                          {seed.seedRateKgPerAcre ? `${seed.seedRateKgPerAcre} किग्रा` : 'पैकेट लेबल देखें'}
                        </p>
                        <p>
                          <strong>तैयार होने में दिन:</strong> {seed.cropDurationDays}
                        </p>
                        <p className="col-span-2">
                          <strong>बुवाई का सही समय:</strong> {seed.suitableSeasonHi}
                        </p>
                        <p className="col-span-2">
                          <strong>अनुमानित उपज:</strong> {seed.expectedYieldRangeHi}{' '}
                          <span className="text-[11px] text-[#526B5C]">({seed.yieldSource})</span>
                        </p>
                        <p className="col-span-2">
                          <strong>उपयुक्त मिट्टी व जलवायु:</strong> {seed.suitableSoilHi}
                        </p>
                        <p className="col-span-2">
                          <strong>सिंचाई की जरूरत:</strong> {seed.waterRequirementHi}
                        </p>
                        <p className="col-span-2">
                          <strong>रोग प्रतिरोधकता:</strong> {seed.diseaseResistanceHi}{' '}
                          <span className="text-[11px] text-[#526B5C]">
                            ({seed.diseaseResistanceVerified ? 'ICAR/संस्थान सत्यापित' : seed.diseaseResistanceSource})
                          </span>
                        </p>
                        <p className="col-span-2">
                          <strong>उपयुक्त राज्य व क्षेत्र:</strong>{' '}
                          {seed.recommendedStates.join(', ')}{' '}
                          {regionSuitability
                            ? `· (${stateName} के लिए उपयुक्त ✓)`
                            : `· (${stateName} हेतु KVK सलाह लें)`}
                        </p>
                      </div>

                      {recInfo && (recInfo.reasonsHi.length > 0 || recInfo.cautionsHi.length > 0) && (
                        <div className="p-2.5 rounded-xl bg-white border border-[#DCE5DD] text-[11px] space-y-1">
                          {recInfo.reasonsHi[0] && (
                            <p className="text-[#065F46] font-medium">✓ {recInfo.reasonsHi[0]}</p>
                          )}
                          {recInfo.cautionsHi[0] && (
                            <p className="text-[#92400E]">⚠ {recInfo.cautionsHi[0]}</p>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E1E8E2] text-xs">
                        <a
                          href={seed.officialInfoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#063B1A] font-semibold underline underline-offset-4"
                        >
                          <span>{seed.officialSourceName}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>

                        <div className="flex items-center gap-2">
                          {isAdmin && !seed.isCustom && (
                            <button
                              type="button"
                              onClick={() => setAdminEditingSeed(seed)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#9E781E] bg-[#FBF6E8] rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailSeed(seed)}
                            className="px-3 py-1.5 min-h-[36px] text-xs font-bold text-[#063B1A] bg-white border border-[#DCE5DD] rounded-lg cursor-pointer"
                          >
                            {hi ? 'पूरा 19-बिंदु विवरण' : 'All 19 Details'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* PART 5 & 6: SIDE-BY-SIDE COMPARISON & EXACT FIELD PROFIT CALCULATOR */}
          {calculatedRows.length > 0 && (
            <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-6 border border-[#D4AF37]/50">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5ECE6]">
                <div>
                  <p className="text-xs font-semibold text-[#9E781E]">
                    चरण 3 · साथ-साथ तुलना और शुद्ध मुनाफा कैलकुलेटर
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold text-[#0B2415] mt-0.5">
                    {hi
                      ? `3. लागत, पैकेट संख्या व मुनाफा तुलना (${areaValue} ${areaUnit})`
                      : `3. Cost, Packet Count & Profit Calculator (${areaValue} ${areaUnit})`}
                  </h3>
                  <p className="text-xs text-[#4A6153] mt-0.5">
                    {hi
                      ? 'अपने गाँव के डीलर का पैकेट मूल्य, खाद, सिंचाई, मजदूरी और मंडी बिक्री भाव भरें। सभी परिणाम अनुमानित हैं।'
                      : 'Enter your local dealer packet MRP, cultivation inputs, and mandi selling rate.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={mandiFetching}
                    onClick={() => void handleFetchLiveMandiRate()}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FBF6E8] border border-[#D4AF37] text-[#063B1A] text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {mandiFetching ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>{hi ? 'लाइव मंडी भाव लाएँ' : 'Fetch Live Mandi Rate'}</span>
                  </button>

                  {user && (
                    <button
                      type="button"
                      disabled={savingComparison}
                      onClick={() => void handleSaveComparisonToFirestore()}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#063B1A] text-[#F3D37A] text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <BookmarkCheck className="w-3.5 h-3.5" />
                      <span>{hi ? 'गणना सेव करें' : 'Save Estimate'}</span>
                    </button>
                  )}
                </div>
              </div>

              {mandiPriceInfo && (
                <div className="p-3 rounded-xl bg-[#EFF5F0] border border-[#C9DEC9] text-xs text-[#065F46] font-medium">
                  {mandiPriceInfo}
                </div>
              )}

              {saveComparisonMsg && (
                <div className="p-3 rounded-xl bg-[#EFF5F0] border border-[#C9DEC9] text-xs text-[#065F46] font-medium">
                  {saveComparisonMsg}
                </div>
              )}

              {/* Multi-Factor Agronomic Recommendation Summary */}
              {recommendations.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD] space-y-2">
                  <p className="text-xs font-bold text-[#063B1A]">
                    संतुलित कृषि सिफारिश (सिर्फ उत्पादन नहीं — लागत, पानी, मिट्टी, रोग जोखिम व क्षेत्र अनुसार)
                  </p>
                  <p className="text-xs text-[#4A6153]">{recDisclaimer}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                    {recommendations.slice(0, 2).map((r, idx) => (
                      <div key={r.seedId} className="p-3 rounded-xl bg-white border border-[#DCE5DD] text-xs space-y-1">
                        <p className="font-bold text-[#0B2415]">
                          {idx === 0 ? 'उच्चतम क्षेत्रीय/जोखिम उपयुक्तता:' : 'वैकल्पिक विकल्प:'} {r.varietyNameHi}
                        </p>
                        {r.reasonsHi.map((reason, i) => (
                          <p key={i} className="text-[#065F46]">✓ {reason}</p>
                        ))}
                        {r.cautionsHi.map((caution, i) => (
                          <p key={i} className="text-[#92400E]">⚠ {caution}</p>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* View Basis Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#063B1A]">
                  प्रदर्शित क्षेत्रफल: {basisLabel}
                </p>
                <div className="flex flex-wrap gap-1 p-1 bg-[#EFF5F0] rounded-xl">
                  {(
                    [
                      ['actual', `मेरा खेत (${areaValue} ${areaUnit})`],
                      ['acre', '1 एकड़'],
                      ['bigha', '1 बीघा'],
                      ['katha', '1 कट्ठा'],
                    ] as Array<[ViewBasis, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setViewBasis(val)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                        viewBasis === val ? 'bg-[#063B1A] text-[#F3D37A]' : 'text-[#3E5847]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Editable Inputs Per Selected Seed */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {calculatedRows.map(({ seed, inp }) => (
                  <div
                    key={seed.id}
                    className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DDE7DF] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#9E781E]">{seed.companyNameHi}</p>
                        <h4 className="text-sm font-bold text-[#0B2415]">{seed.varietyNameHi}</h4>
                      </div>
                      {calculatedRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => toggleSeedInComparison(seed.id)}
                          className="p-2 text-xs text-[#991B1B] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                          aria-label={`Remove ${seed.varietyName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          पैकेट वजन (किग्रा)
                        </label>
                        <input
                          type="number"
                          min="0.01"
                          step="0.05"
                          value={inp.packetWeightKg}
                          onChange={(e) =>
                            updateSeedInput(seed, 'packetWeightKg', Number(e.target.value))
                          }
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D8E3DA] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          पैकेट कीमत (₹) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={inp.packetPriceInr}
                          onChange={(e) =>
                            updateSeedInput(seed, 'packetPriceInr', Number(e.target.value))
                          }
                          placeholder={seed.priceVerified ? '' : 'डीलर MRP भरें'}
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D4AF37] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          बीज दर (₹/किग्रा)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={inp.seedPricePerKg}
                          onChange={(e) =>
                            updateSeedInput(seed, 'seedPricePerKg', Number(e.target.value))
                          }
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D8E3DA] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          बीज मात्रा (किग्रा/एकड़)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.05"
                          value={inp.seedQtyKgPerAcre}
                          onChange={(e) =>
                            updateSeedInput(seed, 'seedQtyKgPerAcre', Number(e.target.value))
                          }
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D8E3DA] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          अनुमानित उपज (क्विं./एकड़)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={inp.expectedYieldQtlPerAcre}
                          onChange={(e) =>
                            updateSeedInput(seed, 'expectedYieldQtlPerAcre', Number(e.target.value))
                          }
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D8E3DA] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          मंडी बिक्री भाव (₹/क्विं.)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={inp.expectedSellingPricePerQtl}
                          onChange={(e) =>
                            updateSeedInput(
                              seed,
                              'expectedSellingPricePerQtl',
                              Number(e.target.value)
                            )
                          }
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D8E3DA] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          खाद खर्च (₹/एकड़)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={inp.fertilizerCostPerAcre}
                          onChange={(e) =>
                            updateSeedInput(seed, 'fertilizerCostPerAcre', Number(e.target.value))
                          }
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D8E3DA] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          सिंचाई खर्च (₹/एकड़)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={inp.irrigationCostPerAcre}
                          onChange={(e) =>
                            updateSeedInput(seed, 'irrigationCostPerAcre', Number(e.target.value))
                          }
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D8E3DA] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          मजदूरी (₹/एकड़)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={inp.labourCostPerAcre}
                          onChange={(e) =>
                            updateSeedInput(seed, 'labourCostPerAcre', Number(e.target.value))
                          }
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D8E3DA] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          दवा खर्च (₹/एकड़)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={inp.pesticideCostPerAcre}
                          onChange={(e) =>
                            updateSeedInput(seed, 'pesticideCostPerAcre', Number(e.target.value))
                          }
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D8E3DA] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2E4637] mb-1">
                          अन्य खर्च (₹/एकड़)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={inp.otherCostPerAcre}
                          onChange={(e) =>
                            updateSeedInput(seed, 'otherCostPerAcre', Number(e.target.value))
                          }
                          className="w-full px-2.5 py-2 min-h-[38px] font-mono tabular-nums bg-white border border-[#D8E3DA] rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Full Side-by-Side Comparison with Photo & Plain-Hindi Verdict */}
              <div className="overflow-x-auto border border-[#DCE5DD] rounded-2xl">
                <table className="w-full text-left text-xs sm:text-sm min-w-[640px]">
                  <thead className="bg-[#063B1A] text-[#FAF8F2]">
                    <tr>
                      <th className="py-3 px-4 font-semibold align-top w-48">तुलना बिंदु</th>
                      {calculatedRows.map(({ seed }) => (
                        <th key={seed.id} className="py-3 px-4 font-bold align-top min-w-[200px]">
                          <div className="mb-2 bg-white rounded-xl p-1 text-[#0B2415] font-normal">
                            <SeedPhotoFrame
                              url={seed.productPhotoUrl || seed.packetPhotoUrl}
                              alt={seed.varietyName}
                              emptyLabelHi={seed.photoStatusNoteHi}
                              emptyLabelEn={seed.photoStatusNoteEn}
                              hi={hi}
                              size="table"
                            />
                          </div>
                          <span>{seed.varietyNameHi}</span>
                          <span className="block text-[11px] font-normal text-[#F3D37A] mt-0.5">
                            {seed.companyNameHi}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5ECE6] bg-white">
                    <tr>
                      <td className="py-2.5 px-4 font-semibold">पैकेट वजन व सत्यापित कीमत</td>
                      {calculatedRows.map(({ seed, inp }) => (
                        <td key={seed.id} className="py-2.5 px-4 text-xs">
                          <span className="font-mono font-semibold">{inp.packetWeightKg} किग्रा पैकेट</span>
                          <span className="block text-[11px] text-[#4A6153] mt-0.5">
                            {seed.priceVerified && seed.marketPacketPriceInr
                              ? `₹${seed.marketPacketPriceInr} (${seed.priceSource})`
                              : inp.packetPriceInr > 0
                                ? `₹${inp.packetPriceInr} (किसान/स्थानीय दर)`
                                : 'अभी सत्यापित नहीं (ऊपर स्थानीय दर भरें)'}
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold">प्रति एकड़ बीज की जरूरत</td>
                      {calculatedRows.map(({ seed, inp }) => (
                        <td key={seed.id} className="py-2.5 px-4 font-mono tabular-nums text-xs">
                          {inp.seedQtyKgPerAcre} किग्रा / एकड़
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold">आपके खेत हेतु कुल बीज (किलो)</td>
                      {calculatedRows.map(({ seed, econ }) => (
                        <td key={seed.id} className="py-2.5 px-4 font-mono tabular-nums font-bold text-[#063B1A]">
                          {econ.seedQtyKg.toFixed(2)} किग्रा
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold">कितने पैकेट खरीदने होंगे</td>
                      {calculatedRows.map(({ seed, inp, econ }) => (
                        <td key={seed.id} className="py-2.5 px-4 font-mono tabular-nums">
                          {econ.packetsNeededWhole} पैकेट ({inp.packetWeightKg} किग्रा वाला)
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold">बीज का अनुमानित खर्च</td>
                      {calculatedRows.map(({ seed, inp, econ }) => (
                        <td key={seed.id} className="py-2.5 px-4 font-mono tabular-nums">
                          {inp.seedPricePerKg > 0 || inp.packetPriceInr > 0 ? (
                            <span>
                              {formatInr(econ.seedCost)}{' '}
                              <span className="text-[11px] text-[#526B5C] block">
                                (सटीक मात्रा मूल्य: {formatInr(econ.seedCostExact)})
                              </span>
                            </span>
                          ) : (
                            <span className="text-[#92400E]">कीमत सत्यापित नहीं — ऊपर पैकेट कीमत भरें</span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4">खाद / सिंचाई / मजदूरी / दवा</td>
                      {calculatedRows.map(({ seed, econ }) => (
                        <td key={seed.id} className="py-2.5 px-4 font-mono tabular-nums text-xs">
                          {formatInr(econ.fertilizerCost)} / {formatInr(econ.irrigationCost)} /{' '}
                          {formatInr(econ.labourCost)} / {formatInr(econ.pesticideCost + econ.otherCost)}
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-[#FFFBEB] font-bold">
                      <td className="py-2.5 px-4 text-[#92400E]">कुल अनुमानित खेती लागत</td>
                      {calculatedRows.map(({ seed, econ }) => (
                        <td key={seed.id} className="py-2.5 px-4 font-mono tabular-nums text-[#92400E]">
                          {formatInr(econ.totalCultivationCost)}
                          {Number(budgetInr) > 0 && viewBasis === 'actual' && (
                            <span className="block text-[11px] font-normal">
                              {econ.totalCultivationCost <= Number(budgetInr)
                                ? '✓ आपके बजट के अंदर'
                                : `⚠ बजट से ${formatInr(econ.totalCultivationCost - Number(budgetInr))} अधिक`}
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold">बुवाई समय व पकने के दिन</td>
                      {calculatedRows.map(({ seed }) => (
                        <td key={seed.id} className="py-2.5 px-4 text-xs">
                          <span className="font-semibold">{seed.cropDurationDays}</span>
                          <span className="block text-[11px] text-[#4A6153] mt-0.5">
                            {seed.suitableSeasonHi}
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold">पानी की जरूरत</td>
                      {calculatedRows.map(({ seed }) => (
                        <td key={seed.id} className="py-2.5 px-4 text-xs">
                          {seed.waterRequirementHi}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold">रोग प्रतिरोधक क्षमता</td>
                      {calculatedRows.map(({ seed }) => (
                        <td key={seed.id} className="py-2.5 px-4 text-xs">
                          {seed.diseaseResistanceHi}{' '}
                          <span className="block text-[11px] text-[#526B5C] mt-0.5">
                            ({seed.diseaseResistanceVerified ? 'ICAR/संस्थान सत्यापित ✓' : seed.diseaseResistanceSource})
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold">उपयुक्त राज्य व जिला</td>
                      {calculatedRows.map(({ seed }) => (
                        <td key={seed.id} className="py-2.5 px-4 text-xs">
                          {seed.recommendedStates.join(', ')}
                          {stateName === 'Bihar' && seed.recommendedBiharDistricts.length > 0 && (
                            <span className="block text-[11px] text-[#065F46] mt-0.5">
                              बिहार जिले: {seed.recommendedBiharDistricts.slice(0, 4).join(', ')}
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold">संभावित उपज (अनुमानित)</td>
                      {calculatedRows.map(({ seed, econ }) => (
                        <td key={seed.id} className="py-2.5 px-4 font-mono tabular-nums">
                          {econ.expectedProductionQtl.toFixed(2)} क्विंटल
                          <span className="block text-[11px] font-sans text-[#526B5C]">
                            ({seed.expectedYieldRangeHi} · कोई गारंटी नहीं)
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-[#EFF5F0] font-bold">
                      <td className="py-2.5 px-4 text-[#063B1A]">संभावित बिक्री आय (अनुमानित)</td>
                      {calculatedRows.map(({ seed, econ }) => (
                        <td key={seed.id} className="py-2.5 px-4 font-mono tabular-nums text-[#063B1A]">
                          {formatInr(econ.estimatedRevenue)}
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-[#FBF6E8] font-bold">
                      <td className="py-3 px-4 text-[#0B2415]">
                        अनुमानित शुद्ध मुनाफा (केवल अनुमान — गारंटी नहीं)
                      </td>
                      {calculatedRows.map(({ seed, econ }) => (
                        <td
                          key={seed.id}
                          className={`py-3 px-4 font-mono tabular-nums text-base ${
                            econ.estimatedProfit >= 0 ? 'text-[#065F46]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {formatInr(econ.estimatedProfit)}
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-[#F4F8F5]">
                      <td className="py-3 px-4 font-bold text-[#063B1A]">
                        आपके खेत व सीजन के हिसाब से उपयुक्तता
                      </td>
                      {calculatedRows.map(({ seed }) => {
                        const rec = recommendations.find((r) => r.seedId === seed.id);
                        return (
                          <td key={seed.id} className="py-3 px-4 text-xs space-y-1">
                            {rec ? (
                              <>
                                <p className={`font-bold ${rec.recommended ? 'text-[#065F46]' : 'text-[#92400E]'}`}>
                                  {rec.recommended
                                    ? `✓ आपके खेत के लिए उपयुक्त (अंक ${rec.fitScore})`
                                    : `⚠ सावधानी से चुनें (अंक ${rec.fitScore})`}
                                </p>
                                {rec.reasonsHi[0] && <p className="text-[#065F46]">• {rec.reasonsHi[0]}</p>}
                                {rec.cautionsHi[0] && <p className="text-[#92400E]">• {rec.cautionsHi[0]}</p>}
                              </>
                            ) : (
                              <span className="text-[#4A6153]">
                                {seed.recommendedStates.includes(stateName)
                                  ? `${stateName} व ${sowingSeason} के लिए उपयुक्त`
                                  : `मुख्यतः ${seed.recommendedStates[0]} हेतु`}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 3 Production Scenarios */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {(
                  [
                    {
                      key: 'low',
                      title: '1. कम उपज स्थिति (Low - 80%)',
                      subtitle: 'मौसम/रोग/पानी की कमी होने पर',
                      cls: 'bg-[#FEF2F2] border-[#FECACA]',
                    },
                    {
                      key: 'normal',
                      title: '2. सामान्य उपज स्थिति (Normal - 100%)',
                      subtitle: 'सामान्य देखरेख व मौसम रहने पर',
                      cls: 'bg-[#EFF5F0] border-[#DCE6DE]',
                    },
                    {
                      key: 'high',
                      title: '3. अच्छी उपज स्थिति (High - 115%)',
                      subtitle: 'समय पर बुवाई व उत्तम प्रबंधन पर',
                      cls: 'bg-[#FBF6E8] border-[#D4AF37]/60',
                    },
                  ] as const
                ).map((sc) => (
                  <div key={sc.key} className={`p-4 rounded-2xl border space-y-2 ${sc.cls}`}>
                    <div>
                      <p className="font-bold text-sm text-[#0B2415]">{sc.title}</p>
                      <p className="text-[11px] text-[#4A6153]">{sc.subtitle}</p>
                    </div>
                    <div className="space-y-1.5">
                      {calculatedRows.map(({ seed, econ }) => {
                        const sd = econ.scenarios[sc.key];
                        return (
                          <div
                            key={seed.id}
                            className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl"
                          >
                            <span className="font-semibold text-[#102116] truncate">
                              {seed.varietyName}
                            </span>
                            <span className="font-mono tabular-nums font-bold text-[#063B1A] shrink-0">
                              {sd.yieldQtl.toFixed(1)} क्विं. · {formatInr(sd.profit)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VISUAL COMPARISON CHARTS */}
          {calculatedRows.length > 0 && (
            <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-5 border border-[#DCE5DD]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-[#0B2415] flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-[#063B1A]" />
                  <span>4. लागत और अनुमानित मुनाफा ग्राफ ({basisLabel})</span>
                </h3>
                <span className="text-xs text-[#526B5C]">
                  सभी आंकड़े अनुमानित हैं (कोई निश्चित मुनाफा गारंटी नहीं)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(
                  [
                    {
                      title: 'कुल खेती लागत (Investment ₹)',
                      getVal: (e: EconomicsResult) => e.totalCultivationCost,
                      max: maxInvestment,
                      fmt: formatInr,
                      color: 'bg-[#D97706]',
                    },
                    {
                      title: 'अनुमानित उत्पादन (Quintals)',
                      getVal: (e: EconomicsResult) => e.expectedProductionQtl,
                      max: maxYield,
                      fmt: (v: number) => `${v.toFixed(2)} क्विं.`,
                      color: 'bg-[#0284C7]',
                    },
                    {
                      title: 'अनुमानित बिक्री आय (Revenue ₹)',
                      getVal: (e: EconomicsResult) => e.estimatedRevenue,
                      max: maxRevenue,
                      fmt: formatInr,
                      color: 'bg-[#0F5C2B]',
                    },
                    {
                      title: 'अनुमानित शुद्ध मुनाफा (Estimated Net Profit ₹)',
                      getVal: (e: EconomicsResult) => e.estimatedProfit,
                      max: maxAbsProfit,
                      fmt: formatInr,
                      color: 'bg-[#063B1A]',
                    },
                  ] as const
                ).map((ch) => (
                  <div key={ch.title} className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DDE7DF] space-y-2.5">
                    <h4 className="text-sm font-bold text-[#0B2415]">{ch.title}</h4>
                    {calculatedRows.map(({ seed, econ }) => {
                      const val = ch.getVal(econ);
                      const pct = Math.min(100, Math.max(4, Math.round((Math.abs(val) / ch.max) * 100)));
                      return (
                        <div key={seed.id} className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="font-semibold text-[#1E3B29]">{seed.varietyName}</span>
                            <span className="font-mono tabular-nums font-bold">{ch.fmt(val)}</span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-[#E6EFE8] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${val < 0 ? 'bg-[#DC2626]' : ch.color}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI BALANCED SEED ANALYSIS */}
          <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-4 border border-[#D4AF37]/40">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#9E781E]">
                  निष्पक्ष AI कृषि जोखिम व लागत विश्लेषण (कोई कंपनी प्रचार नहीं)
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-[#0B2415] flex items-center gap-2 mt-0.5">
                  <Bot className="w-5 h-5 text-[#063B1A]" />
                  <span>5. AI बीज तुलना व जोखिम सलाह</span>
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isAdmin && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FBF6E8] border border-[#D4AF37] text-[#063B1A] text-xs font-bold cursor-pointer"
                  >
                    Admin Panel खोलें
                  </button>
                )}
                <button
                  type="button"
                  disabled={aiLoading || calculatedRows.length < 2}
                  onClick={() => void handleRunAiAnalysis()}
                  className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#063B1A] text-[#F3D37A] font-bold text-sm hover:bg-[#0A4D23] disabled:opacity-50 cursor-pointer"
                >
                  {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>{aiLoading ? 'विश्लेषण जारी है...' : 'AI तुलना विश्लेषण प्राप्त करें'}</span>
                </button>
              </div>
            </div>

            {aiError && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            {aiAnalysis && (
              <div className="p-5 rounded-2xl bg-[#FAFBF9] border border-[#D8E3DA] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#063B1A] flex items-center gap-1.5">
                    <ShieldCheck className="w-5 h-5" />
                    <span>AI निष्कर्ष ({areaValue} {areaUnit}, {district})</span>
                  </span>
                  <SpeakAloudButton
                    language={language}
                    label="निष्कर्ष सुनें"
                    text={`${aiAnalysis.balancedRecommendationSummary}. कम लागत: ${aiAnalysis.lowestInitialCostSeed}. कम जोखिम: ${aiAnalysis.lowerFinancialRiskOption}.`}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-white border border-[#DCE5DD]">
                    <p className="font-bold text-[#063B1A]">कम शुरुआती लागत</p>
                    <p className="text-[#2E4637] mt-1">{aiAnalysis.lowestInitialCostSeed}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-[#DCE5DD]">
                    <p className="font-bold text-[#063B1A]">सत्यापित रोग सहनशीलता</p>
                    <p className="text-[#2E4637] mt-1">{aiAnalysis.betterVerifiedDiseaseResistanceSeed}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0]">
                    <p className="font-bold text-[#065F46]">कम वित्तीय जोखिम विकल्प</p>
                    <p className="text-[#065F46] mt-1">{aiAnalysis.lowerFinancialRiskOption}</p>
                  </div>
                </div>

                <p className="text-sm text-[#14241B] leading-relaxed">
                  {aiAnalysis.balancedRecommendationSummary}
                </p>

                <div className="text-xs text-[#2E4637]">
                  <p className="font-bold text-[#063B1A] mb-1">खरीदने से पहले आवश्यक जाँच:</p>
                  <ul className="space-y-1">
                    {aiAnalysis.keyChecksBeforeBuying.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#063B1A] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="text-[11px] text-[#92400E] italic">{aiAnalysis.disclaimerNotice}</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Detailed 19-Point Modal */}
      {detailSeed && (
        <SeedDetailModal
          seed={detailSeed}
          hi={hi}
          isCompared={comparedIds.includes(detailSeed.id)}
          onToggleCompare={toggleSeedInComparison}
          onClose={() => setDetailSeed(null)}
        />
      )}

      {/* Admin Add/Edit Seed Modal */}
      {user && isAdmin && (adminAddOpen || adminEditingSeed) && (
        <AdminSeedEditorModal
          user={user}
          initialSeed={adminEditingSeed}
          defaultCrop={selectedCrop}
          hi={hi}
          onClose={() => {
            setAdminAddOpen(false);
            setAdminEditingSeed(null);
          }}
          onSaved={() => {
            setAdminAddOpen(false);
            setAdminEditingSeed(null);
            void loadSeedCatalog();
          }}
        />
      )}

      {/* Local Dealer Custom Entry Modal (Non-Admin Farmer Local Testing) */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white rounded-3xl p-6 border border-[#DCE5DD] shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-[#0B2415]">
              स्थानीय डीलर / अन्य बीज जोड़ें ({SEED_CROP_LIST.find((c) => c.value === selectedCrop)?.hi})
            </h3>
            <p className="text-xs text-[#4A6153]">
              यह प्रविष्टि केवल आपकी अपनी तुलना के लिए जुड़ेगी (आधिकारिक डेटाबेस केवल Admin अपडेट कर सकते हैं)।
            </p>
            {cError && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs">
                {cError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#1E3B29] mb-1">कंपनी का नाम *</label>
                <input
                  type="text"
                  value={cCompany}
                  onChange={(e) => setCCompany(e.target.value)}
                  className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B29] mb-1">बीज किस्म नाम *</label>
                <input
                  type="text"
                  value={cVariety}
                  onChange={(e) => setCVariety(e.target.value)}
                  className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B29] mb-1">पैकेट कीमत (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={cPacketPrice}
                  onChange={(e) => setCPacketPrice(e.target.value)}
                  className="w-full px-3 py-2 min-h-[42px] font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B29] mb-1">पैकेट वजन (किग्रा)</label>
                <input
                  type="number"
                  min="0.05"
                  step="0.05"
                  value={cPacketWeight}
                  onChange={(e) => setCPacketWeight(e.target.value)}
                  className="w-full px-3 py-2 min-h-[42px] font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B29] mb-1">बीज मात्रा/एकड़ (किग्रा)</label>
                <input
                  type="number"
                  min="0.05"
                  step="0.05"
                  value={cQtyPerAcre}
                  onChange={(e) => setCQtyPerAcre(e.target.value)}
                  className="w-full px-3 py-2 min-h-[42px] font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B29] mb-1">अनुमानित उपज (क्विं./एकड़)</label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={cExpectedYield}
                  onChange={(e) => setCExpectedYield(e.target.value)}
                  className="w-full px-3 py-2 min-h-[42px] font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#1E3B29] mb-1">अतिरिक्त जानकारी</label>
                <input
                  type="text"
                  value={cNotes}
                  onChange={(e) => setCNotes(e.target.value)}
                  className="w-full px-3 py-2 min-h-[42px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="px-4 py-2.5 text-sm font-semibold text-[#4A6153] cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="button"
                onClick={handleAddCustomLocalSeed}
                className="px-5 py-2.5 bg-[#063B1A] text-[#F3D37A] text-sm font-bold rounded-xl cursor-pointer"
              >
                तुलना में जोड़ें
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
