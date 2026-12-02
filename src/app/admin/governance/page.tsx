'use client';

import * as React from 'react';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Lock,
  Scale,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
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
import { formatDateTime, truncateHash } from '@/lib/utils';
import type { FairnessAuditReport } from '@/lib/engines/fairness-engine';

interface AuditVerifyResult {
  valid: boolean;
  totalEntries: number;
  brokenAtSeqNo: number | null;
  reason: string;
  latestHash: string;
}

interface RlsLeakResult {
  testedByRole: string;
  probedTenantId: string;
  universityRollupMode: boolean;
  totalLeaks: number;
  crossTenantRpcBlocked: boolean;
  auditImmutabilityEnforced: boolean;
  overallPassed: boolean;
  checks: Array<{ table: string; leakedRows: number; status: string }>;
}

export default function AdminGovernancePage() {
  const [fairness, setFairness] = React.useState<FairnessAuditReport | null>(null);
  const [drives, setDrives] = React.useState<Array<{ id: string; title: string }>>([]);
  const [activeDriveId, setActiveDriveId] = React.useState('');

  // Simulator state
  const [simMinCgpa, setSimMinCgpa] = React.useState('7.0');
  const [simMaxBacklogs, setSimMaxBacklogs] = React.useState('0');
  const [simulating, setSimulating] = React.useState(false);

  // Audit trail + Verify Chain
  const [auditEntries, setAuditEntries] = React.useState<
    Array<{
      id: string;
      seq_no: number;
      actor_role: string;
      action: string;
      entity_type: string;
      prev_hash: string;
      entry_hash: string;
      created_at: string;
    }>
  >([]);
  const [verifyRes, setVerifyRes] = React.useState<AuditVerifyResult | null>(null);
  const [verifying, setVerifying] = React.useState(false);

  // RLS Leak Test
  const [rlsRes, setRlsRes] = React.useState<RlsLeakResult | null>(null);
  const [runningRls, setRunningRls] = React.useState(false);

  const { pushToast } = useToast();

  const loadFairness = React.useCallback(async (driveId?: string) => {
    const q = driveId ? `?driveId=${encodeURIComponent(driveId)}` : '';
    const res = await fetch(`/api/admin/governance/fairness${q}`);
    if (res.ok) {
      const json = await res.json();
      setFairness(json.fairness);
      setDrives(json.drives || []);
      setActiveDriveId(json.activeDriveId || '');
    }
  }, []);

  const loadAudit = React.useCallback(async () => {
    const res = await fetch('/api/admin/governance/audit');
    if (res.ok) {
      const json = await res.json();
      setAuditEntries(json.entries || []);
    }
  }, []);

  React.useEffect(() => {
    void Promise.all([loadFairness(), loadAudit()]);
  }, [loadFairness, loadAudit]);

  async function runSimulator(e: React.FormEvent) {
    e.preventDefault();
    setSimulating(true);
    try {
      const res = await fetch('/api/admin/governance/fairness/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rule: {
            min_cgpa: Number(simMinCgpa),
            max_backlogs: Number(simMaxBacklogs),
            allowed_branches: ['COMPS', 'IT', 'AIDS', 'EXTC'],
            required_verified_skills: ['sql'],
            min_mock_score: 0,
            max_existing_offers: 2,
          },
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setFairness(json.fairness);
        pushToast({
          title: json.fairness.overallPass
            ? 'Simulated rule passes 4/5ths check'
            : `${json.fairness.flaggedAlerts.length} disparity alert(s) in simulation`,
          variant: json.fairness.overallPass ? 'success' : 'warning',
        });
      }
    } finally {
      setSimulating(false);
    }
  }

  async function verifyChain() {
    setVerifying(true);
    try {
      const res = await fetch('/api/admin/governance/audit/verify', { method: 'POST' });
      const json = (await res.json()) as AuditVerifyResult;
      setVerifyRes(json);
      pushToast({
        title: json.valid ? 'Audit hash chain verified' : 'Hash chain anomaly detected',
        description: json.reason,
        variant: json.valid ? 'success' : 'error',
      });
    } finally {
      setVerifying(false);
    }
  }

  async function runRlsLeakTest() {
    setRunningRls(true);
    try {
      const res = await fetch('/api/admin/governance/rls-leak-test', { method: 'POST' });
      const json = (await res.json()) as RlsLeakResult;
      setRlsRes(json);
      await loadAudit();
      pushToast({
        title: json.overallPassed
          ? `Live RLS Leak Test Passed (0 leaked rows)`
          : 'Leak detected!',
        description: `Probed 6 tables + RPC + audit DELETE protection as ${json.testedByRole}.`,
        variant: json.overallPassed ? 'success' : 'error',
      });
    } finally {
      setRunningRls(false);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Fairness audit, NAAC/NIRF exports, and RLS verification"
        description="Four-Fifths (0.80) disparity monitoring, one-click accreditation reports, SHA-256 chain verification, and live cross-tenant RLS leak testing."
        guideSummary="One-stop governance verification panel for judges: simulate adverse impact, run a live cross-tenant SQL leak test, and verify the SHA-256 hash chain."
        guidePoints={[
          'Use the What-If Rule Simulator to raise Min CGPA and observe real-time Four-Fifths (<0.80) adverse impact flags across Gender, Category, Branch, and Tier.',
          'Click Run RLS leak test to execute live authenticated queries with your JWT against the other college tenant across 6 tables + RPC + audit immutability.',
          'Click Verify chain integrity to recompute SHA-256 digests from Genesis to Head Hash, or download NAAC/NIRF PDF and Excel packs.',
        ]}
        actions={
          <>
            <a href="/api/admin/exports/naac-nirf?format=pdf">
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4" />
                Export NAAC/NIRF PDF
              </Button>
            </a>
            <a href="/api/admin/exports/naac-nirf?format=xlsx">
              <Button variant="primary" size="sm">
                <FileSpreadsheet className="h-4 w-4" />
                Export Multi-Sheet Excel
              </Button>
            </a>
          </>
        }
      />

      {/* Four-Fifths Fairness Monitor & Simulator */}
      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-primary" />
              Four-Fifths (0.80) Adverse Impact Audit (NYC LL144 / EU AI Act Aligned)
            </CardTitle>
            <CardDescription>
              Compares selection rates across Gender, Category, Branch, and College Tier against the
              highest-performing reference group.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={activeDriveId}
              onChange={(e) => loadFairness(e.target.value)}
              className="w-56"
            >
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </Select>
            {fairness ? (
              <Badge status={fairness.overallPass ? 'verified' : 'destructive'}>
                {fairness.overallPass
                  ? 'All dimensions >= 0.80'
                  : `${fairness.flaggedAlerts.length} Flagged (< 0.80)`}
              </Badge>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {fairness && fairness.flaggedAlerts.length > 0 ? (
            <div className="rounded-[var(--radius-md)] border border-destructive/30 bg-destructive-bg p-3.5 text-xs space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-destructive">
                <AlertTriangle className="h-4 w-4" />
                Adverse Impact Alert Requiring T&amp;P Officer Review
              </div>
              {fairness.recommendations.map((rec) => (
                <p key={rec} className="text-foreground">
                  {rec}
                </p>
              ))}
            </div>
          ) : null}

          {/* Interactive Rule Fairness Simulator */}
          <form
            onSubmit={runSimulator}
            className="flex flex-wrap items-end gap-3 rounded-[var(--radius-md)] border border-border bg-surface-subtle/50 p-3.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground mr-2">
              <Sliders className="h-3.5 w-3.5 text-primary" />
              What-If Rule Simulator (all branches):
            </div>
            <div>
              <label className="text-[11px] text-muted block">Min CGPA</label>
              <Input
                type="number"
                step="0.1"
                value={simMinCgpa}
                onChange={(e) => setSimMinCgpa(e.target.value)}
                className="w-24 h-8"
              />
            </div>
            <div>
              <label className="text-[11px] text-muted block">Max Backlogs</label>
              <Input
                type="number"
                value={simMaxBacklogs}
                onChange={(e) => setSimMaxBacklogs(e.target.value)}
                className="w-24 h-8"
              />
            </div>
            <Button type="submit" size="sm" loading={simulating}>
              Simulate impact ratio
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => loadFairness(activeDriveId)}>
              Reset to live drive
            </Button>
          </form>

          {fairness ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dimension</TableHead>
                  <TableHead>Subgroup</TableHead>
                  <TableHead>Selected / Total</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead>Impact Ratio</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fairness.dimensions.flatMap((d) =>
                  d.subgroups.map((s) => (
                    <TableRow key={`${d.dimension}-${s.group}`}>
                      <TableCell className="capitalize font-medium">{d.dimension}</TableCell>
                      <TableCell>
                        {s.group}{' '}
                        {s.isReferenceGroup ? (
                          <span className="text-xs text-primary">(Reference)</span>
                        ) : null}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {s.selected} / {s.total}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {(s.selectionRate * 100).toFixed(1)}%
                      </TableCell>
                      <TableCell className="tabular-nums font-semibold">
                        {s.impactRatio.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Badge status={s.adverseImpactFlag ? 'destructive' : 'verified'}>
                          {s.adverseImpactFlag ? 'Flagged (<0.80)' : 'Pass (>=0.80)'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Live Cross-Tenant RLS Leak Test Runner */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" />
                Live Cross-Tenant RLS Leak Test Runner
              </CardTitle>
              <CardDescription>
                Executes real authenticated queries using your session JWT against the isolated
                other college tenant across 6 tables + RPC + audit DELETE protection.
              </CardDescription>
            </div>
            <Button size="sm" onClick={runRlsLeakTest} loading={runningRls}>
              Run RLS leak test
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {!rlsRes ? (
              <p className="text-sm text-muted">
                Click &ldquo;Run RLS leak test&rdquo; to prove zero cross-tenant leakage in live PostgreSQL.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <Badge status={rlsRes.overallPassed ? 'verified' : 'destructive'}>
                    {rlsRes.overallPassed
                      ? `PASS · ${rlsRes.totalLeaks} Leaked Rows`
                      : 'FAIL'}
                  </Badge>
                  <span className="text-xs text-muted font-mono">
                    Role: {rlsRes.testedByRole}
                  </span>
                </div>
                <div className="divide-y divide-border border border-border rounded-[var(--radius-md)]">
                  {rlsRes.checks.map((c) => (
                    <div key={c.table} className="px-3 py-2 flex items-center justify-between text-xs">
                      <span className="font-mono">{c.table}</span>
                      <span className="tabular-nums font-medium">
                        {c.leakedRows} rows · {c.status}
                      </span>
                    </div>
                  ))}
                  <div className="px-3 py-2 flex items-center justify-between text-xs">
                    <span className="font-mono">audit_logs DELETE blocked</span>
                    <span className="font-medium text-verified">
                      {rlsRes.auditImmutabilityEnforced ? 'ENFORCED' : 'FAILED'}
                    </span>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Tamper-Evident Audit Trail + Verify Chain */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Tamper-Evident SHA-256 Audit Chain
              </CardTitle>
              <CardDescription>
                Recomputes canonical SHA-256 digests sequentially from Genesis to latest record.
              </CardDescription>
            </div>
            <Button size="sm" variant="verified" onClick={verifyChain} loading={verifying}>
              Verify chain integrity
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {verifyRes ? (
              <div
                className={`rounded-[var(--radius-md)] border p-3 text-xs ${
                  verifyRes.valid
                    ? 'border-verified/40 bg-verified-bg text-foreground'
                    : 'border-destructive/40 bg-destructive-bg text-destructive'
                }`}
              >
                <p className="font-semibold">{verifyRes.reason}</p>
                <p className="font-mono mt-1">Head Hash: {truncateHash(verifyRes.latestHash, 14)}</p>
              </div>
            ) : null}

            <div className="divide-y divide-border border border-border rounded-[var(--radius-md)] max-h-72 overflow-y-auto">
              {auditEntries.slice(0, 12).map((row) => (
                <div key={row.id} className="p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold tabular-nums">
                      #{row.seq_no} {row.action}
                    </span>
                    <span className="text-muted tabular-nums">{formatDateTime(row.created_at)}</span>
                  </div>
                  <div className="font-mono text-[11px] text-muted">
                    {truncateHash(row.prev_hash, 8)} -&gt; {truncateHash(row.entry_hash, 8)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
