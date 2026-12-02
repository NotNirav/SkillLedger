import { IndustryGapSchema, fallbackIndustryGap } from './agent-fallbacks';
import { runStructuredGeminiAgent } from './gemini-client';

export interface SkillSupplyDemandStat {
  slug: string;
  jdDemandPct: number;
  cohortVerifiedPct: number;
  unverifiedCount: number;
}

export async function runIndustryGapAgent(params: {
  collegeName: string;
  activeJdCount: number;
  cohortSize: number;
  skillStats: SkillSupplyDemandStat[];
}) {
  return runStructuredGeminiAgent({
    schema: IndustryGapSchema,
    system:
      'You are the SkillLedger Industry Skill-Gap Profiler Agent. Compare live JD demand against verified cohort skill coverage, rank surging gaps, and propose hands-on workshops for T&P Officer HITL approval. Never alter student records directly.',
    prompt: JSON.stringify(params),
    fallback: () => fallbackIndustryGap({ skillStats: params.skillStats }),
  });
}
