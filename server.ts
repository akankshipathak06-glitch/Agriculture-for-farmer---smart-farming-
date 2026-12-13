import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  findLocalIndianPlaceMatches,
  INDIA_STATES_AND_UTS,
} from './src/data/indiaLocations';
import {
  BUILTIN_SEED_CATALOG,
  CROP_MSP_BENCHMARKS,
  LOCAL_KATHA_BIGHA_PRESETS,
  SEED_CROP_LIST,
  SeedCropCategory,
  SeedVarietyRecord,
} from './src/data/seedCatalog';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getLanguageName(lang: string): string {
  if (lang === 'hi') return 'Hindi (Devanagari script, simple respectful farmer-friendly Hindi)';
  if (lang === 'bho')
    return 'Bhojpuri (Devanagari script, warm, natural, respectful rural Bhojpuri spoken by farmers in Uttar Pradesh & Bihar, e.g. using "रउआ", "फसल के पत्ती", "खाद", "दवाई", easy to understand)';
  if (lang === 'mr') return 'Marathi (Devanagari script, simple respectful farmer-friendly Marathi)';
  if (lang === 'pa') return 'Punjabi (Gurmukhi script, simple respectful farmer-friendly Punjabi)';
  return 'English (simple, clear, practical Indian English)';
}

// Official Government of India MSP Reference Rates (INR / Quintal) for baseline comparison
const OFFICIAL_MSP_REFERENCE: Record<
  string,
  { msp: number; season: string; seasonHi: string; note: string; noteHi: string }
> = {
  Wheat: {
    msp: 2425,
    season: 'Rabi 2025-26',
    seasonHi: 'रबी 2025-26',
    note: 'Govt of India CACP Official MSP',
    noteHi: 'भारत सरकार (CACP) आधिकारिक MSP',
  },
  'Paddy / Rice': {
    msp: 2300,
    season: 'Kharif Common Paddy',
    seasonHi: 'खरीफ सामान्य धान',
    note: 'Govt of India CACP Official MSP',
    noteHi: 'भारत सरकार (CACP) आधिकारिक MSP',
  },
  Rice: {
    msp: 2300,
    season: 'Kharif Common',
    seasonHi: 'खरीफ सामान्य धान',
    note: 'Govt of India CACP Official MSP',
    noteHi: 'भारत सरकार (CACP) आधिकारिक MSP',
  },
  Maize: {
    msp: 2225,
    season: 'Kharif',
    seasonHi: 'खरीफ मक्का',
    note: 'Govt of India CACP Official MSP',
    noteHi: 'भारत सरकार (CACP) आधिकारिक MSP',
  },
  Mustard: {
    msp: 5950,
    season: 'Rabi 2025-26',
    seasonHi: 'रबी 2025-26 सरसों',
    note: 'Govt of India CACP Official MSP',
    noteHi: 'भारत सरकार (CACP) आधिकारिक MSP',
  },
  Potato: {
    msp: 0,
    season: 'Horticulture (No MSP)',
    seasonHi: 'बागवानी फसल (MSP नहीं)',
    note: 'Market-determined crop',
    noteHi: 'बाजार आधारित भाव',
  },
  Onion: {
    msp: 0,
    season: 'Horticulture (No MSP)',
    seasonHi: 'बागवानी फसल (MSP नहीं)',
    note: 'Market-determined crop',
    noteHi: 'बाजार आधारित भाव',
  },
  Tomato: {
    msp: 0,
    season: 'Horticulture (No MSP)',
    seasonHi: 'बागवानी फसल (MSP नहीं)',
    note: 'Market-determined crop',
    noteHi: 'बाजार आधारित भाव',
  },
  Pulses: {
    msp: 7550,
    season: 'Tur / Arhar MSP',
    seasonHi: 'अरहर / दलहन MSP',
    note: 'Govt of India CACP Official MSP',
    noteHi: 'भारत सरकार (CACP) आधिकारिक MSP',
  },
  'Fruits & Vegetables': {
    msp: 0,
    season: 'Horticulture',
    seasonHi: 'बागवानी फसल',
    note: 'Market-determined crop',
    noteHi: 'बाजार आधारित भाव',
  },
};

const app = express();
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'agriculture-for-farmer-smart-farming' });
});

// 1. AI Smart Crop Doctor (Vision Analysis + Farmer Context + Follow-up Chat)
app.post('/api/ai/crop-doctor', async (req, res) => {
  try {
    const {
      imageBase64,
      mimeType,
      cropName,
      symptomsText,
      photoType = 'leaf',
      farmerContext,
      language = 'hi',
      followUpQuestion,
      previousContext,
    } = req.body ?? {};

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    if (followUpQuestion) {
      const ctxSummary = farmerContext
        ? `Farmer Farm Info: State=${farmerContext.state || 'Bihar'}, District=${farmerContext.district || ''}, Crop=${farmerContext.cropName || ''}, Age=${farmerContext.cropAgeDays || ''} days, Soil=${farmerContext.soilType || ''}, Area=${farmerContext.landAreaValue || ''} ${farmerContext.landAreaUnit || ''}, Irrigation=${farmerContext.irrigationAvailability || ''}, RecentRain=${farmerContext.recentRainfall || ''}.`
        : '';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${ctxSummary}\nPrevious Crop Doctor Report:\n${previousContext || 'None'}\n\nFarmer follow-up question: ${followUpQuestion}`,
        config: {
          systemInstruction: `You are an expert Indian Agronomist & Plant Pathologist (ICAR/KVK standard) assisting farmers in simple Hindi (or the exact language the farmer asks in: Hindi, English, Bhojpuri, Marathi, Punjabi). Default language: ${targetLang}.
Safety & Honesty Rules:
1. Never recommend banned/Class-I hazardous pesticides in India (never monocrotophos, phorate, endosulfan, carbofuran, methyl parathion).
2. Never recommend urea blindly just for yellow leaves—explain disease/waterlogging/root damage possibilities too.
3. Never guarantee 100% accuracy or guaranteed recovery from photos alone.
4. For dosage questions, advise verifying exact crop-specific CIB&RC bottle label and using the Farm Area Calculator or consulting KVK if uncertain.`,
        },
      });

      res.json({ answer: response.text || 'Unable to generate follow-up response.' });
      return;
    }

    if (!imageBase64 && !symptomsText) {
      res.status(400).json({ error: 'कृपया फसल की फोटो अपलोड करें या लक्षण लिखें / बोलें।' });
      return;
    }

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: imageBase64,
        },
      });
    }

    const farmInfoBlock = farmerContext
      ? `Farmer Information Form:
- State/District/Village: ${farmerContext.state || 'Bihar'}, ${farmerContext.district || 'Patna'}, ${farmerContext.village || 'Not specified'}
- Crop & Variety: ${cropName || farmerContext.cropName || 'Auto-detect'} (${farmerContext.variety || 'Variety unknown'})
- Sowing Date / Crop Age: ${farmerContext.sowingDate || 'Unknown'} (${farmerContext.cropAgeDays || 'Unknown'} days)
- Land Area & Soil: ${farmerContext.landAreaValue || 'Unknown'} ${farmerContext.landAreaUnit || ''}, Soil: ${farmerContext.soilType || 'Not specified'}
- Irrigation & Recent Rain: ${farmerContext.irrigationAvailability || 'Unknown'}, Recent Rain: ${farmerContext.recentRainfall || 'Unknown'}
- Previous Fertilizers/Medicines: ${farmerContext.previousInputs || 'None reported'}
- Symptom Duration: ${farmerContext.symptomDuration || 'Not specified'}`
      : `Crop specified: ${cropName || 'Auto-detect'}`;

    parts.push({
      text: `Analyze this ${photoType} crop sample as an Indian Plant Pathologist & Agronomist.
${farmInfoBlock}
Farmer Symptoms/Notes: ${symptomsText || 'None provided'}

Respond strictly in JSON matching the schema. Write all human-readable values in ${targetLang} (except diseaseNameEn which must be in English, and severity which must be exactly 'low', 'moderate', or 'high').
Rules:
- Clearly separate visual observations (confirmedObservations) from AI possibilities (aiPossibilities). Never claim 100% certainty from a single photo.
- If the photo is blurry, dark, too far away, or non-crop: set imageQualityClear=false, confidencePercent < 55, expertInspectionNeeded=true, and in additionalPhotoRequest tell the farmer exactly what photo to re-upload (e.g. close-up of leaf underside, stem base, or roots).
- Never decide water requirement solely from a leaf photo; note soil moisture must be checked.
- Never recommend urea merely because leaves look yellow; consider disease, root damage, waterlogging, and nutrients (N, P, K, S, Zn, Fe).
- Prioritize Organic / IPM (Neem oil 1500 ppm, Trichoderma, field sanitation, crop rotation) BEFORE chemical options, and only suggest CIB&RC-registered crop-approved Indian formulations with PPE & Pre-Harvest Interval (PHI) warnings.`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction: `You are AI फसल डॉक्टर (AI Smart Crop Doctor) aligned with ICAR, State Agricultural Universities (SAUs), KVKs, and CIB&RC India registered pesticide guidelines.
Never recommend banned chemicals (Monocrotophos, Endosulfan, Phorate, Carbofuran, Methyl Parathion). Never suggest mixing incompatible chemicals. Never claim 100% diagnostic certainty or guarantee crop recovery.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cropDetected: { type: Type.STRING },
            imageQualityClear: { type: Type.BOOLEAN },
            additionalPhotoRequest: { type: Type.STRING },
            diseaseNameHi: { type: Type.STRING },
            diseaseNameEn: { type: Type.STRING },
            insectOrPestName: { type: Type.STRING },
            issueDetected: { type: Type.STRING },
            issueType: { type: Type.STRING },
            confidencePercent: { type: Type.NUMBER },
            severity: { type: Type.STRING },
            affectedAreaEstimate: { type: Type.STRING },
            spreadSpeed: { type: Type.STRING },
            confirmedObservations: { type: Type.ARRAY, items: { type: Type.STRING } },
            aiPossibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
            visibleSymptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
            possibleCauses: { type: Type.ARRAY, items: { type: Type.STRING } },
            explanation: { type: Type.STRING },
            nutrientAssessment: { type: Type.STRING },
            waterStressSignals: { type: Type.STRING },
            organicIpmSummary: { type: Type.STRING },
            treatmentSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedActiveIngredient: { type: Type.STRING },
            safeFertilizerGuidance: { type: Type.STRING },
            safetyPrecautions: { type: Type.STRING },
            preventionMethods: { type: Type.ARRAY, items: { type: Type.STRING } },
            canRecoverNote: { type: Type.STRING },
            leavesToMonitor: { type: Type.STRING },
            reuploadAfterDays: { type: Type.STRING },
            nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
            expertInspectionNeeded: { type: Type.BOOLEAN },
            expertWarningMessage: { type: Type.STRING },
            sourceAttribution: { type: Type.STRING },
          },
          required: [
            'cropDetected',
            'imageQualityClear',
            'additionalPhotoRequest',
            'diseaseNameHi',
            'diseaseNameEn',
            'insectOrPestName',
            'issueDetected',
            'issueType',
            'confidencePercent',
            'severity',
            'affectedAreaEstimate',
            'spreadSpeed',
            'confirmedObservations',
            'aiPossibilities',
            'visibleSymptoms',
            'possibleCauses',
            'explanation',
            'nutrientAssessment',
            'waterStressSignals',
            'organicIpmSummary',
            'treatmentSteps',
            'recommendedActiveIngredient',
            'safeFertilizerGuidance',
            'safetyPrecautions',
            'preventionMethods',
            'canRecoverNote',
            'leavesToMonitor',
            'reuploadAfterDays',
            'nextSteps',
            'expertInspectionNeeded',
            'expertWarningMessage',
            'sourceAttribution',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    res.json(parsed);
  } catch (err) {
    console.error('Crop Doctor error:', err);
    const message = err instanceof Error ? err.message : 'AI analysis failed';
    res.status(500).json({ error: message });
  }
});

// 1b. Follow-up Before/After Crop Photo Comparison
app.post('/api/ai/crop-doctor-compare', async (req, res) => {
  try {
    const {
      previousImageBase64,
      previousMimeType = 'image/jpeg',
      newImageBase64,
      newMimeType = 'image/jpeg',
      previousIssueSummary = '',
      treatmentApplied = '',
      daysSinceTreatment = '',
      language = 'hi',
    } = req.body ?? {};

    if (!newImageBase64) {
      res.status(400).json({ error: 'कृपया फॉलो-अप तुलना के लिए नई फोटो अपलोड करें।' });
      return;
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (previousImageBase64) {
      parts.push({
        inlineData: { mimeType: previousMimeType, data: previousImageBase64 },
      });
    }
    parts.push({
      inlineData: { mimeType: newMimeType, data: newImageBase64 },
    });
    parts.push({
      text: `Compare the previous crop condition (${previousIssueSummary || 'Not specified'}) with the new follow-up photograph taken after ${daysSinceTreatment || 'a few'} days. Treatment applied: ${treatmentApplied || 'Not specified'}.
Write all text values in ${targetLang}. Set comparisonStatus strictly to one of: 'improved', 'unchanged', 'worsening', 'inconclusive'.
IMPORTANT: Never claim complete recovery solely from image differences; explain visual differences honestly and note whether KVK expert field inspection is needed.`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction:
          'You are an Indian Plant Pathologist evaluating crop follow-up photos honestly. Never claim full crop recovery from a photo alone.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            comparisonStatus: { type: Type.STRING },
            statusLabelHi: { type: Type.STRING },
            visualChangesObserved: { type: Type.ARRAY, items: { type: Type.STRING } },
            comparisonSummary: { type: Type.STRING },
            expertInspectionNeeded: { type: Type.BOOLEAN },
            nextActionAdvice: { type: Type.STRING },
          },
          required: [
            'comparisonStatus',
            'statusLabelHi',
            'visualChangesObserved',
            'comparisonSummary',
            'expertInspectionNeeded',
            'nextActionAdvice',
          ],
        },
      },
    });

    res.json(JSON.parse((response.text || '{}').trim()));
  } catch (err) {
    console.error('Crop comparison error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Follow-up comparison failed',
    });
  }
});

