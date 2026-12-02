'use client';

import * as React from 'react';
import { CheckCircle2, XCircle, SlidersHorizontal, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';
import { formatDateTime } from '@/lib/utils';

interface HitlItem {
  id: string;
  agent_name: string;
  action_type: string;
  title: string;
  rationale: string;
  contributing_factors: string[];
  confidence_score: number;
  status: 'pending' | 'approved' | 'overridden' | 'rejected';
  reviewer_notes: string | null;
  created_at: string;
}

interface AppealItem {
  id: string;
  reason: string;
  supporting_evidence_url: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewer_notes: string | null;
  created_at: string;
  student: { full_name: string; email: string; branch: string; cgpa: number } | null;
  drive: { title: string } | null;
}

export default function AdminApprovalsPage() {
  const [queue, setQueue] = React.useState<HitlItem[]>([]);
  const [appeals, setAppeals] = React.useState<AppealItem[]>([]);
  const [notes, setNotes] = React.useState<Record<string, string>>({});
  const [actingId, setActingId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  const { pushToast } = useToast();

  const loadInbox = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/approvals');
      if (res.ok) {
        const json = await res.json();
        setQueue(json.queueItems || []);
        setAppeals(json.appeals || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  async function decide(
    id: string,
    kind: 'hitl_action' | 'appeal',
    decision: 'approved' | 'overridden' | 'rejected'
  ) {
    setActingId(id);
    try {
      const res = await fetch(`/api/admin/approvals/${id}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, decision, reviewerNotes: notes[id] }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Decision failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: `Human decision recorded: ${decision}`,
        description: 'Logged to immutable SHA-256 audit chain.',
        variant: decision === 'rejected' ? 'warning' : 'success',
      });
      await loadInbox();
    } finally {
      setActingId(null);
    }
  }

  const pendingQueue = queue.filter((q) => q.status === 'pending');
  const resolvedQueue = queue.filter((q) => q.status !== 'pending');

  return (
    <div className="space-y-7">
      <PageHeader
        title="Human-in-the-loop approval inbox"
        description="AI agents never mutate student eligibility, risk tags, shortlists, or drive dates autonomously. Every proposal waits here for explicit T&P officer approval or override."
        guideSummary="Demonstrates the core invariant: AI Helps, Human Decides. Every approval, override, or rejection writes to the SHA-256 audit chain."
        guidePoints={[
          'Inspect each AI proposal rationale, contributing factors, and confidence score before choosing Approve, Override, or Reject.',
          'Review student eligibility appeals submitted from the Student Drives page with attached proof URLs.',
          'Open the Audit log drawer in the top bar right after clicking Approve to verify the new hash-chained entry.',
        ]}
      />

      {loading ? (
        <div className="h-64 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse" />
      ) : (
        <>
          {/* Pending AI Proposals */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">
              Pending AI Proposals ({pendingQueue.length})
            </h2>
            {pendingQueue.length === 0 ? (
              <EmptyState
                icon={<ShieldCheck className="h-7 w-7 text-verified" />}
                title="All AI proposals reviewed"
                description="Run the Industry Gap Profiler, Predictive Analytics, or Recruiter Reply Simulator to stage new proposals."
              />
            ) : (
              <div className="space-y-4">
                {pendingQueue.map((item) => (
                  <Card key={item.id}>
                    <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">{item.title}</CardTitle>
                        <CardDescription className="tabular-nums">
                          {item.agent_name} · Action: {item.action_type} · Confidence:{' '}
                          {Math.round(Number(item.confidence_score) * 100)}%
                        </CardDescription>
                      </div>
                      <Badge status="pending">Awaiting officer</Badge>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm text-foreground">{item.rationale}</p>

                      {(item.contributing_factors ?? []).length > 0 ? (
                        <ul className="list-disc pl-4 text-xs text-muted space-y-1">
                          {item.contributing_factors.map((f) => (
                            <li key={f}>{f}</li>
                          ))}
                        </ul>
                      ) : null}

                      <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border">
                        <Input
                          placeholder="Optional officer audit rationale or override note..."
                          value={notes[item.id] || ''}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                        />
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="verified"
                            loading={actingId === item.id}
                            onClick={() => decide(item.id, 'hitl_action', 'approved')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            loading={actingId === item.id}
                            onClick={() => decide(item.id, 'hitl_action', 'overridden')}
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            Override
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            loading={actingId === item.id}
                            onClick={() => decide(item.id, 'hitl_action', 'rejected')}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Student Eligibility Appeals */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">
              Student Eligibility Appeals ({appeals.length})
            </h2>
            <div className="space-y-3">
              {appeals.map((ap) => (
                <Card key={ap.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {ap.student?.full_name} ({ap.student?.branch} · CGPA{' '}
                          {Number(ap.student?.cgpa ?? 0).toFixed(2)}) | {ap.drive?.title}
                        </p>
                        <p className="text-xs text-muted mt-0.5 tabular-nums">
                          Submitted {formatDateTime(ap.created_at)}
                        </p>
                      </div>
                      <Badge
                        status={
                          ap.status === 'approved'
                            ? 'verified'
                            : ap.status === 'rejected'
                              ? 'destructive'
                              : 'pending'
                        }
                      >
                        {ap.status}
                      </Badge>
                    </div>

                    <p className="text-sm text-foreground">{ap.reason}</p>
                    {ap.supporting_evidence_url ? (
                      <a
                        href={ap.supporting_evidence_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary underline inline-block"
                      >
                        {ap.supporting_evidence_url}
                      </a>
                    ) : null}

                    {ap.status === 'pending' ? (
                      <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border">
                        <Input
                          placeholder="Officer review decision note..."
                          value={notes[ap.id] || ''}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [ap.id]: e.target.value }))
                          }
                        />
                        <div className="flex gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="verified"
                            loading={actingId === ap.id}
                            onClick={() => decide(ap.id, 'appeal', 'approved')}
                          >
                            Approve appeal
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            loading={actingId === ap.id}
                            onClick={() => decide(ap.id, 'appeal', 'rejected')}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ) : ap.reviewer_notes ? (
                      <p className="text-xs text-muted">Officer note: {ap.reviewer_notes}</p>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {resolvedQueue.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-muted">
                Recently Reviewed ({resolvedQueue.length})
              </h2>
              <div className="divide-y divide-border border border-border bg-surface rounded-[var(--radius-lg)]">
                {resolvedQueue.slice(0, 6).map((item) => (
                  <div key={item.id} className="p-4 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">{item.title}</p>
                      <p className="text-xs text-muted">{item.reviewer_notes}</p>
                    </div>
                    <Badge status={item.status === 'rejected' ? 'rejected' : 'approved'}>
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
