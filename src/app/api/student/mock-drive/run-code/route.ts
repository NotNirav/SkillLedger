import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import {
  executeCandidateCode,
  type CodeTestCase,
  type SupportedLanguage,
} from '@/lib/engines/code-runner';

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      questionId?: string;
      language?: SupportedLanguage;
      code?: string;
    };

    if (!body.questionId || !body.code) {
      return NextResponse.json({ error: 'questionId and code are required.' }, { status: 400 });
    }

    const { data: q, error } = await ctx.supabase
      .from('mock_questions')
      .select('id, test_cases_json')
      .eq('id', body.questionId)
      .maybeSingle();

    if (error || !q) {
      return NextResponse.json({ error: 'Coding question not found.' }, { status: 404 });
    }

    const result = await executeCandidateCode({
      language: body.language || 'javascript',
      code: body.code,
      testCases: (q.test_cases_json ?? []) as CodeTestCase[],
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Code execution failed.' },
      { status: 500 }
    );
  }
}
