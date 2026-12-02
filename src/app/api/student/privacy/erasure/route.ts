import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as { reason?: string };
    const reason = body.reason?.trim() || 'Student exercised Right to Erasure under DPDP Act 2023.';
    const now = new Date().toISOString();

    // Revoke all optional processing & clear external social handles immediately
    await Promise.all([
      ctx.supabase
        .from('consent_records')
        .update({ status: 'revoked', revoked_at: now, updated_at: now })
        .eq('student_id', ctx.profile.id),
      ctx.supabase
        .from('profiles')
        .update({ github_username: null, leetcode_username: null, updated_at: now })
        .eq('id', ctx.profile.id),
    ]);

    const { data: erasure, error } = await ctx.supabase
      .from('data_erasure_requests')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        student_id: ctx.profile.id,
        scope: 'external_ingestors_and_recruiter_visibility',
        reason,
        status: 'completed',
        processed_at: now,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'dpdp.erasure_executed',
      entity_type: 'data_erasure_request',
      entity_id: erasure.id,
      payload_json: { reason },
    });

    return NextResponse.json({ ok: true, erasure });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erasure request failed.' },
      { status: 500 }
    );
  }
}
