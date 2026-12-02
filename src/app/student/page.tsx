'use client';

import * as React from 'react';
import {
  Award,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, type BadgeStatus } from '@/components/ui/badge';
import { Drawer } from '@/components/ui/drawer';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shell/page-header';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/components/ui/toast';
import { formatDate } from '@/lib/utils';

interface EvidenceItem {
  id: string;
  source_type: string;
  title: string;
  source_url: string | null;
  evidence_date: string;
  verifier_name: string | null;
}

interface StudentSkillRow {
  id: string;
  status: string;
  effective_status: BadgeStatus;
  proficiency_score: number;
  confidence_rationale: string | null;
  status_reason: string;
  last_verified_at: string | null;
  expires_at: string | null;
  fresh_evidence_count: number;
  taxonomy: {
    id: string;
    slug: string;
    name: string;
    category: string;
    esco_uri: string;
    esco_code: string;
    onet_code: string;
    nsqf_level: number;
  };
  evidence: EvidenceItem[];
}

interface TaxonomyItem {
  id: string;
  slug: string;
  name: string;
  category: string;
}

interface ProfileResponse {
  profile: {
    id: string;
    full_name: string;
    email: string;
    branch: string;
    batch_year: number;
    cgpa: number;
    active_backlogs: number;
    existing_offers: number;
    placement_status: string;
    is_minor: boolean;
    parental_consent_verified: boolean;
    tenant?: { name: string } | null;
  };
  skills: StudentSkillRow[];
  taxonomy: TaxonomyItem[];
}

const STATUS_LABEL: Record<string, string> = {
  verified: 'Verified',
  evidence_linked: 'Evidence linked',
  observed: 'Observed',
  claimed: 'Claimed only',
  expired: 'Expired (>365d)',
};

