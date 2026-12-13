import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Bug,
  Calculator,
  Camera,
  CheckCircle2,
  ClipboardList,
  Download,
  Droplets,
  FileText,
  Loader2,
  MessageSquare,
  Printer,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  Stethoscope,
  Upload,
  X,
} from 'lucide-react';
import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DiagnosisRecord, FarmerProfile, LanguageCode } from '../types';
import { LANGUAGE_LABELS } from '../data/i18n';
import { SpeakAloudButton, VoiceDictateButton } from './VoiceControls';
import { ResilientImage } from './ResilientImage';
import { PRODUCT_IMAGES } from '../data/agriCatalog';
import { CROP_DOCTOR_SAMPLE_QUESTIONS_HI } from '../data/cropDoctorKnowledge';
import { CalculatorReportSummary, CropDoctorCalculator } from './CropDoctorCalculator';
import {
  FarmerCropContextInfo,
  FarmerInformationForm,
  FertilizerAssessmentResult,
  FertilizerRequirementPanel,
  FollowUpComparisonPanel,
  VerifiedMedicineDirectoryPanel,
  WaterAssessmentResult,
  WaterRequirementPanel,
} from './CropDoctorAssessments';

type DoctorSectionId =
  | 'scanner'
  | 'water'
  | 'fertilizer'
  | 'medicines'
  | 'calculator'
  | 'report'
  | 'chat';

type PhotoSubjectType = 'leaf' | 'full_crop' | 'stem' | 'root' | 'fruit' | 'insect' | 'damaged';

interface ExtendedCropDoctorResult {
  cropDetected: string;
  imageQualityClear: boolean;
  additionalPhotoRequest: string;
  diseaseNameHi: string;
  diseaseNameEn: string;
  insectOrPestName: string;
  issueDetected: string;
  issueType: string;
  confidencePercent: number;
  severity: 'low' | 'moderate' | 'high';
  affectedAreaEstimate: string;
  spreadSpeed: string;
  confirmedObservations: string[];
  aiPossibilities: string[];
  visibleSymptoms: string[];
  possibleCauses: string[];
  explanation: string;
  nutrientAssessment: string;
  waterStressSignals: string;
  organicIpmSummary: string;
  treatmentSteps: string[];
  recommendedActiveIngredient: string;
  safeFertilizerGuidance: string;
  safetyPrecautions: string;
  preventionMethods: string[];
  canRecoverNote: string;
  leavesToMonitor: string;
  reuploadAfterDays: string;
  nextSteps: string[];
  expertInspectionNeeded: boolean;
  expertWarningMessage: string;
  sourceAttribution: string;
}

interface SavedLocalReport {
  id: string;
  createdAtIso: string;
  cropName: string;
  photoType: PhotoSubjectType;
  result: ExtendedCropDoctorResult;
  waterResult?: WaterAssessmentResult | null;
  fertilizerResult?: FertilizerAssessmentResult | null;
  calculatorSummary?: CalculatorReportSummary | null;
}

const LOCAL_PROFILE_KEY = 'aff_crop_doctor_profile_v1';
const LOCAL_REPORTS_KEY = 'aff_crop_doctor_reports_v1';

const PHOTO_SUBJECT_OPTIONS: Array<{ value: PhotoSubjectType; labelHi: string; labelEn: string }> = [
  { value: 'leaf', labelHi: 'पत्ती (Leaf)', labelEn: 'Leaf' },
  { value: 'full_crop', labelHi: 'पूरी फसल (Full Crop)', labelEn: 'Full Crop' },
  { value: 'stem', labelHi: 'पौधे का तना (Stem)', labelEn: 'Plant Stem' },
  { value: 'root', labelHi: 'जड़ (Root)', labelEn: 'Root' },
  { value: 'fruit', labelHi: 'फल / बाली (Fruit/Panicle)', labelEn: 'Fruit / Grain' },
  { value: 'insect', labelHi: 'कीड़ा (Insect/Pest)', labelEn: 'Insect / Pest' },
  { value: 'damaged', labelHi: 'क्षतिग्रस्त भाग (Damaged)', labelEn: 'Damaged Crop' },
];

