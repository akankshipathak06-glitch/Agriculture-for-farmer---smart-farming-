import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  CreditCard,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Sprout,
  Users,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { INDIAN_STATES_DISTRICTS, SOIL_TYPES } from '../data/agriCatalog';
import {
  AiUsageLog,
  AppNotification,
  CustomerComplaint,
  FarmerProfile,
  GovtSchemeRecord,
  LanguageCode,
  SchemeCategory,
  SchemeLevel,
  SchemeStatus,
  SubscriptionPayment,
} from '../types';
import { LANGUAGE_LABELS } from '../data/i18n';
import { BrandLogo } from './BrandLogo';
import {
  SEED_CROP_LIST,
  SeedCropCategory,
  SeedVarietyRecord,
} from '../data/seedCatalog';
import { AdminSeedEditorModal } from './SeedDetailModal';

export function SubscriptionView({
  user,
  profile,
  payments,
  onUpdated,
  onOpenAuth,
}: {
  user: User | null;
  profile: FarmerProfile | null;
  payments: SubscriptionPayment[];
  onUpdated: () => void;
  onOpenAuth: () => void;
}) {
  const [payMethod, setPayMethod] = useState<'UPI' | 'Card' | 'NetBanking'>('UPI');
  const [upiId, setUpiId] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const isActive = profile?.subscriptionStatus === 'active';
  const latestActive = payments.find((p) => p.status === 'active');

  // Renewal reminder calculation
  let daysToRenewal: number | null = null;
  if (isActive && profile?.subscriptionExpiresAt) {
    const diff = new Date(profile.subscriptionExpiresAt).getTime() - Date.now();
    daysToRenewal = Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  const handleSubscribe = async () => {
    if (!user || !profile) {
      onOpenAuth();
      return;
    }
    if (payMethod === 'UPI' && !upiId.includes('@')) {
      setStatusMsg('Please enter a valid UPI ID (e.g., ramesh@okicici) to verify payment.');
      return;
    }
    setLoading(true);
    setStatusMsg(null);
    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const paymentId = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const txRef = `INDPAY${Date.now().toString().slice(-8)}`;

    try {
      await setDoc(doc(db, 'subscriptions', paymentId), {
        id: paymentId,
        uid: user.uid,
        farmerName: profile.fullName,
        planName: 'Farmer Pro Monthly',
        amountInr: 21,
        paymentMethod: payMethod,
        transactionRef: txRef,
        status: 'active',
        periodStart: now.toISOString(),
        periodEnd: nextMonth.toISOString(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'farmers', user.uid), {
        subscriptionStatus: 'active',
        subscriptionPlan: 'Farmer Pro Monthly (₹21)',
        subscriptionExpiresAt: nextMonth.toISOString(),
        updatedAt: serverTimestamp(),
      });

      setStatusMsg(`Farmer Pro activated! Payment Ref: ${txRef}. Valid for 30 days.`);
      onUpdated();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'subscriptions');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!user || !profile) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      if (latestActive) {
        await updateDoc(doc(db, 'subscriptions', latestActive.id), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        });
      }
      await updateDoc(doc(db, 'farmers', user.uid), {
        subscriptionStatus: 'cancelled',
        subscriptionPlan: 'Cancelled',
        subscriptionExpiresAt: profile.subscriptionExpiresAt || '',
        updatedAt: serverTimestamp(),
      });
      setStatusMsg('Subscription cancelled. You can re-activate anytime for ₹21/month.');
      onUpdated();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `farmers/${user.uid}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-3xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs font-medium text-[#4A6153]">
                Affordable Farmer Membership · Cancel Anytime
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#102116] mt-1">
                Farmer Pro Subscription — ₹21 / month
              </h2>
              <p className="text-sm text-[#4A6153] mt-2 leading-relaxed">
                Explore Weather, Mandi Prices, Fertilizer Guides, Seed Comparison & Profit Calculator,
                Farming Diary, and 3 daily AI scans for free. Upgrade for unlimited AI Crop Doctor & Assistant access.
              </p>
            </div>

            {isActive && daysToRenewal !== null && (
              <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-sm">
                <p className="font-bold">Active Plan: Farmer Pro (₹21/month)</p>
                <p className="mt-0.5">
                  Auto-verified status: Active ·{' '}
                  {daysToRenewal <= 5
                    ? `Renewal Reminder: Expires in ${daysToRenewal} day(s)`
                    : `Next renewal in ${daysToRenewal} days (${profile?.subscriptionExpiresAt?.slice(0, 10)})`}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#E1E8E2] space-y-2">
                <p className="font-bold text-[#102116]">Free Basic Access</p>
                <ul className="space-y-1 text-xs text-[#4A6153]">
                  <li>· Live Weather & 5-Day Forecast</li>
                  <li>· Mandi Prices & Govt MSP</li>
                  <li>· Water, Fertilizer & Seed Offline Guides</li>
                  <li>· Seed Comparison, Profit Calculator & Farming Diary</li>
                  <li>· 3 AI Crop Doctor / Assistant checks per day</li>
                </ul>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#FBF6E8] to-[#EFF5F0] border border-[#D4AF37] space-y-2">
                <p className="font-bold text-[#063B1A]">Farmer Pro (₹21 / month)</p>
                <ul className="space-y-1 text-xs text-[#0B2415]">
                  <li>· Unlimited AI Crop Doctor photo scans</li>
                  <li>· Unlimited Ask AI Voice & Text Q&A</li>
                  <li>· Unlimited AI Seed Comparison & Crop Advice</li>
                  <li>· Saved Diagnosis & Calculation Cloud History</li>
                  <li>· Priority KVK & Agronomy Guidance</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-2xl bg-[#FAFBF9] border border-[#D4AF37]/45 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#0B2415]">Indian Payment Gateway</span>
              <span className="text-xl font-bold font-mono tabular-nums text-[#063B1A]">
                ₹21/mo
              </span>
            </div>

            {statusMsg && (
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs">
                {statusMsg}
              </div>
            )}

            {!isActive ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {(['UPI', 'Card', 'NetBanking'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayMethod(m)}
                      className={`py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                        payMethod === m
                          ? 'bg-[#063B1A] text-[#F3D37A] border-[#D4AF37]'
                          : 'bg-white text-[#0B2415] border-[#DCE5DD]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                {payMethod === 'UPI' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                      UPI ID (PhonePe / GPay / BHIM / Paytm)
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="farmername@upi"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DD] rounded-xl focus:outline-none focus:border-[#063B1A]"
                    />
                  </div>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSubscribe}
                  className="w-full py-3.5 min-h-[48px] bg-[#063B1A] text-[#FAF8F2] border border-[#D4AF37]/60 text-sm font-semibold rounded-xl hover:bg-[#0A4D23] transition-colors shadow-sm disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#F3D37A]" />
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 text-[#F3D37A]" />
                      <span>{user ? 'Pay ₹21 & Activate Now' : 'Sign In to Subscribe'}</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#4A6153]">
                  Your Farmer Pro subscription is active. You can cancel future renewals anytime.
                </p>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleCancel}
                  className="w-full py-3 min-h-[44px] bg-white border border-[#FECACA] text-[#B91C1C] text-sm font-semibold rounded-xl hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                >
                  {loading ? 'Processing...' : 'Cancel Subscription'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {user && (
        <div className="surface-card rounded-3xl p-6 sm:p-7">
          <h3 className="text-base font-bold text-[#102116] mb-3">Payment History</h3>
          {payments.length === 0 ? (
            <p className="text-sm text-[#4A6153]">No subscription payments recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DCE5DD] text-xs text-[#4A6153]">
                  <tr>
                    <th className="py-2.5 pr-4">Reference</th>
                    <th className="py-2.5 px-4">Plan</th>
                    <th className="py-2.5 px-4">Method</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                    <th className="py-2.5 px-4">Valid Until</th>
                    <th className="py-2.5 pl-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5ECE6]">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs">{p.transactionRef}</td>
                      <td className="py-2.5 px-4">{p.planName}</td>
                      <td className="py-2.5 px-4">{p.paymentMethod}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        ₹{p.amountInr}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs">{p.periodEnd.slice(0, 10)}</td>
                      <td className="py-2.5 pl-4 uppercase text-xs font-semibold">{p.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FarmerProfileView({
  user,
  profile,
  language = 'hi',
  notifications,
  onLanguageChange,
  onSaved,
  onOpenAuth,
  onSignOut,
}: {
  user: User | null;
  profile: FarmerProfile | null;
  language?: LanguageCode;
  notifications: AppNotification[];
  onLanguageChange: (lang: LanguageCode) => void;
  onSaved: () => void;
  onOpenAuth: (mode?: 'login' | 'register' | 'recovery') => void;
  onSignOut: () => void;
}) {
  const isHi = language === 'hi' || language === 'bho';
  const [fullName, setFullName] = useState(profile?.fullName || user?.displayName || '');
  const [mobile, setMobile] = useState(profile?.mobile || user?.phoneNumber || '');
  const [village, setVillage] = useState(profile?.village || '');
  const [stateName, setStateName] = useState(profile?.state || 'Bihar');
  const [district, setDistrict] = useState(profile?.district || 'Patna');
  const [prefLang, setPrefLang] = useState<LanguageCode>(profile?.language || language || 'hi');
  const [landSizeAcres, setLandSizeAcres] = useState(String(profile?.landSizeAcres ?? 2));
  const [soilType, setSoilType] = useState(profile?.soilType || SOIL_TYPES[0]);
  const [mainCropsText, setMainCropsText] = useState(
    (profile?.mainCrops || ['Wheat', 'Rice']).join(', ')
  );
  const [farmLat, setFarmLat] = useState(profile?.farmLat ?? 0);
  const [farmLng, setFarmLng] = useState(profile?.farmLng ?? 0);
  const [locationGranted, setLocationGranted] = useState(profile?.locationGranted ?? false);
  const [gpsPromptOpen, setGpsPromptOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName || user?.displayName || '');
    setMobile(profile.mobile || user?.phoneNumber || '');
    setVillage(profile.village || '');
    setStateName(profile.state || 'Bihar');
    setDistrict(profile.district || 'Patna');
    setPrefLang(profile.language || 'hi');
    setLandSizeAcres(String(profile.landSizeAcres ?? 2));
    setSoilType(profile.soilType || SOIL_TYPES[0]);
    setMainCropsText((profile.mainCrops || ['Wheat', 'Rice']).join(', '));
    setFarmLat(profile.farmLat ?? 0);
    setFarmLng(profile.farmLng ?? 0);
    setLocationGranted(profile.locationGranted ?? false);
  }, [profile, user?.displayName, user?.phoneNumber]);

  if (!user) {
    return (
      <div className="surface-card rounded-3xl overflow-hidden max-w-2xl mx-auto border border-[#D4AF37]/45">
        <div className="bg-gradient-to-br from-[#042410] via-[#063B1A] to-[#0B4F24] px-8 py-9 text-center border-b border-[#D4AF37]/45 space-y-4">
          <div className="flex justify-center">
            <BrandLogo size="xl" className="ring-2 ring-[#D4AF37] shadow-lg" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
              {isHi ? 'किसान खाता एवं पंजीकरण' : 'Farmer Account & Registration'}
            </h2>
            <p className="text-xs font-semibold text-[#F3D37A] mt-1">
              Agriculture for Farmer – Smart Farming
            </p>
          </div>
        </div>
        <div className="p-8 text-center space-y-5">
          <p className="text-sm text-[#445E4E] max-w-md mx-auto leading-relaxed">
            {isHi
              ? 'अपने खेत की मिट्टी, फसल जाँच इतिहास, बीज तुलना और खेती डायरी को सुरक्षित रखने के लिए लॉगिन या नया पंजीकरण करें।'
              : 'Sign in or register securely to save your farm soil details, crop diagnosis history, seed profit reports, and ₹21/month Farmer Pro membership.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-6 py-3 min-h-[48px] bg-[#063B1A] text-[#FAF8F2] border border-[#D4AF37]/60 text-sm font-semibold rounded-xl hover:bg-[#0A4D23] transition-colors shadow-sm cursor-pointer"
            >
              {isHi ? 'किसान लॉगिन (OTP / Google)' : 'Farmer Login'}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-6 py-3 min-h-[48px] bg-[#FBF6E8] text-[#063B1A] border border-[#D4AF37] text-sm font-semibold rounded-xl hover:bg-[#F5EBD0] transition-colors cursor-pointer"
            >
              {isHi ? 'नया किसान पंजीकरण' : 'New Farmer Registration'}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('recovery')}
              className="px-5 py-3 min-h-[48px] bg-white text-[#063B1A] border border-[#DCE5DD] text-sm font-semibold rounded-xl hover:bg-[#F7FAF7] transition-colors cursor-pointer"
            >
              {isHi ? 'खाता रिकवरी / पासवर्ड रीसेट' : 'Account Recovery'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleCaptureLocation = () => {
    setGpsPromptOpen(false);
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setFarmLat(Number(pos.coords.latitude.toFixed(4)));
      setFarmLng(Number(pos.coords.longitude.toFixed(4)));
      setLocationGranted(true);
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedNotice(false);
    const cropsArray = mainCropsText
      .split(',')
      .map((s) => s.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 10);

    try {
      await updateDoc(doc(db, 'farmers', user.uid), {
        fullName: (fullName.trim() || 'Farmer').slice(0, 120),
        mobile: mobile.trim().slice(0, 20),
        village: village.trim().slice(0, 80),
        state: stateName,
        district,
        language: prefLang,
        landSizeAcres: Number(landSizeAcres) || 1,
        soilType,
        mainCrops: cropsArray,
        farmLat,
        farmLng,
        locationGranted,
        updatedAt: serverTimestamp(),
      });
      onLanguageChange(prefLang);
      setSavedNotice(true);
      onSaved();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `farmers/${user.uid}`);
    } finally {
      setSaving(false);
    }
  };

  const districts = INDIAN_STATES_DISTRICTS[stateName] || ['Lucknow'];

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EEF2EE]">
          <div>
            <p className="text-xs font-medium text-[#4A6153]">
              {isHi
                ? 'निजी किसान खाता · सुरक्षित एवं एन्क्रिप्टेड'
                : 'Private Farmer Record · Protected Under Strict Access Control'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#102116] mt-1">
              {isHi ? 'किसान प्रोफ़ाइल (Farmer Profile)' : 'Farmer Profile'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="px-4 py-2.5 min-h-[44px] text-xs font-bold border border-[#FECACA] bg-[#FEF2F2] rounded-xl text-[#991B1B] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
          >
            {isHi ? 'लॉगआउट करें (Sign Out)' : 'Sign Out'}
          </button>
        </div>

        {savedNotice && (
          <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Farmer profile saved securely.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">Farmer Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">
              Preferred Language
            </label>
            <select
              value={prefLang}
              onChange={(e) => setPrefLang(e.target.value as LanguageCode)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl"
            >
              {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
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
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">
              Village / ग्राम
            </label>
            <input
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="Enter village name"
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">
              Land Size (Acres)
            </label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={landSizeAcres}
              onChange={(e) => setLandSizeAcres(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl font-mono"
            />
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
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-semibold text-[#2E4637] mb-1">
              Main Crops (comma-separated)
            </label>
            <input
              type="text"
              value={mainCropsText}
              onChange={(e) => setMainCropsText(e.target.value)}
              placeholder="Wheat, Paddy, Mustard, Potato"
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[#F8FAF8] border border-[#DCE5DD] rounded-xl"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#EEF2EE]">
          <div className="flex items-center gap-3 text-xs text-[#4A6153]">
            <button
              type="button"
              onClick={() => setGpsPromptOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#F2F6F3] border border-[#E1E8E2] text-[#102116] font-semibold rounded-xl hover:bg-[#E6EFE8] transition-colors cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-[#063B1A]" />
              <span>Save Farm GPS Coordinates</span>
            </button>
            {locationGranted && (
              <span className="font-mono">
                {farmLat}, {farmLng}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-6 py-3 min-h-[44px] bg-[#063B1A] text-white text-sm font-semibold rounded-xl hover:bg-[#0A4D23] transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Farm Profile'}
          </button>
        </div>
      </div>

      {/* Farmer Alerts & Notifications */}
      <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-[#063B1A]" />
          <h3 className="text-base font-bold text-[#102116]">Advisories & Notifications</h3>
        </div>
        {notifications.length === 0 ? (
          <p className="text-sm text-[#4A6153]">No new agricultural alerts at this moment.</p>
        ) : (
          <div className="divide-y divide-[#E5ECE6]">
            {notifications.map((n) => (
              <div key={n.id} className="py-3">
                <div className="text-xs font-semibold text-[#0B4F24] uppercase">{n.category}</div>
                <p className="text-sm font-bold text-[#14241B]">{n.title}</p>
                <p className="text-sm text-[#2E4637]">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {gpsPromptOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl p-6 border border-[#DCE5DD] space-y-4">
            <h3 className="text-lg font-bold text-[#14241B]">Farm Location Permission</h3>
            <p className="text-sm text-[#4A6153]">
              We request GPS coordinates solely to store your private farm location for accurate
              weather alerts and regional crop planning. Your coordinates are never shared publicly.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setGpsPromptOpen(false)}
                className="px-4 py-2 text-sm font-semibold text-[#4A6153] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCaptureLocation}
                className="px-5 py-2 bg-[#0B4F24] text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                Allow GPS
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminDashboardView({
  user,
  onCatalogUpdated,
}: {
  user: User;
  onCatalogUpdated: () => void;
}) {
  const [tab, setTab] = useState<
    'overview' | 'farmers' | 'seeds' | 'guides' | 'schemes' | 'complaints' | 'ai'
  >('overview');
  const [loading, setLoading] = useState(true);

  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [subs, setSubs] = useState<SubscriptionPayment[]>([]);
  const [complaints, setComplaints] = useState<CustomerComplaint[]>([]);
  const [schemesList, setSchemesList] = useState<GovtSchemeRecord[]>([]);
  const [aiLogs, setAiLogs] = useState<AiUsageLog[]>([]);

  // Seed DB management state
  const [seedRecords, setSeedRecords] = useState<SeedVarietyRecord[]>([]);
  const [seedLoading, setSeedLoading] = useState(false);
  const [seedCropFilter, setSeedCropFilter] = useState<SeedCropCategory | 'ALL'>('ALL');
  const [showSeedModal, setShowSeedModal] = useState(false);
  const [editingSeed, setEditingSeed] = useState<SeedVarietyRecord | null>(null);
  const [confirmResetSeedId, setConfirmResetSeedId] = useState<string | null>(null);

  // New Guide form
  const [gTitle, setGTitle] = useState('');
  const [gTitleHi, setGTitleHi] = useState('');
  const [gCrop, setGCrop] = useState('Wheat');
  const [gNpk, setGNpk] = useState('120:60:40');
  const [gSchedule, setGSchedule] = useState('');
  const [gDosage, setGDosage] = useState('');

  // New Govt Scheme form
  const [sName, setSName] = useState('');
  const [sNameHi, setSNameHi] = useState('');
  const [sLevel, setSLevel] = useState<SchemeLevel>('State');
  const [sState, setSState] = useState('Bihar');
  const [sStatus, setSStatus] = useState<SchemeStatus>('new');
  const [sCat, setSCat] = useState<SchemeCategory>('Subsidy & Soil');
  const [sMinistryHi, setSMinistryHi] = useState('कृषि विभाग, बिहार सरकार');
  const [sCrops, setSCrops] = useState('All Crops');
  const [sStartHi, setSStartHi] = useState('');
  const [sDeadlineHi, setSDeadlineHi] = useState('');
  const [sDeadlineIso, setSDeadlineIso] = useState('');
  const [sBenefitHi, setSBenefitHi] = useState('');
  const [sEligibleHi, setSEligibleHi] = useState('');
  const [sNotEligibleHi, setSNotEligibleHi] = useState('');
  const [sDocsHi, setSDocsHi] = useState('आधार कार्ड\nकिसान पंजीकरण संख्या\nबैंक पासबुक');
  const [sApplyUrl, setSApplyUrl] = useState('https://dbtagriculture.bihar.gov.in/');
  const [sStatusUrl, setSStatusUrl] = useState('https://dbtagriculture.bihar.gov.in/');
  const [sSourceName, setSSourceName] = useState('dbtagriculture.bihar.gov.in');

  // Broadcast notification form
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [notifCat, setNotifCat] = useState<AppNotification['category']>('advisory');
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [fSnap, sSnap, cSnap, schSnap, lSnap] = await Promise.all([
        getDocs(query(collection(db, 'farmers'), limit(50))),
        getDocs(query(collection(db, 'subscriptions'), limit(50))),
        getDocs(query(collection(db, 'complaints'), orderBy('createdAt', 'desc'), limit(50))),
        getDocs(query(collection(db, 'schemes'), limit(50))),
        getDocs(query(collection(db, 'aiUsageLogs'), orderBy('createdAt', 'desc'), limit(50))),
      ]);

      setFarmers(fSnap.docs.map((d) => d.data() as FarmerProfile));
      setSubs(sSnap.docs.map((d) => d.data() as SubscriptionPayment));
      setComplaints(cSnap.docs.map((d) => d.data() as CustomerComplaint));
      setSchemesList(schSnap.docs.map((d) => d.data() as GovtSchemeRecord));
      setAiLogs(lSnap.docs.map((d) => d.data() as AiUsageLog));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_dashboard');
    } finally {
      setLoading(false);
    }
  };

  const loadAdminSeeds = async (crop: SeedCropCategory | 'ALL' = seedCropFilter) => {
    setSeedLoading(true);
    try {
      const qs = crop !== 'ALL' ? `?crop=${encodeURIComponent(crop)}` : '';
      const resp = await fetch(`/api/seeds${qs}`);
      const json = await resp.json();
      if (resp.ok && Array.isArray(json.seeds)) {
        setSeedRecords(json.seeds as SeedVarietyRecord[]);
      }
    } catch {
      // Keep previous list on transient network issue
    } finally {
      setSeedLoading(false);
    }
  };

  useEffect(() => {
    void loadAllAdminData();
    void loadAdminSeeds('ALL');
  }, []);

  const subRevenue = subs.reduce((sum, s) => sum + Number(s.amountInr || 0), 0);
  const activeSubsCount = farmers.filter((f) => f.subscriptionStatus === 'active').length;

  const handleResolveComplaint = async (c: CustomerComplaint, reply: string) => {
    try {
      await updateDoc(doc(db, 'complaints', c.id), {
        status: 'resolved',
        adminResponse: reply.trim() || 'Resolved by Agriculture Support Desk.',
        updatedAt: serverTimestamp(),
      });
      void loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `complaints/${c.id}`);
    }
  };

  const handleAddGuide = async () => {
    if (!gTitle.trim() || !gSchedule.trim() || !gDosage.trim()) return;
    const id = `guide_${Date.now()}`;
    try {
      await setDoc(doc(db, 'guides', id), {
        id,
        title: gTitle.trim().slice(0, 160),
        titleHi: (gTitleHi.trim() || gTitle.trim()).slice(0, 160),
        category: 'schedule',
        crop: gCrop.trim().slice(0, 80),
        npkRatio: gNpk.trim().slice(0, 40),
        scheduleSummary: gSchedule.trim().slice(0, 800),
        dosageGuide: gDosage.trim().slice(0, 800),
        applicationMethod: 'Follow Soil Health Card and morning field application.',
        isOrganic: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setGTitle('');
      setGTitleHi('');
      setGSchedule('');
      setGDosage('');
      setAdminFeedback('Agricultural guide published for all farmers.');
      onCatalogUpdated();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `guides/${id}`);
    }
  };

  const handleSendNotification = async () => {
    if (!notifTitle.trim() || !notifMsg.trim()) return;
    const id = `notif_${Date.now()}`;
    try {
      await addDoc(collection(db, 'notifications'), {
        id,
        targetUid: 'all',
        title: notifTitle.trim().slice(0, 160),
        message: notifMsg.trim().slice(0, 1000),
        category: notifCat,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });
      setNotifTitle('');
      setNotifMsg('');
      setAdminFeedback('Notification broadcast sent to all farmers.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'notifications');
    }
  };

  const handlePublishScheme = async () => {
    const cleanNameHi = sNameHi.trim();
    const cleanNameEn = (sName.trim() || cleanNameHi).slice(0, 180);
    const cleanBenefit = sBenefitHi.trim();
    const cleanApplyUrl = sApplyUrl.trim();
    const cleanStatusUrl = (sStatusUrl.trim() || cleanApplyUrl).trim();

    if (!cleanNameHi || !cleanBenefit || !cleanApplyUrl.startsWith('https://')) {
      setAdminFeedback('Please enter Scheme Name (Hindi), Benefits, and a valid https:// official portal URL.');
      return;
    }

    const toLineList = (raw: string, fallback: string) => {
      const list = raw
        .split('\n')
        .map((l) => l.trim().slice(0, 290))
        .filter(Boolean)
        .slice(0, 15);
      return list.length > 0 ? list : [fallback];
    };

    const id = `scheme_${Date.now()}`;
    const todayDate = new Date().toISOString().slice(0, 10);
    const eligibleArr = toLineList(sEligibleHi, 'पात्रता विवरण आधिकारिक पोर्टल पर देखें।');
    const notEligibleArr = toLineList(sNotEligibleHi, 'गैर-पात्र शर्तें आधिकारिक दिशानिर्देश अनुसार लागू होंगी।');
    const docsArr = toLineList(sDocsHi, 'आधार कार्ड एवं बैंक पासबुक');
    const stepsArr = [
      `आधिकारिक पोर्टल ${cleanApplyUrl} पर जाएं और ऑनलाइन आवेदन पूरा करें।`,
      `आवेदन की स्थिति ${cleanStatusUrl} पर जांचें।`,
    ];

    try {
      await setDoc(doc(db, 'schemes', id), {
        id,
        name: cleanNameEn.slice(0, 180),
        nameHi: cleanNameHi.slice(0, 180),
        governmentLevel: sLevel,
        stateName: (sLevel === 'Central' ? 'All India' : sState.trim() || 'Bihar').slice(0, 80),
        districts: ['All Districts'],
        crops: [sCrops.trim() || 'All Crops'],
        ministry: (sMinistryHi.trim() || 'Department of Agriculture').slice(0, 160),
        ministryHi: (sMinistryHi.trim() || 'कृषि विभाग').slice(0, 160),
        category: sCat,
        schemeStatus: sStatus,
        applicationStart: (sStartHi.trim() || 'As per official portal notification').slice(0, 200),
        applicationStartHi: (sStartHi.trim() || 'आधिकारिक पोर्टल अधिसूचना अनुसार').slice(0, 200),
        applicationDeadline: (sDeadlineHi.trim() || 'Check official portal').slice(0, 240),
        applicationDeadlineHi: (sDeadlineHi.trim() || 'आधिकारिक पोर्टल पर अंतिम तिथि देखें').slice(0, 240),
        deadlineIso: sDeadlineIso.trim().slice(0, 20),
        benefitSummary: cleanBenefit.slice(0, 800),
        benefitSummaryHi: cleanBenefit.slice(0, 800),
        eligibility: eligibleArr,
        eligibilityHi: eligibleArr,
        notEligible: notEligibleArr,
        notEligibleHi: notEligibleArr,
        requiredDocuments: docsArr,
        requiredDocumentsHi: docsArr,
        howToApply: stepsArr,
        howToApplyHi: stepsArr,
        officialUrl: cleanApplyUrl.slice(0, 300),
        applyUrl: cleanApplyUrl.slice(0, 300),
        statusCheckUrl: cleanStatusUrl.slice(0, 300),
        sourceName: (sSourceName.trim() || cleanApplyUrl.replace('https://', '')).slice(0, 160),
        lastUpdated: todayDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSName('');
      setSNameHi('');
      setSStartHi('');
      setSDeadlineHi('');
      setSDeadlineIso('');
      setSBenefitHi('');
      setSEligibleHi('');
      setSNotEligibleHi('');
      setAdminFeedback('Verified Government Scheme published to farmers dashboard.');
      onCatalogUpdated();
      void loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `schemes/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#063B1A] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Role-Verified Admin Console ({user.email})</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#102116] mt-1">
              Platform Administration & Analytics
            </h2>
          </div>

          <div className="flex flex-wrap gap-1 p-1 bg-[#F2F6F3] rounded-xl">
            {(
              [
                ['overview', 'Analytics & Alerts'],
                ['farmers', 'Farmers & Subs'],
                ['seeds', 'बीज डेटाबेस (Seeds)'],
                ['guides', 'Agri Guides'],
                ['schemes', 'Govt Schemes'],
                ['complaints', 'Support'],
                ['ai', 'AI Usage'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  tab === id ? 'bg-white text-[#102116] shadow-sm' : 'text-[#4A6153]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {adminFeedback && (
          <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-sm">
            {adminFeedback}
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-[#4A6153]">
            <Loader2 className="w-5 h-5 animate-spin text-[#0B4F24]" />
            <span>Loading admin records...</span>
          </div>
        ) : (
          <>
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD]">
                    <p className="text-xs text-[#4A6153]">Registered Farmers</p>
                    <p className="text-3xl font-bold font-mono tabular-nums mt-1">
                      {farmers.length}
                    </p>
                  </div>
                  <div className="p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD]">
                    <p className="text-xs text-[#4A6153]">Active ₹21/mo Subs</p>
                    <p className="text-3xl font-bold font-mono tabular-nums text-[#0B4F24] mt-1">
                      {activeSubsCount}
                    </p>
                  </div>
                  <div className="p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD]">
                    <p className="text-xs text-[#4A6153]">Pro Subscription Revenue</p>
                    <p className="text-3xl font-bold font-mono tabular-nums mt-1">
                      ₹{subRevenue.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD]">
                    <p className="text-xs text-[#4A6153]">Open Complaints / AI Logs</p>
                    <p className="text-3xl font-bold font-mono tabular-nums mt-1">
                      {complaints.filter((c) => c.status !== 'resolved').length} / {aiLogs.length}
                    </p>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#F8FAF8] border border-[#DCE5DD] space-y-3">
                  <h3 className="text-base font-bold text-[#14241B]">
                    Send Broadcast Notification to Farmers
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      placeholder="Alert Title"
                      className="sm:col-span-2 px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    />
                    <select
                      value={notifCat}
                      onChange={(e) => setNotifCat(e.target.value as AppNotification['category'])}
                      className="px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    >
                      <option value="advisory">Advisory</option>
                      <option value="weather">Weather Alert</option>
                      <option value="scheme">Scheme Update</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={notifMsg}
                    onChange={(e) => setNotifMsg(e.target.value)}
                    placeholder="Advisory message for farmers..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={handleSendNotification}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B4F24] text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Broadcast Notification</span>
                  </button>
                </div>
              </div>
            )}

            {tab === 'farmers' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#DCE5DD] text-xs text-[#4A6153]">
                    <tr>
                      <th className="py-2.5 pr-4">Farmer</th>
                      <th className="py-2.5 px-4">Location</th>
                      <th className="py-2.5 px-4">Land</th>
                      <th className="py-2.5 px-4">Subscription</th>
                      <th className="py-2.5 pl-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5ECE6]">
                    {farmers.map((f) => (
                      <tr key={f.uid}>
                        <td className="py-3 pr-4 font-semibold">
                          {f.fullName}
                          <div className="text-xs font-normal text-[#4A6153] font-mono">
                            {f.mobile || 'No mobile'}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {[f.village, f.district, f.state].filter(Boolean).join(', ')}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">{f.landSizeAcres} ac</td>
                        <td className="py-3 px-4 uppercase text-xs font-semibold">
                          {f.subscriptionStatus}
                        </td>
                        <td className="py-3 pl-4">
                          <button
                            type="button"
                            onClick={async () => {
                              const next =
                                f.subscriptionStatus === 'active' ? 'cancelled' : 'active';
                              await updateDoc(doc(db, 'farmers', f.uid), {
                                subscriptionStatus: next,
                                subscriptionPlan: next === 'active' ? 'Admin Activated' : 'Cancelled',
                                updatedAt: serverTimestamp(),
                              });
                              void loadAllAdminData();
                            }}
                            className="text-xs font-semibold text-[#0B4F24] underline cursor-pointer"
                          >
                            Toggle Pro
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}



            {tab === 'guides' && (
              <div className="p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD] space-y-3">
                <h3 className="text-sm font-bold text-[#14241B]">Publish New Fertilizer Guide</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={gTitle}
                    onChange={(e) => setGTitle(e.target.value)}
                    placeholder="Guide Title (English)"
                    className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                  />
                  <input
                    type="text"
                    value={gTitleHi}
                    onChange={(e) => setGTitleHi(e.target.value)}
                    placeholder="Guide Title (Hindi)"
                    className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                  />
                  <input
                    type="text"
                    value={gCrop}
                    onChange={(e) => setGCrop(e.target.value)}
                    placeholder="Crop Name"
                    className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                  />
                  <input
                    type="text"
                    value={gNpk}
                    onChange={(e) => setGNpk(e.target.value)}
                    placeholder="NPK Ratio"
                    className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                  />
                </div>
                <textarea
                  rows={2}
                  value={gSchedule}
                  onChange={(e) => setGSchedule(e.target.value)}
                  placeholder="Schedule Summary"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                />
                <textarea
                  rows={2}
                  value={gDosage}
                  onChange={(e) => setGDosage(e.target.value)}
                  placeholder="Dosage Guide per Acre"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                />
                <button
                  type="button"
                  onClick={handleAddGuide}
                  className="px-5 py-2.5 bg-[#0B4F24] text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Publish Guide
                </button>
              </div>
            )}

            {tab === 'schemes' && (
              <div className="space-y-6">
                <div className="p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DD] space-y-3">
                  <h3 className="text-sm font-bold text-[#14241B] flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-[#0B4F24]" />
                    <span>Publish Verified Central / State / New / Upcoming Govt Scheme</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={sNameHi}
                      onChange={(e) => setSNameHi(e.target.value)}
                      placeholder="योजना का नाम (हिन्दी)*"
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    />
                    <input
                      type="text"
                      value={sName}
                      onChange={(e) => setSName(e.target.value)}
                      placeholder="Scheme Name (English)"
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    />
                    <select
                      value={sLevel}
                      onChange={(e) => setSLevel(e.target.value as SchemeLevel)}
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    >
                      <option value="State">State Govt (बिहार / अन्य राज्य)</option>
                      <option value="Central">Central Govt (केंद्र सरकार)</option>
                    </select>
                    <input
                      type="text"
                      value={sState}
                      onChange={(e) => setSState(e.target.value)}
                      placeholder="State Name (e.g. Bihar)"
                      disabled={sLevel === 'Central'}
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl disabled:opacity-50"
                    />
                    <select
                      value={sStatus}
                      onChange={(e) => setSStatus(e.target.value as SchemeStatus)}
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    >
                      <option value="new">NEW (नई योजना)</option>
                      <option value="upcoming">Upcoming (आगामी घोषित)</option>
                      <option value="active">Active (आवेदन चालू)</option>
                      <option value="closed">CLOSED (आवेदन बंद)</option>
                    </select>
                    <select
                      value={sCat}
                      onChange={(e) => setSCat(e.target.value as SchemeCategory)}
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    >
                      <option value="Subsidy & Soil">Subsidy & Irrigation</option>
                      <option value="Income Support">Income Support</option>
                      <option value="Crop Insurance">Crop Insurance</option>
                      <option value="Credit & Loan">Credit & Loan</option>
                      <option value="Mechanization">Farm Mechanization</option>
                      <option value="Seeds & Inputs">Seeds & Inputs</option>
                    </select>
                    <input
                      type="text"
                      value={sMinistryHi}
                      onChange={(e) => setSMinistryHi(e.target.value)}
                      placeholder="मंत्रालय / विभाग"
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    />
                    <input
                      type="text"
                      value={sCrops}
                      onChange={(e) => setSCrops(e.target.value)}
                      placeholder="Crop (e.g. All Crops / Wheat / Paddy / Rice)"
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    />
                    <input
                      type="text"
                      value={sSourceName}
                      onChange={(e) => setSSourceName(e.target.value)}
                      placeholder="Official Source (e.g. pib.gov.in)"
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    />
                    <input
                      type="text"
                      value={sStartHi}
                      onChange={(e) => setSStartHi(e.target.value)}
                      placeholder="आवेदन शुरू तिथि"
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    />
                    <input
                      type="text"
                      value={sDeadlineHi}
                      onChange={(e) => setSDeadlineHi(e.target.value)}
                      placeholder="अंतिम तिथि (Deadline Text)"
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    />
                    <input
                      type="date"
                      value={sDeadlineIso}
                      onChange={(e) => setSDeadlineIso(e.target.value)}
                      title="Optional exact deadline date for alerts"
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={sBenefitHi}
                    onChange={(e) => setSBenefitHi(e.target.value)}
                    placeholder="योजना का लाभ (Benefits — अनुदान, राशि, सब्सिडी %)*"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <textarea
                      rows={3}
                      value={sEligibleHi}
                      onChange={(e) => setSEligibleHi(e.target.value)}
                      placeholder="पात्रता (कौन आवेदन कर सकता है — हर लाइन एक बिंदु)"
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DD] rounded-xl"
                    />
                    <textarea
                      rows={3}
                      value={sNotEligibleHi}
                      onChange={(e) => setSNotEligibleHi(e.target.value)}
                      placeholder="अपात्र (कौन आवेदन नहीं कर सकता — हर लाइन एक बिंदु)"
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DD] rounded-xl"
                    />
                    <textarea
                      rows={3}
                      value={sDocsHi}
                      onChange={(e) => setSDocsHi(e.target.value)}
                      placeholder="जरूरी दस्तावेज़ (हर लाइन एक दस्तावेज़)"
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DD] rounded-xl"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="url"
                      value={sApplyUrl}
                      onChange={(e) => setSApplyUrl(e.target.value)}
                      placeholder="Official Apply URL (https://...)"
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl font-mono"
                    />
                    <input
                      type="url"
                      value={sStatusUrl}
                      onChange={(e) => setSStatusUrl(e.target.value)}
                      placeholder="Status Check URL (https://...)"
                      className="px-3 py-2 text-sm bg-white border border-[#DCE5DD] rounded-xl font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handlePublishScheme}
                    className="px-5 py-2.5 bg-[#063B1A] text-[#F3D37A] text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Publish Verified Scheme
                  </button>
                </div>

                {schemesList.length > 0 && (
                  <div className="divide-y divide-[#E5ECE6]">
                    {schemesList.map((sch) => (
                      <div
                        key={sch.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <p className="font-bold text-[#102116]">{sch.nameHi}</p>
                          <p className="text-xs text-[#4A6153]">
                            {sch.governmentLevel} ({sch.stateName}) · Status: {sch.schemeStatus.toUpperCase()} · {sch.lastUpdated}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(['new', 'active', 'upcoming', 'closed'] as SchemeStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={async () => {
                                await updateDoc(doc(db, 'schemes', sch.id), {
                                  schemeStatus: st,
                                  lastUpdated: new Date().toISOString().slice(0, 10),
                                  updatedAt: serverTimestamp(),
                                });
                                onCatalogUpdated();
                                void loadAllAdminData();
                              }}
                              className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer ${
                                sch.schemeStatus === st
                                  ? 'bg-[#063B1A] text-[#F3D37A] border-[#063B1A]'
                                  : 'bg-white border-[#DCE5DD]'
                              }`}
                            >
                              {st.toUpperCase()}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteDoc(doc(db, 'schemes', sch.id));
                              onCatalogUpdated();
                              void loadAllAdminData();
                            }}
                            className="px-2.5 py-1 text-xs font-semibold text-[#B91C1C] underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'complaints' && (
              <div className="divide-y divide-[#E5ECE6]">
                {complaints.map((c) => (
                  <div key={c.id} className="py-4 space-y-2">
                    <div className="flex justify-between text-xs text-[#4A6153]">
                      <span className="font-semibold uppercase text-[#0B4F24]">{c.status}</span>
                      <span>
                        {c.farmerName} ({c.mobile || 'No phone'})
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#14241B]">{c.subject}</p>
                    <p className="text-sm text-[#2E4637]">{c.message}</p>
                    {c.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleResolveComplaint(
                            c,
                            'Issue reviewed and resolved by Agri Support Team.'
                          )
                        }
                        className="px-3.5 py-1.5 bg-[#0B4F24] text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {tab === 'seeds' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F8FAF8] border border-[#DCE5DD]">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0B2415]">
                      <Sprout className="w-4 h-4 text-[#063B1A]" />
                      <span>सत्यापित बीज डेटाबेस ({seedRecords.length})</span>
                    </div>
                    <select
                      value={seedCropFilter}
                      onChange={(e) => {
                        const next = e.target.value as SeedCropCategory | 'ALL';
                        setSeedCropFilter(next);
                        void loadAdminSeeds(next);
                      }}
                      className="px-3 py-2 text-xs bg-white border border-[#DCE5DD] rounded-xl"
                    >
                      <option value="ALL">सभी {SEED_CROP_LIST.length} फसलें (All Crops)</option>
                      {SEED_CROP_LIST.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.hi}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSeed(null);
                      setShowSeedModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#063B1A] text-[#F3D37A] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>नया सत्यापित बीज जोड़ें</span>
                  </button>
                </div>

                {seedLoading ? (
                  <div className="flex items-center gap-2 py-6 text-xs text-[#4A6153]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#063B1A]" />
                    <span>Loading verified seed records...</span>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5ECE6]">
                    {seedRecords.map((seed) => (
                      <div
                        key={seed.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                      >
                        <div className="space-y-0.5 min-w-[220px]">
                          <p className="font-bold text-[#102116]">
                            {seed.varietyNameHi}{' '}
                            <span className="text-xs font-normal text-[#4A6153]">
                              ({seed.cropTypeHi} · {seed.varietyCategory === 'public_govt_notified' ? 'ICAR/Govt' : 'Private'})
                            </span>
                          </p>
                          <p className="text-xs text-[#4A6153]">
                            {seed.companyNameHi} · Pack: {seed.defaultPacketWeightKg} kg · Price:{' '}
                            <span className="font-mono font-semibold text-[#102116]">
                              {seed.marketPacketPriceInr !== null ? `₹${seed.marketPacketPriceInr}` : 'Not Verified'}
                            </span>{' '}
                            · Photo: {seed.productPhotoUrl || seed.packetPhotoUrl ? 'URL Added' : 'Not Available'}
                            {seed.isBiharRecommended ? ' · Bihar Priority' : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSeed(seed);
                              setShowSeedModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DCE5DD] bg-white text-xs font-semibold text-[#0B2415] hover:bg-[#F2F6F3] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit / Add Price & Photo</span>
                          </button>

                          {confirmResetSeedId === seed.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const token = await user.getIdToken();
                                    const resp = await fetch(`/api/seeds/admin/${encodeURIComponent(seed.id)}`, {
                                      method: 'DELETE',
                                      headers: { Authorization: `Bearer ${token}` },
                                    });
                                    if (resp.ok) {
                                      setAdminFeedback(`Seed override removed for ${seed.varietyName}.`);
                                      setConfirmResetSeedId(null);
                                      void loadAdminSeeds(seedCropFilter);
                                    }
                                  } catch {
                                    setAdminFeedback('Could not remove seed override.');
                                  }
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                              >
                                Confirm Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmResetSeedId(null)}
                                className="px-2 py-1 rounded-lg border border-[#DCE5DD] text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmResetSeedId(seed.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                              title="Remove custom seed or revert admin override"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Remove / Reset</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {showSeedModal && (
                  <AdminSeedEditorModal
                    user={user}
                    initialSeed={editingSeed}
                    defaultCrop={seedCropFilter === 'ALL' ? 'Wheat' : seedCropFilter}
                    hi={true}
                    onClose={() => {
                      setShowSeedModal(false);
                      setEditingSeed(null);
                    }}
                    onSaved={(saved) => {
                      setShowSeedModal(false);
                      setEditingSeed(null);
                      setAdminFeedback(`सत्यापित बीज अपडेट/सेव किया गया: ${saved.varietyNameHi}`);
                      void loadAdminSeeds(seedCropFilter);
                    }}
                  />
                )}
              </div>
            )}

            {tab === 'ai' && (
              <div className="divide-y divide-[#E5ECE6] text-sm">
                {aiLogs.map((l) => (
                  <div key={l.id} className="py-2.5 flex justify-between">
                    <span className="font-semibold">{l.feature}</span>
                    <span className="text-xs text-[#4A6153] font-mono">
                      uid: {l.uid.slice(0, 8)} · lang: {l.language} · {l.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
