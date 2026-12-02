import { NextResponse } from 'next/server';
import { requireRecruiterContext } from '@/lib/recruiter-auth';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  const { ctx, response } = await requireRecruiterContext();
  if (!ctx) return response!;

  try {
    const body = (await request.json()) as {
      applicationId?: string;
      stage?: 'interviewed' | 'offered' | 'rejected';
      rubric?: {
        problem_solving: number;
        system_design: number;
        code_authenticity: number;
        communication: number;
      };
      notes?: string;
      offeredCtcLpa?: number | null;
    };

    if (!body.applicationId || !body.stage) {
      return NextResponse.json(
        { error: 'applicationId and stage are required.' },
        { status: 400 }
      );
    }

    const { data: app, error } = await ctx.supabase
      .from('drive_applications')
      .update({
        stage: body.stage,
        feedback_rubric_json: body.rubric ?? {},
        feedback_notes: body.notes?.trim() || '',
        offered_ctc_lpa: body.stage === 'offered' ? body.offeredCtcLpa ?? 12.0 : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', body.applicationId)
      .select()
      .single();

    if (error || !app) {
      return NextResponse.json({ error: error?.message || 'Application not found.' }, { status: 404 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: `recruiter.interview_${body.stage}`,
      entity_type: 'drive_application',
      entity_id: app.id,
      payload_json: {
        stage: body.stage,
        offered_ctc_lpa: app.offered_ctc_lpa,
        rubric: body.rubric ?? {},
      },
    });

    return NextResponse.json({ ok: true, application: app });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save feedback.' },
      { status: 500 }
    );
  }
}
