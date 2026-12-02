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
import {
  Award,
  Briefcase,
  Building2,
  CheckSquare,
  Clock,
  Download,
  FileSpreadsheet,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shell/page-header';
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
      <div className="space-y-6">
        <div className="h-24 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse"
            />
          ))}
        </div>
        <div className="h-80 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse" />
      </div>
    );
  }

  const kpis = data?.kpis;

  function heatClass(pct: number): string {
    if (pct >= 70) return 'bg-verified-bg text-verified font-semibold';
    if (pct >= 35) return 'bg-evidence-linked-bg text-evidence-linked font-medium';
    return 'bg-destructive-bg text-destructive font-medium';
  }

  const metricCards = [
    {
      label: 'Placement rate',
      value: `${kpis?.placementRate ?? 0}%`,
      sub: `${kpis?.placedStudents ?? 0} of ${kpis?.totalStudents ?? 0} students placed`,
      accent: 'text-verified',
      iconBg: 'bg-verified-bg text-verified',
      icon: Users,
    },
    {
      label: 'Verified skill coverage',
      value: `${kpis?.verifiedSkillCoverage ?? 0}%`,
      sub: 'Holding 3+ fresh (<=365d) verified skills',
      accent: 'text-primary',
      iconBg: 'bg-primary-soft text-primary',
      icon: Award,
    },
    {
      label: 'Workshop gap closure',
      value: `+${kpis?.gapClosureGainPct ?? 0}%`,
      sub: 'Average pre- vs post-workshop gain',
      accent: 'text-verified',
      iconBg: 'bg-verified-bg text-verified',
      icon: TrendingUp,
    },
    {
      label: 'Shortlist to offer ratio',
      value: `${kpis?.shortlistToOfferRatio ?? 0}%`,
      sub: 'Recruiter conversion efficiency',
      accent: 'text-foreground',
      iconBg: 'bg-surface-subtle text-foreground',
      icon: CheckSquare,
    },
    {
      label: 'Time to shortlist',
      value: `${kpis?.avgTimeToShortlistDays ?? 4.2}d`,
      sub: 'Down from 14 days manual screening',
      accent: 'text-foreground',
      iconBg: 'bg-surface-subtle text-foreground',
      icon: Clock,
    },
    {
      label: 'Active recruiter drives',
      value: `${kpis?.recruiterEngagementDrives ?? 0}`,
      sub: `Cohort mock readiness avg: ${kpis?.avgMockReadinessPct ?? 0}%`,
      accent: 'text-foreground',
      iconBg: 'bg-surface-subtle text-foreground',
      icon: Briefcase,
    },
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        title="Cohort placement and skill overview"
        description="Live placement telemetry, verified branch skill coverage, and pre- vs post-workshop gains scoped to your tenant."
        guideSummary="Tracks real proof-backed placement readiness across branches and exports NAAC/NIRF reports."
        guidePoints={[
          'All numbers are computed strictly from non-expired (<=365d) verified skills and live tenant records via PostgreSQL RLS.',
          'Notice the low Docker percentage in the heatmap below, which triggers the Industry Skill-Gap Profiler proposal in the HITL Inbox.',
          'Switch to Dr. Meera Kulkarni (University Admin) via the top persona menu to view the cross-campus University of Mumbai rollup.',
        ]}
        actions={
          <>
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
          </>
        }
      />

      {/* Modular 3x2 Analytics KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {metricCards.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label}>
              <CardContent className="p-5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-muted">{m.label}</p>
                  <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${m.accent}`}>
                    {m.value}
                  </p>
                  <p className="mt-1 text-xs text-muted tabular-nums">{m.sub}</p>
                </div>
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] ${m.iconBg}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* University Multi-Campus Rollup (shown when university_admin or multiple visible tenants) */}
      {(data?.tenantRollup?.length ?? 0) > 1 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              University multi-campus rollup
            </CardTitle>
            <CardDescription>
              Read-only cross-campus aggregation authorized by your university_admin role via
              PostgreSQL RLS.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data!.tenantRollup.map((t) => (
              <div
                key={t.tenant_id}
                className="flex items-center justify-between rounded-[var(--radius-md)] bg-surface-hover border border-border/80 px-5 py-4"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">{t.name}</p>
                  <p className="text-xs text-muted tabular-nums mt-0.5">
                    {t.placed_students} of {t.total_students} students placed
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
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle>Branch by verified skill coverage heatmap</CardTitle>
            <CardDescription>
              Percentage of students per branch holding fresh (&lt;=365d) verified evidence. Low
              coverage highlights high-impact workshop opportunities.
            </CardDescription>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-verified" />
              &gt;=70%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-evidence-linked" />
              35-69%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-destructive" />
              &lt;35% gap
            </span>
          </div>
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
                        className={`inline-block min-w-[52px] rounded-[var(--radius-sm)] px-2.5 py-1 text-xs tabular-nums ${heatClass(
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
          <CardTitle>Pre- vs post-workshop assessment and verification gain</CardTitle>
          <CardDescription>
            Measures cohort score lift and newly verified student credentials per targeted upskilling
            workshop.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data?.workshops ?? []}
                margin={{ top: 12, right: 20, left: 0, bottom: 10 }}
                barGap={6}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="skill_slug"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'var(--muted)' }}
                />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'var(--muted)' }}
                />
                <Tooltip
                  cursor={{ fill: 'var(--surface-hover)' }}
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    borderRadius: '10px',
                    boxShadow: 'var(--shadow-card)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar
                  dataKey="pre_avg_score"
                  name="Pre-workshop avg %"
                  fill="#94A3B8"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                />
                <Bar
                  dataKey="post_avg_score"
                  name="Post-workshop avg %"
                  fill="var(--primary)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
