'use client';

import * as React from 'react';
import Link from 'next/link';
import { Code2, GitBranch, ShieldAlert, CheckCircle2, FileUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';

interface ConsentRecord {
  purpose: string;
  status: 'granted' | 'revoked';
}

interface TaxonomyItem {
  id: string;
  slug: string;
  name: string;
}

export default function StudentImportPage() {
  const [githubUser, setGithubUser] = React.useState('octocat');
  const [leetcodeUser, setLeetcodeUser] = React.useState('rahul_sharma_dev');
  const [consents, setConsents] = React.useState<ConsentRecord[]>([]);
  const [taxonomy, setTaxonomy] = React.useState<TaxonomyItem[]>([]);
  const [syncingGh, setSyncingGh] = React.useState(false);
  const [syncingLc, setSyncingLc] = React.useState(false);
  const [ghResult, setGhResult] = React.useState<{
    sourceMode: string;
    repos: Array<{
      name: string;
      language: string | null;
      commit_coherence: string;
      mapped_skill_slugs: string[];
    }>;
    agentProfile?: { explanation: string; contributing_factors: string[] };
  } | null>(null);
  const [lcResult, setLcResult] = React.useState<{
    sourceMode: string;
    stats: {
      totalSolved: number;
      easy: number;
      medium: number;
      hard: number;
      topTopics: Array<{ tagName: string; problemsSolved: number }>;
    };
  } | null>(null);

  // Non-repo evidence state
  const [selectedTax, setSelectedTax] = React.useState('');
  const [sourceType, setSourceType] = React.useState<'lab_submission' | 'certificate' | 'hackathon' | 'mentor_attestation'>('lab_submission');
  const [proofTitle, setProofTitle] = React.useState('');
  const [proofUrl, setProofUrl] = React.useState('');
  const [verifierName, setVerifierName] = React.useState('');
  const [savingProof, setSavingProof] = React.useState(false);

  const { pushToast } = useToast();

  React.useEffect(() => {
    void (async () => {
      const res = await fetch('/api/student/profile');
      if (res.ok) {
        const json = (await res.json()) as {
          profile: { github_username?: string | null; leetcode_username?: string | null };
          consents: ConsentRecord[];
          taxonomy: TaxonomyItem[];
        };
        if (json.profile.github_username) setGithubUser(json.profile.github_username);
        if (json.profile.leetcode_username) setLeetcodeUser(json.profile.leetcode_username);
        setConsents(json.consents || []);
        setTaxonomy(json.taxonomy || []);
        if (json.taxonomy?.length) {
          const docker = json.taxonomy.find((t) => t.slug === 'docker');
          setSelectedTax(docker?.id ?? json.taxonomy[0].id);
        }
      }
    })();
  }, []);

  const ghGranted = consents.find((c) => c.purpose === 'github_ingestion')?.status === 'granted';
  const lcGranted = consents.find((c) => c.purpose === 'leetcode_ingestion')?.status === 'granted';

  async function handleGitHubSync(e: React.FormEvent) {
    e.preventDefault();
    setSyncingGh(true);
    try {
      const res = await fetch('/api/student/ingest/github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: githubUser }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'GitHub sync blocked', description: json.error, variant: 'warning' });
        return;
      }
      setGhResult(json);
      pushToast({
        title: `Synced ${json.repos?.length ?? 0} repositories`,
        description: `Mapped ${json.syncedSkills?.length ?? 0} skill evidences under 365-day verification rules.`,
        variant: 'success',
      });
    } finally {
      setSyncingGh(false);
    }
  }

  async function handleLeetCodeSync(e: React.FormEvent) {
    e.preventDefault();
    setSyncingLc(true);
    try {
      const res = await fetch('/api/student/ingest/leetcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: leetcodeUser }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'LeetCode sync blocked', description: json.error, variant: 'warning' });
        return;
      }
      setLcResult(json);
      pushToast({
        title: `LeetCode stats verified (${json.stats?.totalSolved ?? 0} solved)`,
        description: 'DSA skill evidence updated.',
        variant: 'success',
      });
    } finally {
      setSyncingLc(false);
    }
  }

  async function handleNonRepoSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingProof(true);
    try {
      const res = await fetch('/api/student/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taxonomyId: selectedTax,
          sourceType,
          title: proofTitle,
          sourceUrl: proofUrl,
          verifierName,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Submission failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: 'Non-repo proof recorded',
        description: json.evaluated?.reason,
        variant: 'success',
      });
      setProofTitle('');
      setProofUrl('');
      setVerifierName('');
    } finally {
      setSavingProof(false);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Safe code and non-repo proof import"
        description="Consent-gated read-only ingestion from GitHub and LeetCode, plus equal pathways for college labs, certificates, hackathons, and mentor sign-offs."
        guideSummary="Demonstrates DPDP consent-gated ingestion and authenticity checking without unreliable AI-code detectors."
        guidePoints={[
          'GitHub and LeetCode syncs check active DPDP consent first; revoking consent in Privacy & DPDP immediately blocks ingestion.',
          'GitHub analysis inspects commit-history coherence and repository recency rather than displaying unreliable AI-code detection scores.',
          'Students without heavy GitHub activity can submit departmental labs, certificates, or faculty sign-offs below with equal verification status.',
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GitHub Ingestor */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-primary" />
                GitHub REST Ingestor
              </CardTitle>
              <CardDescription>
                Evaluates commit-history coherence &amp; repository push recency (never AI-code detectors).
              </CardDescription>
            </div>
            <Badge status={ghGranted ? 'verified' : 'destructive'}>
              {ghGranted ? 'Consent granted' : 'Consent revoked'}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            {!ghGranted ? (
              <div className="rounded-[var(--radius-md)] border border-destructive/30 bg-destructive-bg p-3 text-xs text-destructive space-y-2">
                <div className="flex items-center gap-1.5 font-semibold">
                  <ShieldAlert className="h-4 w-4" />
                  DPDP Consent Revoked
                </div>
                <p>
                  GitHub ingestion is blocked immediately because your consent toggle is revoked.
                </p>
                <Link href="/student/privacy" className="underline font-medium inline-block">
                  Manage consent in Privacy Center
                </Link>
              </div>
            ) : null}

            <form onSubmit={handleGitHubSync} className="flex gap-2">
              <Input
                value={githubUser}
                onChange={(e) => setGithubUser(e.target.value)}
                placeholder="GitHub username"
                required
              />
              <Button type="submit" loading={syncingGh}>
                Sync GitHub
              </Button>
            </form>

            {ghResult ? (
              <div className="space-y-3 border-t border-border pt-3">
                <p className="text-xs text-muted">
                  Mode: <strong>{ghResult.sourceMode}</strong> · {ghResult.agentProfile?.explanation}
                </p>
                <div className="divide-y divide-border border border-border rounded-[var(--radius-md)]">
                  {ghResult.repos.slice(0, 5).map((r) => (
                    <div key={r.name} className="p-2.5 text-xs flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground">{r.name}</p>
                        <p className="text-muted">
                          {r.language || 'Multi'} · {r.mapped_skill_slugs.join(', ')}
                        </p>
                      </div>
                      <Badge status="neutral">{r.commit_coherence.replace(/_/g, ' ')}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* LeetCode Ingestor */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-primary" />
                LeetCode GraphQL Sync
              </CardTitle>
              <CardDescription>
                Imports verified algorithmic problem volume and topic coverage into DSA skills.
              </CardDescription>
            </div>
            <Badge status={lcGranted ? 'verified' : 'destructive'}>
              {lcGranted ? 'Consent granted' : 'Consent revoked'}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            {!lcGranted ? (
              <div className="rounded-[var(--radius-md)] border border-destructive/30 bg-destructive-bg p-3 text-xs text-destructive space-y-2">
                <div className="flex items-center gap-1.5 font-semibold">
                  <ShieldAlert className="h-4 w-4" />
                  DPDP Consent Revoked
                </div>
                <p>LeetCode ingestion is disabled until consent is granted.</p>
                <Link href="/student/privacy" className="underline font-medium inline-block">
                  Open Privacy Center
                </Link>
              </div>
            ) : null}

            <form onSubmit={handleLeetCodeSync} className="flex gap-2">
              <Input
                value={leetcodeUser}
                onChange={(e) => setLeetcodeUser(e.target.value)}
                placeholder="LeetCode handle"
                required
              />
              <Button type="submit" loading={syncingLc}>
                Sync LeetCode
              </Button>
            </form>

            {lcResult?.stats ? (
              <div className="space-y-2 border-t border-border pt-3 text-xs">
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-[var(--radius-sm)] bg-surface-subtle p-2">
                    <div className="font-bold text-base tabular-nums">{lcResult.stats.totalSolved}</div>
                    <div className="text-muted">Total</div>
                  </div>
                  <div className="rounded-[var(--radius-sm)] bg-verified-bg p-2">
                    <div className="font-bold text-base text-verified tabular-nums">{lcResult.stats.easy}</div>
                    <div className="text-muted">Easy</div>
                  </div>
                  <div className="rounded-[var(--radius-sm)] bg-expired-bg p-2">
                    <div className="font-bold text-base text-expired tabular-nums">{lcResult.stats.medium}</div>
                    <div className="text-muted">Medium</div>
                  </div>
                  <div className="rounded-[var(--radius-sm)] bg-destructive-bg p-2">
                    <div className="font-bold text-base text-destructive tabular-nums">{lcResult.stats.hard}</div>
                    <div className="text-muted">Hard</div>
                  </div>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Non-Repo Evidence Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileUp className="h-4 w-4 text-primary" />
            Non-Repository Skill Evidence (Labs, Certificates, Contests, Mentor Sign-off)
          </CardTitle>
          <CardDescription>
            Students without heavy public GitHub activity can verify competencies equally via
            coursework labs, proctored certifications, and faculty attestations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleNonRepoSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground block">Skill</label>
              <Select value={selectedTax} onChange={(e) => setSelectedTax(e.target.value)} required>
                {taxonomy.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground block">Evidence source</label>
              <Select
                value={sourceType}
                onChange={(e) =>
                  setSourceType(
                    e.target.value as
                      | 'lab_submission'
                      | 'certificate'
                      | 'hackathon'
                      | 'mentor_attestation'
                  )
                }
              >
                <option value="lab_submission">Departmental Lab Submission</option>
                <option value="certificate">Verified Course Certificate</option>
                <option value="mentor_attestation">Faculty / Mentor Attestation</option>
                <option value="hackathon">Hackathon Prototype</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground block">Evidence title</label>
              <Input
                value={proofTitle}
                onChange={(e) => setProofTitle(e.target.value)}
                placeholder="e.g. Docker Compose Multi-Container Lab Evaluation"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground block">
                Artifact URL (Lab portal / certificate link)
              </label>
              <Input
                type="url"
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                placeholder="https://vppcoe.edu.in/labs/docker-01"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground block">
                Verifier / Faculty Name
              </label>
              <Input
                value={verifierName}
                onChange={(e) => setVerifierName(e.target.value)}
                placeholder="Prof. Vivek Sawant"
              />
            </div>

            <div className="flex items-end">
              <Button type="submit" loading={savingProof}>
                <CheckCircle2 className="h-4 w-4" />
                Attach &amp; evaluate evidence
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