export function CropDoctorView({
  user,
  profile,
  language,
  onLanguageChange,
  diagnoses,
  canUseAi,
  remainingFreeChecks,
  onOpenSubscription,
  onOpenAuth,
  onDiagnosisSaved,
  initialSection = 'scanner',
}: {
  user: User | null;
  profile: FarmerProfile | null;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  diagnoses: DiagnosisRecord[];
  canUseAi: boolean;
  remainingFreeChecks: number;
  onOpenSubscription: () => void;
  onOpenAuth: () => void;
  onDiagnosisSaved: () => void;
  initialSection?: DoctorSectionId;
}) {
  const isHi = language === 'hi' || language === 'bho';

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [activeSection, setActiveSection] = useState<DoctorSectionId>(initialSection);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  const [photoType, setPhotoType] = useState<PhotoSubjectType>('leaf');
  const [showFarmForm, setShowFarmForm] = useState(false);
  const [savedFormNotice, setSavedFormNotice] = useState(false);

  const [farmInfo, setFarmInfo] = useState<FarmerCropContextInfo>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
      if (raw) {
        return JSON.parse(raw) as FarmerCropContextInfo;
      }
    } catch {
      // Ignore invalid local storage
    }
    return {
      consentToSave: true,
      state: profile?.state || 'Bihar',
      district: profile?.district || 'Patna',
      village: profile?.village || '',
      cropName: profile?.mainCrops?.[0] || '',
      variety: '',
      sowingDate: '',
      cropAgeDays: '',
      landAreaValue: profile?.landSizeAcres ? String(profile.landSizeAcres) : '1',
      landAreaUnit: 'acre',
      soilType: profile?.soilType || 'दोमट मिट्टी (Loamy Soil)',
      irrigationAvailability: 'बोरवेल / पंप उपलब्ध',
      recentRainfall: 'नहीं (सूखा मौसम)',
      previousInputs: '',
      symptomDuration: '',
    };
  });

  useEffect(() => {
    if (profile) {
      setFarmInfo((prev) => ({
        ...prev,
        state: prev.state || profile.state || 'Bihar',
        district: prev.district || profile.district || 'Patna',
        village: prev.village || profile.village || '',
        soilType: prev.soilType || profile.soilType || 'दोमट मिट्टी (Loamy Soil)',
      }));
    }
  }, [profile]);

  const [localReports, setLocalReports] = useState<SavedLocalReport[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_REPORTS_KEY);
      return raw ? (JSON.parse(raw) as SavedLocalReport[]) : [];
    } catch {
      return [];
    }
  });

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraPromptOpen, setCameraPromptOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [cropName, setCropName] = useState(farmInfo.cropName || '');
  const [symptomsText, setSymptomsText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ExtendedCropDoctorResult | null>(null);

  const [waterResult, setWaterResult] = useState<WaterAssessmentResult | null>(null);
  const [fertilizerResult, setFertilizerResult] = useState<FertilizerAssessmentResult | null>(null);
  const [calculatorSummary, setCalculatorSummary] = useState<CalculatorReportSummary | null>(null);
  const [reportSavedBanner, setReportSavedBanner] = useState(false);

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatThread, setChatThread] = useState<Array<{ q: string; a: string }>>([]);

  const handleSaveFarmForm = () => {
    if (farmInfo.consentToSave) {
      localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(farmInfo));
    } else {
      localStorage.removeItem(LOCAL_PROFILE_KEY);
    }
    setSavedFormNotice(true);
    setTimeout(() => setSavedFormNotice(false), 2500);
  };

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setResult(null);
    setReportSavedBanner(false);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPreviewUrl(dataUrl);
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx !== -1) {
        setImageBase64(dataUrl.slice(commaIdx + 1));
      }
      setMimeType(file.type || 'image/jpeg');
    };
    reader.readAsDataURL(file);
  };

  const startLiveCamera = async () => {
    setCameraPromptOpen(false);
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 80);
    } catch {
      setErrorMsg(
        isHi
          ? 'कैमरा अनुमति उपलब्ध नहीं है। आप फ़ोन से पुरानी फोटो अपलोड कर सकते हैं।'
          : 'Camera permission was denied or unavailable. You can upload an existing leaf photo instead.'
      );
    }
  };

  const stopLiveCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1024;
    canvas.height = video.videoHeight || 768;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setPreviewUrl(dataUrl);
      setImageBase64(dataUrl.split(',')[1] || null);
      setMimeType('image/jpeg');
      setResult(null);
      setReportSavedBanner(false);
    }
    stopLiveCamera();
  };

  const saveExtendedReportLocally = (diagData: ExtendedCropDoctorResult) => {
    const nextReport: SavedLocalReport = {
      id: `rep_${Date.now()}`,
      createdAtIso: new Date().toISOString(),
      cropName: diagData.cropDetected || cropName || farmInfo.cropName || 'फसल',
      photoType,
      result: diagData,
      waterResult,
      fertilizerResult,
      calculatorSummary,
    };
    const updated = [nextReport, ...localReports].slice(0, 12);
    setLocalReports(updated);
    try {
      localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(updated));
      setReportSavedBanner(true);
    } catch {
      // Storage quota fallback
    }
  };

  const handleAnalyze = async () => {
    setErrorMsg(null);
    setReportSavedBanner(false);
    if (!canUseAi) {
      onOpenSubscription();
      return;
    }
    if (!imageBase64 && !symptomsText.trim()) {
      setErrorMsg(
        isHi
          ? 'कृपया फसल की फोटो अपलोड करें या लक्षण लिखें / बोलकर बताएं।'
          : 'Please upload a crop photograph or describe the symptoms first.'
      );
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch('/api/ai/crop-doctor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          photoType,
          cropName: cropName.trim() || farmInfo.cropName,
          symptomsText: symptomsText.trim(),
          farmerContext: {
            ...farmInfo,
            cropName: cropName.trim() || farmInfo.cropName,
          },
          language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Crop analysis failed');
      }

      const normalized = {
        ...data,
        confirmedObservations: Array.isArray(data.confirmedObservations) ? data.confirmedObservations : [],
        aiPossibilities: Array.isArray(data.aiPossibilities) ? data.aiPossibilities : [],
        visibleSymptoms: Array.isArray(data.visibleSymptoms) ? data.visibleSymptoms : [],
        possibleCauses: Array.isArray(data.possibleCauses) ? data.possibleCauses : [],
        treatmentSteps: Array.isArray(data.treatmentSteps) ? data.treatmentSteps : [],
        preventionMethods: Array.isArray(data.preventionMethods) ? data.preventionMethods : [],
        nextSteps: Array.isArray(data.nextSteps) ? data.nextSteps : [],
      } as ExtendedCropDoctorResult;

      setResult(normalized);
      saveExtendedReportLocally(normalized);

      if (user) {
        const diagId = `diag_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const sev =
          normalized.severity === 'high' || normalized.severity === 'moderate'
            ? normalized.severity
            : 'low';
        try {
          await addDoc(collection(db, 'diagnoses'), {
            id: diagId,
            uid: user.uid,
            cropName: String(normalized.cropDetected || cropName || 'Crop').slice(0, 80),
            issueDetected: String(
              normalized.diseaseNameHi || normalized.issueDetected || 'Analysis complete'
            ).slice(0, 160),
            confidence: Number(normalized.confidencePercent || 0),
            severity: sev,
            summary: String(normalized.explanation || '').slice(0, 1200),
            treatment: normalized.treatmentSteps.join(' | ').slice(0, 1200),
            safeDosage: String(normalized.safeFertilizerGuidance || '').slice(0, 800),
            expertNeeded: Boolean(normalized.expertInspectionNeeded),
            language,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Could not save diagnosis record:', err);
        }

        const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        try {
          await addDoc(collection(db, 'aiUsageLogs'), {
            id: logId,
            uid: user.uid,
            feature: 'crop_doctor',
            language,
            status: 'success',
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking log
        }

        if (profile && profile.subscriptionStatus !== 'active') {
          const today = new Date().toISOString().slice(0, 10);
          const nextCount =
            profile.aiLastCheckDate === today ? (profile.aiChecksToday || 0) + 1 : 1;
          try {
            await updateDoc(doc(db, 'farmers', user.uid), {
              aiChecksToday: nextCount,
              aiLastCheckDate: today,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `farmers/${user.uid}`);
          }
        }
        onDiagnosisSaved();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to analyze crop sample.');
    } finally {
      setLoading(false);
    }
  };

  const handleAskQuestion = async (questionOverride?: string) => {
    const q = (questionOverride ?? chatInput).trim();
    if (!q) return;
    if (!canUseAi) {
      onOpenSubscription();
      return;
    }
    if (!questionOverride) setChatInput('');
    setChatLoading(true);
    setErrorMsg(null);
    try {
      const prevCtx = result
        ? `Crop: ${result.cropDetected}. Disease: ${result.diseaseNameHi} (${result.diseaseNameEn}). Pest: ${result.insectOrPestName}. Severity: ${result.severity}. Explanation: ${result.explanation}. Organic/IPM: ${result.organicIpmSummary}. Recommended active: ${result.recommendedActiveIngredient}.`
        : `Crop: ${cropName || farmInfo.cropName || 'Not specified'}. District: ${farmInfo.district}, ${farmInfo.state}.`;

      const resp = await fetch('/api/ai/crop-doctor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          followUpQuestion: q,
          language,
          farmerContext: farmInfo,
          previousContext: prevCtx,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Follow-up request failed');
      setChatThread((prev) => [...prev, { q, a: data.answer }]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to get AI response.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleDownloadReport = () => {
    const lines: string[] = [
      '====================================================',
      'AGRICULTURE FOR FARMER – SMART FARMING',
      'AI फसल डॉक्टर — फसल स्वास्थ्य रिपोर्ट (CROP HEALTH REPORT)',
      '====================================================',
      `तारीख (Date): ${new Date().toLocaleString('hi-IN')}`,
      `किसान (Farmer): ${profile?.fullName || 'किसान मित्र'} | स्थान: ${farmInfo.village ? `${farmInfo.village}, ` : ''}${farmInfo.district}, ${farmInfo.state}`,
      `फसल (Crop): ${result?.cropDetected || cropName || farmInfo.cropName || 'अनिर्दिष्ट'} | किस्म: ${farmInfo.variety || '-'} | उम्र: ${farmInfo.cropAgeDays || '-'} दिन`,
      `मिट्टी व सिंचाई: ${farmInfo.soilType} | ${farmInfo.irrigationAvailability}`,
      '',
    ];

    if (result) {
      lines.push(
        `--- फसल रोग व कीट विश्लेषण ---`,
        `बीमारी (हिन्दी): ${result.diseaseNameHi}`,
        `Disease (English): ${result.diseaseNameEn}`,
        `कीट / कीड़ा: ${result.insectOrPestName || 'नहीं दिखा'}`,
        `गंभीरता स्तर (Severity): ${result.severity.toUpperCase()} | अनुमानित विश्वास (AI Confidence): ${Math.round(result.confidencePercent)}%`,
        `प्रभावित हिस्सा: ${result.affectedAreaEstimate} | फैलने की गति: ${result.spreadSpeed}`,
        '',
        `फोटो में पक्का दिखा (Confirmed Observations):`,
        ...result.confirmedObservations.map((x) => `  • ${x}`),
        '',
        `AI संभावनाएं (Possibilities):`,
        ...result.aiPossibilities.map((x) => `  • ${x}`),
        '',
        `संभावित कारण:`,
        ...result.possibleCauses.map((x) => `  • ${x}`),
        '',
        `जैविक / IPM उपचार (पहले प्राथमिकता):`,
        `  ${result.organicIpmSummary}`,
        '',
        `अनुशंसित उपचार चरण:`,
        ...result.treatmentSteps.map((x, idx) => `  ${idx + 1}. ${x}`),
        '',
        `खाद व पोषण मार्गदर्शन: ${result.safeFertilizerGuidance}`,
        `सिंचाई संकेत: ${result.waterStressSignals}`,
        `सुरक्षा व प्रतीक्षा अवधि (PPE & PHI): ${result.safetyPrecautions}`,
        `पुनः जाँच व फॉलो-अप: ${result.reuploadAfterDays} | निगरानी पत्ते: ${result.leavesToMonitor}`,
        `फसल सुधार स्थिति: ${result.canRecoverNote}`,
        `स्रोत / संदर्भ: ${result.sourceAttribution}`,
        ''
      );
    }

    if (waterResult) {
      lines.push(
        `--- पानी / सिंचाई जाँच (क्या मेरी फसल को पानी चाहिए?) ---`,
        `निर्णय: ${waterResult.decisionHeadline}`,
        `विवरण: ${waterResult.reasoningSummary}`,
        `सही समय व तरीका: ${waterResult.recommendedTiming} (${waterResult.recommendedMethod})`,
        ''
      );
    }

    if (fertilizerResult) {
      lines.push(
        `--- खाद एवं पोषण जाँच ---`,
        `चेतावनी: ${fertilizerResult.yellowingCautionNote}`,
        `यूरिया: ${fertilizerResult.ureaRequirement}`,
        `DAP व पोटाश: ${fertilizerResult.dapRequirement} | ${fertilizerResult.potashRequirement}`,
        `सूक्ष्म तत्व: ${fertilizerResult.zincSulphurIronAdvice}`,
        `जैविक खाद: ${fertilizerResult.organicManureAdvice}`,
        ''
      );
    }

    if (calculatorSummary) {
      lines.push(
        `--- खेत के अनुसार दवा कैलकुलेटर सारांश ---`,
        `खेत का क्षेत्रफल: ${calculatorSummary.farmAreaLabel}`,
        `दवा: ${calculatorSummary.medicineName}`,
        `अनुमोदित खुराक: ${calculatorSummary.doseSummary}`,
        `एक टंकी में मात्रा: ${calculatorSummary.perTankQty}`,
        `पूरे खेत की कुल दवा: ${calculatorSummary.totalFieldQty} (कुल घोल: ${calculatorSummary.totalWaterLitres}, टंकी: ${calculatorSummary.tanksNeeded})`,
        `सुरक्षा: ${calculatorSummary.safetySummary}`,
        ''
      );
    }

    lines.push(
      'अस्वीकरण: यह रिपोर्ट AI और कृषि विज्ञान मानकों (ICAR / KVK / CIB&RC) पर आधारित सहायक जानकारी है। गंभीर संक्रमण पर नजदीकी कृषि विज्ञान केंद्र (KVK) विशेषज्ञ से खेत की जाँच अवश्य कराएँ।'
    );

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fasal-swasthya-report-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const quickActions: Array<{
    id: string;
    title: string;
    subtitle: string;
    icon: typeof Camera;
    section: DoctorSectionId;
    onClickExtra?: () => void;
  }> = [
    {
      id: 'photo',
      title: '1. फसल की फोटो खींचें',
      subtitle: 'पत्ती, तना, जड़, फल या कीड़ा',
      icon: Camera,
      section: 'scanner',
      onClickExtra: () => setCameraPromptOpen(true),
    },
    {
      id: 'disease',
      title: '2. बीमारी पहचानें',
      subtitle: 'फफूंदी, झुलसा व जीवाणु रोग',
      icon: Stethoscope,
      section: 'scanner',
      onClickExtra: () => setPhotoType('leaf'),
    },
    {
      id: 'pest',
      title: '3. कीड़े पहचानें',
      subtitle: 'माहू, इल्ली, तना छेदक व भुनगा',
      icon: Bug,
      section: 'scanner',
      onClickExtra: () => setPhotoType('insect'),
    },
    {
      id: 'water',
      title: '4. पानी की जरूरत जाँचें',
      subtitle: 'क्या मेरी फसल को पानी चाहिए?',
      icon: Droplets,
      section: 'water',
    },
    {
      id: 'fertilizer',
      title: '5. खाद और यूरिया जाँचें',
      subtitle: 'फसल को कौन सी खाद चाहिए?',
      icon: Sprout,
      section: 'fertilizer',
    },
    {
      id: 'medicines',
      title: '6. दवा की जानकारी',
      subtitle: 'CIB&RC प्रमाणित सुरक्षित दवा',
      icon: ShieldCheck,
      section: 'medicines',
    },
    {
      id: 'calculator',
      title: '7. खेत दवा कैलकुलेटर',
      subtitle: 'एकड़, बीघा, कट्ठा व टंकी हिसाब',
      icon: Calculator,
      section: 'calculator',
    },
    {
      id: 'report',
      title: '8. फसल स्वास्थ्य रिपोर्ट',
      subtitle: 'सेव करें, डाउनलोड और फॉलो-अप तुलना',
      icon: ClipboardList,
      section: 'report',
    },
    {
      id: 'chat',
      title: '9. AI से सवाल पूछें',
      subtitle: 'बोलकर या लिखकर सरल खेती सलाह',
      icon: MessageSquare,
      section: 'chat',
    },
  ];

  const severityMeta =
    result?.severity === 'high'
      ? {
          label: 'गंभीर (HIGH)',
          bg: 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]',
          bar: 'w-full bg-[#DC2626]',
        }
      : result?.severity === 'moderate'
        ? {
            label: 'मध्यम (MEDIUM)',
            bg: 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]',
            bar: 'w-2/3 bg-[#D97706]',
          }
        : {
            label: 'कम / शुरुआती (LOW)',
            bg: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]',
            bar: 'w-1/3 bg-[#059669]',
          };

  return (
    <div className="space-y-6">
      {/* Header & 9-Option Hindi Launcher Grid */}
      <div className="surface-card rounded-3xl p-5 sm:p-7 space-y-5 border border-[#D4AF37]/35">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#9E781E]">
              Agriculture for Farmer – Smart Farming · ICAR / KVK / CIB&RC मानक आधारित
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2415] mt-0.5 flex items-center gap-2.5">
              <Stethoscope className="w-7 h-7 text-[#063B1A]" />
              <span>AI फसल डॉक्टर (AI Smart Crop Doctor)</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#3E5847] bg-[#F2F6F3] px-3 py-1.5 rounded-xl border border-[#DCE5DD]">
              {profile?.subscriptionStatus === 'active'
                ? 'Pro Unlimited Scans'
                : `आज ${remainingFreeChecks} निःशुल्क AI जाँच शेष`}
            </span>
            <button
              type="button"
              onClick={() => setShowFarmForm((v) => !v)}
              className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#FBF6E8] border border-[#D4AF37] text-[#063B1A] text-xs font-bold cursor-pointer"
            >
              {showFarmForm ? 'फसल विवरण बंद करें ▲' : 'खेत व फसल विवरण भरें ▼'}
            </button>
          </div>
        </div>

        {/* Language Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F2F6F3] rounded-xl">
            {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onLanguageChange(code)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  language === code
                    ? 'bg-[#063B1A] text-[#F3D37A] shadow-sm'
                    : 'text-[#4A6153] hover:text-[#102116]'
                }`}
              >
                {LANGUAGE_LABELS[code]}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#4A6153]">
            ईमानदार AI नियम: फोटो स्पष्ट न हो तो दोबारा फोटो माँगता है · प्रतिबंधित दवा कभी नहीं बताता
          </p>
        </div>

        {/* 9-Button Mobile-First Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {quickActions.map((item) => {
            const Icon = item.icon;
            const isSelected = activeSection === item.section && item.id !== 'photo';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.section);
                  item.onClickExtra?.();
                }}
                className={`flex items-center gap-3 p-3.5 min-h-[58px] rounded-2xl border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#063B1A] text-[#FAF8F2] border-[#D4AF37]'
                    : 'bg-[#FAFBF9] text-[#0B2415] border-[#DDE7DF] hover:border-[#063B1A] hover:bg-[#F2F6F3]'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-[#0D4F25] text-[#F3D37A]'
                      : 'bg-[#EFF5F0] text-[#063B1A]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-snug">{item.title}</p>
                  <p
                    className={`text-[11px] mt-0.5 truncate ${
                      isSelected ? 'text-[#DCEADF]' : 'text-[#4A6153]'
                    }`}
                  >
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Farmer & Crop Information Form */}
      {showFarmForm && (
        <FarmerInformationForm
          language={language}
          info={farmInfo}
          onChange={(next) => {
            setFarmInfo(next);
            if (next.cropName && !cropName) setCropName(next.cropName);
          }}
          onSaveConsentProfile={handleSaveFarmForm}
          savedNotice={savedFormNotice}
        />
      )}

      {/* SECTION 1 / 2 / 3: SMART CROP PHOTO SCANNER & DIAGNOSIS */}
      {activeSection === 'scanner' && (
        <div className="space-y-6">
          <div className="surface-card rounded-3xl p-6 sm:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold text-[#0B2415]">
                    {isHi
                      ? 'स्मार्ट फसल फोटो स्कैनर — पत्ती, तना, जड़, फल या कीड़ा जाँचें'
                      : 'Smart Crop Photo Scanner — Leaf, Stem, Root, Fruit & Insects'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4A6153] mt-1">
                    {isHi
                      ? 'साफ दिन की रोशनी में नज़दीक से फोटो लें। यदि फोटो धुंधली होगी तो डॉक्टर अतिरिक्त फोटो माँगेगा।'
                      : 'Capture a clear, well-lit close-up photograph. If blurry, AI will ask for another angle.'}
                  </p>
                </div>

                {/* Photo Subject Type */}
                <div>
                  <p className="text-xs font-semibold text-[#1E3B29] mb-1.5">
                    आप किस हिस्से की फोटो दे रहे हैं?
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {PHOTO_SUBJECT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPhotoType(opt.value)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl border cursor-pointer ${
                          photoType === opt.value
                            ? 'bg-[#063B1A] text-[#F3D37A] border-[#063B1A]'
                            : 'bg-[#FAFBF9] text-[#2E4637] border-[#D8E3DA] hover:bg-[#EFF5F0]'
                        }`}
                      >
                        {isHi ? opt.labelHi : opt.labelEn}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Big Touch Camera / Upload Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCameraPromptOpen(true)}
                    className="flex items-center justify-center gap-2.5 min-h-[50px] px-5 py-3 bg-[#063B1A] text-[#F3D37A] font-bold text-sm rounded-xl hover:bg-[#0A4D23] transition-colors shadow-sm cursor-pointer"
                  >
                    <Camera className="w-5 h-5" />
                    <span>{isHi ? 'कैमरा से फोटो खींचें' : 'Take Crop Photo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center gap-2.5 min-h-[50px] px-5 py-3 bg-[#F2F6F3] text-[#102116] border border-[#D8E3DA] font-bold text-sm rounded-xl hover:bg-[#E6EFE8] transition-colors cursor-pointer"
                  >
                    <Upload className="w-5 h-5 text-[#063B1A]" />
                    <span>{isHi ? 'गैलरी से फोटो चुनें' : 'Upload Crop Photo'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileSelected(e.target.files?.[0])}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                      {isHi ? 'फसल का नाम (जैसे: धान, गेहूँ, आलू, टमाटर)' : 'Crop Name'}
                    </label>
                    <input
                      type="text"
                      value={cropName}
                      onChange={(e) => {
                        setCropName(e.target.value);
                        setFarmInfo((prev) => ({ ...prev, cropName: e.target.value }));
                      }}
                      placeholder={isHi ? 'जैसे: गेहूँ, धान, टमाटर, मक्का' : 'e.g., Wheat, Paddy, Tomato'}
                      className="w-full px-4 py-2.5 min-h-[44px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
                    />
                  </div>
                  <div className="flex items-end">
                    <VoiceDictateButton
                      language={language}
                      label={isHi ? 'बोलकर लक्षण बताएं' : 'Speak Symptoms'}
                      onTranscript={(t) => setSymptomsText((prev) => (prev ? `${prev} ${t}` : t))}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                    {isHi ? 'फसल में क्या दिक्कत दिख रही है? (लिखें या बोलें)' : 'Describe Visible Symptoms'}
                  </label>
                  <textarea
                    rows={2}
                    value={symptomsText}
                    onChange={(e) => setSymptomsText(e.target.value)}
                    placeholder={
                      isHi
                        ? 'जैसे: निचली पत्तियाँ पीली होकर सूख रही हैं, भूरे धब्बे हैं, या तना में कीड़ा लगा है...'
                        : 'Example: Lower leaves turning yellow with brown spots or stem damage...'
                    }
                    className="w-full px-4 py-2.5 text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
                  />
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleAnalyze()}
                    className="inline-flex items-center justify-center gap-2 min-h-[50px] px-7 py-3 bg-[#063B1A] text-[#F3D37A] font-bold text-sm rounded-xl hover:bg-[#0A4D23] shadow-sm disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>AI फसल जाँच हो रही है...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>{isHi ? 'फसल की जाँच करें' : 'Diagnose Crop Health'}</span>
                      </>
                    )}
                  </button>

                  {!user && (
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="text-xs font-bold text-[#063B1A] underline underline-offset-4 cursor-pointer"
                    >
                      रिपोर्ट खाते में सेव करने के लिए लॉगिन करें
                    </button>
                  )}
                </div>
              </div>

              {/* Preview Image Box */}
              <div className="lg:col-span-5 flex flex-col">
                <div className="relative flex-1 min-h-[260px] rounded-2xl overflow-hidden border border-[#D8E3DA] bg-[#F2F6F3]">
                  {previewUrl ? (
                    <>
                      <img
                        src={previewUrl}
                        alt="Uploaded crop sample"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewUrl(null);
                          setImageBase64(null);
                        }}
                        className="absolute top-3 right-3 p-2 rounded-lg bg-black/70 text-white hover:bg-black cursor-pointer"
                        aria-label="Remove image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <ResilientImage
                      src={PRODUCT_IMAGES.crop_leaf}
                      alt="Farmer inspecting crop leaf in field"
                      className="w-full h-full object-cover"
                      fallbackTitle="फसल फोटो प्रीव्यू"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Rich Honest AI Diagnosis Output */}
          {result && (
            <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6 border border-[#D4AF37]/35">
              {!result.imageQualityClear && (
                <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm space-y-1">
                    <p className="font-bold">फोटो पूरी तरह स्पष्ट नहीं है — पक्की पहचान का दावा नहीं किया जा रहा</p>
                    <p>{result.additionalPhotoRequest}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EEF2EE]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4A6153] mb-1">
                    <span>फसल: {result.cropDetected}</span>
                    <span aria-hidden="true">·</span>
                    <span>फोटो विषय: {photoType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      AI विश्वास: {Math.round(result.confidencePercent)}%
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-[#0B2415]">
                    {result.diseaseNameHi} ({result.diseaseNameEn})
                  </h3>
                  {result.insectOrPestName && (
                    <p className="text-sm font-semibold text-[#9E781E] mt-0.5">
                      संबंधित कीड़ा / कीट: {result.insectOrPestName}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SpeakAloudButton
                    language={language}
                    label="रिपोर्ट सुनें"
                    text={`${result.diseaseNameHi}. गंभीरता ${severityMeta.label}. ${result.explanation}. जैविक सलाह: ${result.organicIpmSummary}`}
                  />
                  <button
                    type="button"
                    onClick={() => setActiveSection('report')}
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-[#063B1A] text-[#F3D37A] text-xs font-bold cursor-pointer"
                  >
                    पूरी रिपोर्ट व डाउनलोड खोलें →
                  </button>
                </div>
              </div>

              {/* Visual Severity Indicator */}
              <div className={`p-4 rounded-2xl border space-y-2 ${severityMeta.bg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
                  <span>रोग/कीट गंभीरता स्तर (Severity): {severityMeta.label}</span>
                  <span>फैलने की गति: {result.spreadSpeed}</span>
                </div>
                <div className="w-full h-2.5 bg-white/80 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${severityMeta.bar}`} />
                </div>
                <p className="text-xs">
                  <strong>प्रभावित हिस्सा:</strong> {result.affectedAreaEstimate} ·{' '}
                  <strong>सुधार संभावना:</strong> {result.canRecoverNote}
                </p>
              </div>

              {/* Confirmed Observations vs AI Possibilities */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#EFF5F0] border border-[#DCE6DE] space-y-2">
                  <h4 className="text-sm font-bold text-[#063B1A]">
                    1. फोटो में साफ़ दिखाई दिए लक्षण (Confirmed Visual Observations)
                  </h4>
                  <ul className="list-disc pl-5 text-xs sm:text-sm text-[#1E3B29] space-y-1">
                    {result.confirmedObservations.map((obs, i) => (
                      <li key={i}>{obs}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-[#FBF6E8] border border-[#D4AF37]/50 space-y-2">
                  <h4 className="text-sm font-bold text-[#9E781E]">
                    2. AI संभावनाएं एवं संभावित कारण (AI Possibilities — 100% गारंटी नहीं)
                  </h4>
                  <ul className="list-disc pl-5 text-xs sm:text-sm text-[#2E4637] space-y-1">
                    {result.aiPossibilities.map((p, i) => (
                      <li key={`p-${i}`}>{p}</li>
                    ))}
                    {result.possibleCauses.map((c, i) => (
                      <li key={`c-${i}`}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Organic IPM First + Treatment Steps + Nutrition + Water */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-1.5">
                    <h4 className="text-sm font-bold text-[#065F46]">
                      पहले जैविक / IPM उपाय अपनाएं (Organic First)
                    </h4>
                    <p className="text-xs sm:text-sm text-[#1E3B29] leading-relaxed">
                      {result.organicIpmSummary}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DDE7DF] space-y-2">
                    <h4 className="text-sm font-bold text-[#0B2415]">
                      आवश्यक उपचार एवं अगले कदम
                    </h4>
                    <ul className="space-y-1.5">
                      {result.treatmentSteps.map((step, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-[#2E4637]">
                          <CheckCircle2 className="w-4 h-4 text-[#063B1A] shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DDE7DF] text-xs sm:text-sm space-y-2">
                    <p>
                      <strong className="text-[#063B1A]">सक्रिय दवा (CIB&RC संदर्भ):</strong>{' '}
                      {result.recommendedActiveIngredient}
                    </p>
                    <p>
                      <strong className="text-[#063B1A]">पोषक तत्व व खाद आकलन:</strong>{' '}
                      {result.nutrientAssessment} · {result.safeFertilizerGuidance}
                    </p>
                    <p>
                      <strong className="text-[#063B1A]">पानी / नमी संकेत:</strong>{' '}
                      {result.waterStressSignals}
                    </p>
                    <p className="text-[#92400E]">
                      <strong>सुरक्षा एवं प्रतीक्षा अवधि (PPE / PHI):</strong>{' '}
                      {result.safetyPrecautions}
                    </p>
                    <p className="text-[11px] text-[#526B5C]">
                      <strong>आधिकारिक स्रोत:</strong> {result.sourceAttribution}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSection('calculator')}
                      className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#FBF6E8] border border-[#D4AF37] text-[#063B1A] text-xs font-bold cursor-pointer"
                    >
                      खेत के लिए दवा मात्रा कैलकुलेट करें →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('water')}
                      className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E3A8A] text-xs font-bold cursor-pointer"
                    >
                      पानी की जरूरत जाँचें
                    </button>
                  </div>
                </div>
              </div>

              {result.expertInspectionNeeded && (
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]">
                  <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-bold">कृषि विज्ञान केंद्र (KVK) विशेषज्ञ सलाह</p>
                    <p className="mt-0.5">{result.expertWarningMessage}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: WATER REQUIREMENT */}
      {activeSection === 'water' && (
        <WaterRequirementPanel
          language={language}
          farmContext={farmInfo}
          imageBase64={imageBase64}
          mimeType={mimeType}
          onAssessmentReady={(res) => setWaterResult(res)}
        />
      )}

      {/* SECTION 5: FERTILIZER & UREA REQUIREMENT */}
      {activeSection === 'fertilizer' && (
        <FertilizerRequirementPanel
          language={language}
          farmContext={farmInfo}
          imageBase64={imageBase64}
          mimeType={mimeType}
          onAssessmentReady={(res) => setFertilizerResult(res)}
        />
      )}

      {/* SECTION 6: VERIFIED MEDICINE DIRECTORY */}
      {activeSection === 'medicines' && (
        <VerifiedMedicineDirectoryPanel
          language={language}
          onSelectForCalculator={() => setActiveSection('calculator')}
        />
      )}

      {/* SECTION 7: FARM AREA & MEDICINE CALCULATOR */}
      {activeSection === 'calculator' && (
        <CropDoctorCalculator
          language={language}
          defaultState={farmInfo.state}
          defaultCrop={cropName || farmInfo.cropName || 'Paddy'}
          defaultPest={result?.diseaseNameHi || result?.insectOrPestName || ''}
          onCalculatedSummary={(summary) => setCalculatorSummary(summary)}
        />
      )}

      {/* SECTION 8: COMPLETE CROP HEALTH REPORT + DOWNLOAD + FOLLOW-UP COMPARISON */}
      {activeSection === 'report' && (
        <div className="space-y-6">
          <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-5 border border-[#D4AF37]/40">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF2EE]">
              <div>
                <p className="text-xs font-bold text-[#9E781E]">COMPLETE FIELD SUMMARY</p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#0B2415] flex items-center gap-2">
                  <FileText className="w-6 h-6 text-[#063B1A]" />
                  <span>फसल स्वास्थ्य रिपोर्ट (Crop Health Report)</span>
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {result && (
                  <button
                    type="button"
                    onClick={() => saveExtendedReportLocally(result)}
                    className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#FBF6E8] border border-[#D4AF37] text-[#063B1A] text-xs font-bold cursor-pointer"
                  >
                    {reportSavedBanner ? 'रिपोर्ट सेव हो गई ✓' : 'रिपोर्ट सेव करें'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#063B1A] text-[#F3D37A] text-xs font-bold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>रिपोर्ट डाउनलोड करें (.txt)</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#FAFBF9] border border-[#D8E3DA] text-[#0B2415] text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>प्रिंट / PDF</span>
                </button>
              </div>
            </div>

            {!result && !waterResult && !fertilizerResult && !calculatorSummary ? (
              <div className="p-6 rounded-2xl bg-[#FAFBF9] border border-[#DDE7DF] text-center space-y-3">
                <p className="text-sm font-semibold text-[#1E3B29]">
                  अभी कोई नई फसल जांच नहीं की गई है। पहले फोटो स्कैन करें या पानी/खाद/दवा कैलकुलेटर चलाएं।
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection('scanner')}
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#063B1A] text-[#F3D37A] text-xs font-bold cursor-pointer"
                >
                  फसल फोटो स्कैन खोलें
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DDE7DF] space-y-1.5">
                  <p className="font-bold text-[#063B1A]">फसल व किसान विवरण</p>
                  <p>
                    <strong>फसल:</strong> {result?.cropDetected || cropName || farmInfo.cropName || 'अनिर्दिष्ट'} ·{' '}
                    <strong>स्थान:</strong> {farmInfo.district}, {farmInfo.state}
                  </p>
                  {result && (
                    <>
                      <p>
                        <strong>पहचानी गई समस्या:</strong> {result.diseaseNameHi} ({result.diseaseNameEn})
                      </p>
                      <p>
                        <strong>कीट / कीड़ा:</strong> {result.insectOrPestName || 'कोई प्रमुख कीट नहीं'}
                      </p>
                      <p>
                        <strong>गंभीरता व विश्वास:</strong> {result.severity.toUpperCase()} ({Math.round(result.confidencePercent)}%)
                      </p>
                      <p>
                        <strong>दोबारा फोटो कब डालें:</strong> {result.reuploadAfterDays} (निगरानी: {result.leavesToMonitor})
                      </p>
                    </>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DDE7DF] space-y-1.5">
                  <p className="font-bold text-[#063B1A]">उपचार, खाद, सिंचाई व सुरक्षा सारांश</p>
                  {result && (
                    <>
                      <p>
                        <strong>जैविक / IPM सलाह:</strong> {result.organicIpmSummary}
                      </p>
                      <p>
                        <strong>खाद सलाह:</strong> {result.safeFertilizerGuidance}
                      </p>
                      <p className="text-[#92400E]">
                        <strong>सुरक्षा / PHI:</strong> {result.safetyPrecautions}
                      </p>
                    </>
                  )}
                  {waterResult && (
                    <p>
                      <strong>सिंचाई स्थिति:</strong> {waterResult.decisionHeadline}
                    </p>
                  )}
                  {fertilizerResult && (
                    <p>
                      <strong>यूरिया आकलन:</strong> {fertilizerResult.ureaRequirement}
                    </p>
                  )}
                  {calculatorSummary && (
                    <p>
                      <strong>दवा कैलकुलेटर:</strong> {calculatorSummary.medicineName} — प्रति टंकी{' '}
                      {calculatorSummary.perTankQty} · कुल {calculatorSummary.totalFieldQty}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Follow-up Before vs After Comparison */}
            <FollowUpComparisonPanel
              language={language}
              previousImageBase64={imageBase64}
              previousMimeType={mimeType}
              previousIssueSummary={
                result ? `${result.cropDetected}: ${result.diseaseNameHi} (${result.severity})` : cropName
              }
            />
          </div>

          {/* Local Saved Reports + Cloud Diagnoses */}
          {(localReports.length > 0 || (user && diagnoses.length > 0)) && (
            <div className="surface-card rounded-3xl p-6 space-y-4">
              <h3 className="text-base font-bold text-[#0B2415]">पिछली सेव की गई फसल रिपोर्ट</h3>
              <div className="divide-y divide-[#EEF2EE]">
                {localReports.slice(0, 5).map((r) => (
                  <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#4A6153]">
                        {new Date(r.createdAtIso).toLocaleDateString('hi-IN')} · {r.cropName} ·{' '}
                        {Math.round(r.result.confidencePercent)}% विश्वास
                      </p>
                      <p className="text-sm font-bold text-[#0B2415]">
                        {r.result.diseaseNameHi} ({r.result.severity.toUpperCase()})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setResult(r.result);
                        setCropName(r.cropName);
                        setActiveSection('scanner');
                      }}
                      className="px-3.5 py-2 text-xs font-bold rounded-xl bg-[#EFF5F0] text-[#063B1A] cursor-pointer"
                    >
                      रिपोर्ट देखें
                    </button>
                  </div>
                ))}

                {user &&
                  diagnoses.slice(0, 5).map((d) => (
                    <div key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#4A6153]">
                          क्लाउड सेव · {d.cropName} · {Math.round(d.confidence)}% · {d.severity.toUpperCase()}
                        </p>
                        <p className="text-sm font-semibold text-[#102116]">{d.issueDetected}</p>
                      </div>
                      <SpeakAloudButton language={language} text={`${d.issueDetected}. ${d.summary}`} />
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 9: INTERACTIVE AI CROP DOCTOR HINDI CHAT */}
      {activeSection === 'chat' && (
        <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-5 border border-[#D4AF37]/35">
          <div className="pb-4 border-b border-[#EEF2EE]">
            <p className="text-xs font-bold text-[#9E781E]">
              आवाज़ या लिखकर पूछें · अपनी पिछली जांच और खेत विवरण से जुड़ा उत्तर
            </p>
            <h3 className="text-xl sm:text-2xl font-bold text-[#0B2415] mt-1 flex items-center gap-2">
              <Bot className="w-6 h-6 text-[#063B1A]" />
              <span>AI फसल डॉक्टर से सवाल पूछें</span>
            </h3>
          </div>

          {/* Preset Hindi Farmer Questions */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#2E4637]">
              सीधे सवाल चुनें (एक टैप में पूछें):
            </p>
            <div className="flex flex-wrap gap-2">
              {CROP_DOCTOR_SAMPLE_QUESTIONS_HI.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={chatLoading}
                  onClick={() => void handleAskQuestion(q)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#FAFBF9] border border-[#D8E3DA] text-[#063B1A] hover:bg-[#EFF5F0] hover:border-[#063B1A] cursor-pointer text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {chatThread.length > 0 && (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {chatThread.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#DCE5DD] space-y-2">
                  <p className="text-xs font-bold text-[#063B1A]">किसान सवाल: {item.q}</p>
                  <p className="text-sm text-[#14241B] whitespace-pre-line leading-relaxed">
                    {item.a}
                  </p>
                  <SpeakAloudButton language={language} text={item.a} label="उत्तर सुनें" />
                </div>
              ))}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleAskQuestion()}
              placeholder="अपना सवाल हिन्दी या भोजपुरी में लिखें..."
              className="flex-1 min-w-[220px] px-4 py-3 min-h-[48px] text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
            <VoiceDictateButton
              language={language}
              label="बोलकर पूछें"
              onTranscript={(t) => setChatInput(t)}
            />
            <button
              type="button"
              disabled={chatLoading || !chatInput.trim()}
              onClick={() => void handleAskQuestion()}
              className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] bg-[#063B1A] text-[#F3D37A] text-sm font-bold rounded-xl hover:bg-[#0A4D23] disabled:opacity-50 cursor-pointer"
            >
              {chatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>पूछें</span>
            </button>
          </div>
        </div>
      )}

      {/* Camera Permission Prompt Modal */}
      {cameraPromptOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 border border-[#E1E8E2] shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-[#102116]">कैमरा अनुमति (Camera Permission)</h3>
            <p className="text-sm text-[#4A6153]">
              Agriculture for Farmer ऐप केवल आपकी फसल की फोटो लेने के लिए कैमरा का उपयोग करेगा। आपकी फोटो सुरक्षित रहती है।
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCameraPromptOpen(false)}
                className="px-4 py-2.5 text-sm font-semibold text-[#4A6153] cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="button"
                onClick={() => void startLiveCamera()}
                className="px-5 py-2.5 bg-[#063B1A] text-[#F3D37A] text-sm font-bold rounded-xl cursor-pointer"
              >
                कैमरा चालू करें
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Camera Capture Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white rounded-3xl overflow-hidden shadow-2xl">
            <div className="p-4 flex items-center justify-between border-b border-[#E1E8E2]">
              <span className="font-bold text-sm text-[#102116]">
                प्रभावित फसल भाग को फ्रेम में रखें
              </span>
              <button
                type="button"
                onClick={stopLiveCamera}
                className="p-1.5 rounded-lg hover:bg-[#F2F6F3] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <video ref={videoRef} className="w-full aspect-[4/3] bg-black object-cover" playsInline />
            <div className="p-4 flex justify-center">
              <button
                type="button"
                onClick={captureFromCamera}
                className="px-6 py-3 bg-[#063B1A] text-[#F3D37A] font-bold text-sm rounded-xl cursor-pointer"
              >
                फोटो खींचें (Capture Photo)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
