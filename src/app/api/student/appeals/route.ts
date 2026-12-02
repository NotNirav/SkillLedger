import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      driveId?: string;
      evaluationId?: string;
      reason?: string;
      supportingEvidenceUrl?: string;
    };

    if (!body.driveId || !body.reason?.trim()) {
      return NextResponse.json(
        { error: 'driveId and appeal reason are required.' },
        { status: 400 }
      );
    }

    let evaluationId = body.evaluationId;
    if (!evaluationId) {
      const { data: evalRow } = await ctx.supabase
        .from('eligibility_evaluations')
        .select('id')
        .eq('drive_id', body.driveId)
        .eq('student_id', ctx.profile.id)
        .order('rule_version', { ascending: false })
        .limit(1)
        .maybeSingle();
      evaluationId = evalRow?.id;
    }

    if (!evaluationId) {
      return NextResponse.json(
        { error: 'No persisted eligibility evaluation snapshot found for this drive yet.' },
        { status: 400 }
      );
    }

    const { data: appeal, error } = await ctx.supabase
      .from('eligibility_appeals')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        evaluation_id: evaluationId,
        drive_id: body.driveId,
        student_id: ctx.profile.id,
        reason: body.reason.trim(),
        supporting_evidence_url: body.supportingEvidenceUrl?.trim() || null,
        status: 'pending',
      })
      .select()
      .single();

    if (error || !appeal) {
      return NextResponse.json({ error: error?.message || 'Failed to submit appeal.' }, { status: 400 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'eligibility.appeal_submitted',
      entity_type: 'eligibility_appeal',
      entity_id: appeal.id,
      payload_json: {
        drive_id: body.driveId,
        evaluation_id: evaluationId,
      },
    });

    return NextResponse.json({ ok: true, appeal });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Appeal submission failed.' },
      { status: 500 }
    );
  }
}
