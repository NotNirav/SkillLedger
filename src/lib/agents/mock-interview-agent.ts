import {
  MockInterviewQuestionsSchema,
  MockInterviewEvaluationSchema,
  fallbackMockInterviewQuestions,
  fallbackMockInterviewEvaluation,
} from './agent-fallbacks';
import { runStructuredGeminiAgent } from './gemini-client';

export async function generateMockInterviewQuestions(params: {
  targetRole: string;
  repoNames: string[];
  verifiedSlugs: string[];
}) {
  return runStructuredGeminiAgent({
    schema: MockInterviewQuestionsSchema,
    system:
      'You are the SkillLedger Mock Interviewer Agent. Create 3 practical interview prompts: (1) a repo_walkthrough question grounded in the student repository, (2) a live_modification task testing real ownership, and (3) a role_architecture question. NEVER include AI-code detection claims.',
    prompt: JSON.stringify(params),
    fallback: () => fallbackMockInterviewQuestions(params),
  });
}

export async function evaluateMockInterviewAndPath(params: {
  targetRole: string;
  answers: Array<{ question: string; answer: string }>;
  missingSkills: string[];
  codingScoreOutOf20: number;
  aptitudeScoreOutOf30: number;
}) {
  return runStructuredGeminiAgent({
    schema: MockInterviewEvaluationSchema,
    system:
      'You are the SkillLedger Mock Interview & Learning Path Agent. Grade the student answers out of 20 fairly with plain-language strengths, gaps, and contributing_factors, and prescribe 2-3 proof-producing mini-projects mapped to missing skill slugs.',
    prompt: JSON.stringify(params),
    fallback: () => fallbackMockInterviewEvaluation(params),
  });
}
