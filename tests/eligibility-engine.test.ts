import { describe, it, expect } from 'vitest';
import { evaluateEligibility, type EligibilityRuleConfig } from '@/lib/engines/eligibility-engine';

describe('Eligibility Engine — Deterministic Versioned Rules & Explainability', () => {
  const ruleV2: EligibilityRuleConfig = {
    min_cgpa: 7.5,
    max_backlogs: 0,
    allowed_branches: ['COMPS', 'IT', 'AIDS'],
    required_verified_skills: ['typescript', 'postgresql', 'docker'],
    min_mock_score: 50,
    max_existing_offers: 1,
  };

  it('approves student satisfying all academic and verified-skill thresholds', () => {
    const res = evaluateEligibility(
      {
        student_id: 'stu-1',
        full_name: 'Sneha Kulkarni',
        branch: 'COMPS',
        cgpa: 9.12,
        active_backlogs: 0,
        existing_offers: 1,
        mock_score_percent: 90,
        skills: [
          { slug: 'typescript', status: 'verified' },
          { slug: 'postgresql', status: 'verified' },
          { slug: 'docker', status: 'verified' },
        ],
      },
      ruleV2,
      2
    );

    expect(res.eligible).toBe(true);
    expect(res.rule_version).toBe(2);
    expect(res.reason_codes_json.every((r) => r.passed)).toBe(true);
    expect(res.input_snapshot_json.verified_skills).toContain('docker');
  });

  it('rejects student when required skill is claimed or expired (not verified)', () => {
    const res = evaluateEligibility(
      {
        student_id: 'stu-rahul',
        full_name: 'Rahul Sharma',
        branch: 'COMPS',
        cgpa: 8.45,
        active_backlogs: 0,
        existing_offers: 0,
        mock_score_percent: 78.6,
        skills: [
          { slug: 'typescript', status: 'verified' },
          { slug: 'postgresql', status: 'verified' },
          { slug: 'docker', status: 'claimed' },
          { slug: 'java', status: 'expired' },
        ],
      },
      ruleV2,
      2
    );

    expect(res.eligible).toBe(false);
    const dockerCode = res.reason_codes_json.find((c) => c.code === 'MISSING_VERIFIED_SKILL_DOCKER');
    expect(dockerCode).toBeDefined();
    expect(dockerCode?.passed).toBe(false);
    expect(dockerCode?.detail).toContain("currently 'claimed'");
  });

  it('produces identical deterministic results across repeated evaluations (reproducibility)', () => {
    const input = {
      student_id: 'stu-x',
      full_name: 'Omkar Jadhav',
      branch: 'EXTC',
      cgpa: 7.2,
      active_backlogs: 1,
      existing_offers: 0,
      mock_score_percent: 45,
      skills: [{ slug: 'typescript', status: 'expired' as const }],
    };

    const run1 = evaluateEligibility(input, ruleV2, 2);
    const run2 = evaluateEligibility(input, ruleV2, 2);

    expect(run1).toEqual(run2);
    expect(run1.eligible).toBe(false);
    expect(run1.reason_codes_json.some((r) => r.code === 'CGPA_BELOW_CUTOFF')).toBe(true);
    expect(run1.reason_codes_json.some((r) => r.code === 'ACTIVE_BACKLOGS_EXCEEDED')).toBe(true);
    expect(run1.reason_codes_json.some((r) => r.code === 'BRANCH_NOT_INCLUDED')).toBe(true);
  });
});
