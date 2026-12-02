import {
  PredictiveAnalyticsSchema,
  fallbackPredictiveAnalytics,
} from './agent-fallbacks';
import { runStructuredGeminiAgent } from './gemini-client';

export interface PredictiveStudentInput {
  student_id: string;
  full_name: string;
  cgpa: number;
  active_backlogs: number;
  verified_skill_count: number;
  mock_score_pct: number | null;
  placement_status: string;
  is_minor: boolean;
  parental_consent_verified: boolean;
  consent_placement_analytics: boolean;
}

/**
 * Forecasts placement trajectory and proposes optional support candidates into HITL queue.
 * Strictly honors India DPDP Act 2023:
 * - Excludes ALL under-18 minors lacking verified parental consent (and disables behavioural profiling).
 * - Excludes ANY student whose placement_analytics consent is revoked.
 */
export async function runPredictiveAnalyticsAgent(params: {
  collegeName: string;
  students: PredictiveStudentInput[];
}) {
  const excludedMinors = params.students.filter(
    (s) => s.is_minor && !s.parental_consent_verified
  );
  const excludedNoConsent = params.students.filter(
    (s) => !(s.is_minor && !s.parental_consent_verified) && !s.consent_placement_analytics
  );

  const eligiblePool = params.students.filter(
    (s) => (!s.is_minor || s.parental_consent_verified) && s.consent_placement_analytics
  );

  const alreadyPlacedOrShortlisted = eligiblePool.filter(
    (s) => s.placement_status === 'placed' || s.placement_status === 'shortlisted'
  ).length;

  const unplacedCandidates = eligiblePool
    .filter((s) => s.placement_status === 'unplaced')
    .map((s) => ({
      student_id: s.student_id,
      full_name: s.full_name,
      cgpa: s.cgpa,
      active_backlogs: s.active_backlogs,
      verified_skill_count: s.verified_skill_count,
      mock_score_pct: s.mock_score_pct,
    }));

  const result = await runStructuredGeminiAgent({
    schema: PredictiveAnalyticsSchema,
    system:
      'You are the SkillLedger Predictive Placement Analytics Agent. Forecast 6-month placement rates across consenting adult students only and propose supportive mentoring actions (never label students "failing"; always output plain-language rationale and contributing_factors for HITL review).',
    prompt: JSON.stringify({
      collegeName: params.collegeName,
      totalEligibleAdultConsenting: eligiblePool.length,
      alreadyPlacedOrShortlisted,
      unplacedCandidates: unplacedCandidates.slice(0, 15),
    }),
    fallback: () =>
      fallbackPredictiveAnalytics({
        totalAdultConsenting: eligiblePool.length,
        alreadyPlacedOrShortlisted,
        candidates: unplacedCandidates,
      }),
  });

  // Safety filter: ensure LLM output never leaks a minor or non-consenting student ID
  const allowedIds = new Set(eligiblePool.map((s) => s.student_id));
  result.data.proposed_support_candidates = result.data.proposed_support_candidates.filter((c) =>
    allowedIds.has(c.student_id)
  );

  return {
    ...result,
    dpdpGovernance: {
      excludedMinorCount: excludedMinors.length,
      excludedNoConsentCount: excludedNoConsent.length,
      evaluatedConsentingAdults: eligiblePool.length,
    },
  };
}
