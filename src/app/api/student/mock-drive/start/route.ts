import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { generateMockInterviewQuestions } from '@/lib/agents/mock-interview-agent';
import { appendAuditLog } from '@/lib/engines/audit-chain';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as { targetRole?: string };
    const targetRole = body.targetRole?.trim() || 'Full-Stack Software Engineer';

    const [aptRes, codingRes, skillsRes, evRes] = await Promise.all([
      ctx.supabase
        .from('mock_questions')
        .select('id, topic, difficulty, prompt, options_json')
        .eq('round_type', 'aptitude')
        .eq('approval_status', 'approved'),
      ctx.supabase
        .from('mock_questions')
        .select('id, topic, difficulty, prompt, starter_code_json, test_cases_json')
        .eq('round_type', 'coding')
        .eq('approval_status', 'approved'),
      ctx.supabase
        .from('student_skills')
        .select('status, taxonomy:skills_taxonomy(slug)')
        .eq('student_id', ctx.profile.id)
        .eq('status', 'verified'),
      ctx.supabase
        .from('skill_evidence')
        .select('title, source_type')
        .eq('student_id', ctx.profile.id)
        .eq('source_type', 'github_repo')
        .limit(3),
    ]);

    const aptitudePool = shuffle(aptRes.data ?? []).slice(0, 30);
    const codingPool = shuffle(codingRes.data ?? []).slice(0, 2);

    const verifiedSlugs = (skillsRes.data ?? []).map((s) => {
      const tax = Array.isArray(s.taxonomy) ? s.taxonomy[0] : s.taxonomy;
      return tax?.slug ?? '';
    }).filter(Boolean);

    const repoNames = (evRes.data ?? []).map((e) => e.title.split(' ')[0]);

    const interviewAgent = await generateMockInterviewQuestions({
      targetRole,
      repoNames,
      verifiedSlugs,
    });

    const { data: attempt, error } = await ctx.supabase
      .from('mock_drive_attempts')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        student_id: ctx.profile.id,
        target_role: targetRole,
        status: 'in_progress',
        aptitude_question_ids: aptitudePool.map((q) => q.id),
        coding_question_ids: codingPool.map((q) => q.id),
        interview_questions_json: interviewAgent.data.questions,
      })
      .select()
      .single();

    if (error || !attempt) {
      return NextResponse.json({ error: error?.message || 'Failed to start mock drive.' }, { status: 400 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'mock_drive.started',
      entity_type: 'mock_drive_attempt',
      entity_id: attempt.id,
      payload_json: {
        target_role: targetRole,
        aptitude_count: aptitudePool.length,
        coding_count: codingPool.length,
        interview_mode: interviewAgent.mode,
      },
    });

    return NextResponse.json({
      attemptId: attempt.id,
      targetRole,
      aptitudeQuestions: aptitudePool,
      codingQuestions: codingPool.map((c) => ({
        id: c.id,
        topic: c.topic,
        difficulty: c.difficulty,
        prompt: c.prompt,
        starter_code_json: c.starter_code_json,
        sample_tests: Array.isArray(c.test_cases_json) ? c.test_cases_json.slice(0, 2) : [],
      })),
      interviewQuestions: interviewAgent.data.questions,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to start mock drive' },
      { status: 500 }
    );
  }
}
