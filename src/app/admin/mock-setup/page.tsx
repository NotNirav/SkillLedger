'use client';

import * as React from 'react';
import { CheckCircle2, Plus, Trash2, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';

interface QuestionRow {
  id: string;
  round_type: 'aptitude' | 'coding' | 'interview';
  topic: string;
  difficulty: string;
  prompt: string;
  is_ai_generated: boolean;
  approval_status: 'pending' | 'approved' | 'rejected';
}

interface ReportAttemptRow {
  id: string;
  target_role: string;
  aptitude_score: number;
  coding_score: number;
  interview_score: number;
  total_score: number;
  student: { full_name: string; branch: string; cgpa: number } | null;
}

export default function AdminMockSetupPage() {
  const [questions, setQuestions] = React.useState<QuestionRow[]>([]);
  const [attempts, setAttempts] = React.useState<ReportAttemptRow[]>([]);

  const [roundType, setRoundType] = React.useState<'aptitude' | 'interview'>('aptitude');
  const [topic, setTopic] = React.useState('');
  const [difficulty, setDifficulty] = React.useState<'easy' | 'medium' | 'hard'>('medium');
  const [prompt, setPrompt] = React.useState('');
  const [correctOpt, setCorrectOpt] = React.useState('Option A');
  const [adding, setAdding] = React.useState(false);

  const { pushToast } = useToast();

  const loadAll = React.useCallback(async () => {
    const [qRes, rRes] = await Promise.all([
      fetch('/api/admin/mock-questions'),
      fetch('/api/admin/mock-reports'),
    ]);
    if (qRes.ok) {
      const qj = await qRes.json();
      setQuestions(qj.questions || []);
    }
    if (rRes.ok) {
      const rj = await rRes.json();
      setAttempts(rj.attempts || []);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      const res = await fetch('/api/admin/mock-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roundType,
          topic,
          difficulty,
          prompt,
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correctOption: correctOpt,
          expectedRubric: 'Evaluates clarity, correctness, and architectural ownership.',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Add failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({ title: 'Question added to bank', variant: 'success' });
      setTopic('');
      setPrompt('');
      await loadAll();
    } finally {
      setAdding(false);
    }
  }

  async function updateApproval(id: string, approvalStatus: 'approved' | 'rejected') {
    const res = await fetch(`/api/admin/mock-questions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvalStatus }),
    });
    if (res.ok) {
      pushToast({ title: `AI Question ${approvalStatus}`, variant: 'success' });
      await loadAll();
    }
  }

  async function deleteQuestion(id: string) {
    const res = await fetch(`/api/admin/mock-questions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      pushToast({ title: 'Question removed', variant: 'warning' });
      await loadAll();
    }
  }

  const pendingAiQuestions = questions.filter((q) => q.approval_status === 'pending');

  return (
    <div className="space-y-7">
      <PageHeader
        title="Mock drive question bank and cohort reports"
        description="Manage unique aptitude and coding pools, approve AI-generated interview questions before student exposure, and inspect cohort mock scores."
        guideSummary="Enforces human oversight over AI-drafted interview prompts and tracks cohort readiness across all three mock drive rounds."
        guidePoints={[
          'Approve or reject pending AI-proposed Round 3 walkthrough questions before students can see them.',
          'Add new Aptitude or Interview prompts directly to your college question pool.',
          'Inspect per-student Aptitude (/30), Coding (/20), and Walkthrough Interview (/20) cohort scores in one table.',
        ]}
      />

      {/* Pending AI-Generated Interview Questions */}
      {pendingAiQuestions.length > 0 ? (
        <Card className="border-expired/40">
          <CardHeader>
            <CardTitle>AI-Proposed Interview Questions Awaiting Approval ({pendingAiQuestions.length})</CardTitle>
            <CardDescription>
              Students only see interview questions after T&amp;P Officer approval.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {pendingAiQuestions.map((q) => (
              <div key={q.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge status="pending">{q.topic}</Badge>
                    <span className="text-xs text-muted">{q.difficulty}</span>
                  </div>
                  <p className="text-sm text-foreground">{q.prompt}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="verified"
                    onClick={() => updateApproval(q.id, 'approved')}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => updateApproval(q.id, 'rejected')}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Add Question to Pool</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={addQuestion} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <Select
                  value={roundType}
                  onChange={(e) => setRoundType(e.target.value as 'aptitude' | 'interview')}
                >
                  <option value="aptitude">Round 1: Aptitude</option>
                  <option value="interview">Round 3: Interview</option>
                </Select>
                <Select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </Select>
              </div>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic (e.g. SQL Indexing, System Design)"
                required
              />
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Enter question prompt..."
                required
              />
              {roundType === 'aptitude' ? (
                <Select value={correctOpt} onChange={(e) => setCorrectOpt(e.target.value)}>
                  <option value="Option A">Correct: Option A</option>
                  <option value="Option B">Correct: Option B</option>
                  <option value="Option C">Correct: Option C</option>
                  <option value="Option D">Correct: Option D</option>
                </Select>
              ) : null}
              <Button type="submit" loading={adding}>
                <Plus className="h-4 w-4" />
                Add question
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Cohort Mock Drive Reports ({attempts.length})</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Apt (/30)</TableHead>
                <TableHead>Code (/20)</TableHead>
                <TableHead>Interview (/20)</TableHead>
                <TableHead>Total (/70)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attempts.slice(0, 10).map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <div className="font-medium">{a.student?.full_name}</div>
                    <div className="text-xs text-muted">{a.student?.branch}</div>
                  </TableCell>
                  <TableCell className="tabular-nums">{a.aptitude_score}</TableCell>
                  <TableCell className="tabular-nums">{a.coding_score}</TableCell>
                  <TableCell className="tabular-nums">{a.interview_score}</TableCell>
                  <TableCell className="font-semibold tabular-nums">{a.total_score}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>

      {/* Question Bank Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Active Question Bank ({questions.length} items)</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0 max-h-80 overflow-y-auto">
          {questions.slice(0, 15).map((q) => (
            <div key={q.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <span className="font-semibold text-foreground">{q.topic}</span>{' '}
                <span className="text-muted">({q.round_type})</span>
                <p className="text-muted truncate">{q.prompt}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge status={q.approval_status === 'approved' ? 'verified' : 'pending'}>
                  {q.approval_status}
                </Badge>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Delete question"
                  onClick={() => deleteQuestion(q.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