// 1c. Water Requirement Detection ("क्या मेरी फसल को पानी चाहिए?")
app.post('/api/ai/crop-water-check', async (req, res) => {
  try {
    const {
      cropName,
      cropAgeDays,
      growthStage,
      soilType,
      soilMoistureFeel,
      recentRainfall,
      weatherForecastSummary,
      lastIrrigationDaysAgo,
      visibleStressSigns,
      imageBase64,
      mimeType,
      language = 'hi',
    } = req.body ?? {};

    if (!cropName || !soilMoistureFeel) {
      res.status(400).json({
        error: 'कृपया फसल का नाम और खेत की मिट्टी की नमी की स्थिति चुनें (केवल फोटो से पानी तय नहीं किया जाता)।',
      });
      return;
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (imageBase64) {
      parts.push({ inlineData: { mimeType: mimeType || 'image/jpeg', data: imageBase64 } });
    }
    parts.push({
      text: `Assess irrigation requirement ("क्या मेरी फसल को पानी चाहिए?"):
- Crop: ${cropName}, Age: ${cropAgeDays || 'Not specified'} days, Growth Stage: ${growthStage || 'Not specified'}
- Soil Type: ${soilType || 'Not specified'}
- Farmer-reported Soil Moisture (hand-feel test 3-4 inch deep): ${soilMoistureFeel}
- Recent Rainfall: ${recentRainfall || 'None reported'}
- Weather Forecast Context: ${weatherForecastSummary || 'Check local district forecast'}
- Last Irrigation: ${lastIrrigationDaysAgo || 'Not specified'} days ago
- Visible plant signs: ${visibleStressSigns || 'None'}

Respond in JSON in ${targetLang}. Set decision strictly to one of: 'irrigate_now', 'delay_irrigation', 'drain_excess_water', 'check_soil_first'.
Always warn never to decide irrigation from a leaf photo alone without checking 3-4 inch root-zone soil moisture and local rain forecast.`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction:
          'You are an ICAR-trained Indian Irrigation & Water Management Specialist. Never determine water need solely from a photograph; ground advice on soil moisture feel test, growth stage, soil type, and rainfall forecast.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            decision: { type: Type.STRING },
            decisionHeadline: { type: Type.STRING },
            reasoningSummary: { type: Type.STRING },
            overwateringSigns: { type: Type.STRING },
            underwateringSigns: { type: Type.STRING },
            recommendedTiming: { type: Type.STRING },
            recommendedMethod: { type: Type.STRING },
            waterConservationAdvice: { type: Type.ARRAY, items: { type: Type.STRING } },
            photoLimitationNotice: { type: Type.STRING },
          },
          required: [
            'decision',
            'decisionHeadline',
            'reasoningSummary',
            'overwateringSigns',
            'underwateringSigns',
            'recommendedTiming',
            'recommendedMethod',
            'waterConservationAdvice',
            'photoLimitationNotice',
          ],
        },
      },
    });

    res.json(JSON.parse((response.text || '{}').trim()));
  } catch (err) {
    console.error('Water check error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Water check failed',
    });
  }
});

// 1d. Fertilizer & Urea Requirement ("फसल को कौन सी खाद चाहिए?")
app.post('/api/ai/crop-fertilizer-check', async (req, res) => {
  try {
    const {
      cropName,
      growthStage,
      soilType,
      soilHealthCardInfo,
      previousFertilizers,
      visibleDeficiencySymptoms,
      irrigationCondition,
      state = 'Bihar',
      imageBase64,
      mimeType,
      language = 'hi',
    } = req.body ?? {};

    if (!cropName) {
      res.status(400).json({ error: 'कृपया फसल का नाम दर्ज करें।' });
      return;
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (imageBase64) {
      parts.push({ inlineData: { mimeType: mimeType || 'image/jpeg', data: imageBase64 } });
    }
    parts.push({
      text: `Assess crop nutrient & fertilizer requirement ("फसल को कौन सी खाद चाहिए?"):
- State: ${state}, Crop: ${cropName}, Growth Stage: ${growthStage || 'Not specified'}
- Soil Type: ${soilType || 'Not specified'}
- Soil Health Card (SHC) Data: ${soilHealthCardInfo || 'Not provided — advise testing at nearby Krishi Vigyan Kendra / Soil Lab'}
- Previous Fertilizer Applications: ${previousFertilizers || 'None reported'}
- Visible Deficiency / Leaf Symptoms: ${visibleDeficiencySymptoms || 'None reported'}
- Irrigation Condition: ${irrigationCondition || 'Not specified'}

CRITICAL RULE: Do NOT recommend Urea blindly just because leaves are yellow! Explicitly check and explain alternative causes of yellowing (fungal/viral disease, waterlogging, poor drainage, root damage, Sulphur/Zinc/Iron deficiency).
Evaluate possibilities for: Nitrogen (Urea), Phosphorus (DAP), Potassium (MOP), Sulphur, Zinc, Iron & other micronutrients, plus Organic Manure (FYM/Vermicompost).
Respond in JSON in ${targetLang}.`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction:
          'You are an ICAR Soil Science & Crop Nutrition Agronomist. Give soil-test and crop-stage-specific NPK, Sulphur, Zinc, Iron, and Organic Manure guidance. Never blindly prescribe Urea for yellow leaves without warning about waterlogging, root damage, or diseases.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            yellowingCautionNote: { type: Type.STRING },
            nutrientDeficiencyClues: { type: Type.ARRAY, items: { type: Type.STRING } },
            ureaRequirement: { type: Type.STRING },
            dapRequirement: { type: Type.STRING },
            potashRequirement: { type: Type.STRING },
            zincSulphurIronAdvice: { type: Type.STRING },
            organicManureAdvice: { type: Type.STRING },
            stageSpecificSchedule: { type: Type.ARRAY, items: { type: Type.STRING } },
            soilHealthCardAdvice: { type: Type.STRING },
          },
          required: [
            'yellowingCautionNote',
            'nutrientDeficiencyClues',
            'ureaRequirement',
            'dapRequirement',
            'potashRequirement',
            'zincSulphurIronAdvice',
            'organicManureAdvice',
            'stageSpecificSchedule',
            'soilHealthCardAdvice',
          ],
        },
      },
    });

    res.json(JSON.parse((response.text || '{}').trim()));
  } catch (err) {
    console.error('Fertilizer check error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Fertilizer check failed',
    });
  }
});

// 1e. AI Best Seed Comparison & Economic Risk Analysis
app.post('/api/ai/seed-comparison-analysis', async (req, res) => {
  try {
    const {
      state = 'Bihar',
      district = 'Patna',
      soilType = 'दोमट मिट्टी',
      waterAvailability = 'सामान्य सिंचाई',
      areaSummary = '1 एकड़',
      cropType = 'Wheat',
      seedsSummary = [],
      language = 'hi',
    } = req.body ?? {};

    if (!Array.isArray(seedsSummary) || seedsSummary.length < 2) {
      res.status(400).json({
        error: 'तुलना विश्लेषण के लिए कम से कम 2 बीज किस्मों का डेटा चुनें।',
      });
      return;
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze this farmer's seed comparison carefully and impartially:
Location: ${district}, ${state}
Soil Type: ${soilType}
Water Availability: ${waterAvailability}
Field Area: ${areaSummary}
Crop: ${cropType}

Compared Seeds & Calculated Economics (Farmer's Field):
${JSON.stringify(seedsSummary, null, 2)}

Provide honest, unbiased agronomic and financial risk analysis in JSON in ${targetLang}.
STRICT RULES:
1. NEVER favor any private company or seed brand via hidden ranking or promotion.
2. NEVER automatically declare the highest-yield seed as the most profitable—weigh seed & cultivation investment, irrigation cost/water risk, verified vs unverified disease resistance, local soil, and market price volatility.
3. Explicitly note which fields were marked unverified / farmer-estimated.
4. Always state clearly that all yield, revenue, and profit values are estimates, NOT guaranteed returns.`,
      config: {
        systemInstruction:
          'You are an impartial ICAR / Krishi Vigyan Kendra Agricultural Economist & Seed Specialist. Compare seed varieties strictly on farmer-entered economics, water demand, verified disease tolerance, and financial risk. Never guarantee profits or favor any commercial seed brand.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lowestInitialCostSeed: { type: Type.STRING },
            highestProductionSeed: { type: Type.STRING },
            higherEstimatedProfitSeed: { type: Type.STRING },
            higherInvestmentSeed: { type: Type.STRING },
            higherIrrigationNeedSeed: { type: Type.STRING },
            betterVerifiedDiseaseResistanceSeed: { type: Type.STRING },
            lowerFinancialRiskOption: { type: Type.STRING },
            balancedRecommendationSummary: { type: Type.STRING },
            scenarioGuidance: {
              type: Type.OBJECT,
              properties: {
                lowScenarioAdvice: { type: Type.STRING },
                normalScenarioAdvice: { type: Type.STRING },
                highScenarioAdvice: { type: Type.STRING },
              },
              required: ['lowScenarioAdvice', 'normalScenarioAdvice', 'highScenarioAdvice'],
            },
            keyChecksBeforeBuying: { type: Type.ARRAY, items: { type: Type.STRING } },
            disclaimerNotice: { type: Type.STRING },
          },
          required: [
            'lowestInitialCostSeed',
            'highestProductionSeed',
            'higherEstimatedProfitSeed',
            'higherInvestmentSeed',
            'higherIrrigationNeedSeed',
            'betterVerifiedDiseaseResistanceSeed',
            'lowerFinancialRiskOption',
            'balancedRecommendationSummary',
            'scenarioGuidance',
            'keyChecksBeforeBuying',
            'disclaimerNotice',
          ],
        },
      },
    });

    res.json(JSON.parse((response.text || '{}').trim()));
  } catch (err) {
    console.error('Seed comparison analysis error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Seed comparison analysis failed',
    });
  }
});

// 2. Smart Crop Recommendation
app.post('/api/ai/crop-recommendation', async (req, res) => {
  try {
    const {
      state,
      district,
      soilType,
      season,
      landSizeAcres = 2,
      irrigationAccess = 'Canal / Borewell',
      language = 'en',
    } = req.body ?? {};

    if (!state || !district || !soilType || !season) {
      res.status(400).json({ error: 'State, district, soil type, and season are required.' });
      return;
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Recommend the 3 best profitable, climate-suitable crops for an Indian farmer with:
- Location: ${district}, ${state}
- Soil Type: ${soilType}
- Farming Season: ${season}
- Land Size: ${landSizeAcres} acres
- Irrigation: ${irrigationAccess}

Provide realistic Indian agricultural cost estimates in INR for ${landSizeAcres} acres, certified Indian seed varieties (ICAR/State Agri Univ), sowing & harvest windows, estimated yield in Quintals, expected revenue & profit (clearly as estimates), and key weather/pest risks.
Write all text values in ${targetLang}.`,
      config: {
        systemInstruction:
          'You are an Indian Agronomist & Farm Economist. Give realistic, grounded Indian crop budgets in INR per acre scaled to the provided acreage. Never promise guaranteed profit.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            regionSummary: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  cropName: { type: Type.STRING },
                  recommendedSeeds: { type: Type.STRING },
                  sowingPeriod: { type: Type.STRING },
                  harvestingPeriod: { type: Type.STRING },
                  suitabilityReason: { type: Type.STRING },
                  seedCostInr: { type: Type.NUMBER },
                  fertilizerCostInr: { type: Type.NUMBER },
                  labourCostInr: { type: Type.NUMBER },
                  irrigationCostInr: { type: Type.NUMBER },
                  estimatedProductionQtl: { type: Type.NUMBER },
                  estimatedSellingPricePerQtl: { type: Type.NUMBER },
                  estimatedRevenueInr: { type: Type.NUMBER },
                  estimatedProfitInr: { type: Type.NUMBER },
                  fertilizerScheduleSummary: { type: Type.STRING },
                  potentialRisks: { type: Type.STRING },
                },
                required: [
                  'cropName',
                  'recommendedSeeds',
                  'sowingPeriod',
                  'harvestingPeriod',
                  'suitabilityReason',
                  'seedCostInr',
                  'fertilizerCostInr',
                  'labourCostInr',
                  'irrigationCostInr',
                  'estimatedProductionQtl',
                  'estimatedSellingPricePerQtl',
                  'estimatedRevenueInr',
                  'estimatedProfitInr',
                  'fertilizerScheduleSummary',
                  'potentialRisks',
                ],
              },
            },
          },
          required: ['regionSummary', 'recommendations'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    res.json(parsed);
  } catch (err) {
    console.error('Crop recommendation error:', err);
    const message = err instanceof Error ? err.message : 'Recommendation failed';
    res.status(500).json({ error: message });
  }
});

// 3. Ask AI Assistant (Multilingual Farming Chat)
app.post('/api/ai/assistant', async (req, res) => {
  try {
    const { message, history = [], farmerContext, language = 'en' } = req.body ?? {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Question message is required.' });
      return;
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const contextLine = farmerContext
      ? `Farmer Profile Context: State=${farmerContext.state || 'India'}, District=${farmerContext.district || 'General'}, Soil=${farmerContext.soilType || 'Loamy'}, Land=${farmerContext.landSizeAcres || 2} acres, Crops=${(farmerContext.mainCrops || []).join(', ')}`
      : '';

    const contents = [
      ...history.slice(-6).map((h: { role: string; text: string }) => ({
        role: h.role === 'model' ? 'model' : 'user',
        parts: [{ text: h.text }],
      })),
      { role: 'user', parts: [{ text: `${contextLine}\n\nFarmer Question: ${message}` }] },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction: `You are Kisan Sahayak, a trusted AI Agriculture Advisor for Indian farmers. Default language: ${targetLang}. If the farmer writes or speaks in Bhojpuri, Hindi, English, Marathi, Punjabi, or any regional Indian language, reply warmly and clearly in THAT exact language. Give clear, step-by-step, easy-to-follow advice on fertilizers (NPK, Urea, DAP, MOP, biofertilizers), irrigation, pest safety, soil health, and government schemes. Never recommend banned hazardous chemicals. Remind farmers to verify local KVK advisories when needed.`,
      },
    });

    res.json({ reply: response.text || 'No response generated.' });
  } catch (err) {
    console.error('AI assistant error:', err);
    const message = err instanceof Error ? err.message : 'Assistant request failed';
    res.status(500).json({ error: message });
  }
});

// 4. All-India Live Weather System (IMD Priority + OpenWeather + Open-Meteo Verified Waterfall)
function getOpenWeatherApiKey(): string | null {
  const raw = (process.env.OPENWEATHER_API_KEY || '').trim();
  if (
    !raw ||
    raw === 'MY_OPENWEATHER_API_KEY' ||
    raw.startsWith('YOUR_') ||
    raw.includes('PLACEHOLDER')
  ) {
    return null;
  }
  return raw;
}

