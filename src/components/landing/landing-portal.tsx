'use client';

import * as React from 'react';
import {
  ArrowRight,
  Award,
  Bot,
  Building2,
  CheckSquare,
  FileCheck2,
  GitBranch,
  KeyRound,
  Lock,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  TerminalSquare,
} from 'lucide-react';
import { DEMO_PERSONAS, TENANT_A_ID, TENANT_B_ID, type PersonaKey } from '@/lib/demo-personas';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';

type WorkspaceTab = 'student' | 'admin' | 'recruiter';
type LauncherTab = 'tenant_a' | 'tenant_b' | 'credentials';

interface WorkspaceShowcase {
  id: WorkspaceTab;
  label: string;
  headline: string;
  summary: string;
  personaKey: PersonaKey;
  personaCta: string;
  highlights: Array<{ title: string; detail: string }>;
  previewTitle: string;
  previewSubtitle: string;
  previewItems: Array<{
    title: string;
    meta: string;
    status: 'verified' | 'expired' | 'pending' | 'evidence_linked';
    statusText: string;
  }>;
}

const WORKSPACE_SHOWCASES: WorkspaceShowcase[] = [
  {
    id: 'student',
    label: 'Student workspace',
    headline: 'Turn real engineering work into verifiable placement credentials',
    summary:
      'Students never upload static PDFs. They link GitHub repositories, LeetCode stats, college labs, and mentor attestations, take a 3-round mock drive, close skill gaps through proof-producing tasks, and control every DPDP consent toggle.',
    personaKey: 'rahul_student',
    personaCta: 'Launch as Rahul Sharma (Student)',
    highlights: [
      {
        title: 'Evidence-gated skill ledger',
        detail:
          'Every skill maps to ESCO, O*NET, and NSQF standards, exports as W3C Verifiable Credential JSON-LD, and expires automatically after 365 days.',
      },
      {
        title: '3-round interactive mock drive',
        detail:
          'Unique 30-question aptitude set, live multi-language coding runner, and repo walkthrough interview that checks ownership without AI-code detectors.',
      },
      {
        title: 'Proof-producing learning path',
        detail:
          'Mock drive gaps automatically generate actionable projects whose submitted proof unlocks Verified status and improves company fit.',
      },
      {
        title: 'DPDP Act 2023 privacy center',
        detail:
          'Granular consent switches, instant revocation, data export, right to erasure, and automatic under-18 minor profiling locks.',
      },
    ],
    previewTitle: 'Rahul Sharma, B.E. COMPS (CGPA 8.45)',
    previewSubtitle: '6 workspace modules backed by live proof records',
    previewItems: [
      {
        title: 'TypeScript & Next.js',
        meta: 'ESCO S1.14.2 · GitHub repo + Prof. Sawant sign-off',
        status: 'verified',
        statusText: 'Verified',
      },
      {
        title: 'Java Enterprise Development',
        meta: 'Last proof dated 410 days ago · Auto-downgraded (>365d)',
        status: 'expired',
        statusText: 'Expired',
      },
      {
        title: 'Docker & Containerization',
        meta: 'Required by Razorpay JD · Active milestone in Learning Path',
        status: 'evidence_linked',
        statusText: 'Gap task open',
      },
      {
        title: 'Dynamic 1-Click ATS Resume PDF',
        meta: 'Generated live from non-expired verified ledger entries',
        status: 'verified',
        statusText: 'Ready to export',
      },
    ],
  },
  {
    id: 'admin',
    label: 'T&P admin and university',
    headline: 'Command cohort readiness with human-approved AI and fairness audits',
    summary:
      'Training and Placement officers monitor branch-level verified skill heatmaps, approve or override every AI proposal in the HITL inbox, publish versioned eligibility rules, run Four-Fifths bias checks, and export NAAC/NIRF reports in one click.',
    personaKey: 'deshmukh_officer',
    personaCta: 'Launch as Prof. Deshmukh (T&P Officer)',
    highlights: [
      {
        title: 'Human-in-the-loop approval inbox',
        detail:
          'AI agents never alter shortlists, drive dates, or student status directly. Every proposal and student appeal requires explicit officer approval or override.',
      },
      {
        title: 'Industry gap and predictive agents',
        detail:
          'Google Gemini agents compare live JDs against cohort evidence and forecast 6-month placement readiness while excluding under-18 minors.',
      },
      {
        title: 'Clash-free drive auto-allocator',
        detail:
          'Parses incoming recruiter emails, detects campus calendar clashes, drafts eligibility rules, and stages clash-free slot proposals.',
      },
      {
        title: 'Fairness, RLS, and NAAC/NIRF suite',
        detail:
          'Four-Fifths (0.80) adverse impact simulator, live cross-tenant PostgreSQL RLS leak tester, SHA-256 chain verifier, and PDF/Excel accreditation exports.',
      },
    ],
    previewTitle: 'VPPCOE&VA T&P Command Center',
    previewSubtitle: '7 operational and governance modules with university rollup',
    previewItems: [
      {
        title: 'Industry Gap Profiler proposal',
        meta: 'Docker demand 72% vs cohort verified 18% · Stages 2-day workshop',
        status: 'pending',
        statusText: 'Awaiting HITL',
      },
      {
        title: 'BrowserStack reply slot parser',
        meta: 'Detected date clash · Proposed clash-free campus slot',
        status: 'pending',
        statusText: 'Awaiting HITL',
      },
      {
        title: 'Four-Fifths adverse impact check',
        meta: 'Monitors Gender, Category, Branch, and College Tier (>= 0.80)',
        status: 'verified',
        statusText: 'Audited live',
      },
      {
        title: 'Live cross-tenant RLS leak runner',
        meta: 'Probes 6 tables + RPC + audit immutability with session JWT',
        status: 'verified',
        statusText: '0 rows leaked',
      },
    ],
  },
  {
    id: 'recruiter',
    label: 'Campus recruiter',
    headline: 'Discover consenting talent filtered by proof, never black-box scores',
    summary:
      'Officer-approved recruiters ingest job descriptions mapped automatically to ESCO/O*NET skills, search consenting students by fresh verified evidence, inspect clickable proof artifacts, and submit structured interview rubrics.',
    personaKey: 'priya_recruiter',
    personaCta: 'Launch as Priya Nair (Razorpay Recruiter)',
    highlights: [
      {
        title: 'Deterministic verified-skill search',
        detail:
          'Filter candidates strictly by fresh (<=365d) proof-backed skills, CGPA, and branch. Non-consenting students and protected minors are excluded by RLS.',
      },
      {
        title: 'Transparent match reason codes',
        detail:
          'Every matched student displays plain-language reason codes and an Evidence Drawer linking directly to GitHub repos, labs, and faculty attestations.',
      },
      {
        title: 'JD skill demand ingestion',
        detail:
          'Paste a role description to parse ESCO/O*NET skill slugs automatically and feed real-time campus skill-gap analytics.',
      },
      {
        title: 'HITL shortlisting and rubric offers',
        detail:
          'Proposed shortlists route through T&P officer confirmation before moving to structured rubric evaluations and final offers.',
      },
    ],
    previewTitle: 'Razorpay Campus Hiring Portal',
    previewSubtitle: '3 focused hiring screens with DPDP consent enforcement',
    previewItems: [
      {
        title: 'SKILL_VERIFIED: typescript, postgresql',
        meta: 'Fresh proofs linked within 365 days · Clickable artifacts',
        status: 'verified',
        statusText: 'Match passed',
      },
      {
        title: 'DPDP_CONSENT_GATE: recruiter_visibility',
        meta: 'Enforced in PostgreSQL RLS · Under-18 minors hidden automatically',
        status: 'verified',
        statusText: 'RLS active',
      },
      {
        title: 'Shortlist proposal routing',
        meta: 'Enters shortlist_proposed until T&P Officer confirms in HITL inbox',
        status: 'pending',
        statusText: 'Officer review',
      },
      {
        title: 'Structured interview rubric',
        meta: 'Scores Problem Solving, System Design, and Walkthrough Authenticity',
        status: 'evidence_linked',
        statusText: 'Audit logged',
      },
    ],
  },
];

