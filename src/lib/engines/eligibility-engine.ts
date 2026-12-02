import { z } from 'zod';
import { type SkillStatus } from './skill-engine';

export const EligibilityRuleSchema = z.object({
  min_cgpa: z.number().min(0).max(10),
  max_backlogs: z.number().int().min(0).max(20),
  allowed_branches: z.array(z.string().min(1)).min(1),
  required_verified_skills: z.array(z.string().min(1)).default([]),
  min_mock_score: z.number().min(0).max(100).default(0),
  max_existing_offers: z.number().int().min(0).max(10).default(2),
});

export type EligibilityRuleConfig = z.infer<typeof EligibilityRuleSchema>;

export interface StudentEligibilityInput {
  student_id: string;
  full_name: string;
  branch: string;
  cgpa: number;
  active_backlogs: number;
  existing_offers: number;
  mock_score_percent: number;
  skills: Array<{
    slug: string;
    status: SkillStatus;
  }>;
}

export interface ReasonCode {
  code: string;
  passed: boolean;
  detail: string;
}

export interface EligibilityEvaluationResult {
  student_id: string;
  rule_version: number;
  eligible: boolean;
  input_snapshot_json: {
    cgpa: number;
    active_backlogs: number;
    branch: string;
    existing_offers: number;
    mock_score_percent: number;
    verified_skills: string[];
    non_verified_skills: Array<{ slug: string; status: SkillStatus }>;
  };
  reason_codes_json: ReasonCode[];
  summary_explanation: string;
}

/**
 * Pure deterministic eligibility evaluator.
 * - Expired, claimed, observed, or evidence_linked skills NEVER satisfy required_verified_skills.
 * - Produces immutable input snapshots and human-readable reason codes for appealability.
 */
export function evaluateEligibility(
  student: StudentEligibilityInput,
  rawRule: EligibilityRuleConfig,
  ruleVersion: number
): EligibilityEvaluationResult {
  const rule = EligibilityRuleSchema.parse(rawRule);

  const verifiedSkillSlugs = student.skills
    .filter((s) => s.status === 'verified')
    .map((s) => s.slug.toLowerCase());

  const nonVerifiedSkills = student.skills
    .filter((s) => s.status !== 'verified')
    .map((s) => ({ slug: s.slug.toLowerCase(), status: s.status }));

  const reasonCodes: ReasonCode[] = [];

  // 1. CGPA check
  const cgpaPassed = student.cgpa >= rule.min_cgpa;
  reasonCodes.push({
    code: cgpaPassed ? 'CGPA_OK' : 'CGPA_BELOW_CUTOFF',
    passed: cgpaPassed,
    detail: cgpaPassed
      ? `CGPA ${student.cgpa.toFixed(2)} meets minimum ${rule.min_cgpa.toFixed(2)}.`
      : `CGPA ${student.cgpa.toFixed(2)} is below required ${rule.min_cgpa.toFixed(2)}.`,
  });

  // 2. Backlogs check
  const backlogsPassed = student.active_backlogs <= rule.max_backlogs;
  reasonCodes.push({
    code: backlogsPassed ? 'BACKLOGS_OK' : 'ACTIVE_BACKLOGS_EXCEEDED',
    passed: backlogsPassed,
    detail: backlogsPassed
      ? `${student.active_backlogs} active backlog(s) <= limit ${rule.max_backlogs}.`
      : `${student.active_backlogs} active backlog(s) exceeds limit ${rule.max_backlogs}.`,
  });

  // 3. Branch check
  const normalizedBranch = student.branch.toUpperCase();
  const allowedBranches = rule.allowed_branches.map((b) => b.toUpperCase());
  const branchPassed = allowedBranches.includes(normalizedBranch);
  reasonCodes.push({
    code: branchPassed ? 'BRANCH_OK' : 'BRANCH_NOT_INCLUDED',
    passed: branchPassed,
    detail: branchPassed
      ? `Branch ${normalizedBranch} is permitted (${allowedBranches.join(', ')}).`
      : `Branch ${normalizedBranch} is outside permitted branches (${allowedBranches.join(', ')}).`,
  });

  // 4. Existing offers cap
  const offersPassed = student.existing_offers <= rule.max_existing_offers;
  reasonCodes.push({
    code: offersPassed ? 'OFFER_CAP_OK' : 'OFFER_CAP_REACHED',
    passed: offersPassed,
    detail: offersPassed
      ? `${student.existing_offers} existing offer(s) within policy cap (${rule.max_existing_offers}).`
      : `${student.existing_offers} existing offer(s) exceeds policy cap (${rule.max_existing_offers}).`,
  });

  // 5. Mock drive score check
  const mockPassed = student.mock_score_percent >= rule.min_mock_score;
  reasonCodes.push({
    code: mockPassed ? 'MOCK_SCORE_OK' : 'MOCK_SCORE_BELOW_CUTOFF',
    passed: mockPassed,
    detail: mockPassed
      ? `Mock readiness score ${student.mock_score_percent.toFixed(1)}% >= ${rule.min_mock_score}%.`
      : `Mock readiness score ${student.mock_score_percent.toFixed(1)}% is below ${rule.min_mock_score}%.`,
  });

  // 6. Required VERIFIED skills check (strictly excludes claimed/observed/expired)
  const missingVerified: string[] = [];
  for (const reqSlug of rule.required_verified_skills) {
    const normalizedReq = reqSlug.toLowerCase();
    const isVerified = verifiedSkillSlugs.includes(normalizedReq);
    if (!isVerified) {
      missingVerified.push(normalizedReq);
      const nonVerifiedMatch = nonVerifiedSkills.find((s) => s.slug === normalizedReq);
      const statusDetail = nonVerifiedMatch
        ? `currently '${nonVerifiedMatch.status}' (not verified with fresh <=365d proof)`
        : 'not yet linked with verified proof';
      reasonCodes.push({
        code: `MISSING_VERIFIED_SKILL_${normalizedReq.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
        passed: false,
        detail: `Required verified skill '${normalizedReq}' is ${statusDetail}.`,
      });
    }
  }

  if (missingVerified.length === 0) {
    reasonCodes.push({
      code: 'VERIFIED_SKILLS_OK',
      passed: true,
      detail:
        rule.required_verified_skills.length > 0
          ? `All required verified skills present: ${rule.required_verified_skills.join(', ')}.`
          : 'No mandatory verified skills specified by rule.',
    });
  }

  const eligible = reasonCodes.every((r) => r.passed);
  const failedReasons = reasonCodes.filter((r) => !r.passed).map((r) => r.detail);

  const summary_explanation = eligible
    ? `Eligible (Rule v${ruleVersion}): All ${reasonCodes.length} deterministic academic and verified-skill checks passed.`
    : `Ineligible (Rule v${ruleVersion}): ${failedReasons.join(' ')}`;

  return {
    student_id: student.student_id,
    rule_version: ruleVersion,
    eligible,
    input_snapshot_json: {
      cgpa: student.cgpa,
      active_backlogs: student.active_backlogs,
      branch: normalizedBranch,
      existing_offers: student.existing_offers,
      mock_score_percent: Number(student.mock_score_percent.toFixed(1)),
      verified_skills: verifiedSkillSlugs,
      non_verified_skills: nonVerifiedSkills,
    },
    reason_codes_json: reasonCodes,
    summary_explanation,
  };
}
