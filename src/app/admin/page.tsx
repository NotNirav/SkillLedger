'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { CheckSquare, Download, FileSpreadsheet, Building2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface AdminDashboardData {
  role: string;
  kpis: {
    totalStudents: number;
    placedStudents: number;
    placementRate: number;
    verifiedSkillCoverage: number;
    gapClosureGainPct: number;
    shortlistToOfferRatio: number;
    avgTimeToShortlistDays: number;
    recruiterEngagementDrives: number;
    avgMockReadinessPct: number;
    pendingHitlCount: number;
  };
  heatmap: {
    skills: string[];
    rows: Array<{ branch: string; totalStudents: number; skills: Record<string, number> }>;
  };
  workshops: Array<{
    id: string;
    title: string;
    skill_slug: string;
    participants_count: number;
    pre_avg_score: number;
    post_avg_score: number;
    verified_gain_count: number;
  }>;
  tenantRollup: Array<{
    tenant_id: string;
    name: string;
    short_code: string;
    total_students: number;
    placed_students: number;
    placement_rate: number;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = React.useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/admin/dashboard');
        if (res.ok) {
          setData((await res.json()) as AdminDashboardData);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-28 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse" />
        <div className="h-72 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse" />
      </div>
    );
  }

  const kpis = data?.kpis;

  function heatClass(pct: number): string {
    if (pct >= 70) return 'bg-verified-bg text-verified font-semibold';
    if (pct >= 35) return 'bg-evidence-linked-bg text-evidence-linked font-medium';
    return 'bg-destructive-bg text-destructive font-medium';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Cohort Skill Intelligence &amp; Placement Dashboard
          </h1>
          <p className="text-sm text-muted mt-1">
            Unified placement telemetry, verified branch skill heatmap, and pre/post workshop gain.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/admin/approvals">
            <Button variant="outline" size="sm">
              <CheckSquare className="h-4 w-4 text-primary" />
              HITL Inbox ({kpis?.pendingHitlCount ?? 0})
            </Button>
          </Link>
          <a href="/api/admin/exports/naac-nirf?format=pdf">
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" />
              NAAC/NIRF PDF
            </Button>
          </a>
          <a href="/api/admin/exports/naac-nirf?format=xlsx">
            <Button variant="primary" size="sm">
              <FileSpreadsheet className="h-4 w-4" />
              NAAC/NIRF Excel
            </Button>
          </a>
        </div>
      </div>

      {/* 6 Unified KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Placement rate</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-verified">
              {kpis?.placementRate ?? 0}%
            </p>
            <p className="text-[11px] text-muted tabular-nums">
              {kpis?.placedStudents ?? 0}/{kpis?.totalStudents ?? 0} placed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Verified coverage</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-primary">
              {kpis?.verifiedSkillCoverage ?? 0}%
            </p>
            <p className="text-[11px] text-muted">3+ verified skills</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Workshop gap closure</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-verified">
              +{kpis?.gapClosureGainPct ?? 0}%
            </p>
            <p className="text-[11px] text-muted">Pre vs Post gain</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Shortlist to offer</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {kpis?.shortlistToOfferRatio ?? 0}%
            </p>
            <p className="text-[11px] text-muted">Conversion efficiency</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Time to shortlist</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {kpis?.avgTimeToShortlistDays ?? 4.2}d
            </p>
            <p className="text-[11px] text-muted">Down from 14d manual</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Recruiter drives</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {kpis?.recruiterEngagementDrives ?? 0}
            </p>
            <p className="text-[11px] text-muted tabular-nums">
              Mock avg: {kpis?.avgMockReadinessPct ?? 0}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* University Multi-Campus Rollup (shown when university_admin or multiple visible tenants) */}
      {(data?.tenantRollup?.length ?? 0) > 1 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              University Multi-Campus Rollup
            </CardTitle>
            <CardDescription>
              Read-only cross-campus aggregation authorized by your university_admin role via PostgreSQL RLS.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data!.tenantRollup.map((t) => (
              <div
                key={t.tenant_id}
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-border p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">{t.name}</p>
                  <p className="text-xs text-muted tabular-nums">
                    {t.placed_students} / {t.total_students} students placed
                  </p>
                </div>
                <Badge status="verified">{t.placement_rate}%</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Branch x Skill Verified Heatmap */}
      <Card>
        <CardHeader>
          <CardTitle>Branch x Verified Skill Coverage Heatmap</CardTitle>
          <CardDescription>
            Percentage of students per branch holding non-expired (&lt;=365d) verified evidence.
            Notice low Docker coverage across branches versus JD demand.
          </CardDescription>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Branch</TableHead>
              <TableHead>Cohort</TableHead>
              {data?.heatmap.skills.map((slug) => (
                <TableHead key={slug} className="text-center font-mono">
                  {slug}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.heatmap.rows.map((row) => (
              <TableRow key={row.branch}>
                <TableCell className="font-semibold">{row.branch}</TableCell>
                <TableCell className="tabular-nums text-muted">{row.totalStudents}</TableCell>
                {data.heatmap.skills.map((slug) => {
                  const pct = row.skills[slug] ?? 0;
                  return (
                    <TableCell key={slug} className="text-center">
                      <span
                        className={`inline-block min-w-[48px] rounded-[var(--radius-sm)] px-2 py-1 text-xs tabular-nums ${heatClass(
                          pct
                        )}`}
                      >
                        {pct}%
                      </span>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Pre/Post Workshop Gain Recharts Visualization */}
      <Card>
        <CardHeader>
          <CardTitle>Pre- vs Post-Workshop Assessment &amp; Verification Gain</CardTitle>
          <CardDescription>
            Tracks real cohort score improvement and newly verified student credentials per workshop.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.workshops ?? []} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="skill_slug" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="pre_avg_score" name="Pre-Workshop Avg %" fill="var(--claimed)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="post_avg_score" name="Post-Workshop Avg %" fill="var(--verified)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
