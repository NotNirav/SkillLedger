'use client';

import * as React from 'react';
import { CheckCircle2, ExternalLink, SearchCheck, ShieldCheck, UserPlus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Drawer } from '@/components/ui/drawer';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';
import { formatDate } from '@/lib/utils';

interface CandidateEvidence {
  id: string;
  source_type: string;
  title: string;
  source_url: string | null;
  evidence_date: string;
  verifier_name: string | null;
}

interface CandidateSkill {
  slug: string;
  name: string;
  esco_code: string;
  onet_code: string;
  nsqf_level: number;
  proficiency_score: number;
  evidence: CandidateEvidence[];
}

interface CandidateRow {
  id: string;
  full_name: string;
  email: string;
  branch: string;
  batch_year: number;
  cgpa: number;
  active_backlogs: number;
  placement_status: string;
  github_username: string | null;
  verified_skills: CandidateSkill[];
  match_reason_codes: Array<{ code: string; detail: string; passed: boolean }>;
  drive_stages: Record<string, string | null>;
}

export default function RecruiterSearchPage() {
  const [candidates, setCandidates] = React.useState<CandidateRow[]>([]);
  const [taxonomy, setTaxonomy] = React.useState<Array<{ slug: string; name: string }>>([]);
  const [drives, setDrives] = React.useState<Array<{ id: string; title: string }>>([]);
  const [selectedSkills, setSelectedSkills] = React.useState<string[]>(['typescript', 'postgresql']);
  const [minCgpa, setMinCgpa] = React.useState('7.5');
  const [branch, setBranch] = React.useState('ALL');
  const [targetDriveId, setTargetDriveId] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [inspectCandidate, setInspectCandidate] = React.useState<CandidateRow | null>(null);
  const [proposingId, setProposingId] = React.useState<string | null>(null);

  const { pushToast } = useToast();

  const searchCandidates = React.useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        skills: selectedSkills.join(','),
        minCgpa: minCgpa || '0',
        branch,
      });
      const res = await fetch(`/api/recruiter/candidates?${qs.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setCandidates(json.candidates || []);
        setTaxonomy(json.taxonomy || []);
        setDrives(json.drives || []);
        if (json.drives?.length && !targetDriveId) {
          setTargetDriveId(json.drives[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedSkills, minCgpa, branch, targetDriveId]);

  React.useEffect(() => {
    void searchCandidates();
  }, [searchCandidates]);

  function toggleSkill(slug: string) {
    setSelectedSkills((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  async function proposeShortlist(cand: CandidateRow) {
    if (!targetDriveId) return;
    setProposingId(cand.id);
    try {
      const res = await fetch('/api/recruiter/shortlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driveId: targetDriveId,
          studentId: cand.id,
          studentName: cand.full_name,
          reason: `Verified skills matched: ${selectedSkills.join(', ') || 'Academic + Evidence checks'}.`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Shortlist failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: `Shortlist proposed for ${cand.full_name}`,
        description: 'Routed to T&P Officer HITL Inbox for final confirmation.',
        variant: 'success',
      });
      await searchCandidates();
    } finally {
      setProposingId(null);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Verified-skill talent discovery"
        description="Search strictly by fresh (<=365d) proof-backed skills with transparent match reason codes. Non-consenting students and protected minors are excluded by PostgreSQL RLS."
        guideSummary="Zero black-box ranking scores. Every match explains exact verified skills and routes shortlist proposals through T&P officer confirmation."
        guidePoints={[
          'Toggle required skills below to filter candidates deterministically; expired (>365d) or claimed-only skills never satisfy a filter.',
          'Click Inspect evidence proofs on any student to open clickable GitHub repos, labs, and faculty attestations.',
          'Click Propose shortlist (HITL) to stage a shortlist proposal for T&P Officer confirmation in the Admin HITL Inbox.',
        ]}
      />

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <SearchCheck className="h-4 w-4 text-primary" />
            Deterministic skill and eligibility filters
          </CardTitle>
          <CardDescription>
            Every filter criterion translates directly into visible Match Reason Codes below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-medium text-foreground block">
              Required verified skills ({selectedSkills.length} selected)
            </span>
            <div className="flex flex-wrap gap-2">
              {taxonomy.slice(0, 12).map((t) => {
                const active = selectedSkills.includes(t.slug);
                return (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => toggleSkill(t.slug)}
                    className={`rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs cursor-pointer transition-[background-color,border-color,color] duration-150 ${
                      active
                        ? 'border-primary bg-primary text-primary-foreground font-medium'
                        : 'border-border bg-surface text-muted hover:text-foreground hover:border-border-strong'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1.5">Min CGPA</label>
              <Input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1.5">Branch</label>
              <Select value={branch} onChange={(e) => setBranch(e.target.value)}>
                <option value="ALL">All branches</option>
                <option value="COMPS">COMPS</option>
                <option value="IT">IT</option>
                <option value="AIDS">AIDS</option>
                <option value="EXTC">EXTC</option>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1.5">
                Target drive for shortlisting
              </label>
              <Select value={targetDriveId} onChange={(e) => setTargetDriveId(e.target.value)}>
                {drives.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Candidate Results */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-foreground tabular-nums">
            Matching consenting candidates ({candidates.length})
          </h2>
          <p className="text-xs text-muted">
            DPDP recruiter_visibility consent &amp; PostgreSQL RLS enforced
          </p>
        </div>

        {loading ? (
          <div className="h-56 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse" />
        ) : candidates.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted">
              No consenting students hold verified evidence for all selected filters. Try removing a
              skill filter or lowering minimum CGPA.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {candidates.map((cand) => {
              const stage = targetDriveId ? cand.drive_stages[targetDriveId] : null;
              return (
                <Card key={cand.id}>
                  <CardContent className="p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-base font-semibold text-foreground">
                            {cand.full_name}
                          </h3>
                          <span className="text-xs font-medium text-muted">
                            {cand.branch} · Batch {cand.batch_year}
                          </span>
                          <span className="text-xs font-semibold text-verified tabular-nums">
                            CGPA {cand.cgpa.toFixed(2)}
                          </span>
                          {stage ? (
                            <Badge status="evidence_linked">{stage.replace(/_/g, ' ')}</Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted mt-1">
                          {cand.email} · {cand.verified_skills.length} verified skill(s)
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInspectCandidate(cand)}
                        >
                          Inspect evidence proofs
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={Boolean(stage)}
                          loading={proposingId === cand.id}
                          onClick={() => proposeShortlist(cand)}
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          {stage ? `Stage: ${stage}` : 'Propose shortlist (HITL)'}
                        </Button>
                      </div>
                    </div>

                    {/* Explicit Match Reason Codes */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-border/80">
                      {cand.match_reason_codes.map((rc) => (
                        <div
                          key={rc.code}
                          className="flex items-start gap-2 rounded-[var(--radius-sm)] bg-surface-hover px-3.5 py-2.5 text-xs"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-verified shrink-0 mt-0.5" />
                          <div>
                            <span className="font-mono font-semibold text-foreground">{rc.code}: </span>
                            <span className="text-muted">{rc.detail}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Evidence Proof Drawer */}
      <Drawer
        open={Boolean(inspectCandidate)}
        onOpenChange={(open) => {
          if (!open) setInspectCandidate(null);
        }}
        title={inspectCandidate ? `${inspectCandidate.full_name} verified proof ledger` : 'Evidence'}
        description="Every skill listed here is backed by non-expired (<=365d) evidence links."
      >
        {inspectCandidate ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-verified font-medium pb-2 border-b border-border">
              <ShieldCheck className="h-4 w-4" />
              <span>DPDP recruiter_visibility consent verified</span>
            </div>

            {inspectCandidate.verified_skills.map((sk) => (
              <div key={sk.slug} className="rounded-[var(--radius-md)] border border-border p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">{sk.name}</span>
                  <Badge status="verified">{sk.proficiency_score}/100</Badge>
                </div>
                <p className="font-mono text-xs text-muted">
                  {sk.esco_code} · O*NET {sk.onet_code} · NSQF L{sk.nsqf_level}
                </p>
                <div className="space-y-2 pt-1">
                  {sk.evidence.map((ev) => (
                    <div key={ev.id} className="text-xs border-t border-border/80 pt-2">
                      <p className="font-medium text-foreground">{ev.title}</p>
                      <p className="text-muted mt-0.5">
                        {ev.source_type} · {formatDate(ev.evidence_date)} · {ev.verifier_name}
                      </p>
                      {ev.source_url ? (
                        <a
                          href={ev.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline mt-1"
                        >
                          Verify proof artifact <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
