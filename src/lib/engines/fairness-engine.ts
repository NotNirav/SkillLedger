export const FOUR_FIFTHS_THRESHOLD = 0.80;

export type FairnessDimension = 'gender' | 'category' | 'branch' | 'college_tier';

export interface FairnessCohortRecord {
  student_id: string;
  gender: string;
  category: string;
  branch: string;
  college_tier: string;
  selected: boolean;
}

export interface SubgroupMetric {
  dimension: FairnessDimension;
  group: string;
  total: number;
  selected: number;
  selectionRate: number;
  impactRatio: number;
  isReferenceGroup: boolean;
  adverseImpactFlag: boolean;
  sampleSizeNote: string | null;
}

export interface FairnessDimensionSummary {
  dimension: FairnessDimension;
  referenceGroup: string;
  referenceRate: number;
  subgroups: SubgroupMetric[];
  hasDisparity: boolean;
}

export interface FairnessAuditReport {
  threshold: number;
  overallPass: boolean;
  totalEvaluated: number;
  totalSelected: number;
  overallSelectionRate: number;
  dimensions: FairnessDimensionSummary[];
  flaggedAlerts: SubgroupMetric[];
  recommendations: string[];
}

/**
 * Evaluates selection/shortlist outcomes under the EEOC Four-Fifths (0.80) Rule
 * (aligned with NYC Local Law 144 and EU AI Act human-oversight requirements).
 */
export function evaluateFairnessFourFifths(
  records: FairnessCohortRecord[],
  dimensions: FairnessDimension[] = ['gender', 'category', 'branch', 'college_tier']
): FairnessAuditReport {
  const totalEvaluated = records.length;
  const totalSelected = records.filter((r) => r.selected).length;
  const overallSelectionRate = totalEvaluated > 0 ? totalSelected / totalEvaluated : 0;

  const dimensionSummaries: FairnessDimensionSummary[] = [];
  const flaggedAlerts: SubgroupMetric[] = [];
  const recommendations: string[] = [];

  for (const dimension of dimensions) {
    const groups = new Map<string, { total: number; selected: number }>();

    for (const rec of records) {
      const key = String(rec[dimension] || 'Unspecified');
      const existing = groups.get(key) ?? { total: 0, selected: 0 };
      existing.total += 1;
      if (rec.selected) existing.selected += 1;
      groups.set(key, existing);
    }

    const entries = [...groups.entries()].map(([group, counts]) => ({
      group,
      total: counts.total,
      selected: counts.selected,
      selectionRate: counts.total > 0 ? counts.selected / counts.total : 0,
    }));

    // Highest performing group (prefer groups with n >= 2 when available so outlier singletons don't distort)
    const eligibleRefs = entries.filter((e) => e.total >= 2);
    const refPool = eligibleRefs.length > 0 ? eligibleRefs : entries;
    const reference = refPool.reduce(
      (best, curr) => (curr.selectionRate > best.selectionRate ? curr : best),
      refPool[0] ?? { group: 'None', total: 0, selected: 0, selectionRate: 0 }
    );

    const subgroups: SubgroupMetric[] = entries
      .map((entry) => {
        const impactRatio =
          reference.selectionRate > 0 ? entry.selectionRate / reference.selectionRate : 1;
        const adverseImpactFlag =
          reference.selectionRate > 0 &&
          entry.group !== reference.group &&
          impactRatio < FOUR_FIFTHS_THRESHOLD;

        const metric: SubgroupMetric = {
          dimension,
          group: entry.group,
          total: entry.total,
          selected: entry.selected,
          selectionRate: Number(entry.selectionRate.toFixed(4)),
          impactRatio: Number(impactRatio.toFixed(4)),
          isReferenceGroup: entry.group === reference.group,
          adverseImpactFlag,
          sampleSizeNote: entry.total < 3 ? `Small subgroup sample (n=${entry.total})` : null,
        };

        if (adverseImpactFlag) {
          flaggedAlerts.push(metric);
          recommendations.push(
            `Disparity detected on ${dimension}='${entry.group}' (Impact Ratio ${metric.impactRatio.toFixed(2)} < 0.80 vs '${reference.group}'): review cutoffs, offer targeted pre-drive skill labs, or document job-relatedness.`
          );
        }

        return metric;
      })
      .sort((a, b) => a.impactRatio - b.impactRatio);

    dimensionSummaries.push({
      dimension,
      referenceGroup: reference.group,
      referenceRate: Number(reference.selectionRate.toFixed(4)),
      subgroups,
      hasDisparity: subgroups.some((s) => s.adverseImpactFlag),
    });
  }

  return {
    threshold: FOUR_FIFTHS_THRESHOLD,
    overallPass: flaggedAlerts.length === 0,
    totalEvaluated,
    totalSelected,
    overallSelectionRate: Number(overallSelectionRate.toFixed(4)),
    dimensions: dimensionSummaries,
    flaggedAlerts,
    recommendations,
  };
}
