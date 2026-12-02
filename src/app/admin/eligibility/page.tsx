'use client';

import * as React from 'react';
import { SlidersHorizontal, CheckCircle2, XCircle, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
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
import { formatDateTime } from '@/lib/utils';

interface DriveRow {
  id: string;
  title: string;
}

interface RuleRow {
  id: string;
  drive_id: string;
  version: number;
  rule_json: {
    min_cgpa: number;
    max_backlogs: number;
    allowed_branches: string[];
    required_verified_skills: string[];
    min_mock_score: number;
    max_existing_offers: number;
  };
  created_at: string;
}

interface EvaluationRow {
  id: string;
  drive_id: string;
  rule_version: number;
  eligible: boolean;
  summary_explanation: string;
  reason_codes_json: Array<{ code: string; passed: boolean; detail: string }>;
  evaluated_at: string;
  student: { full_name: string; branch: string; cgpa: number; active_backlogs: number } | null;
}

export default function AdminEligibilityPage() {
  const [drives, setDrives] = React.useState<DriveRow[]>([]);
  const [rules, setRules] = React.useState<RuleRow[]>([]);
  const [evaluations, setEvaluations] = React.useState<EvaluationRow[]>([]);
  const [taxonomy, setTaxonomy] = React.useState<Array<{ slug: string; name: string }>>([]);

  const [selectedDriveId, setSelectedDriveId] = React.useState('');
  const [minCgpa, setMinCgpa] = React.useState('7.5');
  const [maxBacklogs, setMaxBacklogs] = React.useState('0');
  const [minMockScore, setMinMockScore] = React.useState('50');
  const [maxOffers, setMaxOffers] = React.useState('1');
  const [branches, setBranches] = React.useState<string[]>(['COMPS', 'IT', 'AIDS']);
  const [requiredSkills, setRequiredSkills] = React.useState<string[]>(['typescript', 'postgresql']);
  const [publishing, setPublishing] = React.useState(false);

  const { pushToast } = useToast();

  const loadData = React.useCallback(async () => {
    const res = await fetch('/api/admin/eligibility');
    if (res.ok) {
      const json = await res.json();
      setDrives(json.drives || []);
      setRules(json.rules || []);
      setEvaluations(json.evaluations || []);
      setTaxonomy(json.taxonomy || []);
      if (json.drives?.length && !selectedDriveId) {
        setSelectedDriveId(json.drives[0].id);
      }
    }
  }, [selectedDriveId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  function toggleBranch(b: string) {
    setBranches((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  }

  function toggleSkill(s: string) {
    setRequiredSkills((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  }

  async function publishRuleVersion(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDriveId) return;
    setPublishing(true);
    try {
      const res = await fetch('/api/admin/eligibility/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driveId: selectedDriveId,
          rule: {
            min_cgpa: Number(minCgpa),
            max_backlogs: Number(maxBacklogs),
            allowed_branches: branches,
            required_verified_skills: requiredSkills,
            min_mock_score: Number(minMockScore),
            max_existing_offers: Number(maxOffers),
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Rule creation failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: `Published Rule v${json.rule?.version}`,
        description: `Evaluated ${json.evaluatedCount} students (${json.eligibleCount} eligible) with immutable snapshots.`,
        variant: 'success',
      });
      await loadData();
    } finally {
      setPublishing(false);
    }
  }

  const driveRules = rules.filter((r) => r.drive_id === selectedDriveId);
  const driveEvals = evaluations.filter((e) => e.drive_id === selectedDriveId);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Declarative versioned eligibility engine"
        description="Publish immutable rule versions (v1, v2, v3) and inspect reproducible student reason codes without opaque ranking scores."
        guideSummary="Every rule publication snapshots student inputs and saves plain-language pass/fail reason codes so every decision is reproducible and appealable."
        guidePoints={[
          'Adjust CGPA, backlogs, branches, or required verified skills on the left, then publish a new immutable rule version.',
          'Expired (>365d) or claimed-only skills automatically fail required skill checks, ensuring evidence-gated eligibility.',
          'Students can see the exact rule version and reason codes in their Drives page and submit formal appeals to the HITL Inbox.',
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Rule Builder */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              Publish New Rule Version
            </CardTitle>
            <CardDescription>
              Every publication snapshots cohort inputs and persists explicit pass/fail reason codes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={publishRuleVersion} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground block">Target drive</label>
                <Select
                  value={selectedDriveId}
                  onChange={(e) => setSelectedDriveId(e.target.value)}
                >
                  {drives.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground block">Min CGPA</label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={minCgpa}
                    onChange={(e) => setMinCgpa(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground block">Max backlogs</label>
                  <Input
                    type="number"
                    min="0"
                    max="10"
                    value={maxBacklogs}
                    onChange={(e) => setMaxBacklogs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground block">Min Mock %</label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={minMockScore}
                    onChange={(e) => setMinMockScore(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground block">Max offers</label>
                  <Input
                    type="number"
                    min="0"
                    max="5"
                    value={maxOffers}
                    onChange={(e) => setMaxOffers(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground block">Permitted branches</span>
                <div className="flex flex-wrap gap-1.5">
                  {['COMPS', 'IT', 'AIDS', 'EXTC'].map((b) => {
                    const active = branches.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => toggleBranch(b)}
                        className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors duration-150 ${
                          active
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-surface text-muted hover:text-foreground'
                        }`}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground block">
                  Required verified skills (expired/claimed excluded)
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                  {taxonomy.map((t) => {
                    const active = requiredSkills.includes(t.slug);
                    return (
                      <button
                        key={t.slug}
                        type="button"
                        onClick={() => toggleSkill(t.slug)}
                        className={`rounded-[var(--radius-sm)] border px-2 py-1 text-xs cursor-pointer transition-colors duration-150 ${
                          active
                            ? 'border-verified bg-verified text-primary-foreground font-medium'
                            : 'border-border bg-surface text-muted hover:text-foreground'
                        }`}
                      >
                        {t.slug}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button type="submit" className="w-full" loading={publishing}>
                <Plus className="h-4 w-4" />
                Publish immutable version &amp; evaluate cohort
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Rule Versions & Decision Inspector */}
        <div className="lg:col-span-7 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Rule Version History ({driveRules.length})</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {driveRules.length === 0 ? (
                <p className="p-5 text-sm text-muted">No rules published for this drive yet.</p>
              ) : (
                driveRules.map((r) => (
                  <div key={r.id} className="p-4 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <Badge status="evidence_linked">Version v{r.version}</Badge>
                      <span className="text-muted tabular-nums">{formatDateTime(r.created_at)}</span>
                    </div>
                    <p className="text-foreground font-mono">
                      CGPA &gt;= {r.rule_json.min_cgpa} | Backlogs &lt;= {r.rule_json.max_backlogs} |
                      Branches: {r.rule_json.allowed_branches.join(', ')} | Verified:{' '}
                      {r.rule_json.required_verified_skills.join(', ') || 'None'}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Reproducible Cohort Evaluations ({driveEvals.length})</CardTitle>
              <CardDescription>
                Every decision stores the exact rule version, input snapshot, and human-readable reason codes.
              </CardDescription>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Rule</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Reason Codes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {driveEvals.slice(0, 20).map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell>
                      <div className="font-medium">{ev.student?.full_name}</div>
                      <div className="text-xs text-muted tabular-nums">
                        {ev.student?.branch} · CGPA {Number(ev.student?.cgpa ?? 0).toFixed(2)}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">v{ev.rule_version}</TableCell>
                    <TableCell>
                      <Badge status={ev.eligible ? 'verified' : 'destructive'}>
                        {ev.eligible ? 'Eligible' : 'Ineligible'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {ev.reason_codes_json.slice(0, 3).map((rc) => (
                          <span
                            key={rc.code}
                            title={rc.detail}
                            className="inline-flex items-center gap-1 text-[11px] font-mono text-muted"
                          >
                            {rc.passed ? (
                              <CheckCircle2 className="h-3 w-3 text-verified" />
                            ) : (
                              <XCircle className="h-3 w-3 text-destructive" />
                            )}
                            {rc.code}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      </div>
    </div>
  );
}
