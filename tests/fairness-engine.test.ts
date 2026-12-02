import { describe, it, expect } from 'vitest';
import { evaluateFairnessFourFifths } from '@/lib/engines/fairness-engine';

describe('Fairness Engine — Four-Fifths (0.80) Adverse Impact Audit', () => {
  it('passes when all demographic and branch impact ratios are >= 0.80', () => {
    const cohort = [
      { student_id: '1', gender: 'Male', category: 'General', branch: 'COMPS', college_tier: 'Tier 2', selected: true },
      { student_id: '2', gender: 'Male', category: 'General', branch: 'COMPS', college_tier: 'Tier 2', selected: false },
      { student_id: '3', gender: 'Female', category: 'OBC', branch: 'IT', college_tier: 'Tier 2', selected: true },
      { student_id: '4', gender: 'Female', category: 'OBC', branch: 'IT', college_tier: 'Tier 2', selected: false },
    ];

    const report = evaluateFairnessFourFifths(cohort);
    expect(report.overallPass).toBe(true);
    expect(report.flaggedAlerts).toHaveLength(0);
  });

  it('flags subgroups with Impact Ratio < 0.80 and generates plain-language recommendations', () => {
    const cohort = [
      // COMPS: 4/5 = 80% selected
      { student_id: '1', gender: 'Male', category: 'General', branch: 'COMPS', college_tier: 'Tier 2', selected: true },
      { student_id: '2', gender: 'Female', category: 'General', branch: 'COMPS', college_tier: 'Tier 2', selected: true },
      { student_id: '3', gender: 'Male', category: 'OBC', branch: 'COMPS', college_tier: 'Tier 2', selected: true },
      { student_id: '4', gender: 'Female', category: 'General', branch: 'COMPS', college_tier: 'Tier 2', selected: true },
      { student_id: '5', gender: 'Male', category: 'General', branch: 'COMPS', college_tier: 'Tier 2', selected: false },
      // EXTC: 1/4 = 25% selected (impact ratio = 0.25 / 0.80 = 0.3125 < 0.80!)
      { student_id: '6', gender: 'Male', category: 'SC', branch: 'EXTC', college_tier: 'Tier 2', selected: true },
      { student_id: '7', gender: 'Female', category: 'ST', branch: 'EXTC', college_tier: 'Tier 2', selected: false },
      { student_id: '8', gender: 'Male', category: 'SC', branch: 'EXTC', college_tier: 'Tier 2', selected: false },
      { student_id: '9', gender: 'Female', category: 'SC', branch: 'EXTC', college_tier: 'Tier 2', selected: false },
    ];

    const report = evaluateFairnessFourFifths(cohort);
    expect(report.overallPass).toBe(false);
    const extcAlert = report.flaggedAlerts.find((a) => a.dimension === 'branch' && a.group === 'EXTC');
    expect(extcAlert).toBeDefined();
    expect(extcAlert!.impactRatio).toBeLessThan(0.8);
    expect(report.recommendations.length).toBeGreaterThan(0);
  });
});