class WeatherServiceError extends Error {
  statusCode: number;
  errorCode: string;
  messageHi: string;
  messageEn: string;

  constructor(
    errorCode: string,
    statusCode: number,
    messageHi: string,
    messageEn: string
  ) {
    super(messageEn);
    this.name = 'WeatherServiceError';
    this.errorCode = errorCode;
    this.statusCode = statusCode;
    this.messageHi = messageHi;
    this.messageEn = messageEn;
  }
}

interface SafeFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  isAuthError: boolean;
  isRateLimited: boolean;
  errorReason?: string;
}

async function safeFetchJson<T>(
  url: string,
  opts: { timeoutMs?: number; retries?: number; headers?: Record<string, string> } = {}
): Promise<SafeFetchResult<T>> {
  const timeoutMs = opts.timeoutMs ?? 6500;
  const maxRetries = opts.retries ?? 2;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'AgricultureForFarmer-SmartFarming/1.0',
          Accept: 'application/json',
          ...(opts.headers || {}),
        },
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (resp.status === 401 || resp.status === 403) {
        return {
          ok: false,
          status: resp.status,
          data: null,
          isAuthError: true,
          isRateLimited: false,
          errorReason: `HTTP ${resp.status} Authorization Required`,
        };
      }

      if (resp.status === 429) {
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
          continue;
        }
        return {
          ok: false,
          status: 429,
          data: null,
          isAuthError: false,
          isRateLimited: true,
          errorReason: 'API Rate Limit Exceeded (429)',
        };
      }

      if (resp.status >= 500 && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }

      const contentType = (resp.headers.get('content-type') || '').toLowerCase();
      const rawText = await resp.text();
      const trimmed = rawText.trim();

      // Never parse HTML error pages or empty bodies as JSON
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
          isAuthError: false,
          isRateLimited: false,
          errorReason: `Upstream returned non-JSON HTML response (HTTP ${resp.status})`,
        };
      }

      if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
        return {
          ok: false,
          status: resp.status,
          data: null,
          isAuthError: false,
          isRateLimited: false,
          errorReason: `Upstream returned unexpected text instead of JSON (HTTP ${resp.status})`,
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
          isAuthError: false,
          isRateLimited: false,
          errorReason: 'Invalid JSON syntax in upstream weather response',
        };
      }

      if (!resp.ok) {
        return {
          ok: false,
          status: resp.status,
          data: parsed,
          isAuthError: false,
          isRateLimited: false,
          errorReason: `HTTP ${resp.status}`,
        };
      }

      return {
        ok: true,
        status: resp.status,
        data: parsed,
        isAuthError: false,
        isRateLimited: false,
      };
    } catch (err) {
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }
      const msg = err instanceof Error ? err.message : 'Network error';
      return {
        ok: false,
        status: 0,
        data: null,
        isAuthError: false,
        isRateLimited: false,
        errorReason: msg,
      };
    }
  }

  return {
    ok: false,
    status: 0,
    data: null,
    isAuthError: false,
    isRateLimited: false,
    errorReason: 'Network timeout or request failed',
  };
}

function degToCompass(deg: number | undefined): { en: string; hi: string } {
  if (deg === undefined || !Number.isFinite(deg)) {
    return { en: 'Calm', hi: 'शांत' };
  }
  const dirs = [
    { en: 'N', hi: 'उत्तर' },
    { en: 'NE', hi: 'उत्तर-पूर्व' },
    { en: 'E', hi: 'पूर्व' },
    { en: 'SE', hi: 'दक्षिण-पूर्व' },
    { en: 'S', hi: 'दक्षिण' },
    { en: 'SW', hi: 'दक्षिण-पश्चिम' },
    { en: 'W', hi: 'पश्चिम' },
    { en: 'NW', hi: 'उत्तर-पश्चिम' },
  ];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

function normalizeStateNameMatch(candidateState: string | undefined, expectedState: string | undefined): boolean {
  if (!expectedState || !candidateState) return false;
  const c = candidateState.toLowerCase().trim();
  const e = expectedState.toLowerCase().trim();
  if (c === e || c.includes(e) || e.includes(c)) return true;
  if (e === 'delhi' && (c.includes('delhi') || c.includes('nct'))) return true;
  if (e.includes('andaman') && c.includes('andaman')) return true;
  if (e.includes('dadra') && (c.includes('dadra') || c.includes('daman'))) return true;
  if (e.includes('jammu') && c.includes('jammu')) return true;
  return false;
}

// Convert OpenWeather ID or WMO code into unified WMO-compatible weather code + bilingual condition text
function mapOpenWeatherIdToUnifiedWmo(owId: number): number {
  if (owId >= 200 && owId < 300) return 95; // Thunderstorm
  if (owId >= 300 && owId < 400) return 51; // Drizzle
  if (owId >= 500 && owId < 505) return 63; // Moderate/Light Rain
  if (owId >= 505 && owId < 600) return 65; // Heavy Rain
  if (owId >= 600 && owId < 700) return 71; // Cold / Sleet
  if (owId >= 700 && owId < 800) return 45; // Fog / Mist
  if (owId === 800) return 0; // Clear Sky
  if (owId === 801 || owId === 802) return 2; // Partly Cloudy
  return 3; // Overcast
}

function describeWmoWeather(code: number | undefined): { en: string; hi: string } {
  if (code === undefined || !Number.isFinite(code)) {
    return { en: 'Clear / Fair Weather', hi: 'सामान्य मौसम' };
  }
  if (code === 0) return { en: 'Clear Sky & Sunny', hi: 'साफ़ आसमान और धूप' };
  if (code === 1) return { en: 'Mainly Clear', hi: 'मुख्यतः साफ़ आसमान' };
  if (code === 2) return { en: 'Partly Cloudy', hi: 'हल्के बादल' };
  if (code === 3) return { en: 'Overcast Clouds', hi: 'घने बादल' };
  if (code === 45 || code === 48) return { en: 'Fog / Mist', hi: 'कोहरा / धुंध' };
  if (code >= 51 && code <= 57) return { en: 'Light Drizzle', hi: 'हल्की फुहार / बूंदाबांदी' };
  if (code >= 61 && code <= 63) return { en: 'Moderate Rain', hi: 'हल्की से मध्यम बारिश' };
  if (code >= 65 && code <= 67) return { en: 'Heavy Rain', hi: 'तेज़ बारिश' };
  if (code >= 71 && code <= 77) return { en: 'Snow / Cold Precipitation', hi: 'बर्फबारी / अत्यधिक ठंड' };
  if (code >= 80 && code <= 82) return { en: 'Rain Showers', hi: 'बारिश की बौछारें' };
  if (code >= 95 && code <= 99) return { en: 'Thunderstorm & Squall', hi: 'आंधी-तूफ़ान व गरज के साथ बारिश' };
  return { en: 'Normal Weather', hi: 'सामान्य मौसम' };
}

interface ResolvedLocation {
  latitude: number;
  longitude: number;
  resolvedName: string;
  resolvedNameHi: string;
  state: string;
  district: string;
  geocodeSource: string;
}

async function resolveIndianPlaceCoordinates(opts: {
  queryText: string;
  stateHint?: string;
  districtHint?: string;
  villageHint?: string;
}): Promise<ResolvedLocation | null> {
  const cleanQuery = opts.queryText.trim();
  const cleanState = (opts.stateHint || '').trim();
  const cleanDistrict = (opts.districtHint || '').trim();
  const cleanVillage = (opts.villageHint || '').trim();

  // Check local bilingual index for alias resolution (e.g., East Champaran -> Motihari, पूर्वी चंपारण -> East Champaran)
  const localMatches = findLocalIndianPlaceMatches(
    cleanVillage || cleanDistrict || cleanQuery,
    cleanState || undefined
  );
  const topAlias = localMatches[0];

  const effectiveState = cleanState || topAlias?.state || '';
  const effectiveDistrict = cleanDistrict || topAlias?.district || '';
  const searchNames: string[] = [];

  if (cleanVillage) {
    searchNames.push(
      [cleanVillage, effectiveDistrict || topAlias?.geoSearchTerm, effectiveState, 'India']
        .filter(Boolean)
        .join(', '),
      [cleanVillage, effectiveState, 'India'].filter(Boolean).join(', ')
    );
  }
  if (topAlias?.geoSearchTerm) {
    searchNames.push(
      [topAlias.geoSearchTerm, effectiveState || topAlias.state, 'India'].filter(Boolean).join(', ')
    );
  }
  if (effectiveDistrict && effectiveDistrict !== topAlias?.geoSearchTerm) {
    searchNames.push(
      [effectiveDistrict, effectiveState, 'India'].filter(Boolean).join(', ')
    );
  }
  if (cleanQuery && !searchNames.some((s) => s.toLowerCase().includes(cleanQuery.toLowerCase()))) {
    searchNames.push(
      [cleanQuery, effectiveState, 'India'].filter(Boolean).join(', '),
      cleanQuery
    );
  }

  // 1. Try OpenStreetMap Nominatim (strongest for district/block/village & state disambiguation)
  for (const q of searchNames.slice(0, 3)) {
    const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      q
    )}&format=json&addressdetails=1&countrycodes=in&limit=5`;
    const nomRes = await safeFetchJson<
      Array<{
        lat: string;
        lon: string;
        display_name?: string;
        name?: string;
        address?: {
          village?: string;
          town?: string;
          city?: string;
          county?: string;
          state_district?: string;
          state?: string;
        };
      }>
    >(nomUrl, { timeoutMs: 5500, retries: 1 });

    if (nomRes.ok && Array.isArray(nomRes.data) && nomRes.data.length > 0) {
      let chosen = nomRes.data[0];
      if (effectiveState) {
        const stateHit = nomRes.data.find((item) =>
          normalizeStateNameMatch(item.address?.state || item.display_name, effectiveState)
        );
        if (stateHit) chosen = stateHit;
        else if (!cleanVillage) {
          // Avoid wrong state when user explicitly picked a state unless village match
          continue;
        }
      }

      const lat = Number(chosen.lat);
      const lon = Number(chosen.lon);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        const stateResolved = chosen.address?.state || effectiveState || 'India';
        const distResolved =
          effectiveDistrict ||
          chosen.address?.state_district?.replace(/\s*District$/i, '') ||
          chosen.address?.city ||
          chosen.address?.town ||
          chosen.name ||
          cleanQuery;
        const label = cleanVillage
          ? `${cleanVillage}, ${distResolved}, ${stateResolved}`
          : `${distResolved}, ${stateResolved}`;
        return {
          latitude: Math.round(lat * 10000) / 10000,
          longitude: Math.round(lon * 10000) / 10000,
          resolvedName: label,
          resolvedNameHi: topAlias?.labelHi || label,
          state: stateResolved,
          district: distResolved,
          geocodeSource: 'OpenStreetMap India Boundary Index',
        };
      }
    }
  }

  // 2. Fallback: Open-Meteo Geocoding API (supports Hindi & English places across India)
  const omCandidates = [
    cleanVillage,
    topAlias?.geoSearchTerm,
    effectiveDistrict,
    cleanQuery,
  ].filter((x): x is string => Boolean(x && x.trim().length >= 2));

  for (const term of omCandidates) {
    const langParam = /[\u0900-\u097F]/.test(term) ? 'hi' : 'en';
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      term
    )}&count=8&language=${langParam}&format=json&countryCode=IN`;
    const omRes = await safeFetchJson<{
      results?: Array<{
        name: string;
        latitude: number;
        longitude: number;
        admin1?: string;
        admin2?: string;
      }>;
    }>(omUrl, { timeoutMs: 5500, retries: 1 });

    if (omRes.ok && Array.isArray(omRes.data?.results) && omRes.data.results.length > 0) {
      let chosen = omRes.data.results[0];
      if (effectiveState) {
        const hit = omRes.data.results.find((r) => normalizeStateNameMatch(r.admin1, effectiveState));
        if (hit) chosen = hit;
      }
      if (Number.isFinite(chosen.latitude) && Number.isFinite(chosen.longitude)) {
        const stateResolved = chosen.admin1 || effectiveState || 'India';
        const distResolved = effectiveDistrict || chosen.admin2 || chosen.name;
        const label = cleanVillage
          ? `${cleanVillage}, ${distResolved}, ${stateResolved}`
          : `${distResolved}, ${stateResolved}`;
        return {
          latitude: Math.round(chosen.latitude * 10000) / 10000,
          longitude: Math.round(chosen.longitude * 10000) / 10000,
          resolvedName: label,
          resolvedNameHi: topAlias?.labelHi || label,
          state: stateResolved,
          district: distResolved,
          geocodeSource: 'Open-Meteo India Geocoding',
        };
      }
    }
  }

  // 3. Final verified coordinate match from our curated alias table if network geocoding failed temporarily
  if (topAlias?.lat !== undefined && topAlias?.lon !== undefined) {
    return {
      latitude: topAlias.lat,
      longitude: topAlias.lon,
      resolvedName: topAlias.label,
      resolvedNameHi: topAlias.labelHi,
      state: topAlias.state,
      district: topAlias.district,
      geocodeSource: 'Verified District Coordinates',
    };
  }

  return null;
}

