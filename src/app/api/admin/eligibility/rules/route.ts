import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import {
  EligibilityRuleSchema,
  evaluateEligibility,
} from '@/lib/engines/eligibility-engine';
import { evaluateSkillStatus, type EvidenceRecord, type SkillStatus } from '@/lib/engines/skill-engine';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  try {
    const body = (await request.json()) as {
      driveId?: string;
      rule?: unknown;
    };

    if (!body.driveId) {
      return NextResponse.json({ error: 'driveId is required.' }, { status: 400 });
    }

    const parsedRule = EligibilityRuleSchema.parse(body.rule);

    const { data: latestRule } = await ctx.supabase
      .from('eligibility_rules')
      .select('version')
      .eq('drive_id', body.driveId)
      .order('version', { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextVersion = (latestRule?.version ?? 0) + 1;

    const { data: createdRule, error: ruleErr } = await ctx.supabase
      .from('eligibility_rules')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        drive_id: body.driveId,
        version: nextVersion,
        rule_json: parsedRule,
        created_by: ctx.profile.id,
      })
      .select()
      .single();

    if (ruleErr || !createdRule) {
      return NextResponse.json({ error: ruleErr?.message || 'Failed to save rule version.' }, { status: 400 });
    }

    // Load cohort students, skills, evidence, and latest mock scores
    const [studentsRes, skillsRes, attemptsRes] = await Promise.all([
      ctx.supabase
        .from('profiles')
        .select('id, full_name, branch, cgpa, active_backlogs, existing_offers, is_minor')
        .eq('tenant_id', ctx.profile.tenant_id)
        .eq('role', 'student'),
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
        .eq('tenant_id', ctx.profile.tenant_id)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false }),
    ]);

    const skillsByStudent = new Map<string, Array<{ slug: string; status: SkillStatus }>>();
    for (const sk of skillsRes.data ?? []) {
      const tax = Array.isArray(sk.taxonomy) ? sk.taxonomy[0] : sk.taxonomy;
      const slug = String(tax?.slug || '').toLowerCase();
      if (!slug) continue;
      const evaluated = evaluateSkillStatus({
        currentStatus: sk.status as SkillStatus,
        evidenceRecords: (sk.evidence ?? []) as EvidenceRecord[],
      });
      const arr = skillsByStudent.get(sk.student_id) ?? [];
      arr.push({ slug, status: evaluated.status });
      skillsByStudent.set(sk.student_id, arr);
    }

    const mockByStudent = new Map<string, number>();
    for (const att of attemptsRes.data ?? []) {
      if (!mockByStudent.has(att.student_id)) {
        mockByStudent.set(att.student_id, (Number(att.total_score) / 70) * 100);
      }
    }

    const evalPayloads = (studentsRes.data ?? []).map((stu) => {
      const result = evaluateEligibility(
        {
          student_id: stu.id,
          full_name: stu.full_name,
          branch: stu.branch,
          cgpa: Number(stu.cgpa),
          active_backlogs: stu.active_backlogs,
          existing_offers: stu.existing_offers,
          mock_score_percent: mockByStudent.get(stu.id) ?? 65,
          skills: skillsByStudent.get(stu.id) ?? [],
        },
        parsedRule,
        nextVersion
      );
      return {
        tenant_id: ctx.profile.tenant_id,
        drive_id: body.driveId,
        rule_id: createdRule.id,
        rule_version: nextVersion,
        student_id: stu.id,
        eligible: result.eligible,
        input_snapshot_json: result.input_snapshot_json,
        reason_codes_json: result.reason_codes_json,
        summary_explanation: result.summary_explanation,
      };
    });

    if (evalPayloads.length > 0) {
      const { error: evalErr } = await ctx.supabase
        .from('eligibility_evaluations')
        .insert(evalPayloads);
      if (evalErr) {
        return NextResponse.json({ error: evalErr.message }, { status: 400 });
      }
    }

    const eligibleCount = evalPayloads.filter((e) => e.eligible).length;

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'eligibility_rule.version_published',
      entity_type: 'eligibility_rule',
      entity_id: createdRule.id,
      payload_json: {
        drive_id: body.driveId,
        version: nextVersion,
        evaluated_students: evalPayloads.length,
        eligible_count: eligibleCount,
      },
    });

    return NextResponse.json({
      ok: true,
      rule: createdRule,
      evaluatedCount: evalPayloads.length,
      eligibleCount,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to evaluate eligibility rule.' },
      { status: 400 }
    );
  }
}
