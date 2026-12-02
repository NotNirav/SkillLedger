import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { evaluateSkillStatus, type EvidenceRecord, type SkillStatus } from '@/lib/engines/skill-engine';
import { appendAuditLog } from '@/lib/engines/audit-chain';

interface MilestoneItem {
  id: string;
  title: string;
  skill_slug: string;
  task: string;
  proof_type: 'learning_project' | 'lab_submission' | 'mentor_attestation' | 'github_repo';
  completed: boolean;
  proof_url: string | null;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      milestoneId?: string;
      proofUrl?: string;
      notes?: string;
    };

    if (!body.milestoneId || !body.proofUrl?.trim()) {
      return NextResponse.json(
        { error: 'milestoneId and a verifiable proofUrl are required.' },
        { status: 400 }
      );
    }

    const { data: lp, error } = await ctx.supabase
      .from('learning_paths')
      .select('*')
      .eq('id', id)
      .eq('student_id', ctx.profile.id)
      .maybeSingle();

    if (error || !lp) {
      return NextResponse.json({ error: 'Learning path not found.' }, { status: 404 });
    }

    const milestones = (lp.milestones_json ?? []) as MilestoneItem[];
    const target = milestones.find((m) => m.id === body.milestoneId);
    if (!target) {
      return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
    }

    const updatedMilestones = milestones.map((m) =>
      m.id === body.milestoneId
        ? { ...m, completed: true, proof_url: body.proofUrl!.trim() }
        : m
    );
    const allCompleted = updatedMilestones.every((m) => m.completed);

    await ctx.supabase
      .from('learning_paths')
      .update({
        milestones_json: updatedMilestones,
        status: allCompleted ? 'completed' : 'active',
        updated_at: new Date().toISOString(),
      })
      .eq('id', lp.id);

    // Attach real verifiable evidence to the corresponding student skill!
    const { data: tax } = await ctx.supabase
      .from('skills_taxonomy')
      .select('id, slug')
      .eq('slug', target.skill_slug)
      .maybeSingle();

    let updatedSkillStatus = 'verified';

    if (tax) {
      let { data: skillRow } = await ctx.supabase
        .from('student_skills')
        .select('id, status, proficiency_score')
        .eq('student_id', ctx.profile.id)
        .eq('taxonomy_id', tax.id)
        .maybeSingle();

      if (!skillRow) {
        const { data: created } = await ctx.supabase
          .from('student_skills')
          .insert({
            tenant_id: ctx.profile.tenant_id,
            student_id: ctx.profile.id,
            taxonomy_id: tax.id,
            status: 'claimed',
            proficiency_score: 75,
          })
          .select('id, status, proficiency_score')
          .single();
        skillRow = created;
      }

      if (skillRow) {
        await ctx.supabase.from('skill_evidence').insert({
          tenant_id: ctx.profile.tenant_id,
          student_id: ctx.profile.id,
          student_skill_id: skillRow.id,
          source_type: target.proof_type || 'learning_project',
          title: `Learning Path Proof: ${target.title}`,
          source_url: body.proofUrl.trim(),
          evidence_date: new Date().toISOString(),
          metadata_json: { notes: body.notes ?? '', milestoneId: target.id },
          verifier_name: 'Learning Path Proof Verifier',
          is_valid: true,
        });

        const { data: allEv } = await ctx.supabase
          .from('skill_evidence')
          .select('id, source_type, title, source_url, evidence_date, verifier_name, is_valid')
          .eq('student_skill_id', skillRow.id);

        const evaluated = evaluateSkillStatus({
          currentStatus: skillRow.status as SkillStatus,
          evidenceRecords: (allEv ?? []) as EvidenceRecord[],
        });
        updatedSkillStatus = evaluated.status;

        await ctx.supabase
          .from('student_skills')
          .update({
            status: evaluated.status,
            proficiency_score: Math.max(skillRow.proficiency_score, 82),
            confidence_rationale: evaluated.reason,
            last_verified_at: evaluated.lastVerifiedAt,
            expires_at: evaluated.expiresAt,
            updated_at: new Date().toISOString(),
          })
          .eq('id', skillRow.id);
      }
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'learning_path.milestone_verified',
      entity_type: 'learning_path',
      entity_id: lp.id,
      payload_json: {
        milestone_id: target.id,
        skill_slug: target.skill_slug,
        resulting_skill_status: updatedSkillStatus,
      },
    });

    return NextResponse.json({
      ok: true,
      milestones: updatedMilestones,
      updatedSkillSlug: target.skill_slug,
      updatedSkillStatus,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to complete milestone.' },
      { status: 500 }
    );
  }
}
