import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BookmarkPlus,
  Building2,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileText,
  Landmark,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  UserCheck,
  UserX,
} from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BIHAR_DISTRICT_META,
  GOVT_SCHEMES,
  INDIAN_STATES_DISTRICTS,
  OFFICIAL_SCHEME_PORTALS,
  SCHEME_CROPS_FILTER,
} from '../data/agriCatalog';
import {
  AppNotification,
  FarmerProfile,
  GovtSchemeRecord,
  LanguageCode,
  ProfitCalculation,
} from '../types';
import { SpeakAloudButton, VoiceDictateButton } from './VoiceControls';

export function ProfitCalculatorView({
  user,
  savedCalculations,
  onSaved,
  onOpenAuth,
}: {
  user: User | null;
  savedCalculations: ProfitCalculation[];
  onSaved: () => void;
  onOpenAuth: () => void;
}) {
  const [cropName, setCropName] = useState('Wheat (गेहूँ)');
  const [landSizeAcres, setLandSizeAcres] = useState(2);
  const [seedCost, setSeedCost] = useState(3600);
  const [fertilizerCost, setFertilizerCost] = useState(6400);
  const [labourCost, setLabourCost] = useState(9000);
  const [irrigationCost, setIrrigationCost] = useState(3200);
  const [otherCost, setOtherCost] = useState(2000);
  const [estimatedProductionQtl, setEstimatedProductionQtl] = useState(38);
  const [expectedPricePerQtl, setExpectedPricePerQtl] = useState(2450);

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const totalInvestment =
    Number(seedCost || 0) +
    Number(fertilizerCost || 0) +
    Number(labourCost || 0) +
    Number(irrigationCost || 0) +
    Number(otherCost || 0);
  const totalRevenue = Number(estimatedProductionQtl || 0) * Number(expectedPricePerQtl || 0);
  const estimatedProfit = totalRevenue - totalInvestment;
  const breakEvenPrice =
    Number(estimatedProductionQtl) > 0
      ? Math.round(totalInvestment / Number(estimatedProductionQtl))
      : 0;

  const handleSave = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    setSaving(true);
    setSaveSuccess(false);
    const calcId = `calc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await addDoc(collection(db, 'profitCalculations'), {
        id: calcId,
        uid: user.uid,
        cropName: cropName.trim() || 'Crop',
        landSizeAcres: Number(landSizeAcres) || 1,
        totalInvestment,
        estimatedProductionQtl: Number(estimatedProductionQtl) || 0,
        expectedPricePerQtl: Number(expectedPricePerQtl) || 0,
        totalRevenue,
        estimatedProfit,
        breakEvenPrice,
        createdAt: serverTimestamp(),
      });
      setSaveSuccess(true);
      onSaved();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'profitCalculations');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#EEF2EE]">
          <div>
            <p className="text-xs font-medium text-[#4A6153]">
              Interactive Farm Budget · Estimates Only (Not Guaranteed Profit)
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#102116] mt-1">
              Farming Profit Calculator
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#063B1A] text-white text-sm font-semibold rounded-xl hover:bg-[#0A4D23] transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookmarkPlus className="w-4 h-4" />}
            <span>{user ? 'Save Calculation' : 'Sign In to Save'}</span>
          </button>
        </div>

        {saveSuccess && (
          <div className="mt-4 p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Profit estimate saved to your farmer account.</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2E4637] mb-1">Crop Name</label>
              <input
                type="text"
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                Land Size (Acres)
              </label>
              <input
                type="number"
                min="0.1"
                step="0.5"
                value={landSizeAcres}
                onChange={(e) => setLandSizeAcres(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                Seed Cost (₹)
              </label>
              <input
                type="number"
                min="0"
                value={seedCost}
                onChange={(e) => setSeedCost(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                Fertilizer & Spray Cost (₹)
              </label>
              <input
                type="number"
                min="0"
                value={fertilizerCost}
                onChange={(e) => setFertilizerCost(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                Labour & Machinery (₹)
              </label>
              <input
                type="number"
                min="0"
                value={labourCost}
                onChange={(e) => setLabourCost(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                Irrigation Expenses (₹)
              </label>
              <input
                type="number"
                min="0"
                value={irrigationCost}
                onChange={(e) => setIrrigationCost(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                Other Expenses (₹)
              </label>
              <input
                type="number"
                min="0"
                value={otherCost}
                onChange={(e) => setOtherCost(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                Estimated Total Output (Quintals)
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={estimatedProductionQtl}
                onChange={(e) => setEstimatedProductionQtl(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                Expected Selling Price per Quintal (₹ / qtl)
              </label>
              <input
                type="number"
                min="0"
                value={expectedPricePerQtl}
                onChange={(e) => setExpectedPricePerQtl(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
              />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between p-6 rounded-2xl bg-[#F8FAF8] border border-[#DCE5DD] space-y-4">
            <div className="space-y-3">
              <h3 className="text-base font-bold text-[#14241B]">
                Financial Forecast ({landSizeAcres} acres · {cropName})
              </h3>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between py-2 border-b border-[#E5ECE6]">
                  <span className="text-[#4A6153]">Total Investment</span>
                  <span className="font-mono tabular-nums font-bold text-[#14241B]">
                    ₹{totalInvestment.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#E5ECE6]">
                  <span className="text-[#4A6153]">Estimated Production</span>
                  <span className="font-mono tabular-nums font-semibold text-[#14241B]">
                    {estimatedProductionQtl} quintals
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#E5ECE6]">
                  <span className="text-[#4A6153]">Estimated Total Revenue</span>
                  <span className="font-mono tabular-nums font-bold text-[#14241B]">
                    ₹{totalRevenue.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#E5ECE6]">
                  <span className="text-[#4A6153]">Break-Even Selling Price</span>
                  <span className="font-mono tabular-nums font-bold text-[#B45309]">
                    ₹{breakEvenPrice.toLocaleString('en-IN')} / qtl
                  </span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="font-bold text-[#14241B]">
                    {estimatedProfit >= 0 ? 'Estimated Net Profit' : 'Estimated Net Loss'}
                  </span>
                  <span
                    className={`text-2xl font-bold font-mono tabular-nums ${
                      estimatedProfit >= 0 ? 'text-[#0B4F24]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {estimatedProfit >= 0 ? '+' : '-'}₹
                    {Math.abs(estimatedProfit).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 text-xs text-[#4A6153] pt-3 border-t border-[#DCE5DD]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
              <span>
                Disclaimer: All projections are planning estimates based on your inputs and are not
                guaranteed yields or profits. Actual returns depend on weather and mandi rates.
              </span>
            </div>
          </div>
        </div>
      </div>

      {user && savedCalculations.length > 0 && (
        <div className="surface-card rounded-3xl p-6 sm:p-7">
          <h3 className="text-base font-bold text-[#102116] mb-3">Saved Profit Forecasts</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DCE5DD] text-xs text-[#4A6153]">
                <tr>
                  <th className="py-2.5 pr-4">Crop</th>
                  <th className="py-2.5 px-4 text-right">Acres</th>
                  <th className="py-2.5 px-4 text-right">Investment</th>
                  <th className="py-2.5 px-4 text-right">Revenue</th>
                  <th className="py-2.5 px-4 text-right">Break-Even</th>
                  <th className="py-2.5 pl-4 text-right">Est. Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5ECE6]">
                {savedCalculations.slice(0, 8).map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-4 font-semibold">{c.cropName}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{c.landSizeAcres}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      ₹{c.totalInvestment.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      ₹{c.totalRevenue.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      ₹{c.breakEvenPrice}/qtl
                    </td>
                    <td
                      className={`py-2.5 pl-4 text-right font-bold font-mono tabular-nums ${
                        c.estimatedProfit >= 0 ? 'text-[#0B4F24]' : 'text-[#B91C1C]'
                      }`}
                    >
                      ₹{c.estimatedProfit.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

interface OfficialPibUpdate {
  title: string;
  url: string;
  publishedAt: string;
  source: string;
}

type SchemeTabId = 'all' | 'central' | 'bihar' | 'new' | 'upcoming' | 'active' | 'closed';

const CATEGORY_LABELS_HI: Record<string, string> = {
  'Income Support': 'आय सहायता',
  'Crop Insurance': 'फसल बीमा',
  'Credit & Loan': 'कृषि ऋण / KCC',
  'Subsidy & Soil': 'सिंचाई व मिट्टी अनुदान',
  Mechanization: 'कृषि यंत्र सब्सिडी',
  'Seeds & Inputs': 'बीज व खाद अनुदान',
};

export function GovtSchemesView({
  language,
  profile,
  schemes = [],
  notifications = [],
  isAdmin = false,
  onOpenAdmin,
}: {
  language: LanguageCode;
  profile?: FarmerProfile | null;
  schemes?: GovtSchemeRecord[];
  notifications?: AppNotification[];
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
}) {
  const [viewLang, setViewLang] = useState<'hi' | 'en'>(language === 'en' ? 'hi' : 'hi');
  const [activeTab, setActiveTab] = useState<SchemeTabId>('all');
  const [stateFilter, setStateFilter] = useState<string>(profile?.state || 'Bihar');
  const [districtFilter, setDistrictFilter] = useState<string>(profile?.district || 'All Districts');
  const [cropFilter, setCropFilter] = useState<string>('All Crops');
  const [searchText, setSearchText] = useState('');

  const [pibLoading, setPibLoading] = useState(false);
  const [pibUpdates, setPibUpdates] = useState<OfficialPibUpdate[]>([]);
  const [pibLiveAvailable, setPibLiveAvailable] = useState<boolean | null>(null);
  const [pibNote, setPibNote] = useState<string>('');
  const [pibFetchedAt, setPibFetchedAt] = useState<string>('');

  const isHi = viewLang === 'hi';

  // Merge Firestore Admin-published schemes over built-in verified catalog cleanly by ID
  const allSchemes = useMemo(() => {
    const map = new Map<string, GovtSchemeRecord>();
    for (const base of GOVT_SCHEMES) {
      map.set(base.id, base);
    }
    for (const remote of schemes) {
      if (remote && remote.id) {
        map.set(remote.id, remote);
      }
    }
    return Array.from(map.values());
  }, [schemes]);

  const fetchOfficialUpdates = async (lang: 'hi' | 'en') => {
    setPibLoading(true);
    try {
      const resp = await fetch(`/api/schemes/official-updates?lang=${lang}`);
      const data = await resp.json();
      setPibLiveAvailable(Boolean(data.liveFeedAvailable));
      setPibUpdates(Array.isArray(data.updates) ? data.updates : []);
      setPibNote(String(data.note || ''));
      setPibFetchedAt(String(data.fetchedAt || ''));
    } catch {
      setPibLiveAvailable(false);
      setPibUpdates([]);
      setPibNote(
        isHi
          ? 'आधिकारिक PIB लाइव फीड अभी उपलब्ध नहीं है। नीचे दिए गए सरकारी पोर्टल से सीधी जाँच करें।'
          : 'Official PIB live feed is currently unreachable. Please check the official government portals below.'
      );
    } finally {
      setPibLoading(false);
    }
  };

  useEffect(() => {
    void fetchOfficialUpdates(viewLang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewLang]);

  const availableStates = useMemo(
    () => ['Bihar', ...Object.keys(INDIAN_STATES_DISTRICTS).filter((s) => s !== 'Bihar')],
    []
  );

  const availableDistricts = useMemo(() => {
    return INDIAN_STATES_DISTRICTS[stateFilter] || [];
  }, [stateFilter]);

  // Deadline alerts (within 15 days) + newly marked schemes + admin scheme notifications
  const schemeAlerts = useMemo(() => {
    const alerts: Array<{ id: string; title: string; detail: string; tag: string }> = [];
    const nowMs = Date.now();
    const fifteenDaysMs = 15 * 24 * 60 * 60 * 1000;

    for (const s of allSchemes) {
      if (s.schemeStatus === 'new') {
        alerts.push({
          id: `new_${s.id}`,
          tag: 'NEW',
          title: isHi ? s.nameHi : s.name,
          detail: isHi
            ? `नई योजना शुरू / घोषित — अंतिम तिथि: ${s.applicationDeadlineHi}`
            : `Newly launched / announced — Deadline: ${s.applicationDeadline}`,
        });
      }
      if (s.deadlineIso) {
        const dlMs = Date.parse(s.deadlineIso);
        if (Number.isFinite(dlMs) && dlMs >= nowMs && dlMs - nowMs <= fifteenDaysMs) {
          alerts.push({
            id: `dl_${s.id}`,
            tag: isHi ? 'अंतिम तिथि नज़दीक' : 'DEADLINE SOON',
            title: isHi ? s.nameHi : s.name,
            detail: isHi
              ? `आवेदन की अंतिम तिथि: ${s.applicationDeadlineHi}`
              : `Application deadline: ${s.applicationDeadline}`,
          });
        }
      }
    }

    for (const n of notifications) {
      if (n.category === 'scheme') {
        alerts.push({
          id: `notif_${n.id}`,
          tag: isHi ? 'सरकारी सूचना' : 'ALERT',
          title: n.title,
          detail: n.message,
        });
      }
    }

    return alerts;
  }, [allSchemes, notifications, isHi]);

  const counts = useMemo(() => {
    return {
      all: allSchemes.length,
      central: allSchemes.filter((s) => s.governmentLevel === 'Central').length,
      bihar: allSchemes.filter(
        (s) => s.governmentLevel === 'State' && s.stateName.toLowerCase() === 'bihar'
      ).length,
      new: allSchemes.filter((s) => s.schemeStatus === 'new').length,
      upcoming: allSchemes.filter((s) => s.schemeStatus === 'upcoming').length,
      active: allSchemes.filter((s) => s.schemeStatus === 'active' || s.schemeStatus === 'new').length,
      closed: allSchemes.filter((s) => s.schemeStatus === 'closed').length,
    };
  }, [allSchemes]);

  const filteredSchemes = useMemo(() => {
    const q = searchText.trim().toLowerCase();

    return allSchemes.filter((s) => {
      if (activeTab === 'central' && s.governmentLevel !== 'Central') return false;
      if (
        activeTab === 'bihar' &&
        !(s.governmentLevel === 'State' && s.stateName.toLowerCase() === 'bihar')
      ) {
        return false;
      }
      if (activeTab === 'new' && s.schemeStatus !== 'new') return false;
      if (activeTab === 'upcoming' && s.schemeStatus !== 'upcoming') return false;
      if (activeTab === 'active' && s.schemeStatus !== 'active' && s.schemeStatus !== 'new') {
        return false;
      }
      if (activeTab === 'closed' && s.schemeStatus !== 'closed') return false;

      // State filter: Central schemes apply across India unless Bihar tab explicitly chosen
      if (
        activeTab !== 'bihar' &&
        s.governmentLevel === 'State' &&
        stateFilter !== 'All India' &&
        s.stateName.toLowerCase() !== stateFilter.toLowerCase()
      ) {
        return false;
      }

      // District filter
      if (
        districtFilter !== 'All Districts' &&
        !s.districts.includes('All Districts') &&
        !s.districts.some((d) => d.toLowerCase() === districtFilter.toLowerCase())
      ) {
        return false;
      }

      // Crop filter
      if (
        cropFilter !== 'All Crops' &&
        !s.crops.includes('All Crops') &&
        !s.crops.some((c) => c.toLowerCase() === cropFilter.toLowerCase())
      ) {
        return false;
      }

      if (q) {
        const hay = [
          s.name,
          s.nameHi,
          s.ministry,
          s.ministryHi,
          s.benefitSummary,
          s.benefitSummaryHi,
          s.stateName,
          ...s.crops,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [allSchemes, activeTab, stateFilter, districtFilter, cropFilter, searchText]);

  const tabItems: Array<{ id: SchemeTabId; labelHi: string; labelEn: string; count: number }> = [
    { id: 'all', labelHi: 'सभी योजनाएँ', labelEn: 'All Schemes', count: counts.all },
    { id: 'central', labelHi: 'केंद्र सरकार', labelEn: 'Central Govt', count: counts.central },
    { id: 'bihar', labelHi: 'बिहार सरकार', labelEn: 'Bihar Govt', count: counts.bihar },
    { id: 'new', labelHi: 'नई योजनाएँ (NEW)', labelEn: 'New Schemes', count: counts.new },
    { id: 'upcoming', labelHi: 'आगामी योजनाएँ', labelEn: 'Upcoming', count: counts.upcoming },
    { id: 'active', labelHi: 'आवेदन चालू', labelEn: 'Active', count: counts.active },
    { id: 'closed', labelHi: 'बंद (CLOSED)', labelEn: 'Closed', count: counts.closed },
  ];

  return (
    <div className="space-y-6">
      {/* Emerald Green & Gold Hero Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#063B1A] via-[#084620] to-[#042A12] text-[#FAF8F2] p-6 sm:p-8 border border-[#D4AF37]/45 shadow-md space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-[#F3D37A] flex items-center gap-2">
              <Landmark className="w-4 h-4 shrink-0" />
              <span>
                {isHi
                  ? 'केवल सत्यापित आधिकारिक सरकारी योजनाएँ · .gov.in पोर्टल'
                  : 'Verified Official Govt Portals · Central & State Schemes'}
              </span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {isHi
                ? 'किसानों के लिए सरकारी योजनाएँ (Government Schemes)'
                : 'Government Schemes for Farmers'}
            </h2>
            <p className="text-sm text-[#DCEADF] leading-relaxed">
              {isHi
                ? 'केंद्र सरकार एवं बिहार राज्य सरकार की कृषि योजनाओं का लाभ, पात्रता, जरूरी दस्तावेज़, आवेदन तिथि और आधिकारिक लिंक एक जगह।'
                : 'Verified benefits, eligibility, exclusion rules, required documents, application dates, and official apply/status links.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl bg-[#042410] p-1 border border-[#D4AF37]/40">
              <button
                type="button"
                onClick={() => setViewLang('hi')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  viewLang === 'hi'
                    ? 'bg-[#D4AF37] text-[#042410]'
                    : 'text-[#DCEADF] hover:text-white'
                }`}
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => setViewLang('en')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  viewLang === 'en'
                    ? 'bg-[#D4AF37] text-[#042410]'
                    : 'text-[#DCEADF] hover:text-white'
                }`}
              >
                English
              </button>
            </div>
            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-3.5 py-2 text-xs font-bold rounded-xl bg-[#FBF6E8] text-[#063B1A] hover:bg-[#F3D37A] transition-colors cursor-pointer"
              >
                {isHi ? '+ योजना जोड़ें' : '+ Manage'}
              </button>
            )}
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#D4AF37]/25">
          <div className="rounded-2xl bg-[#042A12]/80 border border-[#D4AF37]/25 px-4 py-3">
            <p className="text-[11px] text-[#CBE0D0]">
              {isHi ? 'केंद्र सरकार योजनाएँ' : 'Central Govt'}
            </p>
            <p className="text-xl font-bold font-mono text-[#F3D37A] mt-0.5">{counts.central}</p>
          </div>
          <div className="rounded-2xl bg-[#042A12]/80 border border-[#D4AF37]/25 px-4 py-3">
            <p className="text-[11px] text-[#CBE0D0]">
              {isHi ? 'बिहार सरकार योजनाएँ' : 'Bihar State'}
            </p>
            <p className="text-xl font-bold font-mono text-[#F3D37A] mt-0.5">{counts.bihar}</p>
          </div>
          <div className="rounded-2xl bg-[#042A12]/80 border border-[#D4AF37]/25 px-4 py-3">
            <p className="text-[11px] text-[#CBE0D0]">
              {isHi ? 'आवेदन चालू (Active)' : 'Active Schemes'}
            </p>
            <p className="text-xl font-bold font-mono text-white mt-0.5">{counts.active}</p>
          </div>
          <div className="rounded-2xl bg-[#042A12]/80 border border-[#D4AF37]/25 px-4 py-3">
            <p className="text-[11px] text-[#CBE0D0]">
              {isHi ? 'नई / आगामी घोषित' : 'New & Upcoming'}
            </p>
            <p className="text-xl font-bold font-mono text-white mt-0.5">
              {counts.new + counts.upcoming}
            </p>
          </div>
        </div>
      </div>

      {/* Notifications Banner (New Schemes, Upcoming Deadlines & Admin Broadcasts) */}
      {schemeAlerts.length > 0 && (
        <div className="rounded-2xl bg-[#FBF6E8] border border-[#D4AF37] p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#063B1A] font-bold text-sm">
            <Bell className="w-4 h-4 text-[#B45309]" />
            <span>
              {isHi
                ? 'योजना सूचना एवं अंतिम तिथि अलर्ट (Scheme Notifications)'
                : 'Scheme Notifications & Deadline Alerts'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {schemeAlerts.map((a) => (
              <div
                key={a.id}
                className="rounded-xl bg-white border border-[#E7D8AD] p-3 text-xs space-y-1"
              >
                <span className="inline-block px-2 py-0.5 rounded-md bg-[#063B1A] text-[#F3D37A] text-[10px] font-bold">
                  {a.tag}
                </span>
                <p className="font-bold text-[#102116]">{a.title}</p>
                <p className="text-[#4A6153]">{a.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search, Region & Category Tabs Bar */}
      <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#F2F6F3] rounded-2xl border border-[#E1E8E2]">
          {tabItems.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#063B1A] text-[#F3D37A] shadow-sm'
                  : 'text-[#3C5746] hover:bg-white hover:text-[#102116]'
              }`}
            >
              <span>{isHi ? tab.labelHi : tab.labelEn}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                  activeTab === tab.id
                    ? 'bg-[#D4AF37] text-[#042410]'
                    : 'bg-[#E1E8E2] text-[#2E4637]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Filters Row: Search + State + District + Crop */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#4A6153] mb-1">
              {isHi ? 'योजना खोजें (Search)' : 'Search Scheme'}
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#4A6153] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={isHi ? 'जैसे: पीएम-किसान, डीजल, बीज...' : 'e.g. PM-KISAN, Diesel, Seed...'}
                className="w-full pl-9 pr-3 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl focus:outline-none focus:border-[#063B1A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A6153] mb-1">
              {isHi ? 'राज्य चुनें (State)' : 'Select State'}
            </label>
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setDistrictFilter('All Districts');
              }}
              className="w-full px-3 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-medium"
            >
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st === 'Bihar' && isHi ? 'बिहार (Bihar)' : st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A6153] mb-1">
              {isHi ? 'जिला चुनें (District)' : 'Select District'}
            </label>
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="w-full px-3 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-medium"
            >
              <option value="All Districts">
                {isHi ? 'सभी जिले (All Districts)' : 'All Districts'}
              </option>
              {availableDistricts.map((dist) => {
                const hiName = stateFilter === 'Bihar' ? BIHAR_DISTRICT_META[dist]?.hi : undefined;
                return (
                  <option key={dist} value={dist}>
                    {hiName && isHi ? `${hiName} (${dist})` : dist}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A6153] mb-1">
              {isHi ? 'फसल चुनें (Crop Filter)' : 'Crop Filter'}
            </label>
            <select
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              className="w-full px-3 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-medium"
            >
              {SCHEME_CROPS_FILTER.map((c) => (
                <option key={c.key} value={c.key}>
                  {isHi ? c.labelHi : c.labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        {stateFilter !== 'Bihar' && activeTab !== 'central' && (
          <p className="text-xs text-[#4A6153] bg-[#F8FAF8] border border-[#DCE5DD] px-3.5 py-2 rounded-xl">
            {isHi
              ? `नोट: अभी केंद्र सरकार की सभी योजनाएँ एवं बिहार राज्य की योजनाएँ सत्यापित हैं। भविष्य में ${stateFilter} की राज्य योजनाएँ एडमिन पैनल से जोड़ी जा सकती हैं।`
              : `Note: All Central Government schemes and Bihar State schemes are currently verified. State-specific schemes for ${stateFilter} can be published via Admin Panel.`}
          </p>
        )}
      </div>

      {/* Scheme Cards or Honest Empty State */}
      {filteredSchemes.length === 0 ? (
        <div className="surface-card rounded-3xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F2F6F3] border border-[#DCE5DD] mx-auto flex items-center justify-center text-[#063B1A]">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="max-w-xl mx-auto space-y-2">
            <h3 className="text-lg font-bold text-[#102116]">
              {activeTab === 'upcoming'
                ? isHi
                  ? 'अभी कोई सत्यापित आगामी (अघोषित शुरू न हुई) योजना उपलब्ध नहीं है'
                  : 'No verified unlaunched upcoming schemes recorded right now'
                : activeTab === 'new'
                  ? isHi
                    ? 'अभी कोई नई जोड़ी गई योजना (NEW) इस फ़िल्टर में उपलब्ध नहीं है'
                    : 'No newly launched (NEW) schemes match the selected filter'
                  : activeTab === 'closed'
                    ? isHi
                      ? 'अभी कोई बंद योजना (CLOSED) इस फ़िल्टर में नहीं है'
                      : 'No closed schemes match this filter'
                    : isHi
                      ? 'चुने गए फ़िल्टर के अनुसार कोई योजना नहीं मिली'
                      : 'No schemes match your selected filters'}
            </h3>
            <p className="text-sm text-[#4A6153] leading-relaxed">
              {isHi
                ? 'हम नकली या अनुमानित सरकारी योजनाएँ व तारीखें नहीं दिखाते हैं और पुरानी योजनाओं को नया बताकर प्रस्तुत नहीं करते। नवीनतम सरकारी घोषणाओं के लिए नीचे PIB / कृषि विभाग की लाइव सूचनाएं जांचें।'
                : 'We never fabricate unverified schemes, benefit amounts, or deadlines, and we never mislabel old schemes as NEW. Check live official PIB / Ministry announcements below.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('all');
                setSearchText('');
                setCropFilter('All Crops');
                setDistrictFilter('All Districts');
              }}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-[#063B1A] text-white cursor-pointer"
            >
              {isHi ? 'सभी सत्यापित योजनाएँ देखें' : 'View All Verified Schemes'}
            </button>
            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-[#FBF6E8] border border-[#D4AF37] text-[#063B1A] cursor-pointer"
              >
                {isHi ? 'एडमिन पैनल से सत्यापित योजना जोड़ें' : 'Add Verified Scheme in Admin Panel'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredSchemes.map((scheme) => {
            const titleText = isHi ? scheme.nameHi : scheme.name;
            const subtitleText = isHi ? scheme.name : scheme.nameHi;
            const ministryText = isHi ? scheme.ministryHi : scheme.ministry;
            const benefitText = isHi ? scheme.benefitSummaryHi : scheme.benefitSummary;
            const startText = isHi ? scheme.applicationStartHi : scheme.applicationStart;
            const deadlineText = isHi ? scheme.applicationDeadlineHi : scheme.applicationDeadline;
            const eligibleList = isHi ? scheme.eligibilityHi : scheme.eligibility;
            const notEligibleList = isHi ? scheme.notEligibleHi : scheme.notEligible;
            const docsList = isHi ? scheme.requiredDocumentsHi : scheme.requiredDocuments;
            const stepsList = isHi ? scheme.howToApplyHi : scheme.howToApply;
            const isClosed = scheme.schemeStatus === 'closed';

            return (
              <article
                key={scheme.id}
                className="surface-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-4 border border-[#D8E3DA]"
              >
                <div className="space-y-4">
                  {/* Top Badges Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          scheme.governmentLevel === 'Central'
                            ? 'bg-[#063B1A] text-[#F3D37A]'
                            : 'bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]'
                        }`}
                      >
                        <Building2 className="w-3 h-3" />
                        <span>
                          {scheme.governmentLevel === 'Central'
                            ? isHi
                              ? 'केंद्र सरकार'
                              : 'Central Govt'
                            : isHi
                              ? `${scheme.stateName === 'Bihar' ? 'बिहार सरकार' : scheme.stateName}`
                              : `${scheme.stateName} Govt`}
                        </span>
                      </span>

                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#F2F6F3] text-[#2E4637]">
                        {isHi ? CATEGORY_LABELS_HI[scheme.category] || scheme.category : scheme.category}
                      </span>
                    </div>

                    {/* Scheme Status Badge */}
                    {scheme.schemeStatus === 'new' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-[#D4AF37] text-[#042410]">
                        <Sparkles className="w-3 h-3" />
                        <span>NEW · {isHi ? 'नई योजना' : 'NEW'}</span>
                      </span>
                    )}
                    {scheme.schemeStatus === 'closed' && (
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]">
                        CLOSED · {isHi ? 'आवेदन बंद' : 'CLOSED'}
                      </span>
                    )}
                    {scheme.schemeStatus === 'upcoming' && (
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
                        {isHi ? 'आगामी (UPCOMING)' : 'UPCOMING'}
                      </span>
                    )}
                    {scheme.schemeStatus === 'active' && (
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                        {isHi ? 'आवेदन चालू (ACTIVE)' : 'ACTIVE'}
                      </span>
                    )}
                  </div>

                  {/* Title & Ministry */}
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-[#102116] leading-snug">
                      {titleText}
                    </h3>
                    <p className="text-xs text-[#4A6153] mt-0.5">
                      {subtitleText} · {ministryText}
                    </p>
                  </div>

                  {/* Benefits Highlight */}
                  <div className="rounded-2xl bg-[#F4F9F5] border border-[#C6DEC9] p-4 space-y-1">
                    <p className="text-xs font-bold text-[#063B1A]">
                      {isHi ? 'योजना से मिलने वाला लाभ (Benefits):' : 'Key Benefits:'}
                    </p>
                    <p className="text-sm font-medium text-[#102116] leading-relaxed">{benefitText}</p>
                  </div>

                  {/* Application Start & Deadline */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-[#FAFBF9] border border-[#E1E8E2] p-3">
                      <p className="font-bold text-[#2E4637] flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-[#063B1A]" />
                        <span>{isHi ? 'आवेदन प्रारंभ (Start):' : 'Application Start:'}</span>
                      </p>
                      <p className="text-[#102116] mt-1">{startText}</p>
                    </div>
                    <div className="rounded-xl bg-[#FAFBF9] border border-[#E1E8E2] p-3">
                      <p className="font-bold text-[#2E4637] flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-[#B45309]" />
                        <span>{isHi ? 'अंतिम तिथि (Deadline):' : 'Last Date / Deadline:'}</span>
                      </p>
                      <p className="text-[#102116] mt-1">{deadlineText}</p>
                    </div>
                  </div>

                  {/* Eligibility & Not-Eligible Split */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0] p-3.5 space-y-1.5">
                      <p className="font-bold text-[#065F46] flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>{isHi ? 'कौन आवेदन कर सकता है:' : 'Who Can Apply:'}</span>
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-[#14241B]">
                        {eligibleList.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl bg-[#FEF2F2]/60 border border-[#FECACA] p-3.5 space-y-1.5">
                      <p className="font-bold text-[#991B1B] flex items-center gap-1.5">
                        <UserX className="w-3.5 h-3.5" />
                        <span>{isHi ? 'कौन आवेदन नहीं कर सकता:' : 'Not Eligible:'}</span>
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-[#2E1A1A]">
                        {notEligibleList.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Required Documents */}
                  <div className="rounded-xl bg-[#FBF6E8]/70 border border-[#E5D3A1] p-3.5 space-y-1.5 text-xs">
                    <p className="font-bold text-[#063B1A] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#B45309]" />
                      <span>{isHi ? 'आवश्यक दस्तावेज़ (Documents):' : 'Required Documents:'}</span>
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[#14241B] pl-1">
                      {docsList.map((docItem, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-[#063B1A] font-bold">•</span>
                          <span>{docItem}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Collapsible Step-by-step How To Apply */}
                  <details className="rounded-xl bg-[#F8FAF8] border border-[#DCE5DD] px-3.5 py-2.5 text-xs">
                    <summary className="font-bold text-[#063B1A] cursor-pointer select-none">
                      {isHi ? 'आवेदन कैसे करें (Step-by-Step प्रक्रिया देखें)' : 'How to Apply (View Steps)'}
                    </summary>
                    <ol className="list-decimal pl-5 mt-2 space-y-1 text-[#2E4637]">
                      {stepsList.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </details>
                </div>

                {/* Footer: Source, Last Updated & Apply/Status Buttons */}
                <div className="pt-3.5 border-t border-[#E5ECE6] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A6153]">
                    <span>
                      <strong>{isHi ? 'स्रोत:' : 'Source:'}</strong> {scheme.sourceName}
                    </span>
                    <span className="font-mono">
                      {isHi ? 'अपडेट:' : 'Updated:'} {scheme.lastUpdated}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SpeakAloudButton
                      language={isHi ? 'hi' : language}
                      label={isHi ? 'योजना सुनें' : 'Listen'}
                      text={`${titleText}. ${benefitText}. ${isHi ? 'अंतिम तिथि:' : 'Deadline:'} ${deadlineText}`}
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={scheme.statusCheckUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] bg-white border border-[#063B1A]/35 text-[#063B1A] text-xs font-bold rounded-xl hover:bg-[#F2F6F3] transition-colors"
                      >
                        <span>{isHi ? 'स्थिति जाँचें' : 'Check Status'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>

                      <a
                        href={scheme.applyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-bold rounded-xl transition-colors shadow-sm ${
                          isClosed
                            ? 'bg-[#6B7280] text-white hover:bg-[#4B5563]'
                            : 'bg-[#063B1A] text-[#F3D37A] hover:bg-[#0A4D23]'
                        }`}
                      >
                        <span>
                          {isClosed
                            ? isHi
                              ? 'आधिकारिक पोर्टल देखें'
                              : 'View Official Site'
                            : isHi
                              ? 'ऑनलाइन आवेदन करें'
                              : 'Apply Online'}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Live Official PIB Press Releases & Verified Government Portals */}
      <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EEF2EE]">
          <div>
            <p className="text-xs font-semibold text-[#063B1A]">
              {isHi
                ? 'भारत सरकार (PIB) लाइव आधिकारिक सूचना एवं सरकारी पोर्टल'
                : 'Live Govt of India (PIB) Press Feed & Official Portals'}
            </p>
            <h3 className="text-lg font-bold text-[#102116] mt-0.5">
              {isHi
                ? 'ताज़ा सरकारी कृषि घोषणाएँ (Official PIB Updates)'
                : 'Latest Official Government Announcements'}
            </h3>
          </div>

          <button
            type="button"
            disabled={pibLoading}
            onClick={() => void fetchOfficialUpdates(viewLang)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-[#F2F6F3] hover:bg-[#E5ECE6] text-[#063B1A] border border-[#DCE5DD] cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${pibLoading ? 'animate-spin' : ''}`} />
            <span>{isHi ? 'ताज़ा करें' : 'Refresh Live Feed'}</span>
          </button>
        </div>

        {pibLoading ? (
          <div className="flex items-center gap-2 text-sm text-[#4A6153] py-3">
            <Loader2 className="w-4 h-4 animate-spin text-[#063B1A]" />
            <span>
              {isHi
                ? 'PIB भारत सरकार से लाइव कृषि सूचना लोड हो रही है...'
                : 'Loading live PIB India agriculture releases...'}
            </span>
          </div>
        ) : pibLiveAvailable && pibUpdates.length > 0 ? (
          <div className="space-y-2.5">
            <p className="text-xs text-[#065F46] font-medium">
              {pibNote} {pibFetchedAt ? `(${pibFetchedAt.slice(0, 10)})` : ''}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pibUpdates.map((item, idx) => (
                <a
                  key={idx}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-[#F8FAF8] hover:bg-[#EEF6F0] border border-[#DCE5DD] p-3.5 flex items-start justify-between gap-3 transition-colors"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#102116] leading-snug">{item.title}</p>
                    <p className="text-[11px] text-[#4A6153]">
                      {item.source} {item.publishedAt ? `· ${item.publishedAt}` : ''}
                    </p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#063B1A] shrink-0 mt-0.5" />
                </a>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-[#FAFBF9] border border-[#E1E8E2] p-4 text-xs text-[#4A6153]">
            {pibNote ||
              (isHi
                ? 'अभी PIB लाइव फीड से कोई नई कृषि विज्ञप्ति प्राप्त नहीं हुई। नीचे दिए गए आधिकारिक सरकारी पोर्टल से ताज़ा सूचना देखें।'
                : 'No live PIB agriculture releases available right now. Check the official portals below.')}
          </div>
        )}

        {/* 5 Official Government Portals */}
        <div className="pt-2 space-y-2.5">
          <p className="text-xs font-bold text-[#102116]">
            {isHi ? 'प्रमुख आधिकारिक सरकारी पोर्टल (Official Sources):' : 'Official Government Portals:'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {OFFICIAL_SCHEME_PORTALS.map((portal) => (
              <a
                key={portal.id}
                href={portal.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-[#063B1A] hover:bg-[#0A4D23] text-white p-3.5 border border-[#D4AF37]/40 flex flex-col justify-between gap-2 transition-colors"
              >
                <div>
                  <p className="text-xs font-bold text-[#F3D37A] leading-snug">
                    {isHi ? portal.nameHi : portal.name}
                  </p>
                  <p className="text-[11px] text-[#DCEADF] mt-1">
                    {isHi ? portal.scopeHi : portal.scope}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-white/90 inline-flex items-center gap-1">
                  {portal.url.replace('https://', '').replace(/\/$/, '')}
                  <ExternalLink className="w-3 h-3 text-[#F3D37A]" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AskAiAssistantView({
  user,
  profile,
  language,
  canUseAi,
  remainingFreeChecks,
  onOpenSubscription,
}: {
  user: User | null;
  profile: FarmerProfile | null;
  language: LanguageCode;
  canUseAi: boolean;
  remainingFreeChecks: number;
  onOpenSubscription: () => void;
}) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'model'; text: string }>>([
    {
      role: 'model',
      text:
        language === 'bho'
          ? 'प्रणाम किसान भाई! हम रउआ खेती सलाहकार बानी। खाद, बीज, सिंचाई, कीड़ा चाहे सरकारी योजना से जुड़ल कवनो सवाल भोजपुरी, हिन्दी या अंग्रेजी में पूछीं।'
          : language === 'hi'
            ? 'नमस्ते किसान भाई! मैं आपका कृषि सहायक हूँ। खाद, बीज, सिंचाई, कीट या सरकारी योजना से जुड़ा कोई भी सवाल पूछें।'
            : 'Namaste! I am Kisan Sahayak, your AI Farming Advisor. Ask any question about fertilizers, seeds, soil health, pests, or irrigation in Hindi, English, or Bhojpuri.',
    },
  ]);

  const quickPrompts =
    language === 'bho'
      ? [
          'गेहूँ में पहिला पटवन के बाद यूरिया केतना डालीं?',
          'आलू में झुलसा रोग से बचाव कइसे करीं?',
          'वर्मीकम्पोस्ट आ DAP में का फरक बा?',
          'किसान क्रेडिट कार्ड (KCC) कइसे बनी?',
        ]
      : language === 'hi'
        ? [
            'गेहूँ में पहली सिंचाई के बाद यूरिया की सही मात्रा क्या है?',
            'आलू में झुलसा रोग की रोकथाम कैसे करें?',
            'वर्मीकम्पोस्ट और DAP में क्या अंतर है?',
            'किसान क्रेडिट कार्ड (KCC) कैसे बनवाएं?',
          ]
        : [
            'What is the right Urea and DAP dosage per acre for wheat?',
            'How do I prevent early blight in tomato organically?',
            'When should I apply Zinc Sulphate in paddy?',
            'How can I get a Soil Health Card in my district?',
          ];

  const sendMessage = async (textOverride?: string) => {
    const queryText = (textOverride ?? input).trim();
    if (!queryText) return;
    if (!canUseAi) {
      onOpenSubscription();
      return;
    }

    setErrorMsg(null);
    if (!textOverride) setInput('');
    const nextHistory = [...messages, { role: 'user' as const, text: queryText }];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          history: messages,
          farmerContext: profile
            ? {
                state: profile.state,
                district: profile.district,
                soilType: profile.soilType,
                landSizeAcres: profile.landSizeAcres,
                mainCrops: profile.mainCrops,
              }
            : null,
          language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'AI Assistant failed');
      setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);

      if (user) {
        try {
          await addDoc(collection(db, 'aiUsageLogs'), {
            id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            uid: user.uid,
            feature: 'ai_assistant',
            language,
            status: 'success',
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to get reply.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF2EE]">
        <div>
          <p className="text-xs font-medium text-[#4A6153]">
            Voice & Text Agronomy Advisor ·{' '}
            {profile?.subscriptionStatus === 'active'
              ? 'Farmer Pro Unlimited'
              : `${remainingFreeChecks} free AI queries left today`}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#102116] mt-1">
            Ask AI Farming Assistant
          </h2>
        </div>
        <MessageSquare className="w-6 h-6 text-[#063B1A]" />
      </div>

      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => void sendMessage(p)}
            className="px-3.5 py-2 text-xs font-medium bg-[#F2F6F3] hover:bg-[#E6EFE8] text-[#102116] rounded-xl border border-[#E1E8E2] transition-colors text-left cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-4 rounded-2xl border ${
              m.role === 'user'
                ? 'bg-[#063B1A] text-white border-[#063B1A] ml-8 sm:ml-20 shadow-sm'
                : 'bg-[#FAFBF9] text-[#14241B] border-[#E1E8E2] mr-4 sm:mr-16'
            }`}
          >
            <p className="text-sm whitespace-pre-line leading-relaxed">{m.text}</p>
            {m.role === 'model' && (
              <div className="mt-3">
                <SpeakAloudButton language={language} text={m.text} label="Listen" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-[#4A6153] px-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#063B1A]" />
            <span>Preparing agronomy advice...</span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm">
          {errorMsg}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#EEF2EE]">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void sendMessage()}
          placeholder={
            language === 'bho'
              ? 'अपना खेती से जुड़ल सवाल भोजपुरी, हिन्दी या अंग्रेजी में लिखीं चाहे बोलीं...'
              : language === 'hi'
                ? 'अपना खेती से जुड़ा सवाल लिखें या बोलें...'
                : 'Type or speak your farming question...'
          }
          className="flex-1 min-w-[220px] px-4 py-3 min-h-[48px] text-sm bg-[#FAFBF9] border border-[#E1E8E2] rounded-xl focus:outline-none focus:border-[#063B1A]"
        />
        <VoiceDictateButton
          language={language}
          label="Speak Question"
          onTranscript={(t) => setInput((prev) => (prev ? `${prev} ${t}` : t))}
        />
        <button
          type="button"
          disabled={loading || !input.trim()}
          onClick={() => void sendMessage()}
          className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] bg-[#063B1A] text-white text-sm font-semibold rounded-xl hover:bg-[#0A4D23] transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
        </button>
      </div>
    </div>
  );
}
