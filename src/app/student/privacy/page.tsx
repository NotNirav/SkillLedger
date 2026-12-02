'use client';

import * as React from 'react';
import { Download, Lock, ShieldAlert, Trash2, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';
import { formatDateTime } from '@/lib/utils';

interface ConsentItem {
  id: string;
  purpose: string;
  status: 'granted' | 'revoked';
  purpose_description: string;
  updated_at: string;
}

interface PrivacyPayload {
  profile: {
    full_name: string;
    is_minor: boolean;
    parental_consent_verified: boolean;
    parental_guardian_email: string | null;
  };
  consents: ConsentItem[];
  erasureRequests: Array<{ id: string; reason: string; status: string; requested_at: string }>;
  scoreExplainers: {
    skillVerificationRule: string;
    minorProtectionActive: boolean;
    recentDecisions: Array<{
      id: string;
      rule_version: number;
      eligible: boolean;
      summary_explanation: string;
      evaluated_at: string;
    }>;
  };
}

const PURPOSE_META: Record<string, { label: string; detail: string; minorLocked: boolean }> = {
  github_ingestion: {
    label: 'GitHub Repository Ingestion',
    detail: 'Allow read-only scan of public repositories, languages, and commit cadence.',
    minorLocked: false,
  },
  leetcode_ingestion: {
    label: 'LeetCode Stats Ingestion',
    detail: 'Allow read-only import of public algorithmic problem counts.',
    minorLocked: false,
  },
  ai_profiling: {
    label: 'AI Gap & Learning Path Profiling',
    detail: 'Allow Gemini agents to generate personalized learning paths and mock interview feedback.',
    minorLocked: true,
  },
  recruiter_visibility: {
    label: 'Recruiter Profile Visibility',
    detail: 'Allow officer-approved campus recruiters to discover your verified skills and proofs.',
    minorLocked: true,
  },
  placement_analytics: {
    label: 'Predictive Placement Analytics',
    detail: 'Allow inclusion in early support mentoring predictions (disabled for minors).',
    minorLocked: true,
  },
};

export default function StudentPrivacyPage() {
  const [data, setData] = React.useState<PrivacyPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [toggling, setToggling] = React.useState<string | null>(null);
  const [guardianEmail, setGuardianEmail] = React.useState('');
  const [verifyingParent, setVerifyingParent] = React.useState(false);
  const [erasing, setErasing] = React.useState(false);

  const { pushToast } = useToast();

  const loadPrivacy = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/student/privacy');
      if (res.ok) {
        const json = (await res.json()) as PrivacyPayload;
        setData(json);
        if (json.profile.parental_guardian_email) {
          setGuardianEmail(json.profile.parental_guardian_email);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadPrivacy();
  }, [loadPrivacy]);

  async function toggleConsent(purpose: string, currentStatus: 'granted' | 'revoked') {
    const nextStatus = currentStatus === 'granted' ? 'revoked' : 'granted';
    setToggling(purpose);
    try {
      const res = await fetch('/api/student/privacy/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose, status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Consent policy block', description: json.error, variant: 'warning' });
        return;
      }
      pushToast({
        title: `${PURPOSE_META[purpose]?.label ?? purpose}: ${nextStatus}`,
        description:
          nextStatus === 'revoked'
            ? 'Revocation took effect immediately across all ingestors and RLS views.'
            : 'Purpose-limited consent granted.',
        variant: nextStatus === 'revoked' ? 'warning' : 'success',
      });
      await loadPrivacy();
    } finally {
      setToggling(null);
    }
  }

  async function verifyParentalConsent(e: React.FormEvent) {
    e.preventDefault();
    setVerifyingParent(true);
    try {
      const res = await fetch('/api/student/privacy/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verifyParentalConsent: true, guardianEmail }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Verification failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: 'Parental consent verified',
        description: 'Guardian verification logged to tamper-evident audit chain.',
        variant: 'success',
      });
      await loadPrivacy();
    } finally {
      setVerifyingParent(false);
    }
  }

  async function requestErasure() {
    setErasing(true);
    try {
      const res = await fetch('/api/student/privacy/erasure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: 'Student invoked DPDP Act 2023 Right to Erasure for external handles and analytics.',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Erasure failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: 'Erasure processed',
        description: 'All optional consents revoked and external handles cleared.',
        variant: 'warning',
      });
      await loadPrivacy();
    } finally {
      setErasing(false);
    }
  }

  if (loading && !data) {
    return <div className="h-64 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse" />;
  }

  const profile = data?.profile;
  const minorLocked = Boolean(profile?.is_minor && !profile?.parental_consent_verified);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Privacy and consent center (DPDP Act 2023)"
        description="Granular purpose-limited consent, instant revocation, under-18 minor protections, data export, and plain-language scoring explainers."
        guideSummary="Full India DPDP Act 2023 + Rules 2025 compliance: toggle any consent off for immediate enforcement, or test as Ananya Desai for under-18 minor locks."
        guidePoints={[
          'Switching off GitHub Ingestion or Recruiter Visibility immediately blocks API ingestion and hides your profile from recruiters via PostgreSQL RLS.',
          'When signed in as Ananya Desai (under-18 minor), AI profiling, predictive analytics, and recruiter visibility are locked until verifiable parental consent is confirmed.',
          'Download a full machine-readable JSON copy of your records or invoke Right to Erasure at any time.',
        ]}
        actions={
          <>
            <a href="/api/student/privacy/export">
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4" />
                Download my data (JSON)
              </Button>
            </a>
            <Button variant="destructive" size="sm" onClick={requestErasure} loading={erasing}>
              <Trash2 className="h-4 w-4" />
              Request data erasure
            </Button>
          </>
        }
      />

      {/* Under-18 Minor Protection Card */}
      {profile?.is_minor ? (
        <Card className="border-warning/40 bg-warning-bg/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-warning">
              <ShieldAlert className="h-5 w-5" />
              Under-18 Minor Protection Active (DPDP Act Section 9)
            </CardTitle>
            <CardDescription>
              {minorLocked
                ? 'Behavioural monitoring, AI profiling, predictive analytics, and recruiter visibility are strictly locked until verifiable parental consent is confirmed.'
                : `Parental consent verified (${profile.parental_guardian_email}).`}
            </CardDescription>
          </CardHeader>
          {minorLocked ? (
            <CardContent>
              <form onSubmit={verifyParentalConsent} className="flex flex-col sm:flex-row gap-2 max-w-lg">
                <Input
                  type="email"
                  value={guardianEmail}
                  onChange={(e) => setGuardianEmail(e.target.value)}
                  placeholder="Parent / Guardian email"
                  required
                />
                <Button type="submit" loading={verifyingParent}>
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm guardian consent
                </Button>
              </form>
            </CardContent>
          ) : null}
        </Card>
      ) : null}

      {/* Consent Toggles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" />
            Purpose-Limited Consent Controls
          </CardTitle>
          <CardDescription>
            Toggling off any consent takes effect immediately across ingestors, AI agents, and PostgreSQL RLS views.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0">
          {(data?.consents ?? []).map((item) => {
            const meta = PURPOSE_META[item.purpose] ?? {
              label: item.purpose,
              detail: item.purpose_description,
              minorLocked: false,
            };
            const isDisabledByMinor = minorLocked && meta.minorLocked;
            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{meta.label}</span>
                    <Badge status={item.status === 'granted' ? 'verified' : 'destructive'}>
                      {item.status}
                    </Badge>
                    {isDisabledByMinor ? (
                      <Badge status="warning">Locked for minor</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted">{meta.detail}</p>
                </div>

                <Switch
                  checked={item.status === 'granted'}
                  disabled={toggling === item.purpose || isDisabledByMinor}
                  aria-label={`Toggle ${meta.label}`}
                  onCheckedChange={() => toggleConsent(item.purpose, item.status)}
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Plain-Language Score & Decision Explainers */}
      <Card>
        <CardHeader>
          <CardTitle>Plain-Language Scoring &amp; Eligibility Explainers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-foreground rounded-[var(--radius-md)] bg-surface-subtle p-3.5">
            {data?.scoreExplainers.skillVerificationRule}
          </p>

          {(data?.scoreExplainers.recentDecisions ?? []).length > 0 ? (
            <div className="divide-y divide-border border border-border rounded-[var(--radius-md)]">
              {data!.scoreExplainers.recentDecisions.map((dec) => (
                <div key={dec.id} className="p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <Badge status={dec.eligible ? 'verified' : 'destructive'}>
                      {dec.eligible ? 'Eligible' : 'Ineligible'} (Rule v{dec.rule_version})
                    </Badge>
                    <span className="text-muted tabular-nums">{formatDateTime(dec.evaluated_at)}</span>
                  </div>
                  <p className="text-foreground">{dec.summary_explanation}</p>
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