function buildFarmingWeatherAdvisories(params: {
  tempC: number;
  humidityPercent: number;
  rainProbPercent: number;
  todayRainMm: number;
  windSpeedKmh: number;
  nextFavorableDaysCount: number;
}) {
  const { tempC, humidityPercent, rainProbPercent, todayRainMm, windSpeedKmh, nextFavorableDaysCount } = params;

  const alerts: Array<{
    level: 'high' | 'moderate';
    title: string;
    titleHi: string;
    advice: string;
    adviceHi: string;
  }> = [];

  if (tempC >= 39) {
    alerts.push({
      level: 'high',
      title: `High Heat Alert (${tempC}°C)`,
      titleHi: `अधिक गर्मी व लू की चेतावनी (${tempC}°C)`,
      advice: 'Irrigate crops only in early morning or evening. Apply light mulching to conserve soil moisture and avoid daytime spraying.',
      adviceHi: 'सिंचाई केवल सुबह जल्दी या शाम को करें। मिट्टी में नमी बचाने के लिए पलवार (मल्चिंग) करें और दोपहर में छिड़काव न करें।',
    });
  } else if (tempC <= 8) {
    alerts.push({
      level: 'moderate',
      title: `Cold / Frost Precaution (${tempC}°C)`,
      titleHi: `ठंड व पाले की सावधानी (${tempC}°C)`,
      advice: 'Apply light evening irrigation in vegetables, potato, and mustard crops to help protect against cold stress.',
      adviceHi: 'आलू, सरसों और सब्जियों में हल्की शाम की सिंचाई करें ताकि ठंड/पाले का असर कम रहे।',
    });
  }

  if (todayRainMm >= 15 || rainProbPercent >= 70) {
    alerts.push({
      level: 'high',
      title: `Heavy Rain Expected (${rainProbPercent}% / ${todayRainMm} mm)`,
      titleHi: `तेज़ बारिश की संभावना (${rainProbPercent}% / ${todayRainMm} mm)`,
      advice: 'Pause scheduled irrigation and foliar spraying today. Keep field drainage channels open to prevent waterlogging.',
      adviceHi: 'आज सिंचाई, यूरिया डालना और कीटनाशक छिड़काव रोक दें। खेत में जलभराव रोकने के लिए मेड़ व नालियाँ खुली रखें।',
    });
  }

  if (windSpeedKmh >= 20) {
    alerts.push({
      level: 'moderate',
      title: `High Wind Advisory (${windSpeedKmh} km/h)`,
      titleHi: `तेज़ हवा की चेतावनी (${windSpeedKmh} km/h)`,
      advice: 'Avoid spraying pesticides/fertilizers in high winds and provide mechanical support to tall vegetable/banana/sugarcane plants.',
      adviceHi: 'तेज़ हवा में दवा या खाद का छिड़काव न करें। लता वाली सब्जियों, केले व ऊँचे पौधों को सहारा दें।',
    });
  }

  if (humidityPercent >= 85) {
    alerts.push({
      level: 'moderate',
      title: `High Humidity Precaution (${humidityPercent}%)`,
      titleHi: `अधिक नमी से फसल देखभाल (${humidityPercent}%)`,
      advice: 'Elevated humidity increases moisture retention on leaves—inspect crops regularly for early leaf spots and maintain spacing/airflow.',
      adviceHi: 'नमी अधिक होने पर पत्तियों पर फफूंदी या धब्बों की नियमित निगरानी करें और खेत में हवा का बहाव बनाए रखें।',
    });
  }

  const farmingAdvice: string[] = [];
  const farmingAdviceHi: string[] = [];

  if (rainProbPercent >= 55 || todayRainMm >= 4) {
    farmingAdvice.push('Rain expected: Skip irrigation today, store harvested grain in dry shade, and keep field drains clear.');
    farmingAdviceHi.push('बारिश की संभावना है—आज सिंचाई रोक दें, कटी हुई फसल को सूखे स्थान पर ढककर रखें और जल निकासी नालियाँ साफ़ रखें।');
  } else {
    farmingAdvice.push('Low rain risk today: Check topsoil moisture before planning light irrigation.');
    farmingAdviceHi.push('आज बारिश की संभावना कम है—मिट्टी की ऊपरी नमी देखकर आवश्यकता अनुसार सिंचाई की योजना बनाएं।');
  }

  if (windSpeedKmh >= 18) {
    farmingAdvice.push('Wind is strong: Postpone foliar spraying until early morning or evening when wind drops below 15 km/h.');
    farmingAdviceHi.push('हवा तेज़ है—छिड़काव सुबह या शाम को हवा धीमी (15 km/h से कम) होने पर ही करें ताकि दवा बर्बाद न हो।');
  } else {
    farmingAdvice.push('Wind speed is calm enough for uniform spraying or fertilizer top-dressing during cooler hours.');
    farmingAdviceHi.push('हवा की गति सामान्य है—सुबह या शाम के समय संतुलित छिड़काव या खाद डालने के लिए समय अनुकूल है।');
  }

  if (tempC >= 36) {
    farmingAdvice.push('Warm daytime temperature: Prefer evening irrigation and light mulching to reduce evaporation.');
    farmingAdviceHi.push('तापमान अधिक है—वाष्पीकरण कम करने के लिए शाम को सिंचाई और मल्चिंग का उपयोग करें।');
  } else if (humidityPercent >= 80) {
    farmingAdvice.push('High humidity: Avoid excessive nitrogen (urea) doses and inspect lower leaves periodically.');
    farmingAdviceHi.push('नमी अधिक रहने पर अतिरिक्त यूरिया डालने से बचें और निचली पत्तियों की जाँच करते रहें।');
  }

  if (nextFavorableDaysCount > 0) {
    farmingAdvice.push(
      `Next 5 days include ${nextFavorableDaysCount} relatively calm/dry day(s) suitable for weeding, fertilizer application, or harvesting.`
    );
    farmingAdviceHi.push(
      `अगले 5 दिनों में ${nextFavorableDaysCount} दिन खेती कार्यों (निराई-गुड़ाई, खाद या कटाई) के लिए अपेक्षाकृत अनुकूल दिख रहे हैं।`
    );
  }

  return { alerts, farmingAdvice, farmingAdviceHi };
}

// Try official IMD Station API (only succeeds if server IP is whitelisted by IMD or custom IMD URL provided)
async function tryFetchImdWeather(opts: {
  stationId?: string;
}): Promise<{ available: boolean; statusNote: string }> {
  const customImdBase = (process.env.IMD_API_BASE || '').trim();
  const testUrl = customImdBase
    ? `${customImdBase.replace(/\/$/, '')}/api/current_wx_api.php?id=${opts.stationId || '42492'}`
    : `https://mausam.imd.gov.in/api/current_wx_api.php?id=${opts.stationId || '42492'}`;

  const res = await safeFetchJson<Record<string, unknown>>(testUrl, {
    timeoutMs: 2800,
    retries: 0,
  });

  if (!res.ok) {
    if (res.isAuthError || res.status === 401 || res.status === 403) {
      return {
        available: false,
        statusNote: 'IMD API requires official server IP whitelisting (HTTP 401/403); switched seamlessly to live meteorological fallback.',
      };
    }
    return {
      available: false,
      statusNote: `IMD feed unavailable (${res.errorReason || `HTTP ${res.status}`}); using verified meteorological fallback.`,
    };
  }

  return { available: false, statusNote: 'IMD payload missing station grid forecast; using Open-Meteo verified forecast.' };
}

app.get('/api/weather/status', (_req, res) => {
  res.json({
    connected: true,
    primaryProvider: 'IMD Priority -> OpenWeather / Open-Meteo Live Meteorological API',
    openWeatherConfigured: Boolean(getOpenWeatherApiKey()),
    allIndiaDistrictsCount: INDIA_STATES_AND_UTS.reduce((sum, s) => sum + s.districts.length, 0),
    statesAndUtsCount: INDIA_STATES_AND_UTS.length,
  });
});

app.get('/api/weather/locations', (_req, res) => {
  res.json({
    statesAndUts: INDIA_STATES_AND_UTS,
    totalStatesAndUts: INDIA_STATES_AND_UTS.length,
    totalDistricts: INDIA_STATES_AND_UTS.reduce((s, item) => s + item.districts.length, 0),
  });
});

app.get('/api/weather/search', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';

    if (q.length < 2) {
      res.json({ suggestions: [] });
      return;
    }

    const suggestions: Array<{
      id: string;
      label: string;
      labelHi: string;
      district: string;
      state: string;
      lat?: number;
      lon?: number;
      source: string;
    }> = [];
    const seenKeys = new Set<string>();

    // 1. Instant bilingual local administrative district & alias index (Hindi + English)
    const localHits = findLocalIndianPlaceMatches(q, state || undefined);
    for (const hit of localHits) {
      const k = `${hit.district.toLowerCase()}__${hit.state.toLowerCase()}`;
      if (seenKeys.has(k)) continue;
      seenKeys.add(k);
      suggestions.push({
        id: `local_${k}`,
        label: hit.label,
        labelHi: hit.labelHi,
        district: hit.district,
        state: hit.state,
        lat: hit.lat,
        lon: hit.lon,
        source: 'India District Directory',
      });
    }

    // 2. Dynamic India-wide search (villages, blocks, towns, cities) via Open-Meteo Geo + Nominatim in parallel
    const langParam = /[\u0900-\u097F]/.test(q) ? 'hi' : 'en';
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      q
    )}&count=6&language=${langParam}&format=json&countryCode=IN`;
    const nomQuery = state ? `${q}, ${state}, India` : `${q}, India`;
    const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      nomQuery
    )}&format=json&addressdetails=1&countrycodes=in&limit=6`;

    const [omRes, nomRes] = await Promise.all([
      safeFetchJson<{
        results?: Array<{
          id: number;
          name: string;
          latitude: number;
          longitude: number;
          admin1?: string;
          admin2?: string;
        }>;
      }>(omUrl, { timeoutMs: 4000, retries: 0 }),
      safeFetchJson<
        Array<{
          place_id: number;
          name?: string;
          lat: string;
          lon: string;
          address?: {
            village?: string;
            town?: string;
            city?: string;
            state_district?: string;
            state?: string;
          };
        }>
      >(nomUrl, { timeoutMs: 4500, retries: 0 }),
    ]);

    if (omRes.ok && Array.isArray(omRes.data?.results)) {
      for (const r of omRes.data.results) {
        const st = r.admin1 || 'India';
        if (state && !normalizeStateNameMatch(st, state)) continue;
        const dist = r.admin2 || r.name;
        const label = r.name === dist ? `${r.name}, ${st}` : `${r.name}, ${dist}, ${st}`;
        const k = `${r.name.toLowerCase()}__${st.toLowerCase()}`;
        if (seenKeys.has(k)) continue;
        seenKeys.add(k);
        suggestions.push({
          id: `om_${r.id}`,
          label,
          labelHi: label,
          district: dist,
          state: st,
          lat: Math.round(r.latitude * 10000) / 10000,
          lon: Math.round(r.longitude * 10000) / 10000,
          source: 'Live India Geo Index',
        });
      }
    }

    if (nomRes.ok && Array.isArray(nomRes.data)) {
      for (const n of nomRes.data) {
        const st = n.address?.state || 'India';
        if (state && !normalizeStateNameMatch(st, state)) continue;
        const placeName = n.address?.village || n.address?.town || n.address?.city || n.name || q;
        const dist = (n.address?.state_district || placeName).replace(/\s*District$/i, '');
        const label =
          placeName.toLowerCase() === dist.toLowerCase()
            ? `${dist}, ${st}`
            : `${placeName}, ${dist}, ${st}`;
        const lat = Number(n.lat);
        const lon = Number(n.lon);
        const k = `${placeName.toLowerCase()}__${st.toLowerCase()}`;
        if (seenKeys.has(k) || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        seenKeys.add(k);
        suggestions.push({
          id: `nom_${n.place_id}`,
          label,
          labelHi: label,
          district: dist,
          state: st,
          lat: Math.round(lat * 10000) / 10000,
          lon: Math.round(lon * 10000) / 10000,
          source: 'OpenStreetMap Place Index',
        });
      }
    }

    res.json({ suggestions: suggestions.slice(0, 12) });
  } catch {
    res.json({ suggestions: [] });
  }
});

