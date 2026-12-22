import { SectorType } from './supabaseAdapter';
import { forensicQuestions } from '../data/forensicQuestions';
import { 
  inferChoiceMetadata, 
  EvidenceBasis, 
  FailureDriver, 
  VisibilityState 
} from './forensicInference';

// ============================================================================
// 2. STAGE-GATING AUDITOR (STRICT PREDICATE)
// ============================================================================

export interface PdfEvidenceStatus {
  isFullyHydrated: boolean;
  isPartial: boolean;
  completedTracksCount: number;
  validAnsweredCount: number;
  statusLabel: string;
}

const VALID_CHOICE_SET = new Set(['A', 'B', 'C', 'D']);

function isValidCompletionMarker(val: any): boolean {
  if (val === true) return true;
  if (typeof val === "string" || typeof val === "number") {
    const parsedDate = Date.parse(String(val));
    return Number.isFinite(parsedDate);
  }
  return false;
}

export function getPdfEvidenceStatus(
  rawResponses: Record<string, any> | null | undefined,
  minSampleThreshold = 10
): PdfEvidenceStatus {
  const responses = rawResponses || {};
  
  const completionMarkers = [
    'QUAD_EXE_COMPLETE',
    'QUAD_MGR_COMPLETE',
    'QUAD_TEC_COMPLETE',
    'QUAD_SYS_COMPLETE'
  ];

  const completedTracksCount = completionMarkers.filter(
    (marker) => isValidCompletionMarker(responses[marker])
  ).length;

  const validAnsweredCount = Object.entries(responses).filter(([key, value]) => {
    if (!key.startsWith('quad_')) return false;
    const cleanVal = String(value ?? '').trim().toUpperCase();
    return VALID_CHOICE_SET.has(cleanVal);
  }).length;

  const isFullyHydrated = completedTracksCount >= 3 && validAnsweredCount >= minSampleThreshold;
  const isPartial = !isFullyHydrated && (completedTracksCount > 0 || validAnsweredCount > 0);

  let statusLabel = 'PROVISIONAL_STAGE_1';
  if (isFullyHydrated) {
    statusLabel = 'VERIFIED_360_TRIANGULATED';
  } else if (isPartial) {
    statusLabel = 'PARTIAL_TELEMETRY_IN_PROGRESS';
  }

  return {
    isFullyHydrated,
    isPartial,
    completedTracksCount,
    validAnsweredCount,
    statusLabel
  };
}

// ============================================================================
// 3. AUTHORITATIVE FORENSIC CALCULATOR (Phase 2 Refactored)
// ============================================================================

export interface CalculatedMetrics {
  companyName: string;
  multiplier: number;
  complianceScore: number;
  annualSalaryLeakage: number;
  forensicInactionLiability: number; 
  isTierThreeExposure: boolean;
  regulatoryAlertActive: boolean;

  reliabilityIndex: number;
  sampleSize: number;
  dominantDriver: FailureDriver | "NONE";
  dominantBasis: EvidenceBasis | "NONE";
  dominantVisibility: VisibilityState | "NONE";
  evidenceDistribution: Record<EvidenceBasis, number>;
  visibilityDistribution: Record<VisibilityState, number>;
  driverDistribution: Record<FailureDriver, number>;
}

const CONFIG_BASIS_WEIGHTS: Record<EvidenceBasis, number> = {
  AUDITED_ARTIFACT: 100,
  DASHBOARD_TELEMETRY: 75,
  TRIBAL_KNOWLEDGE: 40,
  COMPLETE_OPACITY: 10
};

