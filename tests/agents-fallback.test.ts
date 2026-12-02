import { describe, it, expect, vi, afterEach } from 'vitest';
import { runCompetencyProfilerAgent } from '@/lib/agents/competency-profiler-agent';
import { runIndustryGapAgent } from '@/lib/agents/industry-gap-agent';
import {
  generateMockInterviewQuestions,
  evaluateMockInterviewAndPath,
} from '@/lib/agents/mock-interview-agent';
import { runPredictiveAnalyticsAgent } from '@/lib/agents/predictive-analytics-agent';
import { runDriveAllocatorAgent } from '@/lib/agents/drive-allocator-agent';

describe('AI Agents — Mandatory Deterministic Fallback & DPDP/Governance Invariants', () => {
  const origGoogleKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const origGeminiKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = origGoogleKey;
    process.env.GEMINI_API_KEY = origGeminiKey;
    vi.restoreAllMocks();
  });

  it('executes all 5 agents cleanly via deterministic fallbacks when API keys are absent', async () => {
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const comp = await runCompetencyProfilerAgent({
      studentName: 'Rahul Sharma',
      allowedSlugs: ['typescript', 'postgresql', 'docker'],
      artifacts: [
        {
          title: 'campus-ledger-ts',
          slugs: ['typescript', 'postgresql'],
          proficiencyHint: 86,
          sourceType: 'github_repo',
        },
      ],
    });
    expect(comp.mode).toBe('deterministic_fallback');
    expect(comp.data.explanation.length).toBeGreaterThan(10);
    expect(comp.data.contributing_factors.length).toBeGreaterThan(0);

    const gap = await runIndustryGapAgent({
      collegeName: 'VPPCOE&VA',
      activeJdCount: 4,
      cohortSize: 25,
      skillStats: [
        { slug: 'docker', jdDemandPct: 75, cohortVerifiedPct: 12, unverifiedCount: 22 },
      ],
    });
    expect(gap.mode).toBe('deterministic_fallback');
    expect(gap.data.surging_gaps[0].skill_slug).toBe('docker');
    expect(gap.data.contributing_factors.length).toBeGreaterThan(0);

    const iq = await generateMockInterviewQuestions({
      targetRole: 'Full-Stack SDE',
      repoNames: ['campus-ledger-ts'],
      verifiedSlugs: ['typescript', 'postgresql'],
    });
    expect(iq.data.questions).toHaveLength(3);
    expect(iq.data.questions.some((q) => q.category === 'repo_walkthrough')).toBe(true);
    expect(iq.data.questions.some((q) => q.category === 'live_modification')).toBe(true);

    const evalRes = await evaluateMockInterviewAndPath({
      targetRole: 'Full-Stack SDE',
      answers: [
        {
          question: 'Walkthrough',
          answer: 'We use PostgreSQL RLS with composite index and idempotency schema plus Vitest tests.',
        },
      ],
      missingSkills: ['docker'],
      codingScoreOutOf20: 15,
      aptitudeScoreOutOf30: 24,
    });
    expect(evalRes.data.score_out_of_20).toBeGreaterThanOrEqual(8);
    expect(evalRes.data.learning_path_milestones[0].skill_slug).toBe('docker');

    const pred = await runPredictiveAnalyticsAgent({
      collegeName: 'VPPCOE&VA',
      students: [
        {
          student_id: 'minor-ananya',
          full_name: 'Ananya Desai',
          cgpa: 8.9,
          active_backlogs: 2,
          verified_skill_count: 0,
          mock_score_pct: 30,
          placement_status: 'unplaced',
          is_minor: true,
          parental_consent_verified: false,
          consent_placement_analytics: false,
        },
        {
          student_id: 'adult-omkar',
          full_name: 'Omkar Jadhav',
          cgpa: 7.6,
          active_backlogs: 1,
          verified_skill_count: 1,
          mock_score_pct: 55,
          placement_status: 'unplaced',
          is_minor: false,
          parental_consent_verified: false,
          consent_placement_analytics: true,
        },
      ],
    });
    expect(pred.dpdpGovernance.excludedMinorCount).toBe(1);
    expect(pred.data.proposed_support_candidates.some((c) => c.student_id === 'minor-ananya')).toBe(false);
    expect(pred.data.proposed_support_candidates.some((c) => c.student_id === 'adult-omkar')).toBe(true);

    const alloc = await runDriveAllocatorAgent({
      companyName: 'BrowserStack',
      senderEmail: 'campus@browserstack.com',
      subject: 'Campus Drive Date',
      emailText: 'We request 2026-12-20 with 14 LPA for COMPS IT CGPA >= 7.5 and verified TypeScript and Docker.',
      existingDrives: [{ title: 'Juspay Drive', drive_date: '2026-12-20', slot_time: '10:00 AM' }],
    });
    expect(alloc.data.clash_detected).toBe(true);
    expect(alloc.data.proposed_date).not.toBe('2026-12-20');
    expect(alloc.data.draft_eligibility_rule.required_verified_skills).toContain('docker');
  });
});
