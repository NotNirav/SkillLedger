'use client';

import * as React from 'react';
import Link from 'next/link';
import { Play, Send, ShieldCheck, TerminalSquare, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';
import type { CodeExecutionResponse, SupportedLanguage } from '@/lib/engines/code-runner';

interface AptitudeQ {
  id: string;
  topic: string;
  difficulty: string;
  prompt: string;
  options_json: string[];
}

interface CodingQ {
  id: string;
  topic: string;
  difficulty: string;
  prompt: string;
  starter_code_json: Record<string, string>;
  sample_tests: Array<{ input: unknown; expected: unknown }>;
}

interface InterviewQ {
  id: string;
  category: string;
  prompt: string;
  rubric: string;
}

interface CompletedAttempt {
  id: string;
  target_role: string;
  aptitude_score: number;
  coding_score: number;
  interview_score: number;
  total_score: number;
  personal_report_json: {
    strengths?: string[];
    gaps?: string[];
    explanation?: string;
    contributing_factors?: string[];
  };
  completed_at: string;
}

export default function StudentMockDrivePage() {
  const [targetRole, setTargetRole] = React.useState('Full-Stack Software Engineer');
  const [starting, setStarting] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const [attemptId, setAttemptId] = React.useState<string | null>(null);
  const [aptQuestions, setAptQuestions] = React.useState<AptitudeQ[]>([]);
  const [codingQuestions, setCodingQuestions] = React.useState<CodingQ[]>([]);
  const [interviewQuestions, setInterviewQuestions] = React.useState<InterviewQ[]>([]);

  const [aptAnswers, setAptAnswers] = React.useState<Record<string, string>>({});
  const [codingSubs, setCodingSubs] = React.useState<
    Record<string, { language: SupportedLanguage; code: string }>
  >({});
  const [codeOutputs, setCodeOutputs] = React.useState<Record<string, CodeExecutionResponse>>({});
  const [runningCodeId, setRunningCodeId] = React.useState<string | null>(null);
  const [interviewAns, setInterviewAns] = React.useState<Record<string, string>>({});
  const [activeRound, setActiveRound] = React.useState('round1');

  const [latestReport, setLatestReport] = React.useState<CompletedAttempt | null>(null);
  const [history, setHistory] = React.useState<CompletedAttempt[]>([]);

  const { pushToast } = useToast();

  const loadHistory = React.useCallback(async () => {
    const res = await fetch('/api/student/learning-path');
    if (res.ok) {
      const json = (await res.json()) as { attempts: CompletedAttempt[] };
      setHistory(json.attempts || []);
      if (json.attempts?.length && !latestReport) {
        setLatestReport(json.attempts[0]);
      }
    }
  }, [latestReport]);

  React.useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  async function startMockDrive() {
    setStarting(true);
    try {
      const res = await fetch('/api/student/mock-drive/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetRole }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Unable to start', description: json.error, variant: 'error' });
        return;
      }
      setAttemptId(json.attemptId);
      setAptQuestions(json.aptitudeQuestions || []);
      setCodingQuestions(json.codingQuestions || []);
      setInterviewQuestions(json.interviewQuestions || []);
      setAptAnswers({});
      setCodeOutputs({});
      setInterviewAns({});

      const initialSubs: Record<string, { language: SupportedLanguage; code: string }> = {};
      for (const cq of (json.codingQuestions || []) as CodingQ[]) {
        initialSubs[cq.id] = {
          language: 'javascript',
          code: cq.starter_code_json?.javascript || 'function solve(input) {\n  return input;\n}',
        };
      }
      setCodingSubs(initialSubs);
      setActiveRound('round1');
      pushToast({
        title: '3-Round Mock Drive launched',
        description: `${json.aptitudeQuestions?.length ?? 30} unique aptitude Qs, 2 coding tasks, and 3 repo-walkthrough prompts loaded.`,
        variant: 'success',
      });
    } finally {
      setStarting(false);
    }
  }

  async function runCode(questionId: string) {
    const sub = codingSubs[questionId];
    if (!sub) return;
    setRunningCodeId(questionId);
    try {
      const res = await fetch('/api/student/mock-drive/run-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, language: sub.language, code: sub.code }),
      });
      const json = (await res.json()) as CodeExecutionResponse & { error?: string };
      if (!res.ok) {
        pushToast({ title: 'Run failed', description: json.error, variant: 'error' });
        return;
      }
      setCodeOutputs((prev) => ({ ...prev, [questionId]: json }));
      pushToast({
        title: `Passed ${json.passedCount}/${json.totalCount} test cases (${json.scoreOutOf10}/10)`,
        description: `Execution engine: ${json.executionMode}`,
        variant: json.passedCount === json.totalCount ? 'success' : 'warning',
      });
    } finally {
      setRunningCodeId(null);
    }
  }

  async function submitFullDrive() {
    if (!attemptId) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/student/mock-drive/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptId,
          aptitudeAnswers: aptAnswers,
          codingSubmissions: codingSubs,
          interviewAnswers: interviewAns,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Submit failed', description: json.error, variant: 'error' });
        return;
      }
      setLatestReport(json.attempt);
      setAttemptId(null);
      await loadHistory();
      pushToast({
        title: `Mock Drive scored: ${json.attempt?.total_score ?? 0}/70`,
        description: 'Personal Readiness Report and proof-producing Learning Path created.',
        variant: 'success',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="3-round interactive mock drive studio"
        description="Round 1 unique 30-question aptitude, Round 2 live 2x10 coding machine test, and Round 3 repo walkthrough and modification interview."
        guideSummary="Evaluates readiness across aptitude, live code execution, and repo ownership, then generates a proof-producing Learning Path."
        guidePoints={[
          'Click Start 3-round mock drive to generate a unique randomized aptitude pool and live executable coding tasks.',
          'Round 2 runs real code against test cases via Piston / sandboxed VM; Round 3 verifies project ownership through walkthrough reasoning rather than AI-code detectors.',
          'Submitting generates a composite readiness report (/70) and automatically creates targeted skill-closure tasks in Learning Path.',
        ]}
        actions={
          <>
            <Select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-60"
              aria-label="Target role"
            >
              <option value="Full-Stack Software Engineer">Full-Stack Software Engineer</option>
              <option value="Backend & Systems Engineer">Backend &amp; Systems Engineer</option>
              <option value="Cloud & DevOps Engineer">Cloud &amp; DevOps Engineer</option>
            </Select>
            <Button size="sm" onClick={startMockDrive} loading={starting}>
              <TerminalSquare className="h-4 w-4" />
              {attemptId ? 'Restart mock drive' : 'Start 3-round mock drive'}
            </Button>
          </>
        }
      />

      {/* Active Mock Drive Session */}
      {attemptId ? (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Active Assessment: {targetRole}</CardTitle>
              <CardDescription>
                Complete all three rounds, then submit to generate your Personal Report and Learning Path.
              </CardDescription>
            </div>
            <Button variant="verified" onClick={submitFullDrive} loading={submitting}>
              <Send className="h-4 w-4" />
              Submit full mock drive
            </Button>
          </CardHeader>
          <CardContent>
            <Tabs value={activeRound} onValueChange={setActiveRound}>
              <TabsList>
                <TabsTrigger value="round1">
                  Round 1: Aptitude ({Object.keys(aptAnswers).length}/{aptQuestions.length})
                </TabsTrigger>
                <TabsTrigger value="round2">
                  Round 2: Coding IDE ({codingQuestions.length} x 10m)
                </TabsTrigger>
                <TabsTrigger value="round3">
                  Round 3: Repo Walkthrough AI ({interviewQuestions.length})
                </TabsTrigger>
              </TabsList>

              {/* Round 1 */}
              <TabsContent value="round1" className="space-y-4">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Unique randomized set of {aptQuestions.length} questions (scaled to 30 marks)</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const autoFilled: Record<string, string> = {};
                      for (const q of aptQuestions) {
                        autoFilled[q.id] = aptAnswers[q.id] || q.options_json?.[0] || '';
                      }
                      setAptAnswers(autoFilled);
                    }}
                  >
                    Quick-fill unanswered for demo
                  </Button>
                </div>

                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {aptQuestions.map((q, idx) => (
                    <div key={q.id} className="rounded-[var(--radius-md)] border border-border p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-primary">
                          Q{idx + 1} · {q.topic} ({q.difficulty})
                        </span>
                      </div>
                      <p className="text-sm font-medium text-foreground">{q.prompt}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(q.options_json ?? []).map((opt) => {
                          const checked = aptAnswers[q.id] === opt;
                          return (
                            <label
                              key={opt}
                              className={`flex items-center gap-2 rounded-[var(--radius-sm)] border px-3 py-2 text-xs cursor-pointer transition-colors duration-150 ${
                                checked
                                  ? 'border-primary bg-primary/10 text-foreground font-medium'
                                  : 'border-border hover:bg-surface-subtle'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`apt-${q.id}`}
                                checked={checked}
                                onChange={() => setAptAnswers((p) => ({ ...p, [q.id]: opt }))}
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              {/* Round 2 */}
              <TabsContent value="round2" className="space-y-6">
                {codingQuestions.map((cq, idx) => {
                  const sub = codingSubs[cq.id] ?? { language: 'javascript', code: '' };
                  const out = codeOutputs[cq.id];
                  return (
                    <div
                      key={cq.id}
                      className="rounded-[var(--radius-md)] border border-border p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            Problem {idx + 1}: {cq.topic} (10 marks · {cq.difficulty})
                          </p>
                          <p className="text-sm text-muted mt-1">{cq.prompt}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Select
                            value={sub.language}
                            className="w-36"
                            onChange={(e) => {
                              const nextLang = e.target.value as SupportedLanguage;
                              setCodingSubs((prev) => ({
                                ...prev,
                                [cq.id]: {
                                  language: nextLang,
                                  code:
                                    cq.starter_code_json?.[nextLang] ||
                                    prev[cq.id]?.code ||
                                    '',
                                },
                              }));
                            }}
                          >
                            <option value="javascript">JavaScript (VM)</option>
                            <option value="python">Python (Piston/Eval)</option>
                          </Select>
                          <Button
                            size="sm"
                            onClick={() => runCode(cq.id)}
                            loading={runningCodeId === cq.id}
                          >
                            <Play className="h-3.5 w-3.5" />
                            Run tests
                          </Button>
                        </div>
                      </div>

                      <Textarea
                        className="font-mono text-xs min-h-[180px] bg-surface-subtle/40"
                        value={sub.code}
                        onChange={(e) =>
                          setCodingSubs((prev) => ({
                            ...prev,
                            [cq.id]: { ...sub, code: e.target.value },
                          }))
                        }
                      />

                      {out ? (
                        <div className="rounded-[var(--radius-sm)] border border-border bg-surface-subtle/60 p-3 text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-foreground tabular-nums">
                              Test Cases Passed: {out.passedCount}/{out.totalCount} (Score:{' '}
                              {out.scoreOutOf10}/10)
                            </span>
                            <Badge status={out.passedCount === out.totalCount ? 'verified' : 'warning'}>
                              {out.executionMode}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono">
                            {out.results.map((r) => (
                              <div
                                key={r.index}
                                className={`rounded px-2 py-1 border ${
                                  r.passed
                                    ? 'border-verified/30 bg-verified-bg text-verified'
                                    : 'border-destructive/30 bg-destructive-bg text-destructive'
                                }`}
                              >
                                Case #{r.index}: {r.passed ? 'PASS' : `FAIL (got ${JSON.stringify(r.actual)})`}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </TabsContent>

              {/* Round 3 */}
              <TabsContent value="round3" className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-verified/30 bg-verified-bg p-3 text-xs text-foreground">
                  <ShieldCheck className="h-4 w-4 text-verified shrink-0 mt-0.5" />
                  <span>
                    Authenticity without AI-code detection: Round 3 evaluates genuine repository
                    ownership through project walkthroughs and live modification reasoning.
                  </span>
                </div>

                {interviewQuestions.map((iq, idx) => (
                  <div key={iq.id} className="rounded-[var(--radius-md)] border border-border p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-primary">
                        Prompt {idx + 1} · {iq.category.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-foreground">{iq.prompt}</p>
                    <p className="text-xs text-muted">Rubric: {iq.rubric}</p>
                    <Textarea
                      placeholder="Explain your exact architectural choice, index/schema change, or modification step..."
                      value={interviewAns[iq.id] || ''}
                      onChange={(e) =>
                        setInterviewAns((prev) => ({ ...prev, [iq.id]: e.target.value }))
                      }
                    />
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      ) : null}

      {/* Latest Personal Readiness Report */}
      {latestReport ? (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Personal readiness report: {latestReport.target_role}</CardTitle>
              <CardDescription>
                Deterministic Aptitude + Live Coding + Walkthrough Interview Synthesis
              </CardDescription>
            </div>
            <Link href="/student/learning-path">
              <Button variant="primary" size="sm">
                Open proof-producing learning path
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-[var(--radius-md)] border border-border p-3">
                <p className="text-xs text-muted">Aptitude</p>
                <p className="text-xl font-bold tabular-nums">{latestReport.aptitude_score} / 30</p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-border p-3">
                <p className="text-xs text-muted">Coding Machine Test</p>
                <p className="text-xl font-bold tabular-nums">{latestReport.coding_score} / 20</p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-border p-3">
                <p className="text-xs text-muted">Walkthrough Interview</p>
                <p className="text-xl font-bold tabular-nums">{latestReport.interview_score} / 20</p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-primary/30 bg-primary/5 p-3">
                <p className="text-xs text-primary font-medium">Composite Total</p>
                <p className="text-xl font-bold text-primary tabular-nums">
                  {latestReport.total_score} / 70
                </p>
              </div>
            </div>

            {latestReport.personal_report_json?.explanation ? (
              <p className="text-sm text-foreground bg-surface-subtle/60 rounded-[var(--radius-md)] p-3.5">
                {latestReport.personal_report_json.explanation}
              </p>
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-verified">Verified strengths</p>
                <ul className="list-disc pl-4 space-y-1 text-muted text-xs">
                  {(latestReport.personal_report_json?.strengths ?? []).map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-expired">Priority gaps to close</p>
                <ul className="list-disc pl-4 space-y-1 text-muted text-xs">
                  {(latestReport.personal_report_json?.gaps ?? []).map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {history.length > 1 ? (
        <Card>
          <CardHeader>
            <CardTitle>Previous Attempts ({history.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {history.map((att) => (
              <div key={att.id} className="px-5 py-3 flex items-center justify-between text-sm">
                <span>{att.target_role}</span>
                <span className="font-semibold tabular-nums">{att.total_score} / 70</span>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