export default function StudentProfilePage() {
  const [data, setData] = React.useState<ProfileResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [filterTab, setFilterTab] = React.useState('all');
  const [selectedSkill, setSelectedSkill] = React.useState<StudentSkillRow | null>(null);
  const [addModalOpen, setAddModalOpen] = React.useState(false);

  const [taxonomyId, setTaxonomyId] = React.useState('');
  const [sourceType, setSourceType] = React.useState<
    '' | 'lab_submission' | 'certificate' | 'hackathon' | 'mentor_attestation' | 'learning_project'
  >('lab_submission');
  const [proofTitle, setProofTitle] = React.useState('');
  const [proofUrl, setProofUrl] = React.useState('');
  const [verifierName, setVerifierName] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const { pushToast } = useToast();

  const fetchProfile = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/student/profile');
      if (res.ok) {
        const json = (await res.json()) as ProfileResponse;
        setData(json);
        if (json.taxonomy.length > 0 && !taxonomyId) {
          setTaxonomyId(json.taxonomy[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [taxonomyId]);

  React.useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  async function handleAddSkillOrProof(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload =
        sourceType && proofTitle.trim()
          ? {
              taxonomyId,
              sourceType,
              title: proofTitle.trim(),
              sourceUrl: proofUrl.trim() || undefined,
              verifierName: verifierName.trim() || undefined,
            }
          : { taxonomyId };

      const res = await fetch('/api/student/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        error?: string;
        evaluated?: { status: string; reason: string };
      };
      if (!res.ok) {
        pushToast({ title: 'Update failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: `Skill status: ${STATUS_LABEL[json.evaluated?.status ?? 'claimed'] ?? json.evaluated?.status}`,
        description: json.evaluated?.reason,
        variant: json.evaluated?.status === 'verified' ? 'success' : 'default',
      });
      setAddModalOpen(false);
      setProofTitle('');
      setProofUrl('');
      setVerifierName('');
      await fetchProfile();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-[var(--radius-lg)] bg-surface border border-border animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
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

  const profile = data?.profile;
  const skills = data?.skills ?? [];
  const verifiedCount = skills.filter((s) => s.effective_status === 'verified').length;
  const expiredCount = skills.filter((s) => s.effective_status === 'expired').length;
  const claimedCount = skills.filter(
    (s) => s.effective_status === 'claimed' || s.effective_status === 'evidence_linked'
  ).length;

  const filteredSkills =
    filterTab === 'all' ? skills : skills.filter((s) => s.effective_status === filterTab);

  return (
    <div className="space-y-7">
      <PageHeader
        title={`${profile?.full_name ?? 'Student'} verified skill profile`}
        description={`${profile?.tenant?.name ?? ''} · B.E. ${profile?.branch ?? ''} (Batch ${profile?.batch_year ?? ''}) · CGPA ${Number(profile?.cgpa ?? 0).toFixed(2)} · Active backlogs: ${profile?.active_backlogs ?? 0}`}
        guideSummary="Demonstrates evidence-gated verification (no proof = never verified), 365-day auto-expiry, W3C VC export, and dynamic ATS resumes."
        guidePoints={[
          'Try adding a skill with "None (Claimed only)" in Claim / attach proof to verify that SkillLedger refuses to grant Verified status without linked evidence.',
          'Click Evidence on any row to inspect ESCO, O*NET, and NSQF taxonomy mappings alongside clickable proof links.',
          'Click 1-Click PDF Resume to generate a live ATS resume straight from verified credentials (no static PDF uploads).',
        ]}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setAddModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Claim / attach proof
            </Button>
            <a href="/api/student/resume" target="_blank" rel="noopener noreferrer">
              <Button variant="primary" size="sm">
                <Download className="h-4 w-4" />
                1-Click PDF Resume
              </Button>
            </a>
          </>
        }
      />

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted">Verified skills</p>
              <p className="mt-2 text-2xl font-bold text-verified tabular-nums">{verifiedCount}</p>
              <p className="mt-1 text-xs text-muted">Backed by &lt;=365d proof</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-verified-bg text-verified">
              <Award className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted">Claimed / pending</p>
              <p className="mt-2 text-2xl font-bold text-foreground tabular-nums">{claimedCount}</p>
              <p className="mt-1 text-xs text-muted">Need proof or attestation</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-surface-subtle text-foreground">
              <Sparkles className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted">Expired (&gt;365d)</p>
              <p className="mt-2 text-2xl font-bold text-expired tabular-nums">{expiredCount}</p>
              <p className="mt-1 text-xs text-muted">Refresh proof to re-verify</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-expired-bg text-expired">
              <Clock className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted">Academic standing</p>
              <p className="mt-2 text-2xl font-bold text-foreground tabular-nums">
                {Number(profile?.cgpa ?? 0).toFixed(2)} CGPA
              </p>
              <p className="mt-1 text-xs text-muted">
                Offers: {profile?.existing_offers ?? 0} · {profile?.placement_status}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
              <GraduationCap className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>
      </div>

      {expiredCount > 0 ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-expired/35 bg-expired-bg/70 px-5 py-4 text-sm text-foreground">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-4.5 w-4.5 text-expired shrink-0 mt-0.5" />
            <span>
              <strong>{expiredCount} skill(s)</strong> transitioned automatically to{' '}
              <strong>Expired</strong> because linked evidence is over 365 days old. Attach a fresh
              lab, GitHub repo, or mentor sign-off to restore verification.
            </span>
          </div>
          <Button size="sm" variant="outline" onClick={() => setAddModalOpen(true)} className="shrink-0">
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh proof
          </Button>
        </div>
      ) : null}

      {/* Skill Ledger Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle>Evidence-gated skill ledger</CardTitle>
            <p className="text-sm text-muted mt-1">
              Every skill maps to ESCO, O*NET, and NSQF standards. Skills without valid proof remain
              unverified.
            </p>
          </div>
          <Tabs value={filterTab} onValueChange={setFilterTab} className="w-auto">
            <TabsList>
              <TabsTrigger value="all">All ({skills.length})</TabsTrigger>
              <TabsTrigger value="verified">Verified ({verifiedCount})</TabsTrigger>
              <TabsTrigger value="expired">Expired ({expiredCount})</TabsTrigger>
              <TabsTrigger value="claimed">Claimed</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Skill &amp; category</TableHead>
              <TableHead>Taxonomy (ESCO · O*NET · NSQF)</TableHead>
              <TableHead>State</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Proofs &amp; validity</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredSkills.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <div className="font-semibold text-foreground">{row.taxonomy?.name}</div>
                  <div className="text-xs text-muted mt-0.5">{row.taxonomy?.category}</div>
                </TableCell>
                <TableCell>
                  <div className="font-mono text-xs text-foreground">{row.taxonomy?.esco_code}</div>
                  <div className="text-xs text-muted tabular-nums mt-0.5">
                    O*NET {row.taxonomy?.onet_code} · NSQF L{row.taxonomy?.nsqf_level}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge status={row.effective_status}>
                    {STATUS_LABEL[row.effective_status] ?? row.effective_status}
                  </Badge>
                </TableCell>
                <TableCell className="tabular-nums font-semibold">
                  {row.proficiency_score}/100
                </TableCell>
                <TableCell>
                  <div className="text-xs text-foreground tabular-nums">
                    {row.evidence?.length ?? 0} proof artifact(s)
                  </div>
                  <div className="text-xs text-muted tabular-nums mt-0.5">
                    {row.effective_status === 'verified' && row.expires_at
                      ? `Valid until ${formatDate(row.expires_at)}`
                      : row.effective_status === 'expired'
                        ? 'Expired (>365 days)'
                        : 'Attach proof to verify'}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedSkill(row)}
                    >
                      Evidence
                    </Button>
                    {row.effective_status === 'verified' ? (
                      <a href={`/api/student/skills/${row.id}/vc`}>
                        <Button size="sm" variant="ghost" title="Download W3C Verifiable Credential">
                          <Award className="h-3.5 w-3.5 text-verified" />
                          W3C VC
                        </Button>
                      </a>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Evidence Drawer */}
      <Drawer
        open={Boolean(selectedSkill)}
        onOpenChange={(open) => {
          if (!open) setSelectedSkill(null);
        }}
        title={selectedSkill ? `${selectedSkill.taxonomy?.name} evidence ledger` : 'Evidence'}
        description={selectedSkill?.status_reason}
      >
        {selectedSkill ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <Badge status={selectedSkill.effective_status}>
                {STATUS_LABEL[selectedSkill.effective_status]}
              </Badge>
              {selectedSkill.effective_status === 'verified' ? (
                <a href={`/api/student/skills/${selectedSkill.id}/vc`}>
                  <Button size="sm" variant="verified">
                    <Download className="h-3.5 w-3.5" />
                    Export W3C VC JSON-LD
                  </Button>
                </a>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-muted">Taxonomy alignment</p>
              <div className="rounded-[var(--radius-md)] bg-surface-subtle p-3.5 font-mono text-xs space-y-1">
                <div>ESCO URI: {selectedSkill.taxonomy?.esco_uri}</div>
                <div>ESCO Code: {selectedSkill.taxonomy?.esco_code}</div>
                <div>O*NET Code: {selectedSkill.taxonomy?.onet_code}</div>
                <div>NSQF Level: {selectedSkill.taxonomy?.nsqf_level}</div>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-muted">
                Linked proof artifacts ({selectedSkill.evidence.length})
              </p>
              {selectedSkill.evidence.length === 0 ? (
                <p className="text-sm text-muted rounded-[var(--radius-md)] border border-dashed border-border p-4">
                  No proof attached yet. Claims alone never unlock Verified status.
                </p>
              ) : (
                <div className="divide-y divide-border border border-border rounded-[var(--radius-md)]">
                  {selectedSkill.evidence.map((ev) => (
                    <div key={ev.id} className="p-3.5 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium text-foreground">{ev.title}</span>
                        <span className="text-xs font-mono text-muted">{ev.source_type}</span>
                      </div>
                      <p className="text-xs text-muted tabular-nums">
                        Date: {formatDate(ev.evidence_date)} · Verifier:{' '}
                        {ev.verifier_name || 'Pending mentor sign-off'}
                      </p>
                      {ev.source_url ? (
                        <a
                          href={ev.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline mt-1"
                        >
                          Inspect artifact <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Drawer>

      {/* Add Claim / Proof Dialog */}
      <Dialog
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        title="Claim skill or attach verifiable proof"
        description="Adding a skill without proof marks it Claimed only. Attaching attested proof verifies it under the 365-day rule."
      >
        <form onSubmit={handleAddSkillOrProof} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground block">
              ESCO / O*NET skill
            </label>
            <Select value={taxonomyId} onChange={(e) => setTaxonomyId(e.target.value)} required>
              {(data?.taxonomy ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.category})
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground block">
              Proof type (leave blank to add as Claimed only)
            </label>
            <Select
              value={sourceType}
              onChange={(e) =>
                setSourceType(
                  e.target.value as
                    | ''
                    | 'lab_submission'
                    | 'certificate'
                    | 'hackathon'
                    | 'mentor_attestation'
                    | 'learning_project'
                )
              }
            >
              <option value="">None (Claimed only, not verified)</option>
              <option value="lab_submission">College Lab Submission</option>
              <option value="certificate">Verified Course Certificate</option>
              <option value="mentor_attestation">Faculty / Mentor Attestation</option>
              <option value="learning_project">Mini-Project Proof</option>
              <option value="hackathon">Hackathon Prototype (Evidence-Linked)</option>
            </Select>
          </div>

          {sourceType ? (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground block">
                  Artifact title
                </label>
                <Input
                  placeholder="e.g. Multi-stage Dockerfile & Postgres Compose Lab"
                  value={proofTitle}
                  onChange={(e) => setProofTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground block">
                  Evidence URL (Repo, Certificate, or Lab link)
                </label>
                <Input
                  type="url"
                  placeholder="https://github.com/..."
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground block">
                  Verifier / Faculty name
                </label>
                <Input
                  placeholder="e.g. Prof. Vivek Sawant"
                  value={verifierName}
                  onChange={(e) => setVerifierName(e.target.value)}
                />
              </div>
            </>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              <FileCheck2 className="h-4 w-4" />
              Save to skill ledger
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
