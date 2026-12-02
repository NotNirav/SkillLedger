import {
  CompetencyProfileSchema,
  fallbackCompetencyProfile,
} from './agent-fallbacks';
import { runStructuredGeminiAgent } from './gemini-client';

export interface CompetencyArtifactInput {
  title: string;
  description?: string | null;
  slugs: string[];
  proficiencyHint: number;
  sourceType: string;
}

export async function runCompetencyProfilerAgent(params: {
  studentName: string;
  artifacts: CompetencyArtifactInput[];
  allowedSlugs: string[];
}) {
  return runStructuredGeminiAgent({
    schema: CompetencyProfileSchema,
    system:
      'You are the SkillLedger Competency Profiler Agent. Map verified student repositories, lab submissions, and certificates strictly to existing ESCO/O*NET/NSQF slugs. Never invent skills not supported by evidence, and never compute AI-code detection scores.',
    prompt: JSON.stringify({
      studentName: params.studentName,
      allowedSlugs: params.allowedSlugs,
      artifacts: params.artifacts,
    }),
    fallback: () => fallbackCompetencyProfile({ artifacts: params.artifacts }),
  });
}