const PLATFORM_STEPS = [
  {
    step: '1',
    title: 'Collect consent-gated proof',
    description:
      'Students grant granular DPDP consent to import GitHub commit history and LeetCode progress, or submit college labs, certificates, and mentor attestations with equal weight.',
    icon: GitBranch,
  },
  {
    step: '2',
    title: 'Assess readiness and close gaps',
    description:
      'A 3-round mock drive combines 30 unique aptitude questions, live sandboxed coding tests, and a repository walkthrough interview that feeds a proof-producing learning path.',
    icon: TerminalSquare,
  },
  {
    step: '3',
    title: 'Stage AI proposals for human review',
    description:
      'Five Google Gemini agents with deterministic fallbacks profile competencies, spot skill gaps, forecast readiness, and resolve drive clashes inside an officer-controlled HITL queue.',
    icon: Bot,
  },
  {
    step: '4',
    title: 'Hire transparently and prove compliance',
    description:
      'Versioned eligibility rules record reproducible reason codes, Four-Fifths monitoring flags bias below 0.80, SHA-256 chains lock every event, and NAAC/NIRF packs export in one click.',
    icon: Scale,
  },
];

const GOVERNANCE_INVARIANTS = [
  {
    title: 'Evidence-gated verification (365-day expiry)',
    description:
      'Skills follow Claimed, Observed, Evidence Linked, Verified, and Expired states. No skill is ever verified without linked proof, and proofs older than 365 days expire automatically.',
    icon: Award,
  },
  {
    title: 'Human-in-the-loop AI staging',
    description:
      'AI agents never autonomously shortlist, reject, label students at-risk, or book campus drives. Every action stages with confidence and plain-language rationale for officer approval.',
    icon: CheckSquare,
  },
  {
    title: 'Authenticity without AI-code detectors',
    description:
      'Zero unreliable AI-code detection scores. Code authenticity is verified through repo-specific walkthrough questions, live modification tasks, commit coherence, and mentor sign-offs.',
    icon: ShieldCheck,
  },
  {
    title: 'Multi-tenant PostgreSQL RLS isolation',
    description:
      'Every tenant table enforces database-level Row-Level Security across university admins, college admins, HODs, T&P officers, students, and recruiters with zero cross-tenant leakage.',
    icon: Building2,
  },
  {
    title: 'Declarative versioned eligibility',
    description:
      'Eligibility rules publish as immutable versions (v1, v2, v3) that persist input snapshots and human-readable reason codes so every placement decision is reproducible and appealable.',
    icon: SlidersHorizontal,
  },
  {
    title: 'India DPDP Act 2023 and minor lock',
    description:
      'Consent toggles govern ingestion, AI profiling, and recruiter visibility with immediate revocation. Under-18 students require parental verification and block behavioural profiling.',
    icon: Lock,
  },
  {
    title: 'Four-Fifths (0.80) fairness auditing',
    description:
      'Selection rates are monitored across Gender, Category, Branch, and College Tier against the reference group, flagging any subgroup below 0.80 for human officer review.',
    icon: Scale,
  },
  {
    title: 'Append-only SHA-256 audit chain',
    description:
      'Every verification change, eligibility check, HITL decision, and data read chains prev_hash into SHA-256 entry_hash inside a PostgreSQL table guarded against UPDATE and DELETE.',
    icon: FileCheck2,
  },
];

