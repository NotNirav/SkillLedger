'use client';

import * as React from 'react';
import { Briefcase, CheckCircle2, XCircle, Scale } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';
import { formatDate } from '@/lib/utils';

interface TargetCompanyItem {
  jd_id: string;
  title: string;
  ctc_lpa: number;
  location: string;
  min_cgpa: number;
  required_skills: string[];
  matched_required: string[];
  missing_required: string[];
  fit_percent: number;
  company: { name: string; industry: string; tier: string } | null;
}

interface DriveItem {
  id: string;
  title: string;
  drive_date: string;
  slot_time: string;
  venue_or_mode: string;
  status: string;
  company: { name: string; package_lpa: number } | null;
  latest_rule: { id: string; version: number } | null;
  persisted_evaluation: { id: string } | null;
  live_evaluation: {
    rule_version: number;
    eligible: boolean;
    summary_explanation: string;
    reason_codes_json: Array<{ code: string; passed: boolean; detail: string }>;
  } | null;
  appeal: { id: string; status: string; reason: string; reviewer_notes?: string | null } | null;
}

export default function StudentDrivesPage() {
  const [companies, setCompanies] = React.useState<TargetCompanyItem[]>([]);
  const [drives, setDrives] = React.useState<DriveItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [appealDrive, setAppealDrive] = React.useState<DriveItem | null>(null);
  const [appealReason, setAppealReason] = React.useState('');
  const [appealUrl, setAppealUrl] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const { pushToast } = useToast();

  const loadDrives = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/student/drives');
      if (res.ok) {
        const json = await res.json();
        setCompanies(json.targetCompanies || []);
        setDrives(json.drives || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadDrives();
  }, [loadDrives]);

  async function submitAppeal(e: React.FormEvent) {
    e.preventDefault();
    if (!appealDrive) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/student/appeals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driveId: appealDrive.id,
          evaluationId: appealDrive.persisted_evaluation?.id,
          reason: appealReason,
          supportingEvidenceUrl: appealUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Appeal failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: 'Appeal submitted to T&P Officer HITL Queue',
        description: 'Your appeal and evidence link are queued for human review.',
        variant: 'success',
      });
      setAppealDrive(null);
      setAppealReason('');
      setAppealUrl('');
      await loadDrives();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Target companies, skill gaps, and campus drives"
        description="Compares your verified skills against live JDs and explains deterministic drive eligibility by immutable rule version."
        guideSummary="Every campus drive eligibility decision lists explicit pass/fail reason codes and supports human-reviewed appeals."
        guidePoints={[
          'Target company fit percentages count only fresh (<=365d) verified skills against each live Job Description.',
          'Each drive displays the exact immutable rule version (v1, v2) and individual criterion checks (CGPA, backlogs, branch, required skills).',
          'If marked Ineligible, click Submit appeal to send your rationale and proof link directly to the T&P Officer HITL Inbox.',
        ]}
      />

      {loading ? (
        <div className="h-64 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse" />
      ) : (
        <>
          {/* Target Companies + Skill Gaps */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Target companies &amp; verified-skill fit</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {companies.map((c) => (
                <Card key={c.jd_id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
                    <div>
                      <CardTitle className="text-base">
                        {c.company?.name} · {c.title}
                      </CardTitle>
                      <CardDescription className="tabular-nums">
                        {c.ctc_lpa} LPA · {c.location} · Min CGPA {c.min_cgpa}
                      </CardDescription>
                    </div>
                    <Badge status={c.fit_percent === 100 ? 'verified' : c.fit_percent >= 50 ? 'warning' : 'destructive'}>
                      {c.fit_percent}% verified fit
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs">
                    <div>
                      <span className="font-semibold text-verified">Verified matches: </span>
                      <span className="text-foreground">
                        {c.matched_required.length > 0 ? c.matched_required.join(', ') : 'None yet'}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-destructive">Missing verified skills: </span>
                      <span className="text-foreground">
                        {c.missing_required.length > 0 ? c.missing_required.join(', ') : 'All required verified!'}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* Upcoming Campus Drives + Deterministic Rule Breakdown */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Campus drives &amp; rule version eligibility</h2>
            <div className="space-y-4">
              {drives.map((d) => {
                const ev = d.live_evaluation;
                return (
                  <Card key={d.id}>
                    <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Briefcase className="h-4 w-4 text-primary" />
                          {d.title}
                        </CardTitle>
                        <CardDescription className="tabular-nums">
                          {formatDate(d.drive_date)} · {d.slot_time} · {d.venue_or_mode}
                          {d.latest_rule ? ` · Rule v${d.latest_rule.version}` : ''}
                        </CardDescription>
                      </div>
                      {ev ? (
                        <Badge status={ev.eligible ? 'verified' : 'destructive'}>
                          {ev.eligible ? 'Eligible' : 'Ineligible'}
                        </Badge>
                      ) : (
                        <Badge status="neutral">Rule pending</Badge>
                      )}
                    </CardHeader>

                    {ev ? (
                      <CardContent className="space-y-3">
                        <p className="text-sm text-foreground">{ev.summary_explanation}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {ev.reason_codes_json.map((rc) => (
                            <div
                              key={rc.code}
                              className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-border p-2.5 text-xs"
                            >
                              {rc.passed ? (
                                <CheckCircle2 className="h-4 w-4 text-verified shrink-0 mt-0.5" />
                              ) : (
                                <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                              )}
                              <div>
                                <div className="font-mono font-semibold text-foreground">{rc.code}</div>
                                <div className="text-muted">{rc.detail}</div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {!ev.eligible ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                            {d.appeal ? (
                              <div className="flex items-center gap-2 text-xs">
                                <Badge status={d.appeal.status === 'approved' ? 'verified' : d.appeal.status === 'rejected' ? 'destructive' : 'pending'}>
                                  Appeal {d.appeal.status}
                                </Badge>
                                <span className="text-muted">{d.appeal.reason}</span>
                              </div>
                            ) : d.persisted_evaluation ? (
                              <>
                                <span className="text-xs text-muted">
                                  Think an updated lab or grade sheet resolves this? Submit an appeal to T&amp;P review.
                                </span>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setAppealDrive(d)}
                                >
                                  <Scale className="h-3.5 w-3.5" />
                                  Submit appeal
                                </Button>
                              </>
                            ) : (
                              <span className="text-xs text-muted">
                                Complete verification proofs in Learning Path or Import to re-qualify.
                              </span>
                            )}
                          </div>
                        ) : null}
                      </CardContent>
                    ) : null}
                  </Card>
                );
              })}
            </div>
          </section>
        </>
      )}

      <Dialog
        open={Boolean(appealDrive)}
        onOpenChange={(open) => {
          if (!open) setAppealDrive(null);
        }}
        title={appealDrive ? `Submit eligibility appeal: ${appealDrive.title}` : 'Submit appeal'}
        description="Appeals route directly to the T&P Officer HITL queue for human review."
      >
        <form onSubmit={submitAppeal} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground block">
              Appeal rationale
            </label>
            <Textarea
              required
              placeholder="Explain why your updated coursework, revaluation, or container project satisfies the criterion..."
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground block">
              Supporting proof URL (optional)
            </label>
            <Input
              type="url"
              placeholder="https://github.com/..."
              value={appealUrl}
              onChange={(e) => setAppealUrl(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAppealDrive(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Submit appeal
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
