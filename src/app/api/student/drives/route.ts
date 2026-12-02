import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { evaluateEligibility, type EligibilityRuleConfig } from '@/lib/engines/eligibility-engine';
import { evaluateSkillStatus, type EvidenceRecord, type SkillStatus } from '@/lib/engines/skill-engine';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [skillsRes, attemptsRes, jdsRes, drivesRes, rulesRes, evalsRes, appealsRes] =
    await Promise.all([
      ctx.supabase
        .from('student_skills')
        .select(
          `
          id, status,
          taxonomy:skills_taxonomy(slug, name),
          evidence:skill_evidence(id, source_type, title, source_url, evidence_date, verifier_name, is_valid)
        `
        )
        .eq('student_id', ctx.profile.id),
      ctx.supabase
        .from('mock_drive_attempts')
        .select('total_score')
        .eq('student_id', ctx.profile.id)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(1),
      ctx.supabase
        .from('job_descriptions')
        .select('*, company:companies(id, name, industry, tier)')
        .eq('is_active', true),
      ctx.supabase
        .from('drives')
        .select('*, company:companies(id, name, industry, tier, package_lpa), jd:job_descriptions(id, title, ctc_lpa, required_skills_json)')
        .order('drive_date', { ascending: true }),
      ctx.supabase
        .from('eligibility_rules')
        .select('*')
        .order('version', { ascending: false }),
      ctx.supabase
        .from('eligibility_evaluations')
        .select('*')
        .eq('student_id', ctx.profile.id)
        .order('evaluated_at', { ascending: false }),
      ctx.supabase
        .from('eligibility_appeals')
        .select('*')
        .eq('student_id', ctx.profile.id)
        .order('created_at', { ascending: false }),
    ]);

  const normalizedSkills = (skillsRes.data ?? []).map((row) => {
    const tax = Array.isArray(row.taxonomy) ? row.taxonomy[0] : row.taxonomy;
    const evaluated = evaluateSkillStatus({
      currentStatus: row.status as SkillStatus,
      evidenceRecords: (row.evidence ?? []) as EvidenceRecord[],
    });
    return {
      slug: String(tax?.slug || '').toLowerCase(),
      name: tax?.name ?? '',
      status: evaluated.status,
    };
  });

  const verifiedSlugs = new Set(
    normalizedSkills.filter((s) => s.status === 'verified').map((s) => s.slug)
  );

  const mockScorePct =
    attemptsRes.data && attemptsRes.data.length > 0
      ? (Number(attemptsRes.data[0].total_score) / 70) * 100
      : 0;

  // Target Companies + Skill Gap Matrix
  const targetCompanies = (jdsRes.data ?? []).map((jd) => {
    const required = (jd.required_skills_json ?? []) as string[];
    const preferred = (jd.preferred_skills_json ?? []) as string[];
    const matchedRequired = required.filter((r) => verifiedSlugs.has(r.toLowerCase()));
    const missingRequired = required.filter((r) => !verifiedSlugs.has(r.toLowerCase()));
    const missingPreferred = preferred.filter((p) => !verifiedSlugs.has(p.toLowerCase()));
    const fitPercent =
      required.length > 0 ? Math.round((matchedRequired.length / required.length) * 100) : 100;

    return {
      jd_id: jd.id,
      title: jd.title,
      company: jd.company,
      ctc_lpa: jd.ctc_lpa,
      location: jd.location,
      min_cgpa: jd.min_cgpa,
      required_skills: required,
      matched_required: matchedRequired,
      missing_required: missingRequired,
      missing_preferred: missingPreferred,
      fit_percent: fitPercent,
    };
  });

  // Drives with live deterministic eligibility check against latest rule version
  const drivesWithEligibility = (drivesRes.data ?? []).map((drive) => {
    const latestRule = (rulesRes.data ?? []).find((r) => r.drive_id === drive.id);
    const persistedEval = latestRule
      ? (evalsRes.data ?? []).find(
          (e) => e.drive_id === drive.id && e.rule_version === latestRule.version
        )
      : null;

    let liveEval = null;
    if (latestRule) {
      liveEval = evaluateEligibility(
        {
          student_id: ctx.profile.id,
          full_name: ctx.profile.full_name,
          branch: ctx.profile.branch,
          cgpa: Number(ctx.profile.cgpa),
          active_backlogs: ctx.profile.active_backlogs,
          existing_offers: ctx.profile.existing_offers,
          mock_score_percent: mockScorePct,
          skills: normalizedSkills,
        },
        latestRule.rule_json as EligibilityRuleConfig,
        latestRule.version
      );
    }

    const appeal = (appealsRes.data ?? []).find((a) => a.drive_id === drive.id) ?? null;

    return {
      ...drive,
      latest_rule: latestRule ?? null,
      persisted_evaluation: persistedEval ?? null,
      live_evaluation: liveEval,
      appeal,
    };
  });

  return NextResponse.json({
    targetCompanies,
    drives: drivesWithEligibility,
    verifiedSkills: [...verifiedSlugs],
  });
}