const JUDGE_WALKTHROUGH = [
  {
    step: '1',
    personaKey: 'rahul_student' as PersonaKey,
    who: 'Rahul Sharma (Student)',
    what: 'Inspect Verified vs Expired (>365d) skills, export W3C VC & ATS PDF, then try Mock Drive & Learning Path.',
  },
  {
    step: '2',
    personaKey: 'ananya_minor' as PersonaKey,
    who: 'Ananya Desai (Under-18 Minor)',
    what: 'See DPDP Section 9 protection locking AI profiling and recruiter visibility until guardian consent.',
  },
  {
    step: '3',
    personaKey: 'deshmukh_officer' as PersonaKey,
    who: 'Prof. Deshmukh (T&P Officer)',
    what: 'Review Cohort Heatmap, approve HITL proposals, run Gemini Agents, Four-Fifths Fairness, and Live RLS Leak Test.',
  },
  {
    step: '4',
    personaKey: 'priya_recruiter' as PersonaKey,
    who: 'Priya Nair (Razorpay Recruiter)',
    what: 'Filter verified talent with Match Reason Codes, inspect proof links, and propose an HITL shortlist.',
  },
  {
    step: '5',
    personaKey: 'mehta_officer_b' as PersonaKey,
    who: 'Prof. Mehta (Tenant B Officer)',
    what: 'Verify isolated Partner Tech Institute data proving zero visibility into VPPCOE&VA records.',
  },
];

