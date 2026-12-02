import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { evaluateSkillStatus, type EvidenceRecord, type SkillStatus } from '@/lib/engines/skill-engine';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      taxonomyId?: string;
      sourceType?: 'lab_submission' | 'certificate' | 'hackathon' | 'mentor_attestation' | 'learning_project';
      title?: string;
      sourceUrl?: string;
      verifierName?: string;
      evidenceDate?: string;
      proficiencyScore?: number;
    };

    if (!body.taxonomyId) {
      return NextResponse.json({ error: 'taxonomyId is required.' }, { status: 400 });
    }

    // Ensure student_skills row exists
    let { data: existingSkill } = await ctx.supabase
      .from('student_skills')
      .select('id, status, proficiency_score')
      .eq('student_id', ctx.profile.id)
      .eq('taxonomy_id', body.taxonomyId)
      .maybeSingle();

    if (!existingSkill) {
      const { data: inserted, error: insErr } = await ctx.supabase
        .from('student_skills')
        .insert({
          tenant_id: ctx.profile.tenant_id,
          student_id: ctx.profile.id,
          taxonomy_id: body.taxonomyId,
          status: 'claimed',
          proficiency_score: body.proficiencyScore ?? 45,
          confidence_rationale: 'Self-declared skill awaiting verifiable proof attachment.',
        })
        .select('id, status, proficiency_score')
        .single();
      if (insErr || !inserted) {
        return NextResponse.json({ error: insErr?.message || 'Failed to add skill.' }, { status: 400 });
      }
      existingSkill = inserted;
    }

    // Optionally attach structured non-repo proof
    if (body.title && body.sourceType) {
      const { error: evErr } = await ctx.supabase.from('skill_evidence').insert({
        tenant_id: ctx.profile.tenant_id,
        student_id: ctx.profile.id,
        student_skill_id: existingSkill.id,
        source_type: body.sourceType,
        title: body.title.trim(),
        source_url: body.sourceUrl?.trim() || null,
        evidence_date: body.evidenceDate ? new Date(body.evidenceDate).toISOString() : new Date().toISOString(),
        verifier_name:
          body.verifierName?.trim() ||
          (body.sourceType === 'hackathon' ? null : 'Institutional Lab / Certificate Portal'),
        is_valid: true,
      });
      if (evErr) {
        return NextResponse.json({ error: evErr.message }, { status: 400 });
      }
    }

    // Re-evaluate strictly via evidence-gated state machine
    const { data: allEvidence } = await ctx.supabase
      .from('skill_evidence')
      .select('id, source_type, title, source_url, evidence_date, verifier_name, is_valid')
      .eq('student_skill_id', existingSkill.id);

    const evaluated = evaluateSkillStatus({
      currentStatus: existingSkill.status as SkillStatus,
      evidenceRecords: (allEvidence ?? []) as EvidenceRecord[],
    });

    const nextScore =
      evaluated.status === 'verified'
        ? Math.max(existingSkill.proficiency_score, body.proficiencyScore ?? 82)
        : evaluated.status === 'evidence_linked'
          ? Math.max(existingSkill.proficiency_score, 70)
          : existingSkill.proficiency_score;

    const { data: updated, error: updErr } = await ctx.supabase
      .from('student_skills')
      .update({
        status: evaluated.status,
        proficiency_score: nextScore,
        confidence_rationale: evaluated.reason,
        last_verified_at: evaluated.lastVerifiedAt,
        expires_at: evaluated.expiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingSkill.id)
      .select()
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 400 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: body.title ? 'skill.evidence_attached' : 'skill.claimed',
      entity_type: 'student_skill',
      entity_id: existingSkill.id,
      payload_json: {
        resulting_status: evaluated.status,
        source_type: body.sourceType ?? null,
        evidence_count: (allEvidence ?? []).length,
      },
    });

    return NextResponse.json({ skill: updated, evaluated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update skill.' },
      { status: 500 }
    );
  }
}
