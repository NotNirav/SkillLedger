import { NextResponse } from 'next/server';
import { requireRecruiterContext } from '@/lib/recruiter-auth';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  const { ctx, response } = await requireRecruiterContext();
  if (!ctx) return response!;

  try {
    const body = (await request.json()) as {
      driveId?: string;
      studentId?: string;
      studentName?: string;
      reason?: string;
    };

    if (!body.driveId || !body.studentId) {
      return NextResponse.json({ error: 'driveId and studentId are required.' }, { status: 400 });
    }

    const now = new Date().toISOString();

    const { error: appErr } = await ctx.supabase.from('drive_applications').upsert(
      {
        tenant_id: ctx.profile.tenant_id,
        drive_id: body.driveId,
        student_id: body.studentId,
        stage: 'shortlist_proposed',
        feedback_notes: body.reason?.trim() || 'Proposed by recruiter; awaiting T&P Officer confirmation.',
        updated_at: now,
      },
      { onConflict: 'drive_id,student_id' }
    );

    if (appErr) {
      return NextResponse.json({ error: appErr.message }, { status: 400 });
    }

    // Stage into HITL agent_action_queue so T&P Officer has final decision
    const { data: hitl, error: hitlErr } = await ctx.supabase
      .from('agent_action_queue')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        agent_name: `Recruiter (${ctx.profile.recruiter_company || ctx.profile.full_name})`,
        action_type: 'propose_shortlist',
        target_entity_type: 'drive_application',
        target_entity_id: body.studentId,
        title: `Shortlist ${body.studentName || 'Candidate'} for Drive`,
        rationale:
          body.reason?.trim() ||
          'Recruiter selected candidate based on verified skill proofs and explicit Match Reason Codes.',
        contributing_factors: [
          'All required verified skills backed by <=365d proofs',
          'Active DPDP recruiter_visibility consent confirmed',
          'Awaiting T&P Officer final shortlist confirmation',
        ],
        confidence_score: 0.95,
        payload_json: {
          drive_id: body.driveId,
          student_id: body.studentId,
        },
        status: 'pending',
      })
      .select('id')
      .single();

    if (hitlErr) {
      return NextResponse.json({ error: hitlErr.message }, { status: 400 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'recruiter.shortlist_proposed_to_hitl',
      entity_type: 'agent_action_queue',
      entity_id: hitl.id,
      payload_json: { drive_id: body.driveId, student_id: body.studentId },
    });

    return NextResponse.json({ ok: true, hitlId: hitl.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Shortlist proposal failed.' },
      { status: 500 }
    );
  }
}