export function LandingPortal({
  activeSession,
}: {
  activeSession: { fullName: string; role: string; tenantName: string; redirectPath: string } | null;
}) {
  const [scrolled, setScrolled] = React.useState(false);
  const [workspaceTab, setWorkspaceTab] = React.useState<WorkspaceTab>('student');
  const [launcherTab, setLauncherTab] = React.useState<LauncherTab>('tenant_a');
  const [loadingPersona, setLoadingPersona] = React.useState<PersonaKey | null>(null);
  const [email, setEmail] = React.useState('rahul.sharma@vppcoe.edu.in');
  const [password, setPassword] = React.useState('SkillLedger@2026!');
  const [loggingIn, setLoggingIn] = React.useState(false);
  const { pushToast } = useToast();

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  async function launchPersona(personaKey: PersonaKey) {
    setLoadingPersona(personaKey);
    try {
      const res = await fetch('/api/auth/persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personaKey }),
      });
      const json = (await res.json()) as { error?: string; redirectPath?: string };
      if (!res.ok) {
        pushToast({
          title: 'Sign in failed',
          description: json.error || 'Could not sign in as selected persona.',
          variant: 'error',
        });
        return;
      }
      window.location.assign(json.redirectPath || '/');
    } catch {
      pushToast({
        title: 'Connection error',
        description: 'Unable to reach authentication endpoint.',
        variant: 'error',
      });
    } finally {
      setLoadingPersona(null);
    }
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { error?: string; redirectPath?: string };
      if (!res.ok) {
        pushToast({
          title: 'Invalid credentials',
          description: json.error || 'Check email and password.',
          variant: 'error',
        });
        return;
      }
      window.location.assign(json.redirectPath || '/student');
    } finally {
      setLoggingIn(false);
    }
  }

  const activeShowcase =
    WORKSPACE_SHOWCASES.find((w) => w.id === workspaceTab) ?? WORKSPACE_SHOWCASES[0];
  const tenantA = DEMO_PERSONAS.filter((p) => p.tenantId === TENANT_A_ID);
  const tenantB = DEMO_PERSONAS.filter((p) => p.tenantId === TENANT_B_ID);

  return (
    <div className="min-h-screen bg-surface text-foreground">
      {/* Borderless-at-top Header that separates cleanly on scroll */}
      <header
        className={cn(
          'fixed top-0 inset-x-0 z-40 transition-[background-color,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
          scrolled
            ? 'bg-surface/92 backdrop-blur-md border-b border-border shadow-[0_1px_8px_rgba(11,19,36,0.04)]'
            : 'bg-transparent border-b border-transparent'
        )}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-xl font-bold tracking-[-0.03em] text-foreground whitespace-nowrap"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-primary text-primary-foreground shadow-[0_2px_8px_rgba(37,99,235,0.28)]">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <span>SkillLedger</span>
          </a>

          <nav
            aria-label="Primary landing navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-muted"
          >
            <a href="#workspaces" className="hover:text-foreground transition-colors duration-150">
              Workspaces
            </a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors duration-150">
              How it works
            </a>
            <a href="#governance" className="hover:text-foreground transition-colors duration-150">
              Governance
            </a>
            <a href="#demo-launcher" className="hover:text-foreground transition-colors duration-150">
              Demo accounts
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {activeSession ? (
              <Button
                size="sm"
                onClick={() => window.location.assign(activeSession.redirectPath)}
              >
                Resume as {activeSession.fullName.split(' ')[0]}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <a href="#demo-launcher">
                <Button size="sm">
                  Launch live demo
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Hero Stage bleeding to y=0 with ChronoTask-inspired dot grid & floating product canvas */}
      <section
        id="top"
        className="relative overflow-hidden bg-background bg-dot-grid pt-24 pb-16 sm:pt-28 sm:pb-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-surface via-surface/65 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-surface to-transparent"
        />

        <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
          {/* Monumental Centered Headline */}
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="text-[clamp(2.35rem,5.2vw,4.35rem)] font-bold leading-[1.04] tracking-[-0.035em] text-foreground">
              Proof-verified campus placements, controlled by humans
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-muted">
              Replace static resumes with evidence-backed skill ledgers, versioned eligibility rules,
              and human-approved AI across isolated college campuses.
            </p>
            <div className="mt-7 flex justify-center">
              <a href="#demo-launcher">
                <Button size="lg" className="h-12 px-7 text-base rounded-[var(--radius-md)]">
                  Explore live demo workspaces
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </a>
            </div>
          </div>

          {/* ChronoTask-Inspired Wide Floating Product Canvas */}
          <div className="relative mt-10 sm:mt-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Left Floating Card: Human-in-the-Loop AI Staging */}
              <div className="lg:col-span-3 flex flex-col justify-between rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-float lg:translate-y-4">
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
                      <CheckSquare className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">HITL Approval Inbox</p>
                      <p className="text-xs text-muted">AI helps, officer decides</p>
                    </div>
                  </div>

                  <div className="rounded-[var(--radius-md)] bg-surface-hover p-3.5 space-y-2 border border-border/70">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        Docker Lab Proposal
                      </span>
                      <Badge status="pending">Pending</Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-muted">
                      Industry Gap Agent detected 72% JD demand vs 18% verified students. Staged for
                      officer sign-off.
                    </p>
                    <div className="flex items-center gap-2 pt-1 text-xs font-medium text-primary">
                      <span>Approve</span>
                      <span className="text-border-strong">/</span>
                      <span className="text-muted">Override</span>
                      <span className="text-border-strong">/</span>
                      <span className="text-destructive">Reject</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-border/80 flex items-center justify-between text-xs text-muted">
                  <span>5 Gemini AI agents</span>
                  <span className="font-medium text-foreground tabular-nums">100% staged</span>
                </div>
              </div>

              {/* Center Focal Preview: Evidence-Gated Student Skill Ledger */}
              <div className="lg:col-span-6 rounded-[var(--radius-xl)] border border-border bg-surface shadow-elevated overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-border/80 bg-surface-hover px-6 py-4">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Evidence-Gated Skill Ledger
                    </p>
                    <p className="text-xs text-muted">
                      Rahul Sharma · VPPCOE&amp;VA · ESCO / O*NET / NSQF aligned
                    </p>
                  </div>
                  <span className="text-xs font-medium text-verified tabular-nums">
                    365-day proof rule active
                  </span>
                </div>

                <div className="divide-y divide-border/80">
                  <div className="flex items-center justify-between gap-4 px-6 py-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">
                        TypeScript &amp; React Architecture
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        GitHub commit coherence + Prof. Sawant lab sign-off
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-semibold tabular-nums text-foreground">
                        92/100
                      </span>
                      <Badge status="verified">Verified</Badge>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 px-6 py-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">
                        PostgreSQL &amp; Query Indexing
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        Departmental DBMS lab + W3C Verifiable Credential JSON-LD
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-semibold tabular-nums text-foreground">
                        88/100
                      </span>
                      <Badge status="verified">Verified</Badge>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 px-6 py-4 bg-expired-bg/35">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">
                        Java Backend Systems
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        Proof older than 365 days · Automatically transitioned to Expired
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-semibold tabular-nums text-muted">76/100</span>
                      <Badge status="expired">Expired</Badge>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 bg-surface-hover px-6 py-3.5 text-xs text-muted">
                  <span className="flex items-center gap-1.5">
                    <FileCheck2 className="h-3.5 w-3.5 text-primary" />
                    No proof attached equals never verified
                  </span>
                  <span className="font-medium text-foreground">
                    1-Click Dynamic ATS Resume + W3C VC
                  </span>
                </div>
              </div>

              {/* Right Floating Card: Compliance, Fairness & Multi-Tenant Guard */}
              <div className="lg:col-span-3 flex flex-col justify-between rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-float lg:translate-y-4">
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-verified-bg text-verified">
                      <Scale className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">Governance Guard</p>
                      <p className="text-xs text-muted">Enforced at DB layer</p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-border/70">
                      <span className="text-muted">PostgreSQL RLS leaks</span>
                      <span className="font-semibold text-verified tabular-nums">0 rows</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-border/70">
                      <span className="text-muted">Four-Fifths rule floor</span>
                      <span className="font-semibold text-foreground tabular-nums">&gt;= 0.80</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-border/70">
                      <span className="text-muted">DPDP under-18 lock</span>
                      <span className="font-semibold text-primary">Active</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-muted">Audit log integrity</span>
                      <span className="font-semibold text-verified">SHA-256</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-border/80 flex items-center justify-between text-xs text-muted">
                  <span>Accreditation export</span>
                  <span className="font-medium text-foreground">NAAC / NIRF</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive 3-Workspace Explorer */}
      <section id="workspaces" className="py-20 sm:py-24 bg-surface border-t border-border/80">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-foreground">
                Three connected workspaces, one verified ledger
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-muted leading-relaxed">
                Switch between perspectives to see how students, T&amp;P officers, and recruiters
                interact with the same auditable data.
              </p>
            </div>

            {/* Connected Segmented Control (non-button cluster) */}
            <div
              role="tablist"
              aria-label="Platform workspaces"
              className="flex flex-wrap max-w-full rounded-[var(--radius-md)] border border-border bg-background p-1 self-start md:self-auto"
            >
              {WORKSPACE_SHOWCASES.map((ws) => {
                const active = ws.id === workspaceTab;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setWorkspaceTab(ws.id)}
                    className={cn(
                      'rounded-[var(--radius-sm)] px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-medium cursor-pointer transition-[background-color,color,box-shadow] duration-180 ease-[cubic-bezier(0.22,1,0.36,1)]',
                      active
                        ? 'bg-surface text-foreground shadow-[0_1px_3px_rgba(11,19,36,0.08)]'
                        : 'text-muted hover:text-foreground'
                    )}
                  >
                    {ws.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 space-y-6">
              <div>
                <h3 className="text-xl font-bold tracking-[-0.02em] text-foreground">
                  {activeShowcase.headline}
                </h3>
                <p className="mt-2.5 text-sm text-muted leading-relaxed max-w-[62ch]">
                  {activeShowcase.summary}
                </p>
              </div>

              <div className="divide-y divide-border/80 border-t border-b border-border/80">
                {activeShowcase.highlights.map((item) => (
                  <div key={item.title} className="py-4">
                    <p className="text-sm font-semibold text-foreground">{item.title}</p>
                    <p className="mt-1 text-sm text-muted leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </div>

              <Button
                size="lg"
                loading={loadingPersona === activeShowcase.personaKey}
                disabled={loadingPersona !== null}
                onClick={() => launchPersona(activeShowcase.personaKey)}
              >
                {activeShowcase.personaCta}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="lg:col-span-6 rounded-[var(--radius-xl)] border border-border bg-background p-6">
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface shadow-card overflow-hidden">
                <div className="border-b border-border/80 px-5 py-4 bg-surface-hover">
                  <p className="text-sm font-semibold text-foreground">
                    {activeShowcase.previewTitle}
                  </p>
                  <p className="text-xs text-muted mt-0.5">{activeShowcase.previewSubtitle}</p>
                </div>
                <div className="divide-y divide-border/80">
                  {activeShowcase.previewItems.map((row) => (
                    <div
                      key={row.title}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{row.title}</p>
                        <p className="text-xs text-muted mt-0.5">{row.meta}</p>
                      </div>
                      <Badge status={row.status} className="self-start sm:self-center shrink-0">
                        {row.statusText}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: End-to-End Platform Workflow */}
      <section id="how-it-works" className="py-20 sm:py-24 bg-background border-t border-border/80">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-foreground">
              How SkillLedger turns student proof into auditable offers
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-muted leading-relaxed">
              Every stage connects deterministic verification engines with explainable Google Gemini
              agents, keeping human officers firmly in command.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border rounded-[var(--radius-xl)] overflow-hidden shadow-card">
            {PLATFORM_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="bg-surface p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-xs font-semibold text-muted tabular-nums">
                        Step {item.step} of 4
                      </span>
                    </div>
                    <h3 className="mt-5 text-base font-semibold text-foreground">{item.title}</h3>
                    <p className="mt-2 text-sm text-muted leading-relaxed">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4: Eight Governance Invariants */}
      <section id="governance" className="py-20 sm:py-24 bg-surface border-t border-border/80">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-foreground">
              Eight non-negotiable governance invariants
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-muted leading-relaxed">
              Designed for Quasar 5.0 campus placement integrity. Each invariant is actively enforced
              in PostgreSQL, deterministic engines, and live API routes.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-x-10 divide-y divide-border/80 border-t border-b border-border/80">
            {GOVERNANCE_INVARIANTS.map((inv) => {
              const Icon = inv.icon;
              return (
                <div key={inv.title} className="py-6 flex items-start gap-4">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-background text-primary border border-border/80">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-foreground">{inv.title}</h3>
                    <p className="mt-1.5 text-sm text-muted leading-relaxed">{inv.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 5: Interactive Judge Demo Launcher & Credentials */}
      <section id="demo-launcher" className="py-20 sm:py-24 bg-background border-t border-border/80">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-foreground">
                Launch any live workspace with one click
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-muted leading-relaxed">
                Every persona signs into a real Supabase Auth account so PostgreSQL Row-Level
                Security enforces true multi-tenant isolation across two colleges.
              </p>
            </div>

            {/* Segmented Switcher for Tenant A / Tenant B / Direct Email Login */}
            <div
              role="tablist"
              aria-label="Demo launcher mode"
              className="flex flex-wrap max-w-full rounded-[var(--radius-md)] border border-border bg-surface p-1 self-start md:self-auto shadow-card"
            >
              <button
                type="button"
                role="tab"
                aria-selected={launcherTab === 'tenant_a'}
                onClick={() => setLauncherTab('tenant_a')}
                className={cn(
                  'rounded-[var(--radius-sm)] px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-medium cursor-pointer transition-[background-color,color] duration-150',
                  launcherTab === 'tenant_a'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted hover:text-foreground'
                )}
              >
                VPPCOE&amp;VA (Tenant A)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={launcherTab === 'tenant_b'}
                onClick={() => setLauncherTab('tenant_b')}
                className={cn(
                  'rounded-[var(--radius-sm)] px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-medium cursor-pointer transition-[background-color,color] duration-150',
                  launcherTab === 'tenant_b'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted hover:text-foreground'
                )}
              >
                Partner Tech (Tenant B)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={launcherTab === 'credentials'}
                onClick={() => setLauncherTab('credentials')}
                className={cn(
                  'rounded-[var(--radius-sm)] px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-medium cursor-pointer transition-[background-color,color] duration-150',
                  launcherTab === 'credentials'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted hover:text-foreground'
                )}
              >
                Email login
              </button>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Main Interactive Persona / Login Panel */}
            <div className="lg:col-span-8 rounded-[var(--radius-xl)] border border-border bg-surface shadow-card overflow-hidden">
              {launcherTab === 'tenant_a' ? (
                <>
                  <div className="border-b border-border/80 bg-surface-hover px-6 py-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        Tenant A: VPPCOE&amp;VA and University of Mumbai
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        25 seeded students, 5 AI agents, 4 active campus drives, and university
                        rollup access.
                      </p>
                    </div>
                  </div>
                  <div className="divide-y divide-border/80">
                    {tenantA.map((persona) => (
                      <div
                        key={persona.key}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 hover:bg-surface-hover transition-colors duration-150"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-sm font-semibold text-foreground">
                              {persona.name}
                            </span>
                            <span className="text-xs font-medium text-primary">
                              {persona.roleLabel}
                            </span>
                          </div>
                          <p className="text-sm text-muted mt-1">{persona.highlight}</p>
                        </div>
                        <Button
                          size="sm"
                          variant={persona.key === 'rahul_student' ? 'primary' : 'outline'}
                          loading={loadingPersona === persona.key}
                          disabled={loadingPersona !== null}
                          onClick={() => launchPersona(persona.key)}
                          className="shrink-0 self-start sm:self-center"
                        >
                          Enter workspace
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </>
              ) : launcherTab === 'tenant_b' ? (
                <>
                  <div className="border-b border-border/80 bg-surface-hover px-6 py-4">
                    <p className="text-sm font-semibold text-foreground">
                      Tenant B: Partner Tech Institute (Isolated College)
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      8 isolated students. Sign in here to prove PostgreSQL RLS blocks all access to
                      VPPCOE&amp;VA data.
                    </p>
                  </div>
                  <div className="divide-y divide-border/80">
                    {tenantB.map((persona) => (
                      <div
                        key={persona.key}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 hover:bg-surface-hover transition-colors duration-150"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-sm font-semibold text-foreground">
                              {persona.name}
                            </span>
                            <span className="text-xs font-medium text-expired">
                              {persona.roleLabel}
                            </span>
                          </div>
                          <p className="text-sm text-muted mt-1">{persona.highlight}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          loading={loadingPersona === persona.key}
                          disabled={loadingPersona !== null}
                          onClick={() => launchPersona(persona.key)}
                          className="shrink-0 self-start sm:self-center"
                        >
                          Enter workspace
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="p-6 sm:p-8 max-w-md">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
                      <KeyRound className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-foreground">
                        Sign in with institutional credentials
                      </h3>
                      <p className="text-xs text-muted">
                        Direct Supabase Auth login for any seeded tenant account.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleEmailLogin} className="mt-6 space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-email"
                        className="text-sm font-medium text-foreground block"
                      >
                        Email address
                      </label>
                      <Input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-password"
                        className="text-sm font-medium text-foreground block"
                      >
                        Password
                      </label>
                      <Input
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full" size="lg" loading={loggingIn}>
                      Sign in to workspace
                    </Button>
                  </form>
                </div>
              )}
            </div>

            {/* Recommended 3-Minute Judge Walkthrough */}
            <aside className="lg:col-span-4 rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-card">
              <h3 className="text-base font-semibold text-foreground">
                Suggested 3-minute walkthrough
              </h3>
              <p className="mt-1 text-sm text-muted">
                Follow these 5 stops to verify every core feature and governance guarantee live.
              </p>

              <ol className="mt-5 divide-y divide-border/80">
                {JUDGE_WALKTHROUGH.map((stop) => (
                  <li key={stop.step} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary tabular-nums">
                        {stop.step}
                      </span>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          disabled={loadingPersona !== null}
                          onClick={() => launchPersona(stop.personaKey)}
                          className="text-left text-sm font-semibold text-foreground hover:text-primary transition-colors duration-150 cursor-pointer"
                        >
                          {stop.who}
                        </button>
                        <p className="mt-0.5 text-xs text-muted leading-relaxed">{stop.what}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </div>
      </section>

      {/* Clean Architectural Footer */}
      <footer className="border-t border-border bg-surface py-10">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-primary text-primary-foreground">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground">SkillLedger</p>
              <p className="text-xs text-muted">
                Quasar 5.0 EdTech · Next.js, Supabase PostgreSQL RLS, and Google Gemini
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-muted">
            <a href="#workspaces" className="hover:text-foreground transition-colors duration-150">
              Workspaces
            </a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors duration-150">
              Workflow
            </a>
            <a href="#governance" className="hover:text-foreground transition-colors duration-150">
              Governance
            </a>
            <a href="#demo-launcher" className="hover:text-foreground transition-colors duration-150">
              Demo accounts
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
