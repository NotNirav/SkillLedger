import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function GET() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const { data, error } = await ctx.supabase
    .from('mock_questions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ questions: data ?? [] });
}

export async function POST(request: Request) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  try {
    const body = (await request.json()) as {
      roundType?: 'aptitude' | 'coding' | 'interview';
      topic?: string;
      difficulty?: 'easy' | 'medium' | 'hard';
      prompt?: string;
      options?: string[];
      correctOption?: string;
      expectedRubric?: string;
    };

    if (!body.roundType || !body.topic?.trim() || !body.prompt?.trim()) {
      return NextResponse.json(
        { error: 'roundType, topic, and prompt are required.' },
        { status: 400 }
      );
    }

    const { data: q, error } = await ctx.supabase
      .from('mock_questions')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        round_type: body.roundType,
        topic: body.topic.trim(),
        difficulty: body.difficulty || 'medium',
        prompt: body.prompt.trim(),
        options_json: body.roundType === 'aptitude' ? body.options ?? ['Option A', 'Option B', 'Option C', 'Option D'] : null,
        correct_option: body.roundType === 'aptitude' ? body.correctOption ?? 'Option A' : null,
        expected_rubric: body.expectedRubric?.trim() || null,
        is_ai_generated: false,
        approval_status: 'approved',
        created_by: ctx.profile.id,
      })
      .select()
      .single();

    if (error || !q) {
      return NextResponse.json({ error: error?.message || 'Failed to add question.' }, { status: 400 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'mock_question.created',
      entity_type: 'mock_question',
      entity_id: q.id,
      payload_json: { round_type: q.round_type, topic: q.topic },
    });

    return NextResponse.json({ ok: true, question: q });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Question creation error' },
      { status: 500 }
    );
  }
}
