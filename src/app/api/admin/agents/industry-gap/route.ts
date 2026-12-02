import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { runIndustryGapAgent } from '@/lib/agents/industry-gap-agent';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  try {
    const [studentsRes, skillsRes, jdsRes, taxRes] = await Promise.all([
      ctx.supabase.from('profiles').select('id').eq('role', 'student'),
      ctx.supabase
        .from('student_skills')
        .select('student_id, status, taxonomy:skills_taxonomy(slug)'),
      ctx.supabase
        .from('job_descriptions')
        .select('required_skills_json, preferred_skills_json')
        .eq('is_active', true),
      ctx.supabase.from('skills_taxonomy').select('slug'),
    ]);

    const cohortSize = Math.max((studentsRes.data ?? []).length, 1);
    const jds = jdsRes.data ?? [];
    const activeJdCount = Math.max(jds.length, 1);

    const verifiedStudentsBySlug = new Map<string, Set<string>>();
    for (const row of skillsRes.data ?? []) {
      if (row.status === 'verified') {
        const tax = Array.isArray(row.taxonomy) ? row.taxonomy[0] : row.taxonomy;
        const slug = String(tax?.slug || '').toLowerCase();
        if (slug) {
          const set = verifiedStudentsBySlug.get(slug) ?? new Set<string>();
          set.add(row.student_id);
          verifiedStudentsBySlug.set(slug, set);
        }
      }
    }

    const jdCountBySlug = new Map<string, number>();
    for (const jd of jds) {
      const mentioned = new Set([
        ...((jd.required_skills_json ?? []) as string[]),
        ...((jd.preferred_skills_json ?? []) as string[]),
      ]);
      for (const slug of mentioned) {
        const s = slug.toLowerCase();
        jdCountBySlug.set(s, (jdCountBySlug.get(s) ?? 0) + 1);
      }
    }

    const skillStats = (taxRes.data ?? []).map((t) => {
      const slug = t.slug.toLowerCase();
      const verifiedCount = verifiedStudentsBySlug.get(slug)?.size ?? 0;
      const jdCount = jdCountBySlug.get(slug) ?? 0;
      return {
        slug,
        jdDemandPct: (jdCount / activeJdCount) * 100,
        cohortVerifiedPct: (verifiedCount / cohortSize) * 100,
        unverifiedCount: Math.max(0, cohortSize - verifiedCount),
      };
    });

    const agentRes = await runIndustryGapAgent({
      collegeName: ctx.profile.tenant?.name ?? 'VPPCOE&VA',
      activeJdCount,
      cohortSize,
      skillStats,
    });

    // Stage top surging gap as HITL workshop proposal (never auto-mutates!)
    let stagedProposalId: string | null = null;
    const topGap = agentRes.data.surging_gaps[0];
    if (topGap) {
      const { data: staged } = await ctx.supabase
        .from('agent_action_queue')
        .insert({
          tenant_id: ctx.profile.tenant_id,
          agent_name: 'Industry Skill-Gap Profiler',
          action_type: 'propose_workshop',
          target_entity_type: 'workshop_cohort',
          target_entity_id: topGap.skill_slug,
          title: `Approve ${topGap.recommended_workshop_title}`,
          rationale: agentRes.data.explanation,
          contributing_factors: agentRes.data.contributing_factors,
          confidence_score: 0.91,
          payload_json: {
            skill_slug: topGap.skill_slug,
            expected_uplift_students: topGap.expected_unlocked_students,
          },
          status: 'pending',
        })
        .select('id')
        .single();
      stagedProposalId = staged?.id ?? null;
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'agent.industry_gap_executed',
      entity_type: 'agent_action_queue',
      entity_id: stagedProposalId ?? ctx.profile.tenant_id,
      payload_json: {
        mode: agentRes.mode,
        gaps_found: agentRes.data.surging_gaps.length,
        staged_hitl_id: stagedProposalId,
      },
    });

    return NextResponse.json({
      ...agentRes,
      stagedProposalId,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Industry gap agent failed.' },
      { status: 500 }
    );
  }
}
