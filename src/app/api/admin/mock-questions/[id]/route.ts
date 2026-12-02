import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const { id } = await context.params;
  const body = (await request.json()) as {
    approvalStatus?: 'approved' | 'rejected' | 'pending';
    prompt?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
  };

  const patch: Record<string, unknown> = {};
  if (body.approvalStatus) patch.approval_status = body.approvalStatus;
  if (body.prompt) patch.prompt = body.prompt.trim();
  if (body.difficulty) patch.difficulty = body.difficulty;

  const { data, error } = await ctx.supabase
    .from('mock_questions')
    .update(patch)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await appendAuditLog(ctx.supabase, {
    tenant_id: ctx.profile.tenant_id,
    actor_id: ctx.profile.id,
    actor_role: ctx.profile.role,
    action: 'mock_question.updated',
    entity_type: 'mock_question',
    entity_id: id,
    payload_json: patch,
  });

  return NextResponse.json({ ok: true, question: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const { id } = await context.params;
  const { error } = await ctx.supabase.from('mock_questions').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await appendAuditLog(ctx.supabase, {
    tenant_id: ctx.profile.tenant_id,
    actor_id: ctx.profile.id,
    actor_role: ctx.profile.role,
    action: 'mock_question.deleted',
    entity_type: 'mock_question',
    entity_id: id,
    payload_json: {},
  });

  return NextResponse.json({ ok: true });
}