export function calculateForensicMetrics(
  companyName: string,
  responses: Record<string, string> | any,
  explicitSector?: SectorType | string | null
): CalculatedMetrics {
  const fallbackSector: SectorType = "SERVICES";
  const sector = (explicitSector || responses?.sector || fallbackSector).toString().toUpperCase();

  const sectorMultipliers: Record<string, number> = {
    FINANCE: 1.95,     
    HEALTHCARE: 1.85,  
    INDUSTRIAL: 1.35,  
    SERVICES: 1.00,    
  };
  
  const multiplier = sectorMultipliers[sector] || 1.00;

  const inputKeys = Object.keys(responses || {});
  const quadKeys = inputKeys.filter(k => k.startsWith('quad_'));

  const avsAnswers = quadKeys.filter(k => k.toUpperCase().includes('AVS') || responses[k] === 'AVS');
  const igfAnswers = quadKeys.filter(k => k.toUpperCase().includes('IGF') || responses[k] === 'IGF');
  const haiAnswers = quadKeys.filter(k => k.toUpperCase().includes('HAI') || responses[k] === 'HAI');

  // 1. Normalized Deficiency Counting (Replaces arbitrary compounding multipliers)
  let totalDeficiencyWeight = 0;
  quadKeys.forEach(key => {
    const val = String(responses[key] ?? '').trim().toUpperCase();
    if (val === 'D' || val === 'C') {
      totalDeficiencyWeight += 1.0;
    } else if (val === 'B') {
      totalDeficiencyWeight += 0.5;
    }
  });

  // 2. Bounded Compliance Score (Linear penalty normalized over sample size)
  const sampleCount = Math.max(quadKeys.length, 1);
  const deficiencyRatio = totalDeficiencyWeight / sampleCount;
  const rawComplianceScore = 100 - (deficiencyRatio * 75);
  const complianceScore = Math.max(15, Math.min(100, Math.round(rawComplianceScore)));

  // 3. Qualitative Liability Pools (Clean sector scaling without double-counted multipliers)
  const infrastructureLossWeight = avsAnswers.length + haiAnswers.length;
  const salaryLeakageBase = 85_000 + (infrastructureLossWeight * 12_000) + (totalDeficiencyWeight * 15_000);
  
  const complianceRiskWeight = igfAnswers.length * 1.5;
  const legalExposureBase = 450_000 + (complianceRiskWeight * 50_000) + (totalDeficiencyWeight * 35_000);

  // 4. Evidence & Driver Vector Distribution
  const evidenceDistribution: Record<EvidenceBasis, number> = { AUDITED_ARTIFACT: 0, DASHBOARD_TELEMETRY: 0, TRIBAL_KNOWLEDGE: 0, COMPLETE_OPACITY: 0 };
  const driverDistribution: Record<FailureDriver, number> = { GOVERNANCE_GAP: 0, ENGINEERING_ARCH: 0, PROCESS_STRAIN: 0, TOOLING_VOID: 0 };
  const visibilityDistribution: Record<VisibilityState, number> = { AWARE: 0, FATIGUED: 0, BLIND: 0 };

  let totalWeightedBasisSum = 0;
  let activeValidInferencesCount = 0;

  quadKeys.forEach(key => {
    const chosenOptionLetter = responses[key]; 
    const normalizedTargetId = key.replace(/^quad_/, '').toUpperCase().replace(/_/g, '-'); 
    
    const masterQuestionKey = Object.keys(forensicQuestions || {}).find(
      k => k.toUpperCase().replace(/_/g, '-') === normalizedTargetId
    );
    
    const questionObject = masterQuestionKey ? forensicQuestions[masterQuestionKey] : null;
    const pickedChoiceObject = questionObject?.choices?.[chosenOptionLetter as 'A'|'B'|'C'|'D'];

    if (questionObject && pickedChoiceObject) {
      const inferred = inferChoiceMetadata({
        scenario: questionObject.symptomatic_scenario || '',
        choiceText: pickedChoiceObject.text || '',
        regulatoryTag: pickedChoiceObject.regulatory_tag,
        pillar: questionObject.pillar || ''
      });

      evidenceDistribution[inferred.evidence_basis]++;
      driverDistribution[inferred.failure_driver]++;
      visibilityDistribution[inferred.visibility_state]++;

      totalWeightedBasisSum += CONFIG_BASIS_WEIGHTS[inferred.evidence_basis];
      activeValidInferencesCount++;
    }
  });

  // 5. Sample-Size Weighted Reliability Index
  const maxPossibleWeightScore = activeValidInferencesCount * 100;
  const rawReliability = maxPossibleWeightScore > 0 
    ? (totalWeightedBasisSum / maxPossibleWeightScore) * 100 
    : 0;
  
  // Dampen reliability index if total sample size is below recommended 10 responses
  const sampleDampener = Math.min(activeValidInferencesCount / 10, 1.0);
  const computedReliabilityIndex = Math.round(rawReliability * sampleDampener);

  const getDominantVector = <T extends string>(distribution: Record<T, number>): T | "NONE" => {
    if (activeValidInferencesCount === 0) return "NONE";
    return (Object.entries(distribution) as Array<[T, number]>)
      .sort((a, b) => b[1] - a[1])[0][0];
  };

  return {
    companyName,
    multiplier,
    complianceScore,
    annualSalaryLeakage: Math.round(salaryLeakageBase * multiplier),
    forensicInactionLiability: Math.round(legalExposureBase * multiplier), 
    isTierThreeExposure: multiplier >= 1.35, 
    regulatoryAlertActive: sector === 'FINANCE' || sector === 'HEALTHCARE' || igfAnswers.length > 2,

    reliabilityIndex: computedReliabilityIndex,
    sampleSize: activeValidInferencesCount,
    dominantDriver: getDominantVector(driverDistribution),
    dominantBasis: getDominantVector(evidenceDistribution),
    dominantVisibility: getDominantVector(visibilityDistribution),
    evidenceDistribution,
    visibilityDistribution,
    driverDistribution
  };
}
