import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { EligibilityRuleSchema, evaluateEligibility } from '@/lib/engines/eligibility-engine';
import { evaluateFairnessFourFifths } from '@/lib/engines/fairness-engine';
import { evaluateSkillStatus, type EvidenceRecord, type SkillStatus } from '@/lib/engines/skill-engine';

export async function POST(request: Request) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  try {
    const body = (await request.json()) as { rule?: unknown };
    const rule = EligibilityRuleSchema.parse(body.rule);

    const [studentsRes, skillsRes, attemptsRes] = await Promise.all([
      ctx.supabase
        .from('profiles')
        .select('id, full_name, branch, gender, category, college_tier, cgpa, active_backlogs, existing_offers')
        .eq('role', 'student')
        .eq('tenant_id', ctx.profile.tenant_id),
      ctx.supabase
        .from('student_skills')
        .select(
          `
          student_id, status,
          taxonomy:skills_taxonomy(slug),
          evidence:skill_evidence(id, source_type, title, source_url, evidence_date, verifier_name, is_valid)
        `
        )
        .eq('tenant_id', ctx.profile.tenant_id),
      ctx.supabase
        .from('mock_drive_attempts')
        .select('student_id, total_score')
        .eq('status', 'completed'),
    ]);

    const skillsByStudent = new Map<string, Array<{ slug: string; status: SkillStatus }>>();
    for (const sk of skillsRes.data ?? []) {
      const tax = Array.isArray(sk.taxonomy) ? sk.taxonomy[0] : sk.taxonomy;
      const slug = String(tax?.slug || '').toLowerCase();
      if (!slug) continue;
      const ev = evaluateSkillStatus({
        currentStatus: sk.status as SkillStatus,
        evidenceRecords: (sk.evidence ?? []) as EvidenceRecord[],
      });
      const arr = skillsByStudent.get(sk.student_id) ?? [];
      arr.push({ slug, status: ev.status });
      skillsByStudent.set(sk.student_id, arr);
    }

    const mockMap = new Map<string, number>();
    for (const att of attemptsRes.data ?? []) {
      mockMap.set(att.student_id, (Number(att.total_score) / 70) * 100);
    }

    const simulatedCohort = (studentsRes.data ?? []).map((stu) => {
      const res = evaluateEligibility(
        {
          student_id: stu.id,
          full_name: stu.full_name,
          branch: stu.branch,
          cgpa: Number(stu.cgpa),
          active_backlogs: stu.active_backlogs,
          existing_offers: stu.existing_offers,
          mock_score_percent: mockMap.get(stu.id) ?? 65,
          skills: skillsByStudent.get(stu.id) ?? [],
        },
        rule,
        99
      );
      return {
        student_id: stu.id,
        gender: stu.gender,
        category: stu.category,
        branch: stu.branch,
        college_tier: stu.college_tier,
        selected: res.eligible,
      };
    });

    const fairness = evaluateFairnessFourFifths(simulatedCohort);
    return NextResponse.json({ fairness });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Simulation error' },
      { status: 400 }
    );
  }
}
