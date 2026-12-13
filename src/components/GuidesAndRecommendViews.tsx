import { useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Loader2,
  Search,
  Sprout,
  WifiOff,
} from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import {
  BUILTIN_AGRI_GUIDES,
  INDIAN_STATES_DISTRICTS,
  SOIL_TYPES,
} from '../data/agriCatalog';
import { AgriGuide, FarmerProfile, LanguageCode } from '../types';
import { SpeakAloudButton } from './VoiceControls';

const OFFLINE_GUIDES_KEY = 'agri_saved_offline_guides_v1';

export function FertilizerGuideView({
  guides,
  language,
}: {
  guides: AgriGuide[];
  language: LanguageCode;
}) {
  const [filterCat, setFilterCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(OFFLINE_GUIDES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [offlineCache, setOfflineCache] = useState<AgriGuide[]>(() => {
    try {
      const raw = localStorage.getItem(`${OFFLINE_GUIDES_KEY}_data`);
      return raw ? (JSON.parse(raw) as AgriGuide[]) : [];
    } catch {
      return [];
    }
  });

  const combinedGuides = [...guides, ...BUILTIN_AGRI_GUIDES].reduce<AgriGuide[]>((acc, item) => {
    if (!acc.some((x) => x.id === item.id)) acc.push(item);
    return acc;
  }, []);

  const allAvailable = combinedGuides.length > 0 ? combinedGuides : offlineCache;

  useEffect(() => {
    const savedObjs = allAvailable.filter((g) => savedIds.includes(g.id));
    try {
      localStorage.setItem(OFFLINE_GUIDES_KEY, JSON.stringify(savedIds));
      localStorage.setItem(`${OFFLINE_GUIDES_KEY}_data`, JSON.stringify(savedObjs));
      setOfflineCache(savedObjs);
    } catch {
      // Ignore quota errors
    }
  }, [savedIds]);

  const toggleSaveOffline = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const categories = [
    { id: 'all', label: 'All Guides' },
    { id: 'organic', label: 'Organic' },
    { id: 'npk', label: 'NPK' },
    { id: 'chemical', label: 'Urea / DAP / MOP' },
    { id: 'micronutrients', label: 'Micronutrients' },
    { id: 'seeds', label: 'Seed Varieties' },
    { id: 'schedule', label: 'Crop Schedules' },
  ];

  const filtered = allAvailable.filter((g) => {
    if (savedOnly && !savedIds.includes(g.id)) return false;
    if (filterCat !== 'all' && g.category !== filterCat) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        g.title.toLowerCase().includes(q) ||
        g.titleHi.toLowerCase().includes(q) ||
        g.crop.toLowerCase().includes(q) ||
        g.dosageGuide.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#4A6153]">
              NPK · Organic · Micronutrients · Seed Varieties · Offline Ready
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#102116] mt-1">
              Fertilizer & Seed Knowledge Guide
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              savedOnly
                ? 'bg-[#063B1A] text-white border-[#063B1A]'
                : 'bg-[#FAFBF9] text-[#102116] border-[#E1E8E2]'
            }`}
          >
            <WifiOff className="w-4 h-4" />
            <span>Saved for Offline ({savedIds.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[#4A6153] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search crop, Urea, DAP, Zinc, Vermicompost..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#E1E8E2] rounded-xl focus:outline-none focus:border-[#063B1A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F6F3] rounded-xl">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilterCat(cat.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filterCat === cat.id
                    ? 'bg-white text-[#102116] shadow-sm'
                    : 'text-[#4A6153] hover:text-[#102116]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filtered.map((guide) => {
          const isSaved = savedIds.includes(guide.id);
          const heading = language === 'hi' ? guide.titleHi : guide.title;
          return (
            <div
              key={guide.id}
              className="surface-card-interactive rounded-2xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A6153]">
                    <span className="font-semibold text-[#0B4F24]">
                      {guide.isOrganic ? 'Organic / Biological' : 'Balanced Nutrient'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{guide.crop}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{guide.npkRatio}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSaveOffline(guide.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg border border-[#DCE5DD] hover:bg-[#F1F5F2] cursor-pointer"
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="w-4 h-4 text-[#0B4F24]" />
                        <span>Saved Offline</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-4 h-4 text-[#4A6153]" />
                        <span>Save Offline</span>
                      </>
                    )}
                  </button>
                </div>

                <h3 className="text-lg font-bold text-[#14241B]">{heading}</h3>
                {language !== 'hi' && (
                  <p className="text-xs text-[#4A6153]">{guide.titleHi}</p>
                )}

                <div className="space-y-2.5 text-sm text-[#2E4637]">
                  <div>
                    <span className="font-semibold text-[#14241B]">Schedule: </span>
                    <span>{guide.scheduleSummary}</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E5ECE6]">
                    <span className="font-semibold text-[#14241B]">Dosage & Quantities: </span>
                    <span>{guide.dosageGuide}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#14241B]">Application Method: </span>
                    <span>{guide.applicationMethod}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E5ECE6] flex justify-end">
                <SpeakAloudButton
                  language={language}
                  text={`${heading}. ${guide.scheduleSummary}. ${guide.dosageGuide}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface CropRecItem {
  cropName: string;
  recommendedSeeds: string;
  sowingPeriod: string;
  harvestingPeriod: string;
  suitabilityReason: string;
  seedCostInr: number;
  fertilizerCostInr: number;
  labourCostInr: number;
  irrigationCostInr: number;
  estimatedProductionQtl: number;
  estimatedSellingPricePerQtl: number;
  estimatedRevenueInr: number;
  estimatedProfitInr: number;
  fertilizerScheduleSummary: string;
  potentialRisks: string;
}

export function CropRecommendView({
  user,
  profile,
  language,
  canUseAi,
  onOpenSubscription,
}: {
  user: User | null;
  profile: FarmerProfile | null;
  language: LanguageCode;
  canUseAi: boolean;
  onOpenSubscription: () => void;
}) {
  const [stateName, setStateName] = useState(profile?.state || 'Uttar Pradesh');
  const [district, setDistrict] = useState(profile?.district || 'Lucknow');
  const [soilType, setSoilType] = useState(profile?.soilType || SOIL_TYPES[0]);
  const [season, setSeason] = useState('Rabi (Oct – Mar)');
  const [landSizeAcres, setLandSizeAcres] = useState(String(profile?.landSizeAcres || 2));
  const [irrigationAccess, setIrrigationAccess] = useState('Canal + Borewell');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [output, setOutput] = useState<{
    regionSummary: string;
    recommendations: CropRecItem[];
  } | null>(null);

  const handleRecommend = async () => {
    if (!canUseAi) {
      onOpenSubscription();
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/ai/crop-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: stateName,
          district,
          soilType,
          season,
          landSizeAcres: Number(landSizeAcres) || 2,
          irrigationAccess,
          language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to get crop recommendations');
      setOutput(data);

      if (user) {
        const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        try {
          await addDoc(collection(db, 'aiUsageLogs'), {
            id: logId,
            uid: user.uid,
            feature: 'crop_recommendation',
            language,
            status: 'success',
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate recommendations.');
    } finally {
      setLoading(false);
    }
  };

  const districts = INDIAN_STATES_DISTRICTS[stateName] || ['Lucknow'];

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-medium text-[#4A6153]">
            AI Agro-Climatic Planning · Seed, Cost & Revenue Estimates
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#102116] mt-1">
            Smart Crop Recommendation
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">State</label>
            <select
              value={stateName}
              onChange={(e) => {
                setStateName(e.target.value);
                setDistrict(INDIAN_STATES_DISTRICTS[e.target.value]?.[0] || '');
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl"
            >
              {Object.keys(INDIAN_STATES_DISTRICTS).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">District</label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl"
            >
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">Soil Type</label>
            <select
              value={soilType}
              onChange={(e) => setSoilType(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl"
            >
              {SOIL_TYPES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">Season</label>
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl"
            >
              <option value="Rabi (Oct – Mar)">Rabi (Winter · Oct – Mar)</option>
              <option value="Kharif (Jun – Oct)">Kharif (Monsoon · Jun – Oct)</option>
              <option value="Zaid (Mar – Jun)">Zaid (Summer · Mar – Jun)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">
              Land Size (Acres)
            </label>
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={landSizeAcres}
              onChange={(e) => setLandSizeAcres(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">Irrigation</label>
            <select
              value={irrigationAccess}
              onChange={(e) => setIrrigationAccess(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl"
            >
              <option value="Canal + Borewell">Canal + Borewell</option>
              <option value="Drip / Sprinkler">Drip / Sprinkler Irrigation</option>
              <option value="Rainfed (Monsoon Dependent)">Rainfed Only</option>
            </select>
          </div>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleRecommend}
          className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] bg-[#063B1A] text-white text-sm font-semibold rounded-xl hover:bg-[#0A4D23] transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sprout className="w-4 h-4" />}
          <span>Generate Smart Crop Plan</span>
        </button>
      </div>

      {output && (
        <div className="space-y-5">
          <div className="p-5 rounded-3xl bg-[#F2F6F3] border border-[#E1E8E2] text-sm text-[#2E4637]">
            <p className="font-bold text-[#102116] mb-1">
              Regional Assessment ({district}, {stateName})
            </p>
            <p>{output.regionSummary}</p>
            <p className="text-xs text-[#4A6153] mt-2">
              Note: Financial figures are planning estimates based on regional averages, not guaranteed profits.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {output.recommendations.map((rec, idx) => {
              const totalCost =
                Number(rec.seedCostInr || 0) +
                Number(rec.fertilizerCostInr || 0) +
                Number(rec.labourCostInr || 0) +
                Number(rec.irrigationCostInr || 0);
              return (
                <div
                  key={idx}
                  className="surface-card-interactive rounded-2xl p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="text-xs text-[#4A6153] flex items-center gap-2">
                      <span>Option {idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>Sow: {rec.sowingPeriod}</span>
                    </div>
                    <h3 className="text-xl font-bold text-[#14241B]">{rec.cropName}</h3>
                    <p className="text-xs font-semibold text-[#0B4F24]">
                      Seeds: {rec.recommendedSeeds}
                    </p>
                    <p className="text-sm text-[#2E4637]">{rec.suitabilityReason}</p>

                    <div className="p-4 rounded-xl bg-[#F8FAF8] border border-[#E5ECE6] space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#4A6153]">Seed + Fertilizer</span>
                        <span className="font-mono tabular-nums font-semibold">
                          ₹{(rec.seedCostInr + rec.fertilizerCostInr).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#4A6153]">Labour + Irrigation</span>
                        <span className="font-mono tabular-nums font-semibold">
                          ₹{(rec.labourCostInr + rec.irrigationCostInr).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-[#DCE5DD]">
                        <span className="font-semibold text-[#14241B]">Est. Total Cost</span>
                        <span className="font-mono tabular-nums font-bold">
                          ₹{totalCost.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#4A6153]">Est. Output</span>
                        <span className="font-mono tabular-nums">
                          {rec.estimatedProductionQtl} qtl @ ₹{rec.estimatedSellingPricePerQtl}/qtl
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-semibold text-[#14241B]">Est. Revenue</span>
                        <span className="font-mono tabular-nums font-bold">
                          ₹{Number(rec.estimatedRevenueInr || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#0B4F24]">
                        <span className="font-bold">Est. Net Profit</span>
                        <span className="font-mono tabular-nums font-bold">
                          ₹{Number(rec.estimatedProfitInr || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[#4A6153]">
                      <strong className="text-[#14241B]">Harvest:</strong> {rec.harvestingPeriod}
                    </p>
                    <p className="text-xs text-[#4A6153]">
                      <strong className="text-[#14241B]">Key Risks:</strong> {rec.potentialRisks}
                    </p>
                  </div>

                  <SpeakAloudButton
                    language={language}
                    text={`${rec.cropName}. Recommended seeds: ${rec.recommendedSeeds}. Sowing: ${rec.sowingPeriod}. Estimated net profit: ${rec.estimatedProfitInr} rupees.`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
