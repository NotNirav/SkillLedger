import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { runPredictiveAnalyticsAgent } from '@/lib/agents/predictive-analytics-agent';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  try {
    const [studentsRes, consentsRes, skillsRes, attemptsRes] = await Promise.all([
      ctx.supabase
        .from('profiles')
        .select(
          'id, full_name, cgpa, active_backlogs, placement_status, is_minor, parental_consent_verified'
        )
        .eq('role', 'student')
        .eq('tenant_id', ctx.profile.tenant_id),
      ctx.supabase
        .from('consent_records')
        .select('student_id, purpose, status')
        .eq('purpose', 'placement_analytics'),
      ctx.supabase
        .from('student_skills')
        .select('student_id, status')
        .eq('status', 'verified'),
      ctx.supabase
        .from('mock_drive_attempts')
        .select('student_id, total_score')
        .eq('status', 'completed')
        .order('completed_at', { ascending: false }),
    ]);

    const consentMap = new Map(
      (consentsRes.data ?? []).map((c) => [c.student_id, c.status === 'granted'])
    );
    const verifiedCountMap = new Map<string, number>();
    for (const sk of skillsRes.data ?? []) {
      verifiedCountMap.set(sk.student_id, (verifiedCountMap.get(sk.student_id) ?? 0) + 1);
    }
    const mockMap = new Map<string, number>();
    for (const att of attemptsRes.data ?? []) {
      if (!mockMap.has(att.student_id)) {
        mockMap.set(att.student_id, Number(((Number(att.total_score) / 70) * 100).toFixed(1)));
      }
    }

    const students = (studentsRes.data ?? []).map((s) => ({
      student_id: s.id,
      full_name: s.full_name,
      cgpa: Number(s.cgpa),
      active_backlogs: s.active_backlogs,
      verified_skill_count: verifiedCountMap.get(s.id) ?? 0,
      mock_score_pct: mockMap.get(s.id) ?? null,
      placement_status: s.placement_status,
      is_minor: s.is_minor,
      parental_consent_verified: s.parental_consent_verified,
      consent_placement_analytics: consentMap.get(s.id) ?? false,
    }));

    const agentRes = await runPredictiveAnalyticsAgent({
      collegeName: ctx.profile.tenant?.name ?? 'VPPCOE&VA',
      students,
    });

    // Stage proposed support candidates into HITL queue ONLY (never directly label or mutate students)
    const stagedIds: string[] = [];
    for (const cand of agentRes.data.proposed_support_candidates.slice(0, 2)) {
      const { data: staged } = await ctx.supabase
        .from('agent_action_queue')
        .insert({
          tenant_id: ctx.profile.tenant_id,
          agent_name: 'Predictive Placement Analytics',
          action_type: 'flag_at_risk',
          target_entity_type: 'profile',
          target_entity_id: cand.student_id,
          title: `Propose Targeted Mentoring Support for ${cand.full_name}`,
          rationale: cand.rationale,
          contributing_factors: cand.contributing_factors,
          confidence_score: cand.confidence_score,
          payload_json: {
            student_id: cand.student_id,
            recommended_support: cand.recommended_action,
          },
          status: 'pending',
        })
        .select('id')
        .single();
      if (staged?.id) stagedIds.push(staged.id);
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'agent.predictive_analytics_executed',
      entity_type: 'agent_action_queue',
      entity_id: stagedIds[0] ?? ctx.profile.tenant_id,
      payload_json: {
        mode: agentRes.mode,
        forecast_rate: agentRes.data.forecast_placement_rate_percent,
        excluded_minors: agentRes.dpdpGovernance.excludedMinorCount,
        staged_hitl_count: stagedIds.length,
      },
    });

    return NextResponse.json({
      ...agentRes,
      stagedIds,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Predictive analytics agent failed.' },
      { status: 500 }
    );
  }
}