app.get('/api/weather', async (req, res) => {
  try {
    const queryPlace = typeof req.query.place === 'string' ? req.query.place.trim() : '';
    const stateQuery = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const districtQuery = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const geoQuery = typeof req.query.geoQuery === 'string' ? req.query.geoQuery.trim() : '';
    const villageQuery = typeof req.query.village === 'string' ? req.query.village.trim() : '';

    const rawLat = req.query.lat !== undefined ? Number(req.query.lat) : Number.NaN;
    const rawLon = req.query.lon !== undefined ? Number(req.query.lon) : Number.NaN;

    let resolved: ResolvedLocation | null = null;

    if (
      Number.isFinite(rawLat) &&
      Number.isFinite(rawLon) &&
      Math.abs(rawLat) <= 90 &&
      Math.abs(rawLon) <= 180
    ) {
      const displayLabel =
        queryPlace || [villageQuery, districtQuery, stateQuery].filter(Boolean).join(', ') || `GPS (${rawLat.toFixed(3)}, ${rawLon.toFixed(3)})`;
      resolved = {
        latitude: Math.round(rawLat * 10000) / 10000,
        longitude: Math.round(rawLon * 10000) / 10000,
        resolvedName: displayLabel,
        resolvedNameHi: displayLabel,
        state: stateQuery || 'India',
        district: districtQuery || queryPlace || 'GPS Location',
        geocodeSource: 'GPS / Selected Coordinates',
      };
    } else {
      const searchText = [villageQuery, geoQuery || districtQuery || queryPlace, stateQuery]
        .filter(Boolean)
        .join(', ');
      if (!searchText) {
        throw new WeatherServiceError(
          'INVALID_LOCATION',
          400,
          'कृपया मौसम देखने के लिए राज्य, जिला, शहर या गाँव का नाम चुनें।',
          'Please select or enter a state, district, town, or village name.'
        );
      }

      resolved = await resolveIndianPlaceCoordinates({
        queryText: queryPlace || geoQuery || districtQuery || searchText,
        stateHint: stateQuery || undefined,
        districtHint: districtQuery || undefined,
        villageHint: villageQuery || undefined,
      });

      if (!resolved) {
        throw new WeatherServiceError(
          'INVALID_LOCATION',
          404,
          `स्थान "${villageQuery || districtQuery || queryPlace}" भारत के मानचित्र पर नहीं मिल सका। कृपया वर्तनी जांचें या सूची से जिला चुनें।`,
          `Location "${villageQuery || districtQuery || queryPlace}" could not be resolved in India. Please check spelling or choose a district.`
        );
      }
    }

    // Priority 1 check: Attempt IMD official feed cleanly without letting 401 HTML break execution
    const imdCheck = await tryFetchImdWeather({});

    // Priority 2: Try OpenWeatherMap ONLY if valid key is configured
    let openWeatherStatus = 'Not Configured';
    const owKey = getOpenWeatherApiKey();
    if (owKey) {
      const owCurrentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${resolved.latitude}&lon=${resolved.longitude}&units=metric&lang=hi&appid=${encodeURIComponent(
        owKey
      )}`;
      const owForecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${resolved.latitude}&lon=${resolved.longitude}&units=metric&lang=hi&appid=${encodeURIComponent(
        owKey
      )}`;

      const [owCurr, owFore] = await Promise.all([
        safeFetchJson<{
          dt?: number;
          main?: { temp?: number; feels_like?: number; temp_max?: number; temp_min?: number; humidity?: number };
          wind?: { speed?: number; deg?: number };
          clouds?: { all?: number };
          rain?: { '1h'?: number; '3h'?: number };
          weather?: Array<{ id?: number; description?: string }>;
        }>(owCurrentUrl, { timeoutMs: 5500, retries: 1 }),
        safeFetchJson<{
          list?: Array<{
            dt: number;
            main?: { temp?: number; temp_min?: number; temp_max?: number; humidity?: number };
            wind?: { speed?: number };
            clouds?: { all?: number };
            pop?: number;
            rain?: { '3h'?: number };
            weather?: Array<{ id?: number; description?: string }>;
          }>;
        }>(owForecastUrl, { timeoutMs: 5500, retries: 1 }),
      ]);

      if (owCurr.isAuthError || owFore.isAuthError) {
        openWeatherStatus = 'API Key Invalid or Inactive (401/403) — Auto-switched to Open-Meteo Live Feed';
      } else if (
        owCurr.ok &&
        owFore.ok &&
        owCurr.data?.main &&
        Number.isFinite(owCurr.data.main.temp) &&
        Array.isArray(owFore.data?.list) &&
        owFore.data.list.length > 0
      ) {
        openWeatherStatus = 'Connected & Active';
        const c = owCurr.data;
        const cMain = owCurr.data.main;
        const list = owFore.data.list;
        const toIstDate = (sec: number) => new Date((sec + 19800) * 1000).toISOString().slice(0, 10);
        const toIstTime = (sec: number) => new Date((sec + 19800) * 1000).toISOString().slice(11, 16);

        const grouped = new Map<string, typeof list>();
        for (const slot of list) {
          const dk = toIstDate(slot.dt);
          const arr = grouped.get(dk) || [];
          arr.push(slot);
          grouped.set(dk, arr);
        }

        const forecast5Day = Array.from(grouped.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(0, 5)
          .map(([date, slots]) => {
            const maxT = Math.max(...slots.map((s) => Number(s.main?.temp_max ?? s.main?.temp ?? 0)));
            const minT = Math.min(...slots.map((s) => Number(s.main?.temp_min ?? s.main?.temp ?? 0)));
            const rainSum = slots.reduce((s, x) => s + Number(x.rain?.['3h'] ?? 0), 0);
            const popMax = Math.max(...slots.map((s) => Math.round(Number(s.pop ?? 0) * 100)));
            const windMax = Math.max(...slots.map((s) => Number(s.wind?.speed ?? 0) * 3.6));
            const mid = slots[Math.floor(slots.length / 2)];
            const wmo = mapOpenWeatherIdToUnifiedWmo(Number(mid?.weather?.[0]?.id ?? 800));
            const desc = describeWmoWeather(wmo);
            return {
              date,
              tempMaxC: Math.round(maxT * 10) / 10,
              tempMinC: Math.round(minT * 10) / 10,
              rainMm: Math.round(rainSum * 10) / 10,
              rainProbPercent: popMax,
              windMaxKmh: Math.round(windMax * 10) / 10,
              weatherCode: wmo,
              conditionText: desc.en,
              conditionTextHi: mid?.weather?.[0]?.description || desc.hi,
            };
          });

        const hourly24h = list.slice(0, 8).map((slot) => {
          const wmo = mapOpenWeatherIdToUnifiedWmo(Number(slot.weather?.[0]?.id ?? 800));
          return {
            timeIst: toIstTime(slot.dt),
            dateIst: toIstDate(slot.dt),
            temperatureC: Math.round(Number(slot.main?.temp ?? 0) * 10) / 10,
            rainProbPercent: Math.round(Number(slot.pop ?? 0) * 100),
            rainMm: Math.round(Number(slot.rain?.['3h'] ?? 0) * 10) / 10,
            windSpeedKmh: Math.round(Number(slot.wind?.speed ?? 0) * 3.6 * 10) / 10,
            cloudCoverPercent: Math.round(Number(slot.clouds?.all ?? 0)),
            weatherCode: wmo,
          };
        });

        const temp = Math.round(Number(cMain.temp) * 10) / 10;
        const humidity = Math.round(Number(cMain.humidity ?? 0));
        const windKmh = Math.round(Number(c.wind?.speed ?? 0) * 3.6 * 10) / 10;
        const compass = degToCompass(c.wind?.deg);
        const wmoCurr = mapOpenWeatherIdToUnifiedWmo(Number(c.weather?.[0]?.id ?? 800));
        const descCurr = describeWmoWeather(wmoCurr);
        const todayForecast = forecast5Day[0];
        const favorableDays = forecast5Day.filter((d) => d.rainProbPercent < 40 && d.windMaxKmh < 20).length;
        const adv = buildFarmingWeatherAdvisories({
          tempC: temp,
          humidityPercent: humidity,
          rainProbPercent: todayForecast?.rainProbPercent ?? 0,
          todayRainMm: todayForecast?.rainMm ?? Number(c.rain?.['1h'] ?? 0),
          windSpeedKmh: windKmh,
          nextFavorableDaysCount: favorableDays,
        });

        const updatedAt = c.dt
          ? new Date((c.dt + 19800) * 1000).toISOString().slice(0, 16)
          : new Date(Date.now() + 19800 * 1000).toISOString().slice(0, 16);

        res.json({
          connected: true,
          isLive: true,
          location: resolved.resolvedName,
          locationHi: resolved.resolvedNameHi,
          state: resolved.state,
          district: resolved.district,
          latitude: resolved.latitude,
          longitude: resolved.longitude,
          source: 'OpenWeather Live API',
          sourceDetails: {
            imdStatus: imdCheck.statusNote,
            openWeatherStatus,
            geocodeSource: resolved.geocodeSource,
          },
          updatedAt,
          current: {
            temperatureC: temp,
            feelsLikeC: cMain.feels_like !== undefined ? Math.round(Number(cMain.feels_like) * 10) / 10 : temp,
            tempMaxTodayC: todayForecast?.tempMaxC ?? null,
            tempMinTodayC: todayForecast?.tempMinC ?? null,
            humidityPercent: humidity,
            precipitationMm: Math.round(Number(c.rain?.['1h'] ?? c.rain?.['3h'] ?? 0) * 10) / 10,
            rainProbTodayPercent: todayForecast?.rainProbPercent ?? 0,
            windSpeedKmh: windKmh,
            windDirectionDeg: c.wind?.deg ?? null,
            windDirectionLabel: compass.en,
            windDirectionLabelHi: compass.hi,
            cloudCoverPercent: Math.round(Number(c.clouds?.all ?? 0)),
            weatherCode: wmoCurr,
            conditionText: descCurr.en,
            conditionTextHi: c.weather?.[0]?.description || descCurr.hi,
          },
          hourly24h,
          forecast5Day,
          forecast7Day: forecast5Day,
          alerts: adv.alerts,
          farmingAdvice: adv.farmingAdvice,
          farmingAdviceHi: adv.farmingAdviceHi,
        });
        return;
      } else {
        openWeatherStatus = owCurr.errorReason || owFore.errorReason || 'Temporary Error — Switched to Open-Meteo Live Feed';
      }
    }

    // Priority 3: Open-Meteo Live Meteorological API (verified live hourly + 5-day weather telemetry, zero API key required)
    const omWeatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${resolved.latitude}&longitude=${resolved.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,weather_code&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,cloud_cover&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=Asia%2FKolkata&forecast_days=5`;

    const omRes = await safeFetchJson<{
      current?: {
        time?: string;
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        cloud_cover?: number;
        wind_speed_10m?: number;
        wind_direction_10m?: number;
        weather_code?: number;
      };
      hourly?: {
        time?: string[];
        temperature_2m?: number[];
        precipitation_probability?: number[];
        precipitation?: number[];
        weather_code?: number[];
        wind_speed_10m?: number[];
        cloud_cover?: number[];
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_sum?: number[];
        precipitation_probability_max?: number[];
        wind_speed_10m_max?: number[];
      };
    }>(omWeatherUrl, { timeoutMs: 7000, retries: 2 });

    if (!omRes.ok || !omRes.data) {
      throw new WeatherServiceError(
        omRes.isRateLimited ? 'RATE_LIMIT' : 'NETWORK_ERROR',
        omRes.isRateLimited ? 429 : 502,
        'मौसम सर्वर से अभी ताज़ा डेटा प्राप्त नहीं हो पा रहा है। कृपया इंटरनेट जांचें और कुछ देर बाद पुनः प्रयास करें।',
        omRes.errorReason || 'Unable to reach live weather provider.'
      );
    }

    const d = omRes.data;
    if (
      !d.current ||
      !Number.isFinite(d.current.temperature_2m) ||
      !Number.isFinite(d.current.relative_humidity_2m) ||
      !Array.isArray(d.daily?.time) ||
      d.daily.time.length === 0
    ) {
      throw new WeatherServiceError(
        'INVALID_UPSTREAM_DATA',
        502,
        'मौसम API से अधूरा डेटा मिला है, इसलिए गलत जानकारी नहीं दिखाई गई। कृपया पुनः प्रयास करें।',
        'Incomplete weather telemetry returned from upstream API.'
      );
    }

    const tempC = Math.round(Number(d.current.temperature_2m) * 10) / 10;
    const feelsLikeC = Number.isFinite(d.current.apparent_temperature)
      ? Math.round(Number(d.current.apparent_temperature) * 10) / 10
      : tempC;
    const humidityPercent = Math.min(100, Math.max(0, Math.round(Number(d.current.relative_humidity_2m))));
    const currentRainMm = Math.max(0, Math.round(Number(d.current.precipitation ?? 0) * 10) / 10);
    const cloudCoverPercent = Math.min(100, Math.max(0, Math.round(Number(d.current.cloud_cover ?? 0))));
    const windSpeedKmh = Math.max(0, Math.round(Number(d.current.wind_speed_10m ?? 0) * 10) / 10);
    const windDirDeg = Number.isFinite(d.current.wind_direction_10m)
      ? Math.round(Number(d.current.wind_direction_10m))
      : null;
    const compass = degToCompass(windDirDeg ?? undefined);
    const currCode = Number(d.current.weather_code ?? 0);
    const currDesc = describeWmoWeather(currCode);

    const forecast5Day = (d.daily.time || []).slice(0, 5).map((dateStr, idx) => {
      const wCode = Number(d.daily?.weather_code?.[idx] ?? 0);
      const wDesc = describeWmoWeather(wCode);
      return {
        date: dateStr,
        tempMaxC: Math.round(Number(d.daily?.temperature_2m_max?.[idx] ?? tempC) * 10) / 10,
        tempMinC: Math.round(Number(d.daily?.temperature_2m_min?.[idx] ?? tempC) * 10) / 10,
        rainMm: Math.max(0, Math.round(Number(d.daily?.precipitation_sum?.[idx] ?? 0) * 10) / 10),
        rainProbPercent: Math.min(
          100,
          Math.max(0, Math.round(Number(d.daily?.precipitation_probability_max?.[idx] ?? 0)))
        ),
        windMaxKmh: Math.max(
          0,
          Math.round(Number(d.daily?.wind_speed_10m_max?.[idx] ?? windSpeedKmh) * 10) / 10
        ),
        weatherCode: wCode,
        conditionText: wDesc.en,
        conditionTextHi: wDesc.hi,
      };
    });

    // Extract next 24 hours starting at current IST hour
    const nowIstStr = new Date(Date.now() + 19800 * 1000).toISOString().slice(0, 13);
    const hourlyTimes = d.hourly?.time || [];
    let startIdx = hourlyTimes.findIndex((t) => t.slice(0, 13) >= nowIstStr);
    if (startIdx < 0) startIdx = 0;

    const hourly24h = hourlyTimes.slice(startIdx, startIdx + 24).map((tStr, offset) => {
      const i = startIdx + offset;
      return {
        timeIst: tStr.slice(11, 16),
        dateIst: tStr.slice(0, 10),
        temperatureC: Math.round(Number(d.hourly?.temperature_2m?.[i] ?? tempC) * 10) / 10,
        rainProbPercent: Math.min(
          100,
          Math.max(0, Math.round(Number(d.hourly?.precipitation_probability?.[i] ?? 0)))
        ),
        rainMm: Math.max(0, Math.round(Number(d.hourly?.precipitation?.[i] ?? 0) * 10) / 10),
        windSpeedKmh: Math.max(
          0,
          Math.round(Number(d.hourly?.wind_speed_10m?.[i] ?? windSpeedKmh) * 10) / 10
        ),
        cloudCoverPercent: Math.min(
          100,
          Math.max(0, Math.round(Number(d.hourly?.cloud_cover?.[i] ?? cloudCoverPercent)))
        ),
        weatherCode: Number(d.hourly?.weather_code?.[i] ?? currCode),
      };
    });

    const todayForecast = forecast5Day[0];
    const favorableDays = forecast5Day.filter(
      (day) => day.rainProbPercent < 40 && day.windMaxKmh < 20
    ).length;

    const adv = buildFarmingWeatherAdvisories({
      tempC,
      humidityPercent,
      rainProbPercent: todayForecast?.rainProbPercent ?? 0,
      todayRainMm: todayForecast?.rainMm ?? currentRainMm,
      windSpeedKmh,
      nextFavorableDaysCount: favorableDays,
    });

    const updatedAt = d.current.time
      ? d.current.time.slice(0, 16)
      : new Date(Date.now() + 19800 * 1000).toISOString().slice(0, 16);

    res.json({
      connected: true,
      isLive: true,
      location: resolved.resolvedName,
      locationHi: resolved.resolvedNameHi,
      state: resolved.state,
      district: resolved.district,
      latitude: resolved.latitude,
      longitude: resolved.longitude,
      source: 'Open-Meteo Live Meteorological API (Global & Regional NWP)',
      sourceDetails: {
        imdStatus: imdCheck.statusNote,
        openWeatherStatus,
        geocodeSource: resolved.geocodeSource,
      },
      updatedAt,
      current: {
        temperatureC: tempC,
        feelsLikeC,
        tempMaxTodayC: todayForecast?.tempMaxC ?? null,
        tempMinTodayC: todayForecast?.tempMinC ?? null,
        humidityPercent,
        precipitationMm: currentRainMm,
        rainProbTodayPercent: todayForecast?.rainProbPercent ?? 0,
        windSpeedKmh,
        windDirectionDeg: windDirDeg,
        windDirectionLabel: compass.en,
        windDirectionLabelHi: compass.hi,
        cloudCoverPercent,
        weatherCode: currCode,
        conditionText: currDesc.en,
        conditionTextHi: currDesc.hi,
      },
      hourly24h,
      forecast5Day,
      forecast7Day: forecast5Day,
      alerts: adv.alerts,
      farmingAdvice: adv.farmingAdvice,
      farmingAdviceHi: adv.farmingAdviceHi,
    });
  } catch (err) {
    if (err instanceof WeatherServiceError) {
      res.status(err.statusCode).json({
        connected: false,
        errorCode: err.errorCode,
        error: err.messageHi,
        errorEn: err.messageEn,
      });
      return;
    }

    const message = err instanceof Error ? err.message : 'Weather service unavailable';
    res.status(502).json({
      connected: false,
      errorCode: 'SERVER_ERROR',
      error: `लाइव मौसम सेवा में तकनीकी समस्या आई: ${message}`,
      errorEn: message,
    });
  }
});

// Separate AI Weather Farming Advisory Endpoint (never fabricates weather telemetry)
app.post('/api/weather/ai-advice', async (req, res) => {
  try {
    const {
      location = 'India',
      cropName = '',
      language = 'hi',
      current = {},
      forecast5Day = [],
    } = req.body ?? {};

    if (!current || typeof current.temperatureC !== 'number') {
      res.status(400).json({ error: 'Valid meteorological weather data is required first.' });
      return;
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Based strictly on the verified live weather telemetry below, write concise, practical farming precautions in ${targetLang}.
Location: ${location}
Crop focus (if provided): ${cropName || 'General seasonal crops'}
Current Telemetry: Temp=${current.temperatureC}°C, Humidity=${current.humidityPercent}%, RainProb=${current.rainProbTodayPercent}%, Precip=${current.precipitationMm}mm, Wind=${current.windSpeedKmh} km/h (${current.windDirectionLabel || ''}), Cloud=${current.cloudCoverPercent}%
5-Day Summary: ${JSON.stringify(forecast5Day.slice(0, 5))}

Rules:
- Cover irrigation adjustment, wind safety for spraying/tall crops, heat/cold crop protection, humidity precautions, and best upcoming window for field work.
- Do NOT invent weather measurements and do NOT promise or guarantee crop loss prevention or disease cure.`,
      config: {
        systemInstruction:
          'You are an ICAR-style Indian Agrometeorology Advisor. Give practical, non-alarmist farm advisories clearly marked as guidance, never guaranteeing zero crop damage.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            irrigationAdvice: { type: Type.STRING },
            windSafetyAdvice: { type: Type.STRING },
            temperatureAdvice: { type: Type.STRING },
            humidityPrecaution: { type: Type.STRING },
            favorableWorkWindow: { type: Type.STRING },
            disclaimer: { type: Type.STRING },
          },
          required: [
            'irrigationAdvice',
            'windSafetyAdvice',
            'temperatureAdvice',
            'humidityPrecaution',
            'favorableWorkWindow',
            'disclaimer',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI weather advice failed';
    res.status(500).json({ error: message });
  }
});

// 5. Live Mandi Prices via Official Govt of India data.gov.in / AGMARKNET API
const AGMARKNET_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';

const AGMARKNET_COMMODITY_MAP: Record<string, string[]> = {
  'Paddy / Rice': ['Paddy(Dhan)(Common)', 'Rice', 'Paddy(Dhan)(Basmati)'],
  Rice: ['Paddy(Dhan)(Common)', 'Rice'],
  Wheat: ['Wheat'],
  Maize: ['Maize'],
  Potato: ['Potato'],
  Onion: ['Onion'],
  Tomato: ['Tomato'],
  Mustard: ['Mustard'],
  Pulses: [
    'Arhar (Tur/Red Gram)(Whole)',
    'Lentil (Masur)(Whole)',
    'Bengal Gram(Gram)(Whole)',
  ],
  'Fruits & Vegetables': ['Cauliflower', 'Brinjal', 'Bhindi(Ladies Finger)'],
};

function getDataGovApiKey(): string | null {
  const raw = (process.env.DATA_GOV_IN_API_KEY || '').trim();
  if (
    !raw ||
    raw === 'MY_DATA_GOV_IN_API_KEY' ||
    raw.startsWith('YOUR_') ||
    raw.includes('PLACEHOLDER')
  ) {
    return null;
  }
  return raw;
}

class DataGovAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataGovAuthError';
  }
}

interface DataGovRecord {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
  variety?: string;
  grade?: string;
  arrival_date?: string;
  min_price?: string | number;
  max_price?: string | number;
  modal_price?: string | number;
}

async function fetchAgmarknetRecords(opts: {
  apiKey: string;
  state: string;
  district?: string;
  commodityName: string;
  market?: string;
  limit?: number;
}): Promise<DataGovRecord[]> {
  const params = new URLSearchParams({
    'api-key': opts.apiKey,
    format: 'json',
    limit: String(opts.limit || 60),
    'filters[state]': opts.state,
    'filters[commodity]': opts.commodityName,
  });
  if (opts.district) {
    params.set('filters[district]', opts.district);
  }
  if (opts.market) {
    params.set('filters[market]', opts.market);
  }

  const url = `https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}?${params.toString()}`;
  const resp = await fetch(url);

  if (resp.status === 401 || resp.status === 403) {
    throw new DataGovAuthError('data.gov.in API Key is invalid or unauthorized.');
  }
  if (!resp.ok) {
    throw new Error(`data.gov.in returned HTTP ${resp.status}`);
  }

  const payload = (await resp.json()) as {
    status?: string;
    message?: string;
    records?: DataGovRecord[];
  };
  if (
    payload.status === 'error' &&
    payload.message &&
    payload.message.toLowerCase().includes('key')
  ) {
    throw new DataGovAuthError('data.gov.in API Key was rejected.');
  }

  return Array.isArray(payload.records) ? payload.records : [];
}

app.get('/api/mandi-prices/status', (_req, res) => {
  res.json({
    connected: Boolean(getDataGovApiKey()),
    provider: 'AGMARKNET / data.gov.in',
  });
});

app.get('/api/mandi-prices', async (req, res) => {
  const state = String(req.query.state || 'Bihar').trim();
  const district = String(req.query.district || 'Patna').trim();
  const commodity = String(req.query.commodity || 'Wheat').trim();
  const mandi = String(req.query.mandi || '').trim();
  const compareScope = String(req.query.scope || 'district').trim();

  const mspInfo = OFFICIAL_MSP_REFERENCE[commodity] || {
    msp: 0,
    season: 'Market',
    seasonHi: 'बाजार आधारित',
    note: 'Check official AGMARKNET portal',
    noteHi: 'AGMARKNET पोर्टल पर जांचें',
  };

  const apiKey = getDataGovApiKey();
  if (!apiKey) {
    res.status(503).json({
      connected: false,
      errorCode: 'MANDI_API_NOT_CONNECTED',
      provider: 'AGMARKNET / data.gov.in',
      state,
      district,
      commodity,
      officialMsp: mspInfo,
      error:
        'लाइव सरकारी मंडी सेवा (AGMARKNET / data.gov.in) अभी कनेक्ट नहीं है। असली मंडी भाव देखने के लिए सर्वर पर सुरक्षित DATA_GOV_IN_API_KEY जोड़ें।',
      errorEn:
        'Live AGMARKNET / data.gov.in mandi service is not connected yet. Configure DATA_GOV_IN_API_KEY securely on the server.',
    });
    return;
  }

  try {
    const candidateCommodities = AGMARKNET_COMMODITY_MAP[commodity] || [commodity];
    let rawRecords: DataGovRecord[] = [];

    // 1. Try district-level (and optional mandi filter) records first unless scope=state
    for (const cname of candidateCommodities) {
      const batch = await fetchAgmarknetRecords({
        apiKey,
        state,
        district: compareScope === 'state' ? undefined : district,
        commodityName: cname,
        market: mandi || undefined,
        limit: 80,
      });
      if (batch.length > 0) {
        rawRecords = rawRecords.concat(batch);
      }
    }

    // 2. If district returned fewer than 2 rows and user didn't lock a specific mandi,
    // also query state-wide mandis so farmers can compare across nearby Bihar/state mandis.
    let scopeUsed: 'district' | 'state' = compareScope === 'state' ? 'state' : 'district';
    if (rawRecords.length < 2 && !mandi && compareScope !== 'state') {
      const stateBatch: DataGovRecord[] = [];
      for (const cname of candidateCommodities) {
        const batch = await fetchAgmarknetRecords({
          apiKey,
          state,
          commodityName: cname,
          limit: 80,
        });
        stateBatch.push(...batch);
      }
      if (stateBatch.length > rawRecords.length) {
        rawRecords = [...rawRecords, ...stateBatch];
        scopeUsed = 'state';
      }
    }

    const seenKeys = new Set<string>();
    const rows = rawRecords
      .map((rec) => {
        const minP = Math.round(Number(rec.min_price ?? 0));
        const maxP = Math.round(Number(rec.max_price ?? 0));
        const modalP = Math.round(Number(rec.modal_price ?? 0));
        const marketName = String(rec.market || '').trim();
        const arrivalDate = String(rec.arrival_date || '').trim();
        if (!marketName || !arrivalDate || (minP <= 0 && maxP <= 0 && modalP <= 0)) {
          return null;
        }
        return {
          mandiName: marketName,
          district: String(rec.district || district).trim(),
          state: String(rec.state || state).trim(),
          commodity: String(rec.commodity || commodity).trim(),
          variety: String(rec.variety || 'FAQ / सामान्य').trim(),
          grade: String(rec.grade || 'FAQ').trim(),
          minPricePerQtl: minP,
          maxPricePerQtl: maxP,
          modalPricePerQtl: modalP,
          reportedTimeOrDate: arrivalDate,
          trend: modalP >= (minP + maxP) / 2 ? 'मज़बूत / Firm' : 'सामान्य / Steady',
          priceType: 'AGMARKNET Live',
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row))
      .filter((row) => {
        const dedupeKey = `${row.mandiName.toLowerCase()}|${row.variety.toLowerCase()}|${row.reportedTimeOrDate}`;
        if (seenKeys.has(dedupeKey)) return false;
        seenKeys.add(dedupeKey);
        return true;
      })
      .sort((a, b) => b.modalPricePerQtl - a.modalPricePerQtl);

    const availableMandis = Array.from(new Set(rows.map((r) => r.mandiName))).sort();
    const latestDate = rows[0]?.reportedTimeOrDate || null;

    res.json({
      connected: true,
      dataAvailable: rows.length > 0,
      provider: 'AGMARKNET / data.gov.in',
      state,
      district,
      commodity,
      scopeUsed,
      latestDate,
      officialMsp: mspInfo,
      availableMandis,
      summaryNote:
        rows.length > 0
          ? scopeUsed === 'state' && compareScope !== 'state'
            ? `${district} सहित ${state} राज्य की ${availableMandis.length} सरकारी मंडियों के वास्तविक AGMARKNET भाव प्राप्त हुए हैं।`
            : `${state} की ${availableMandis.length} मंडियों के वास्तविक AGMARKNET / data.gov.in भाव दिखाए जा रहे हैं।`
          : `चुनी गई फसल (${commodity}) और स्थान (${mandi || district}, ${state}) के लिए आज AGMARKNET / data.gov.in पर कोई लाइव डेटा उपलब्ध नहीं है।`,
      rows,
      sources: [
        { title: 'AGMARKNET Official Portal (DMI)', uri: 'https://agmarknet.gov.in/' },
        { title: 'Open Govt Data (data.gov.in)', uri: 'https://data.gov.in/' },
        { title: 'e-NAM National Market', uri: 'https://enam.gov.in/' },
      ],
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    if (err instanceof DataGovAuthError) {
      res.status(503).json({
        connected: false,
        errorCode: 'DATA_GOV_INVALID_KEY',
        provider: 'AGMARKNET / data.gov.in',
        state,
        district,
        commodity,
        officialMsp: mspInfo,
        error:
          'सरकारी AGMARKNET / data.gov.in API Key अमान्य है या सक्रिय नहीं हुई है। कृपया सही API Key जांचें।',
        errorEn: 'Official data.gov.in API Key is invalid or inactive.',
      });
      return;
    }

    console.error('Mandi prices error:', err instanceof Error ? err.message : 'Unknown error');
    const message = err instanceof Error ? err.message : 'Unable to fetch mandi prices';
    res.status(502).json({
      connected: true,
      errorCode: 'MANDI_UPSTREAM_ERROR',
      state,
      district,
      commodity,
      officialMsp: mspInfo,
      error: `AGMARKNET / data.gov.in से लाइव डेटा लाने में समस्या आई: ${message}`,
      errorEn: message,
    });
  }
});

// 6. Official Government Agriculture & Scheme Announcements (PIB RSS + Official Portals)
function decodeBasicXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function parsePibRssItems(xml: string): Array<{
  title: string;
  url: string;
  publishedAt: string;
}> {
  const items: Array<{ title: string; url: string; publishedAt: string }> = [];
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/gi);
  for (const match of itemMatches) {
    const block = match[1] || '';
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

    const title = decodeBasicXmlEntities(titleMatch?.[1] || '');
    const url = decodeBasicXmlEntities(linkMatch?.[1] || '');
    const publishedAt = decodeBasicXmlEntities(dateMatch?.[1] || '');

    if (title && url.startsWith('https://')) {
      items.push({ title, url, publishedAt });
    }
  }
  return items;
}

const AGRI_PIB_KEYWORDS = [
  'किसान',
  'कृषि',
  'फसल',
  'न्यूनतम समर्थन मूल्य',
  'एमएसपी',
  'उर्वरक',
  'खाद',
  'बीज',
  'सिंचाई',
  'बागवानी',
  'सहकारी चीनी मिल',
  'पैक्स',
  'मत्स्य',
  'पशुपालन',
  'डेयरी',
  'खोपरा',
  'पीएम-किसान',
  'मंडी',
  'अनाज',
  'खाद्यान्न',
  'kisan',
  'agriculture',
  'agriwelfare',
  'farmer',
  'crop',
  'msp',
  'fertilizer',
  'irrigation',
  'pmfby',
  'pm-kisan',
  'horticulture',
];

app.get('/api/schemes/official-updates', async (req, res) => {
  const officialPortals = [
    {
      name: 'Ministry of Agriculture & Farmers Welfare',
      nameHi: 'केंद्रीय कृषि एवं किसान कल्याण मंत्रालय',
      url: 'https://agriwelfare.gov.in/',
    },
    {
      name: 'Press Information Bureau (PIB India)',
      nameHi: 'पत्र सूचना कार्यालय (PIB भारत सरकार)',
      url: 'https://www.pib.gov.in/',
    },
    {
      name: 'DBT Agriculture Bihar',
      nameHi: 'डीबीटी कृषि विभाग, बिहार सरकार',
      url: 'https://dbtagriculture.bihar.gov.in/',
    },
    {
      name: 'PM-KISAN Portal',
      nameHi: 'पीएम-किसान पोर्टल',
      url: 'https://pmkisan.gov.in/',
    },
    {
      name: 'PM Fasal Bima Yojana Portal',
      nameHi: 'प्रधानमंत्री फसल बीमा पोर्टल',
      url: 'https://pmfby.gov.in/',
    },
  ];

  const langParam = String(req.query.lang || 'hi').toLowerCase();
  const rssUrls =
    langParam === 'en'
      ? [
          'https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=2&Regid=3',
          'https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3',
        ]
      : [
          'https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3',
          'https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=2&Regid=3',
        ];

  try {
    let collected: Array<{ title: string; url: string; publishedAt: string; source: string }> = [];

    for (const rssUrl of rssUrls) {
      try {
        const resp = await fetch(rssUrl, { signal: AbortSignal.timeout(5000) });
        if (!resp.ok) continue;
        const xml = await resp.text();
        const parsed = parsePibRssItems(xml);

        const agriOnly = parsed.filter((item) => {
          const low = item.title.toLowerCase();
          return AGRI_PIB_KEYWORDS.some((kw) => low.includes(kw.toLowerCase()));
        });

        for (const item of agriOnly) {
          const normTitle = item.title.trim().toLowerCase();
          if (
            !collected.some(
              (c) => c.url === item.url || c.title.trim().toLowerCase() === normTitle
            )
          ) {
            collected.push({
              ...item,
              source: 'PIB India Official Press Release (pib.gov.in)',
            });
          }
        }
        if (collected.length >= 6) break;
      } catch {
        // Ignore single feed failure and try fallback language feed
      }
    }

    collected = collected.slice(0, 8);

    res.json({
      liveFeedAvailable: collected.length > 0,
      source: 'Press Information Bureau (PIB India)',
      fetchedAt: new Date().toISOString(),
      updates: collected,
      note:
        collected.length > 0
          ? 'भारत सरकार (PIB) की आधिकारिक कृषि एवं किसान कल्याण प्रेस विज्ञप्तियाँ दिखाई जा रही हैं।'
          : 'अभी PIB लाइव फीड में कोई नई कृषि प्रेस विज्ञप्ति उपलब्ध नहीं हुई या फीड अस्थायी रूप से अनुपलब्ध है। कृपया सीधे आधिकारिक पोर्टल जांचें।',
      officialPortals,
    });
  } catch {
    res.json({
      liveFeedAvailable: false,
      source: 'Press Information Bureau (PIB India)',
      fetchedAt: new Date().toISOString(),
      updates: [],
      note: 'आधिकारिक PIB लाइव फीड अभी कनेक्ट नहीं हो पाई। नीचे दिए गए सरकारी पोर्टल से सीधी जाँच करें।',
      officialPortals,
    });
  }
});

// 7. All-India Verified Seed Database, Multi-Factor Recommendation & Admin CRUD
const ADMIN_EMAIL_ADDR = 'aabhishekkumarpathak@gmail.com';
const SEED_DATA_DIR = path.resolve(__dirname, 'data');
const SEED_OVERRIDES_FILE = path.resolve(SEED_DATA_DIR, 'seed_overrides.json');
const FARMER_FIELD_FILE = path.resolve(SEED_DATA_DIR, 'farmer_field_profiles.json');

function getFirebaseWebApiKey(): string {
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return '';
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
    return typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
  } catch {
    return '';
  }
}

interface VerifiedAuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  phoneNumber: string;
}

async function verifyFirebaseBearerToken(req: express.Request): Promise<VerifiedAuthUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length < 20 || idToken.length > 4096) return null;

  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        phoneNumber?: string;
      }>;
    };
    const u = json.users?.[0];
    if (!u?.localId) return null;
    return {
      uid: u.localId,
      email: (u.email || '').toLowerCase(),
      emailVerified: Boolean(u.emailVerified),
      phoneNumber: u.phoneNumber || '',
    };
  } catch {
    return null;
  }
}

function isSafeHttpsExternalUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function ensureSeedDataDir(): Promise<void> {
  await fsPromises.mkdir(SEED_DATA_DIR, { recursive: true });
}

async function readSeedOverrides(): Promise<Record<string, SeedVarietyRecord>> {
  try {
    if (!SEED_OVERRIDES_FILE.startsWith(SEED_DATA_DIR + path.sep)) return {};
    const raw = await fsPromises.readFile(SEED_OVERRIDES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, SeedVarietyRecord>) : {};
  } catch {
    return {};
  }
}

async function writeSeedOverrides(map: Record<string, SeedVarietyRecord>): Promise<void> {
  if (!SEED_OVERRIDES_FILE.startsWith(SEED_DATA_DIR + path.sep)) {
    throw new Error('Invalid storage boundary');
  }
  await ensureSeedDataDir();
  await fsPromises.writeFile(SEED_OVERRIDES_FILE, JSON.stringify(map, null, 2), 'utf8');
}

async function readAllFarmerFieldProfiles(): Promise<Record<string, unknown>> {
  try {
    if (!FARMER_FIELD_FILE.startsWith(SEED_DATA_DIR + path.sep)) return {};
    const raw = await fsPromises.readFile(FARMER_FIELD_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function writeAllFarmerFieldProfiles(map: Record<string, unknown>): Promise<void> {
  if (!FARMER_FIELD_FILE.startsWith(SEED_DATA_DIR + path.sep)) {
    throw new Error('Invalid storage boundary');
  }
  await ensureSeedDataDir();
  await fsPromises.writeFile(FARMER_FIELD_FILE, JSON.stringify(map, null, 2), 'utf8');
}

async function getMergedSeedCatalog(): Promise<SeedVarietyRecord[]> {
  const overrides = await readSeedOverrides();
  const baseMap = new Map<string, SeedVarietyRecord>();
  for (const item of BUILTIN_SEED_CATALOG) {
    baseMap.set(item.id, item);
  }
  for (const [id, rec] of Object.entries(overrides)) {
    baseMap.set(id, rec);
  }
  return Array.from(baseMap.values());
}

app.get('/api/seeds/meta', async (_req, res) => {
  const seeds = await getMergedSeedCatalog();
  res.json({
    crops: SEED_CROP_LIST,
    mspBenchmarks: CROP_MSP_BENCHMARKS,
    localLandPresets: LOCAL_KATHA_BIGHA_PRESETS,
    totalVarieties: seeds.length,
    officialPortals: [
      { name: 'SeedNet India Portal (DAC&FW)', url: 'https://seednet.gov.in/' },
      { name: 'ICAR Official Portal', url: 'https://icar.org.in/' },
      { name: 'PPV&FRA Authority India', url: 'https://plantauthority.gov.in/' },
      { name: 'National Seeds Corporation (NSC)', url: 'https://www.indiaseeds.com/' },
      { name: 'Bihar Agricultural University (BAU Sabour)', url: 'https://bausabour.ac.in/' },
      { name: 'RPCAU Pusa, Samastipur (Bihar)', url: 'https://www.rpcau.ac.in/' },
      { name: 'Bihar Rajya Beej Nigam (BRBN)', url: 'https://brbn.bihar.gov.in/' },
    ],
    liveFeedDisclosure: {
      seedNetLiveApiAvailable: false,
      noteHi:
        'SeedNet / BRBN / NSC व निजी बीज कंपनियों से स्वचालित लाइव कीमत या पैकेट फोटो API सार्वजनिक रूप से उपलब्ध नहीं है। इसलिए अधिसूचित वैरायटी विवरण ICAR/SAU स्रोतों से सत्यापित हैं, और जहाँ बाज़ार कीमत या असली पैकेट फोटो सत्यापित नहीं है, वहाँ पारदर्शी रूप से "सत्यापित नहीं (Not Verified)" दिखाया जाता है।',
      noteEn:
        'No public automated live retail MRP/photo API is exposed by SeedNet, BRBN, NSC, or seed companies. Notified agronomic specs come from ICAR/SAU records, while unverified market prices and photos are strictly marked Not Verified until updated by Admin or farmer.',
    },
  });
});

app.get('/api/seeds', async (req, res) => {
  try {
    const crop = typeof req.query.crop === 'string' ? req.query.crop.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const season = typeof req.query.season === 'string' ? req.query.season.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const biharOnly = req.query.biharOnly === 'true';
    const packetWeight = Number(req.query.packetWeightKg);
    const maxPricePerKg = Number(req.query.maxPricePerKg);
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy.trim() : 'recommended';

    let list = await getMergedSeedCatalog();

    if (crop && crop !== 'All') {
      list = list.filter((s) => s.cropType.toLowerCase() === crop.toLowerCase());
    }
    if (biharOnly) {
      list = list.filter((s) => s.isBiharRecommended);
    }
    if (season && season !== 'All') {
      list = list.filter(
        (s) => s.sowingSeason === 'Multi' || s.sowingSeason.toLowerCase() === season.toLowerCase()
      );
    }
    if (Number.isFinite(packetWeight) && packetWeight > 0) {
      list = list.filter(
        (s) =>
          s.packetWeightsKg.includes(packetWeight) ||
          Math.abs(s.defaultPacketWeightKg - packetWeight) < 0.01
      );
    }
    if (Number.isFinite(maxPricePerKg) && maxPricePerKg > 0) {
      list = list.filter(
        (s) => s.defaultSeedPricePerKg === null || s.defaultSeedPricePerKg <= maxPricePerKg
      );
    }
    if (search) {
      list = list.filter((s) => {
        const hay = [
          s.companyName,
          s.companyNameHi,
          s.brandName,
          s.varietyName,
          s.varietyNameHi,
          s.varietyNumber,
          s.cropType,
          s.cropTypeHi,
          s.biharRecommendationBasis,
          ...s.recommendedStates,
          ...s.recommendedBiharDistricts,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(search);
      });
    }

    const computeRegionScore = (s: SeedVarietyRecord) => {
      let score = 0;
      if (state && s.recommendedStates.some((st) => st.toLowerCase() === state.toLowerCase())) {
        score += 30;
      }
      if (
        district &&
        s.recommendedBiharDistricts.some((d) => d.toLowerCase() === district.toLowerCase())
      ) {
        score += 40;
      }
      if (state.toLowerCase() === 'bihar' && s.isBiharRecommended) score += 25;
      if (s.varietyCategory === 'public_govt_notified') score += 10;
      if (s.diseaseResistanceVerified) score += 8;
      return score;
    };

    if (sortBy === 'low_price') {
      list.sort((a, b) => {
        const pa = a.defaultSeedPricePerKg ?? Number.MAX_SAFE_INTEGER;
        const pb = b.defaultSeedPricePerKg ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    } else if (sortBy === 'high_yield') {
      list.sort((a, b) => (b.defaultYieldQtlPerAcre ?? 0) - (a.defaultYieldQtlPerAcre ?? 0));
    } else if (sortBy === 'low_water') {
      const rank = { low: 0, medium: 1, high: 2 };
      list.sort((a, b) => rank[a.waterDemandLevel] - rank[b.waterDemandLevel]);
    } else if (sortBy === 'early_maturity') {
      list.sort((a, b) => a.durationMinDays - b.durationMinDays);
    } else {
      list.sort((a, b) => computeRegionScore(b) - computeRegionScore(a));
    }

    res.json({
      count: list.length,
      seeds: list,
      salesDataAvailable: false,
      noteHi: 'किस्में ICAR, BAU सबौर, RPCAU पूसा, SeedNet तथा निर्माता विवरण के आधार पर सूचीबद्ध हैं।',
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to fetch seed catalog' });
  }
});

app.post('/api/seeds/recommend', async (req, res) => {
  try {
    const {
      state = 'Bihar',
      district = 'Patna',
      cropType = 'Wheat',
      irrigationType = 'irrigated',
      soilType = '',
      sowingSeason = '',
      budgetInr = 0,
      acres = 1,
    } = req.body ?? {};

    const catalog = await getMergedSeedCatalog();
    const candidates = catalog.filter(
      (s) => s.cropType.toLowerCase() === String(cropType).toLowerCase()
    );

    const safeAcres = Math.max(0.05, Number(acres) || 1);
    const isRainfed =
      String(irrigationType).toLowerCase().includes('rain') ||
      String(irrigationType).includes('वर्षा') ||
      String(irrigationType).includes('सीमित');
    const isFloodProne =
      String(irrigationType).toLowerCase().includes('flood') ||
      String(irrigationType).includes('जलभराव');

    const evaluated = candidates.map((s) => {
      let fitScore = 50;
      const reasonsHi: string[] = [];
      const cautionsHi: string[] = [];

      const stateMatch = s.recommendedStates.some(
        (st) => st.toLowerCase() === String(state).toLowerCase()
      );
      if (stateMatch) {
        fitScore += 20;
        reasonsHi.push(`${state} राज्य के कृषि-जलवायु क्षेत्र के लिए अनुशंसित।`);
      } else {
        fitScore -= 25;
        cautionsHi.push(
          `चेतावनी: यह किस्म मुख्यतः ${s.recommendedStates.join(', ')} के लिए अधिसूचित है (${state} हेतु KVK पुष्टि करें)।`
        );
      }

      if (
        String(state).toLowerCase() === 'bihar' &&
        s.recommendedBiharDistricts.some(
          (d) => d.toLowerCase() === String(district).toLowerCase()
        )
      ) {
        fitScore += 18;
        reasonsHi.push(`${district} (बिहार) जिला अनुशंसा सूची में शामिल (${s.biharRecommendationBasis})।`);
      }

      if (isRainfed) {
        if (s.rainfedSuitable && s.waterDemandLevel === 'low') {
          fitScore += 22;
          reasonsHi.push('कम सिंचाई / वर्षा आधारित खेत के लिए कम पानी की जरूरत।');
        } else if (s.waterDemandLevel === 'high') {
          fitScore -= 25;
          cautionsHi.push('अधिक सिंचाई मांग वाली किस्म — सीमित/वर्षा आधारित खेत में उपज जोखिम अधिक।');
        }
      }

      if (isFloodProne && s.id === 'swarna_sub1') {
        fitScore += 25;
        reasonsHi.push('जलभराव/बाढ़ संभावित भूमि के लिए 10–14 दिन जलमग्न सहनशील।');
      }

      if (
        sowingSeason &&
        s.sowingSeason !== 'Multi' &&
        s.sowingSeason.toLowerCase() !== String(sowingSeason).toLowerCase()
      ) {
        fitScore -= 20;
        cautionsHi.push(`मौसम अंतर: यह किस्म मुख्यतः ${s.sowingSeason} मौसम के लिए है।`);
      }

      if (soilType && s.suitableSoils.some((sl) => soilType.toLowerCase().includes(sl.split('(')[0].trim().toLowerCase()))) {
        fitScore += 8;
        reasonsHi.push(`आपकी मिट्टी (${soilType}) के अनुकूल।`);
      }

      if (s.diseaseResistanceVerified) {
        fitScore += 10;
        reasonsHi.push('ICAR / कृषि विश्वविद्यालय द्वारा सत्यापित रोग सहनशीलता डेटा उपलब्ध।');
      } else {
        cautionsHi.push('रोग प्रतिरोधकता/उपज का स्वतंत्र ICAR परीक्षण प्रमाण अभी उपलब्ध नहीं है।');
      }

      if (budgetInr > 0 && s.varietyCategory === 'private_commercial_brand') {
        const estLowBudgetThreshold = safeAcres * 10000;
        if (budgetInr < estLowBudgetThreshold) {
          cautionsHi.push('सीमित बजट होने पर सरकारी/ICAR प्रमाणित किस्म में प्रारंभिक बीज खर्च कम व जोखिम कम रहता है।');
        }
      }

      if (!s.priceVerified) {
        cautionsHi.push('बाज़ार मूल्य सत्यापित नहीं — अंतिम निर्णय से पहले स्थानीय BRBN/डीलर दर भरें।');
      }

      return {
        seedId: s.id,
        varietyNameHi: s.varietyNameHi,
        varietyCategory: s.varietyCategory,
        fitScore,
        recommended: fitScore >= 65 && stateMatch,
        reasonsHi,
        cautionsHi,
      };
    });

    evaluated.sort((a, b) => b.fitScore - a.fitScore);
    res.json({
      state,
      district,
      cropType,
      recommendations: evaluated,
      ruleDisclaimerHi:
        'यह अनुशंसा केवल उत्पादन मात्रा पर नहीं, बल्कि आपके राज्य/जिले की उपयुक्तता, पानी की उपलब्धता, मिट्टी, बजट और सत्यापित रोग प्रतिरोधकता के आधार पर तैयार की गई है।',
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Recommendation error' });
  }
});

// Admin-only Create / Update Seed Record
app.post('/api/seeds/admin', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || user.email !== ADMIN_EMAIL_ADDR || !user.emailVerified) {
    res.status(403).json({ error: 'Admin authentication required.' });
    return;
  }

  try {
    const body = (req.body ?? {}) as Partial<SeedVarietyRecord>;
    const rawId = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `seed_${Date.now()}`;
    if (!/^[a-zA-Z0-9_-]{2,80}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid seed ID format.' });
      return;
    }

    const companyName = String(body.companyName || '').trim();
    const varietyName = String(body.varietyName || '').trim();
    const cropType = String(body.cropType || 'Wheat') as SeedCropCategory;
    if (!companyName || !varietyName || !SEED_CROP_LIST.some((c) => c.value === cropType)) {
      res.status(400).json({ error: 'Valid companyName, varietyName, and cropType are required.' });
      return;
    }

    const officialInfoUrl = String(body.officialInfoUrl || 'https://seednet.gov.in/').trim();
    if (!isSafeHttpsExternalUrl(officialInfoUrl)) {
      res.status(400).json({ error: 'Official URL must be a valid public https:// link.' });
      return;
    }

    const productPhotoUrl =
      typeof body.productPhotoUrl === 'string' && body.productPhotoUrl.trim()
        ? body.productPhotoUrl.trim()
        : null;
    if (productPhotoUrl && !isSafeHttpsExternalUrl(productPhotoUrl)) {
      res.status(400).json({ error: 'Product photo URL must be a valid public https:// link.' });
      return;
    }

    const packetPhotoUrl =
      typeof body.packetPhotoUrl === 'string' && body.packetPhotoUrl.trim()
        ? body.packetPhotoUrl.trim()
        : null;
    if (packetPhotoUrl && !isSafeHttpsExternalUrl(packetPhotoUrl)) {
      res.status(400).json({ error: 'Packet photo URL must be a valid public https:// link.' });
      return;
    }

    const defaultPkgWt = Math.max(0.01, Number(body.defaultPacketWeightKg) || 1);
    const marketPkgPrice =
      body.marketPacketPriceInr !== undefined &&
      body.marketPacketPriceInr !== null &&
      Number.isFinite(Number(body.marketPacketPriceInr)) &&
      Number(body.marketPacketPriceInr) > 0
        ? Math.round(Number(body.marketPacketPriceInr) * 100) / 100
        : null;
    const pricePerKg =
      marketPkgPrice !== null
        ? Math.round((marketPkgPrice / defaultPkgWt) * 100) / 100
        : body.defaultSeedPricePerKg !== undefined &&
            body.defaultSeedPricePerKg !== null &&
            Number(body.defaultSeedPricePerKg) > 0
          ? Math.round(Number(body.defaultSeedPricePerKg) * 100) / 100
          : null;

    const existingCatalog = await getMergedSeedCatalog();
    const prev = existingCatalog.find((x) => x.id === rawId);
    const cropMeta = SEED_CROP_LIST.find((c) => c.value === cropType)!;

    const record: SeedVarietyRecord = {
      id: rawId,
      varietyCategory:
        body.varietyCategory === 'private_commercial_brand'
          ? 'private_commercial_brand'
          : prev?.varietyCategory || 'public_govt_notified',
      productPhotoUrl,
      packetPhotoUrl,
      photoStatusNoteHi: productPhotoUrl
        ? 'Admin द्वारा सत्यापित उत्पाद फोटो'
        : 'असली उत्पाद/पैकेट फोटो उपलब्ध नहीं (Not Verified)',
      photoStatusNoteEn: productPhotoUrl
        ? 'Admin verified product photo'
        : 'Real product/packet photo not verified',
      companyName: companyName.slice(0, 140),
      companyNameHi: String(body.companyNameHi || companyName).trim().slice(0, 140),
      brandName: String(body.brandName || companyName).trim().slice(0, 100),
      varietyName: varietyName.slice(0, 140),
      varietyNameHi: String(body.varietyNameHi || varietyName).trim().slice(0, 140),
      varietyNumber: String(body.varietyNumber || varietyName).trim().slice(0, 80),
      productModel: String(body.productModel || prev?.productModel || 'सत्यापित उत्पाद').trim().slice(0, 120),
      cropType,
      cropTypeHi: cropMeta.hi,
      packetWeightsKg:
        Array.isArray(body.packetWeightsKg) && body.packetWeightsKg.length > 0
          ? body.packetWeightsKg.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0)
          : prev?.packetWeightsKg || [defaultPkgWt],
      packetWeightVerified: Boolean(body.packetWeightVerified ?? prev?.packetWeightVerified ?? false),
      packetWeightNoteHi: String(
        body.packetWeightNoteHi || `${defaultPkgWt} किग्रा मानक पैक`
      ).trim(),
      defaultPacketWeightKg: defaultPkgWt,
      marketPacketPriceInr: marketPkgPrice,
      defaultSeedPricePerKg: pricePerKg,
      priceVerified: Boolean(pricePerKg !== null && (body.priceVerified ?? true)),
      priceSource: String(
        body.priceSource ||
          (pricePerKg !== null
            ? 'Admin द्वारा सत्यापित बाज़ार/केंद्र दर'
            : 'सत्यापित नहीं — स्थानीय डीलर दर डालें')
      ).trim(),
      priceUpdatedDate: new Date().toISOString().slice(0, 10),
      sowingSeason:
        body.sowingSeason === 'Kharif' ||
        body.sowingSeason === 'Rabi' ||
        body.sowingSeason === 'Zaid' ||
        body.sowingSeason === 'Multi'
          ? body.sowingSeason
          : prev?.sowingSeason || cropMeta.defaultSeason,
      suitableSeasonHi: String(body.suitableSeasonHi || prev?.suitableSeasonHi || cropMeta.defaultSeason).trim(),
      cropDurationDays: String(body.cropDurationDays || prev?.cropDurationDays || '110–130 दिन').trim(),
      durationMinDays: Math.max(30, Number(body.durationMinDays) || prev?.durationMinDays || 110),
      durationMaxDays: Math.max(35, Number(body.durationMaxDays) || prev?.durationMaxDays || 130),
      seedRateKgPerAcre:
        body.seedRateKgPerAcre !== undefined && body.seedRateKgPerAcre !== null
          ? Number(body.seedRateKgPerAcre)
          : prev?.seedRateKgPerAcre ?? 10,
      seedRateNoteHi: String(body.seedRateNoteHi || prev?.seedRateNoteHi || 'पैकेट निर्देश अनुसार').trim(),
      expectedYieldRangeHi: String(
        body.expectedYieldRangeHi || prev?.expectedYieldRangeHi || 'सत्यापित उपज आंकड़ा उपलब्ध नहीं'
      ).trim(),
      defaultYieldQtlPerAcre:
        body.defaultYieldQtlPerAcre !== undefined
          ? body.defaultYieldQtlPerAcre !== null
            ? Number(body.defaultYieldQtlPerAcre)
            : null
          : prev?.defaultYieldQtlPerAcre ?? null,
      yieldSource: String(body.yieldSource || prev?.yieldSource || 'Admin अपडेट').trim(),
      waterRequirementHi: String(body.waterRequirementHi || prev?.waterRequirementHi || 'मध्यम सिंचाई').trim(),
      waterDemandLevel:
        body.waterDemandLevel === 'low' || body.waterDemandLevel === 'high'
          ? body.waterDemandLevel
          : prev?.waterDemandLevel || 'medium',
      rainfedSuitable: Boolean(body.rainfedSuitable ?? prev?.rainfedSuitable ?? false),
      suitableSoilHi: String(body.suitableSoilHi || prev?.suitableSoilHi || 'दोमट मिट्टी').trim(),
      suitableSoils:
        Array.isArray(body.suitableSoils) && body.suitableSoils.length > 0
          ? body.suitableSoils.map(String)
          : prev?.suitableSoils || ['Alluvial Soil (जलोढ़ मिट्टी)', 'Loamy Soil (दोमट मिट्टी)'],
      diseaseResistanceHi: String(
        body.diseaseResistanceHi || prev?.diseaseResistanceHi || 'सत्यापित रिपोर्ट उपलब्ध नहीं'
      ).trim(),
      pestToleranceHi: String(body.pestToleranceHi || prev?.pestToleranceHi || 'सामान्य निगरानी').trim(),
      diseaseResistanceVerified: Boolean(
        body.diseaseResistanceVerified ?? prev?.diseaseResistanceVerified ?? false
      ),
      diseaseResistanceSource: String(
        body.diseaseResistanceSource || prev?.diseaseResistanceSource || 'Admin अपडेट'
      ).trim(),
      germinationPercentMin:
        body.germinationPercentMin !== undefined && body.germinationPercentMin !== null
          ? Number(body.germinationPercentMin)
          : prev?.germinationPercentMin ?? 75,
      germinationNoteHi: String(
        body.germinationNoteHi || prev?.germinationNoteHi || cropMeta.imscsMinGerminationNoteHi
      ).trim(),
      productionValidityHi: String(
        body.productionValidityHi || prev?.productionValidityHi || 'पैकेट पर लॉट व वैधता तिथि जांचें'
      ).trim(),
      officialInfoUrl,
      officialSourceName: String(body.officialSourceName || prev?.officialSourceName || 'Official Seed Source').trim(),
      recommendedStates:
        Array.isArray(body.recommendedStates) && body.recommendedStates.length > 0
          ? body.recommendedStates.map(String)
          : prev?.recommendedStates || ['Bihar'],
      isBiharRecommended: Boolean(body.isBiharRecommended ?? prev?.isBiharRecommended ?? true),
      recommendedBiharDistricts:
        Array.isArray(body.recommendedBiharDistricts)
          ? body.recommendedBiharDistricts.map(String)
          : prev?.recommendedBiharDistricts || [],
      biharRecommendationBasis: String(
        body.biharRecommendationBasis || prev?.biharRecommendationBasis || 'Admin सत्यापित प्रविष्टि'
      ).trim(),
      salesDataAvailable: Boolean(body.salesDataAvailable ?? false),
      isAdminManaged: true,
    };

    const overrides = await readSeedOverrides();
    overrides[record.id] = record;
    await writeSeedOverrides(overrides);

    res.json({ ok: true, seed: record });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to save seed record' });
  }
});

app.delete('/api/seeds/admin/:id', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || user.email !== ADMIN_EMAIL_ADDR || !user.emailVerified) {
    res.status(403).json({ error: 'Admin authentication required.' });
    return;
  }

  const seedId = req.params.id;
  if (!/^[a-zA-Z0-9_-]{2,80}$/.test(seedId)) {
    res.status(400).json({ error: 'Invalid seed ID' });
    return;
  }

  const overrides = await readSeedOverrides();
  if (!overrides[seedId]) {
    res.status(404).json({ error: 'No custom/override record found for this ID' });
    return;
  }
  delete overrides[seedId];
  await writeSeedOverrides(overrides);
  res.json({ ok: true, deletedId: seedId });
});

// Farmer Field Profile Persistence (Authenticated owner-only)
app.get('/api/seeds/farmer-profile', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const all = await readAllFarmerFieldProfiles();
  res.json({ profile: all[user.uid] || null });
});

app.post('/api/seeds/farmer-profile', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const body = (req.body ?? {}) as Record<string, unknown>;
  const saved = {
    uid: user.uid,
    state: String(body.state || 'Bihar').slice(0, 80),
    district: String(body.district || 'Patna').slice(0, 80),
    village: String(body.village || '').slice(0, 100),
    cropType: String(body.cropType || 'Wheat').slice(0, 40),
    areaValue: Number(body.areaValue) || 1,
    areaUnit: String(body.areaUnit || 'katha').slice(0, 20),
    kathaPresetId: String(body.kathaPresetId || 'bihar_pakka_patna').slice(0, 60),
    customKathaSqFt: Number(body.customKathaSqFt) || 1361.25,
    irrigationType: String(body.irrigationType || '').slice(0, 100),
    soilType: String(body.soilType || '').slice(0, 100),
    sowingSeason: String(body.sowingSeason || 'Rabi').slice(0, 20),
    budgetInr: Number(body.budgetInr) || 0,
    updatedAt: new Date().toISOString(),
  };

  const all = await readAllFarmerFieldProfiles();
  all[user.uid] = saved;
  await writeAllFarmerFieldProfiles(all);
  res.json({ ok: true, profile: saved });
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
