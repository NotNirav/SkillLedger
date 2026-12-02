'use client';

import * as React from 'react';
import Link from 'next/link';
import { Sparkles, TrendingUp, ShieldCheck, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';

interface GapResponse {
  mode: string;
  stagedProposalId: string | null;
  data: {
    surging_gaps: Array<{
      skill_slug: string;
      jd_demand_percent: number;
      cohort_verified_percent: number;
      gap_percent: number;
      recommended_workshop_title: string;
      expected_unlocked_students: number;
    }>;
    explanation: string;
    contributing_factors: string[];
  };
}

interface PredictiveResponse {
  mode: string;
  stagedIds: string[];
  dpdpGovernance: {
    excludedMinorCount: number;
    excludedNoConsentCount: number;
    evaluatedConsentingAdults: number;
  };
  data: {
    forecast_placement_rate_percent: number;
    horizon_months: number;
    proposed_support_candidates: Array<{
      student_id: string;
      full_name: string;
      confidence_score: number;
      recommended_action: string;
      rationale: string;
      contributing_factors: string[];
    }>;
    explanation: string;
    contributing_factors: string[];
  };
}

export default function AdminIntelligencePage() {
  const [gapResult, setGapResult] = React.useState<GapResponse | null>(null);
  const [predResult, setPredResult] = React.useState<PredictiveResponse | null>(null);
  const [runningGap, setRunningGap] = React.useState(false);
  const [runningPred, setRunningPred] = React.useState(false);
  const { pushToast } = useToast();

  async function runIndustryGap() {
    setRunningGap(true);
    try {
      const res = await fetch('/api/admin/agents/industry-gap', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Agent failed', description: json.error, variant: 'error' });
        return;
      }
      setGapResult(json);
      pushToast({
        title: 'Industry Skill-Gap Profiler complete',
        description: `Mode: ${json.mode}. Workshop proposal staged in HITL inbox.`,
        variant: 'success',
      });
    } finally {
      setRunningGap(false);
    }
  }

  async function runPredictive() {
    setRunningPred(true);
    try {
      const res = await fetch('/api/admin/agents/predictive', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Agent failed', description: json.error, variant: 'error' });
        return;
      }
      setPredResult(json);
      pushToast({
        title: `6-Month Placement Forecast: ${json.data?.forecast_placement_rate_percent}%`,
        description: `Staged ${json.stagedIds?.length ?? 0} proposals into HITL inbox; ${json.dpdpGovernance?.excludedMinorCount ?? 0} minor(s) excluded.`,
        variant: 'success',
      });
    } finally {
      setRunningPred(false);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Industry skill-gap and predictive AI agents"
        description="Powered by Google Gemini with deterministic fallbacks. Every recommendation includes plain-language factors and routes to HITL review before affecting students."
        guideSummary="Run either agent live to scan tenant JDs or forecast 6-month placement readiness while enforcing DPDP minor exclusions."
        guidePoints={[
          'Industry Skill-Gap Profiler compares active campus JDs against verified student skills and stages a targeted workshop proposal.',
          'Predictive Placement Analytics automatically excludes under-18 students lacking parental consent (DPDP Act Section 9) and never labels anyone failing or at-risk autonomously.',
          'Both agents write structured proposals to the HITL Approval Inbox and gracefully fall back deterministically if Gemini API keys are rate-limited.',
        ]}
        actions={
          <Link href="/admin/approvals">
            <Button variant="outline" size="sm">
              Review HITL Queue
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Agent 1: Industry Skill-Gap Profiler */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Industry Skill-Gap Profiler Agent
              </CardTitle>
              <CardDescription>
                Compares live JD skill demand against verified student evidence coverage.
              </CardDescription>
            </div>
            <Button size="sm" onClick={runIndustryGap} loading={runningGap}>
              Run profiler
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {!gapResult ? (
              <p className="text-sm text-muted">
                Click &ldquo;Run profiler&rdquo; to scan all active JDs vs cohort verified skills and
                stage the highest-impact workshop proposal.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs">
                  <Badge status="evidence_linked">{gapResult.mode}</Badge>
                  {gapResult.stagedProposalId ? (
                    <span className="text-verified font-medium">Staged in HITL Inbox</span>
                  ) : null}
                </div>
                <p className="text-sm text-foreground bg-surface-subtle p-3 rounded-[var(--radius-md)]">
                  {gapResult.data.explanation}
                </p>
                <div className="divide-y divide-border border border-border rounded-[var(--radius-md)]">
                  {gapResult.data.surging_gaps.map((g) => (
                    <div key={g.skill_slug} className="p-3 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-foreground uppercase">
                          {g.skill_slug}
                        </span>
                        <Badge status="destructive">Gap {g.gap_percent}%</Badge>
                      </div>
                      <p className="text-muted tabular-nums">
                        JD Demand: {g.jd_demand_percent}% · Cohort Verified: {g.cohort_verified_percent}% ·
                        Unlocks ~{g.expected_unlocked_students} students
                      </p>
                      <p className="text-foreground font-medium">{g.recommended_workshop_title}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Agent 2: Predictive Placement Analytics */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Predictive Placement Analytics Agent
              </CardTitle>
              <CardDescription>
                Forecasts 6-month placement readiness across consenting adult students only.
              </CardDescription>
            </div>
            <Button size="sm" onClick={runPredictive} loading={runningPred}>
              Run forecast
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-2 rounded-[var(--radius-md)] border border-verified/30 bg-verified-bg p-3 text-xs text-foreground">
              <ShieldCheck className="h-4 w-4 text-verified shrink-0 mt-0.5" />
              <span>
                DPDP Minor Guard active: under-18 students lacking parental consent are automatically
                excluded from behavioural/predictive profiling.
              </span>
            </div>

            {!predResult ? (
              <p className="text-sm text-muted">
                Click &ldquo;Run forecast&rdquo; to compute the 6-month placement outlook and stage
                mentoring proposals into HITL review.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-[var(--radius-sm)] border border-border p-2.5">
                    <div className="text-lg font-bold text-primary tabular-nums">
                      {predResult.data.forecast_placement_rate_percent}%
                    </div>
                    <div className="text-[11px] text-muted">6-Month Forecast</div>
                  </div>
                  <div className="rounded-[var(--radius-sm)] border border-border p-2.5">
                    <div className="text-lg font-bold text-foreground tabular-nums">
                      {predResult.dpdpGovernance.evaluatedConsentingAdults}
                    </div>
                    <div className="text-[11px] text-muted">Consenting Adults</div>
                  </div>
                  <div className="rounded-[var(--radius-sm)] border border-warning/40 bg-warning-bg/50 p-2.5">
                    <div className="text-lg font-bold text-warning tabular-nums">
                      {predResult.dpdpGovernance.excludedMinorCount}
                    </div>
                    <div className="text-[11px] text-muted">Minors Excluded</div>
                  </div>
                </div>

                <p className="text-sm text-foreground bg-surface-subtle p-3 rounded-[var(--radius-md)]">
                  {predResult.data.explanation}
                </p>

                <div className="divide-y divide-border border border-border rounded-[var(--radius-md)]">
                  {predResult.data.proposed_support_candidates.map((c) => (
                    <div key={c.student_id} className="p-3 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-foreground">{c.full_name}</span>
                        <Badge status="pending">Staged in HITL</Badge>
                      </div>
                      <p className="text-muted">{c.rationale}</p>
                      <p className="text-primary font-medium">{c.recommended_action}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
