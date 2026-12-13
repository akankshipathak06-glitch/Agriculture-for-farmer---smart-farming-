export type LanguageCode = 'en' | 'hi' | 'bho' | 'mr' | 'pa';

export type ModuleId =
  | 'home'
  | 'crop-doctor'
  | 'weather'
  | 'mandi'
  | 'fertilizers'
  | 'crop-recommend'
  | 'seed-compare'
  | 'calculator'
  | 'diary'
  | 'schemes'
  | 'assistant'
  | 'subscription'
  | 'profile'
  | 'admin';

export interface FarmerProfile {
  uid: string;
  fullName: string;
  mobile: string;
  state: string;
  district: string;
  village?: string;
  language: LanguageCode;
  landSizeAcres: number;
  soilType: string;
  mainCrops: string[];
  farmLat: number;
  farmLng: number;
  locationGranted: boolean;
  subscriptionStatus: 'free' | 'active' | 'cancelled';
  subscriptionPlan: string;
  subscriptionExpiresAt: string;
  aiChecksToday: number;
  aiLastCheckDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubscriptionPayment {
  id: string;
  uid: string;
  farmerName: string;
  planName: string;
  amountInr: number;
  paymentMethod: 'UPI' | 'Card' | 'NetBanking';
  transactionRef: string;
  status: 'active' | 'cancelled' | 'expired';
  periodStart: string;
  periodEnd: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DiagnosisRecord {
  id: string;
  uid: string;
  cropName: string;
  issueDetected: string;
  confidence: number;
  severity: 'low' | 'moderate' | 'high';
  summary: string;
  treatment: string;
  safeDosage: string;
  expertNeeded: boolean;
  language: LanguageCode;
  createdAt?: unknown;
}

export interface ProfitCalculation {
  id: string;
  uid: string;
  cropName: string;
  landSizeAcres: number;
  totalInvestment: number;
  estimatedProductionQtl: number;
  expectedPricePerQtl: number;
  totalRevenue: number;
  estimatedProfit: number;
  breakEvenPrice: number;
  createdAt?: unknown;
}

export interface CustomerComplaint {
  id: string;
  uid: string;
  farmerName: string;
  mobile: string;
  orderId: string;
  subject: string;
  message: string;
  status: 'open' | 'in_review' | 'resolved';
  adminResponse: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AgriGuide {
  id: string;
  title: string;
  titleHi: string;
  category: 'organic' | 'chemical' | 'npk' | 'micronutrients' | 'seeds' | 'schedule';
  crop: string;
  npkRatio: string;
  scheduleSummary: string;
  dosageGuide: string;
  applicationMethod: string;
  isOrganic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppNotification {
  id: string;
  targetUid: string;
  title: string;
  message: string;
  category: 'advisory' | 'weather' | 'scheme' | 'subscription' | 'order';
  createdBy: string;
  createdAt?: unknown;
}

export interface AiUsageLog {
  id: string;
  uid: string;
  feature: 'crop_doctor' | 'crop_recommendation' | 'ai_assistant' | 'mandi_search';
  language: LanguageCode;
  status: 'success' | 'error';
  createdAt?: unknown;
}

export type SchemeStatus = 'active' | 'new' | 'upcoming' | 'closed';
export type SchemeLevel = 'Central' | 'State';
export type SchemeCategory =
  | 'Income Support'
  | 'Crop Insurance'
  | 'Credit & Loan'
  | 'Subsidy & Soil'
  | 'Mechanization'
  | 'Seeds & Inputs';

export interface GovtSchemeRecord {
  id: string;
  name: string;
  nameHi: string;
  governmentLevel: SchemeLevel;
  stateName: string;
  districts: string[];
  crops: string[];
  ministry: string;
  ministryHi: string;
  category: SchemeCategory;
  schemeStatus: SchemeStatus;
  applicationStart: string;
  applicationStartHi: string;
  applicationDeadline: string;
  applicationDeadlineHi: string;
  deadlineIso: string;
  benefitSummary: string;
  benefitSummaryHi: string;
  eligibility: string[];
  eligibilityHi: string[];
  notEligible: string[];
  notEligibleHi: string[];
  requiredDocuments: string[];
  requiredDocumentsHi: string[];
  howToApply: string[];
  howToApplyHi: string[];
  officialUrl: string;
  applyUrl: string;
  statusCheckUrl: string;
  sourceName: string;
  lastUpdated: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

