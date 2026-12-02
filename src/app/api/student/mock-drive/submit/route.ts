import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import {
  executeCandidateCode,
  type CodeTestCase,
  type SupportedLanguage,
} from '@/lib/engines/code-runner';
import { evaluateMockInterviewAndPath } from '@/lib/agents/mock-interview-agent';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      attemptId?: string;
      aptitudeAnswers?: Record<string, string>;
      codingSubmissions?: Record<string, { language: SupportedLanguage; code: string }>;
      interviewAnswers?: Record<string, string>;
    };

    if (!body.attemptId) {
      return NextResponse.json({ error: 'attemptId is required.' }, { status: 400 });
    }

    const { data: attempt, error: attErr } = await ctx.supabase
      .from('mock_drive_attempts')
      .select('*')
      .eq('id', body.attemptId)
      .eq('student_id', ctx.profile.id)
      .maybeSingle();

    if (attErr || !attempt) {
      return NextResponse.json({ error: 'Mock drive attempt not found.' }, { status: 404 });
    }

    const aptIds = (attempt.aptitude_question_ids ?? []) as string[];
    const codingIds = (attempt.coding_question_ids ?? []) as string[];

    const [aptQRes, codingQRes, skillsRes, jdsRes] = await Promise.all([
      aptIds.length > 0
        ? ctx.supabase.from('mock_questions').select('id, correct_option').in('id', aptIds)
        : Promise.resolve({ data: [] }),
      codingIds.length > 0
        ? ctx.supabase.from('mock_questions').select('id, test_cases_json').in('id', codingIds)
        : Promise.resolve({ data: [] }),
      ctx.supabase
        .from('student_skills')
        .select('status, taxonomy:skills_taxonomy(slug)')
        .eq('student_id', ctx.profile.id)
        .eq('status', 'verified'),
      ctx.supabase
        .from('job_descriptions')
        .select('required_skills_json')
        .eq('is_active', true)
        .limit(4),
    ]);

    // 1. Score Aptitude (scaled to 30)
    const aptAnswers = body.aptitudeAnswers ?? {};
    const aptRows = aptQRes.data ?? [];
    let aptCorrect = 0;
    for (const q of aptRows) {
      if (aptAnswers[q.id] && aptAnswers[q.id] === q.correct_option) {
        aptCorrect += 1;
      }
    }
    const aptitudeScore =
      aptRows.length > 0 ? Number(((aptCorrect / aptRows.length) * 30).toFixed(1)) : 0;

    // 2. Score 2 Coding problems (10 each = out of 20)
    const codingSubs = body.codingSubmissions ?? {};
    let codingScore = 0;
    for (const cq of codingQRes.data ?? []) {
      const sub = codingSubs[cq.id];
      if (!sub || !sub.code?.trim()) continue;
      const exec = await executeCandidateCode({
        language: sub.language || 'javascript',
        code: sub.code,
        testCases: (cq.test_cases_json ?? []) as CodeTestCase[],
      });
      codingScore += exec.scoreOutOf10;
    }
    codingScore = Number(Math.min(20, codingScore).toFixed(1));

    // 3. Identify missing verified skills for personalized learning path
    const verifiedSlugs = new Set(
      (skillsRes.data ?? []).map((s) => {
        const tax = Array.isArray(s.taxonomy) ? s.taxonomy[0] : s.taxonomy;
        return String(tax?.slug || '').toLowerCase();
      })
    );

    const missingSet = new Set<string>();
    for (const jd of jdsRes.data ?? []) {
      for (const req of (jd.required_skills_json ?? []) as string[]) {
        if (!verifiedSlugs.has(req.toLowerCase())) {
          missingSet.add(req.toLowerCase());
        }
      }
    }

    const interviewQs = (attempt.interview_questions_json ?? []) as Array<{
      id: string;
      prompt: string;
    }>;
    const interviewAns = body.interviewAnswers ?? {};
    const pairedAnswers = interviewQs.map((iq) => ({
      question: iq.prompt,
      answer: interviewAns[iq.id] || '',
    }));

    const interviewAgent = await evaluateMockInterviewAndPath({
      targetRole: attempt.target_role,
      answers: pairedAnswers,
      missingSkills: [...missingSet].slice(0, 3),
      codingScoreOutOf20: codingScore,
      aptitudeScoreOutOf30: aptitudeScore,
    });

    const interviewScore = Number(interviewAgent.data.score_out_of_20.toFixed(1));
    const totalScore = Number((aptitudeScore + codingScore + interviewScore).toFixed(1));

    const personalReport = {
      strengths: interviewAgent.data.strengths,
      gaps: interviewAgent.data.gaps,
      explanation: interviewAgent.data.explanation,
      contributing_factors: interviewAgent.data.contributing_factors,
      agent_mode: interviewAgent.mode,
      aptitude_correct: aptCorrect,
      aptitude_total: aptRows.length,
    };

    const { data: updatedAttempt, error: updErr } = await ctx.supabase
      .from('mock_drive_attempts')
      .update({
        status: 'completed',
        aptitude_answers_json: aptAnswers,
        aptitude_score: aptitudeScore,
        coding_submissions_json: codingSubs,
        coding_score: codingScore,
        interview_answers_json: interviewAns,
        interview_score: interviewScore,
        total_score: totalScore,
        personal_report_json: personalReport,
        completed_at: new Date().toISOString(),
      })
      .eq('id', attempt.id)
      .select()
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 400 });
    }

    // Create proof-producing Learning Path from Mock Drive report
    const milestones = interviewAgent.data.learning_path_milestones.map((m) => ({
      ...m,
      completed: false,
      proof_url: null,
    }));

    const { data: learningPath } = await ctx.supabase
      .from('learning_paths')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        student_id: ctx.profile.id,
        attempt_id: attempt.id,
        title: `${attempt.target_role} Verification Roadmap`,
        target_role: attempt.target_role,
        milestones_json: milestones,
        status: 'active',
      })
      .select()
      .single();

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'mock_drive.completed',
      entity_type: 'mock_drive_attempt',
      entity_id: attempt.id,
      payload_json: {
        aptitude_score: aptitudeScore,
        coding_score: codingScore,
        interview_score: interviewScore,
        total_score: totalScore,
        generated_learning_path_id: learningPath?.id ?? null,
      },
    });

    return NextResponse.json({
      attempt: updatedAttempt,
      learningPath,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to submit mock drive.' },
      { status: 500 }
    );
  }
}
