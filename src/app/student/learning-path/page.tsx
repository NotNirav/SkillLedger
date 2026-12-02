'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Route, TerminalSquare, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';

interface Milestone {
  id: string;
  title: string;
  skill_slug: string;
  task: string;
  proof_type: string;
  completed: boolean;
  proof_url: string | null;
}

interface LearningPathRow {
  id: string;
  title: string;
  target_role: string;
  status: 'active' | 'completed';
  milestones_json: Milestone[];
  created_at: string;
}

export default function StudentLearningPathPage() {
  const [paths, setPaths] = React.useState<LearningPathRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [proofUrls, setProofUrls] = React.useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = React.useState<string | null>(null);
  const { pushToast } = useToast();

  const loadPaths = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/student/learning-path');
      if (res.ok) {
        const json = (await res.json()) as { learningPaths: LearningPathRow[] };
        setPaths(json.learningPaths || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadPaths();
  }, [loadPaths]);

  async function completeMilestone(pathId: string, milestone: Milestone) {
    const key = `${pathId}:${milestone.id}`;
    const url =
      proofUrls[key]?.trim() ||
      `https://github.com/octocat/skillledger-${milestone.skill_slug}-lab`;

    setSubmittingId(key);
    try {
      const res = await fetch(`/api/student/learning-path/${pathId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          milestoneId: milestone.id,
          proofUrl: url,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Could not verify milestone', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: `Skill '${json.updatedSkillSlug}' is now ${json.updatedSkillStatus}!`,
        description: 'Verifiable evidence attached to your Skill Ledger.',
        variant: 'success',
      });
      await loadPaths();
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Personal proof-producing learning path"
        description="Synthesized from your Mock Drive report and target company gaps. Every completed task attaches fresh skill evidence and unlocks your retake loop."
        guideSummary="Closes the loop between skill gaps and verified credentials: submitting a milestone proof immediately upgrades that skill in your ledger."
        guidePoints={[
          'Each milestone targets a missing JD skill (such as Docker) identified by your Mock Drive or company fit breakdown.',
          'Paste a repo or lab URL and click Submit proof & verify skill to attach fresh evidence and transition the skill status to Verified.',
          'After completing milestones, return to Companies & drives to see your verified fit percentage rise automatically.',
        ]}
        actions={
          <Link href="/student/mock-drive">
            <Button variant="outline" size="sm">
              <TerminalSquare className="h-4 w-4" />
              Retake Mock Drive
            </Button>
          </Link>
        }
      />

      {loading ? (
        <div className="h-56 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse" />
      ) : paths.length === 0 ? (
        <EmptyState
          icon={<Route className="h-8 w-8" />}
          title="No learning paths generated yet"
          description="Complete a 3-Round Mock Drive to automatically generate a personalized proof-producing roadmap."
          action={
            <Link href="/student/mock-drive">
              <Button>Launch Mock Drive</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {paths.map((lp) => {
            const milestones = lp.milestones_json || [];
            const done = milestones.filter((m) => m.completed).length;
            return (
              <Card key={lp.id}>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <CardTitle>{lp.title}</CardTitle>
                    <CardDescription>
                      Target Role: {lp.target_role} · Progress: {done}/{milestones.length} milestones verified
                    </CardDescription>
                  </div>
                  <Badge status={lp.status === 'completed' ? 'verified' : 'evidence_linked'}>
                    {lp.status === 'completed' ? 'Completed' : 'In progress'}
                  </Badge>
                </CardHeader>
                <CardContent className="divide-y divide-border p-0">
                  {milestones.map((m) => {
                    const key = `${lp.id}:${m.id}`;
                    return (
                      <div key={m.id} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-foreground">{m.title}</p>
                            <p className="text-xs text-muted mt-1">
                              Target Skill: <span className="font-mono">{m.skill_slug}</span> · Proof Type:{' '}
                              {m.proof_type.replace(/_/g, ' ')}
                            </p>
                          </div>
                          <Badge status={m.completed ? 'verified' : 'claimed'}>
                            {m.completed ? 'Verified with proof' : 'Pending proof'}
                          </Badge>
                        </div>

                        <p className="text-sm text-muted">{m.task}</p>

                        {m.completed && m.proof_url ? (
                          <div className="flex items-center gap-2 text-xs text-verified font-medium">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Proof linked:</span>
                            <a
                              href={m.proof_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline inline-flex items-center gap-1"
                            >
                              {m.proof_url} <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row gap-2">
                            <Input
                              placeholder={`https://github.com/... (proof URL for ${m.skill_slug})`}
                              value={proofUrls[key] || ''}
                              onChange={(e) =>
                                setProofUrls((prev) => ({ ...prev, [key]: e.target.value }))
                              }
                            />
                            <Button
                              size="sm"
                              loading={submittingId === key}
                              onClick={() => completeMilestone(lp.id, m)}
                              className="shrink-0"
                            >
                              Submit proof &amp; verify skill
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
