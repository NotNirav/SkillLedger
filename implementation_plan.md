# Implementation Plan: Agentic Placement Intelligence Platform (Quasar 5.0)

## Goal Description

Build a multi-tenant, evidence-backed, explainable, and human-controlled **Agentic Placement Intelligence Platform** for **Quasar 5.0 (EdTech Domain)** using the **Hybrid Vertical-Slice Flagship** strategy.

The platform replaces static PDF resumes, manual spreadsheet eligibility filtering, and reactive pre-placement training with a unified full-stack system powered by **Next.js (App Router, TypeScript)**, **Supabase PostgreSQL (native Row-Level Security + Auth)**, and **Google Gemini via Vercel AI SDK**. Every essential requirement across all 6 pages of the Quasar 5.0 problem statement is implemented as a real, demonstrable vertical slice—backed by 2 pre-seeded isolated college tenants so judges can verify multi-tenancy, live GitHub/LeetCode verification, interactive 3-round mock drives, human-in-the-loop AI governance, 4/5ths fairness auditing, and NAAC/NIRF exports end-to-end.

---

## Setup Notes & Prerequisites

- **Supabase PostgreSQL Project**: Provision a live Supabase project (with native PostgreSQL RLS + Auth), apply `supabase/migrations/*.sql`, and run `supabase/seed.ts`.
- **Environment Variables (`.env.local`)**:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (restricted to seeding, persona-switcher auth, and RLS leak-test verification utilities)
  - `GOOGLE_GENERATIVE_AI_API_KEY` (Gemini API key for the 5 AI agents; all agents also include deterministic fallbacks)
  - Optional: `GITHUB_TOKEN` (increases GitHub API rate limit from 60 to 5,000 req/hr), `PISTON_API_URL`, `RESEND_API_KEY`
- **Design Tokens**: UI components use decoupled CSS custom properties in `src/app/globals.css` + `shadcn/ui` primitives so custom visual inspiration can be themed globally without refactoring components.

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Next.js App Router (Tokenized Tailwind + shadcn/ui)"]
        SW["Student Workspace\n(/student/*)"]
        AW["T&P Admin & Governance\n(/admin/*)"]
        RW["Recruiter Workspace\n(/recruiter/*)"]
        PS["One-Click Persona Switcher\n(Real Supabase Auth Sessions)"]
    end

    subgraph API["Next.js Route Handlers & Server Actions"]
        ING["Live Ingestors\n(GitHub REST + LeetCode GQL + Non-Repo Proofs)"]
        ENG["Deterministic Core Engines\n(Skill State Machine · Versioned Eligibility · 4/5ths Fairness · Hash Audit)"]
        EXEC["Hybrid Code Runner\n(Piston/Judge0 + JS Fallback)"]
        EXP["Export Suite\n(1-Click Resume PDF · W3C VC JSON-LD · NAAC/NIRF PDF & XLSX)"]
        AGT["5 Gemini AI Agents (Vercel AI SDK)\nProfiler · JD Gap · Mock Interviewer · Predictor · Mail Allocator"]
    end

    subgraph DB["Supabase PostgreSQL (DB-Level Multi-Tenant RLS)"]
        RLS["Row-Level Security Policies\n(tenant_id + Hierarchical Roles)"]
        HITL["agent_action_queue\n(Human-in-the-Loop Gate)"]
        AUDIT["audit_logs\n(Append-Only SHA-256 Hash Chain)"]
        T1["Tenant A: VPPCOE&VA"]
        T2["Tenant B: Partner Tech Institute"]
    end

    Client --> API
    AGT -->|"Proposals only (never auto-mutates candidacy)"| HITL
    HITL -->|"Officer Approve/Override"| ENG
    ENG --> RLS
    ING --> ENG
    ENG --> AUDIT
    RLS --> T1
    RLS --> T2
```

---

## Requirement Traceability Matrix (Pages 1–6 Coverage)

| PS Essential Requirement | Architectural Implementation |
|---|---|
| **Student Skill Profile + 1-Click Resume** | Auto-assembled from verified skill graph + GitHub/LeetCode/projects/certs; 1-click ATS PDF via `/api/student/resume` (no PDF upload). |
| **Safe Code Import** | Explicit revocable consent toggles (`consent_records`), read-only GitHub REST ingestion, plus structured non-repo evidence (labs, certs, contests, mentor sign-off). |
| **Skill Proof Check & Taxonomy** | Strict state machine (`Claimed` → `Observed` → `Evidence-linked` → `Verified` → `Expired` at >365 days), ESCO/O*NET/NSQF codes, W3C VC / Open Badges 3.0 JSON-LD export. |
| **Target Companies + Skill Gap** | Compares verified student skills against live ingested company JDs; highlights exact missing verified skills & target fit reasons. |
| **Mock Drive + Personal Report** | 3-round interactive studio: (1) 30-Q unique randomized aptitude set per student, (2) 2x10-mark live coding Machine Test via Piston/Judge0 + fallback, (3) Role-based + **repo-walkthrough & live modification** AI interview (integrity without AI-code detection). |
| **Personal Learning Path** | Synthesized from Mock Drive report + skill gap; prescribes practice tasks & mini-projects that produce *new verifiable evidence* → retake loop. |
| **My Drives + Eligibility + Appeal** | Deterministic evaluation against versioned rule snapshots (`v1`, `v2`...); shows exact failed rule + student appeal submission to T&P queue. |
| **My Privacy + Consent (DPDP 2023/2025)** | Granular purpose-limited consent toggles, instant GitHub revocation, under-18 parental consent & behavioural-monitoring lock, plain-language score explainers, data export/erasure. |
| **Cohort Skill Dashboard + Reports** | Batch/branch/college skill-gap heatmap, unified KPIs (Placement Rate, Verified Skill Coverage, Gap Closure, Shortlist-to-Offer, Time-to-Shortlist, Recruiter Engagement), pre/post workshop gain, PDF/Excel export. |
| **Industry Skill-Gap Profiler Agent** | Gemini agent parses live JDs & hiring trends → flags surging skills vs cohort coverage (e.g., Docker 40% vs 10%) → recommends workshops. |
| **Predictive Placement Analytics Agent** | Forecasts batch placement rate + flags at-risk students 6 months ahead with contributing factors; staged in HITL queue before any student is labeled. |
| **Mock Drive Setup** | Admin CRUD for aptitude/coding question banks, approval view for AI-generated interview questions, and cohort mock report drill-down. |
| **Bulk Mailing & Drive Auto-Allocation** | Reusable invitation templates sent to company DB (optional Resend/SMTP + simulated delivery/reply tracking); AI Email Parser reads recruiter replies, detects clashes on unified calendar, auto-proposes slot for officer confirmation. |
| **Declarative Versioned Eligibility** | Visual rule builder saving immutable rule versions (`rule_version` + `input_snapshot` + `reason_codes`) for every student decision. |
| **Recruiter Candidate Search** | Officer-approved recruiter portal searching strictly by **verified skills** with transparent match reason codes & evidence links (no black-box ranking). |
| **AI Helps, Human Decides (HITL)** | Central Approval Inbox for all candidacy-affecting AI actions (at-risk flags, shortlists, drive slots, appeals); every AI action logged. |
| **Fairness Check (4/5ths Rule)** | Computes selection/shortlist impact ratios across Gender, Category, Branch, College Tier; flags `< 0.80` disparities (NYC LL144 / EU AI Act aligned) + interactive rule simulator. |
| **Accreditation Reporting Suite** | One-click NAAC Criterion 5 & NIRF placement report exports in formatted PDF and multi-sheet `.xlsx` (placement %, CTC stats, higher studies, branch-wise breakdown). |
| **Multi-Tenancy, Roles & Audit Trail** | PostgreSQL RLS per college tenant, hierarchical roles (`university`, `college`, `department`, `officer`, `student`, `recruiter`), append-only SHA-256 hash-chained `audit_logs`, and **Live Cross-Tenant RLS Leak Test Runner**. |

---

## Phased Implementation Breakdown

### Phase 1: Project Scaffold, Multi-Tenant Supabase Schema & RLS Security

#### Project Configuration & Dependencies
- `AGENTS.md`: Project architecture guide and 8 non-negotiable domain invariants.
- `package.json`: `next`, `react`, `typescript`, `tailwindcss`, `lucide-react`, `recharts`, `ai`, `@ai-sdk/google`, `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `jspdf`, `jspdf-autotable`, `xlsx`, `vitest`, `@tanstack/react-table`, `clsx`, `tailwind-merge`.
- `src/app/globals.css`: Decoupled CSS custom property design tokens (`--surface`, `--ink`, `--accent`, `--verified`, `--claimed`, `--expired`, `--warning`).

#### Database Schema & RLS Migrations (`supabase/migrations/`)

```mermaid
erDiagram
    universities ||--o{ tenants : "contains"
    tenants ||--o{ departments : "has"
    tenants ||--o{ profiles : "isolates"
    profiles ||--o{ consent_records : "grants/revokes"
    profiles ||--o{ student_skills : "owns"
    skills_taxonomy ||--o{ student_skills : "classifies"
    student_skills ||--o{ skill_evidence : "verified_by"
    tenants ||--o{ drives : "schedules"
    drives ||--o{ eligibility_rules : "versioned_by"
    eligibility_rules ||--o{ eligibility_evaluations : "produces"
    eligibility_evaluations ||--o{ eligibility_appeals : "appealed_via"
    profiles ||--o{ mock_drive_attempts : "takes"
    mock_drive_attempts ||--o{ learning_paths : "generates"
    tenants ||--o{ agent_action_queue : "reviews_HITL"
    tenants ||--o{ audit_logs : "hash_chains"
```

1. **`001_core_multitenancy_schema.sql`**: `universities`, `tenants`, `departments`, `profiles` (hierarchical roles `university_admin | college_admin | dept_hod | tp_officer | student | recruiter`, academics, demographics for fairness monitoring, `is_minor` & `parental_consent_verified`), and `consent_records`.
2. **`002_skills_evidence_mock_schema.sql`**: `skills_taxonomy` (ESCO/O*NET/NSQF), `student_skills` (`claimed | observed | evidence_linked | verified | expired`), `skill_evidence`, `mock_questions`, `mock_drive_attempts`, `learning_paths`.
3. **`003_hiring_agents_governance_schema.sql`**: `companies`, `job_descriptions`, `drives`, `eligibility_rules`, `eligibility_evaluations`, `eligibility_appeals`, `agent_action_queue`, `mail_campaigns`, `inbound_recruiter_emails`, and `audit_logs` (with PostgreSQL `BEFORE UPDATE OR DELETE` immutability trigger).
4. **`004_rls_policies.sql`**: Enables RLS on every tenant-scoped table using JWT-backed `current_tenant_id()` and `current_user_role()` helper functions, supporting college isolation, university-level rollup, and officer-approved recruiter discovery.
5. **`supabase/seed.ts`**: Seeds **VPPCOE&VA (Tenant A)** (25 diverse students including *Rahul Sharma*, pre/post SQL workshop cohorts, drives, mock attempts, JDs) and **Partner Tech Institute (Tenant B)** (8 isolated students), plus real Supabase Auth users for the One-Click Persona Switcher.

---

### Phase 2: Deterministic Core Engines & Live External Ingestors (`src/lib/`)

1. **`src/lib/engines/skill-engine.ts`**: Enforces evidence-gated transitions (`Claimed` → `Observed` → `Evidence-linked` → `Verified` → `Expired` at >365 days), maps ESCO/O*NET/NSQF codes, and builds signed **W3C Verifiable Credential / Open Badges 3.0 JSON-LD** payloads.
2. **`src/lib/engines/eligibility-engine.ts`**: Evaluates immutable versioned rule JSON (`min_cgpa`, `max_backlogs`, `allowed_branches`, `required_verified_skills`, `min_mock_score`, `max_existing_offers`), persisting `rule_version`, `input_snapshot`, and per-criterion `reason_codes`.
3. **`src/lib/engines/fairness-engine.ts`**: Computes selection/shortlist rates across `gender`, `category`, `branch`, and `college_tier`, calculates **Four-Fifths (`0.80`) Impact Ratios**, and flags disparities for officer review.
4. **`src/lib/engines/audit-chain.ts`**: SHA-256 hash-chained `appendAuditLog()` + sequential `verifyAuditChain(tenantId)` integrity checker.
5. **`src/lib/ingestors/github-ingestor.ts` & `leetcode-ingestor.ts`**: Consent-gated GitHub REST analyzer (languages, manifests, commit-history coherence, 1-year expiry timestamps) and LeetCode GraphQL stats importer.
6. **`src/lib/engines/code-runner.ts`**: Hybrid code execution via Piston/Judge0 API (Python, JS, C++, Java) with sandboxed JS fallback evaluator.
7. **`src/lib/exports/resume-generator.ts` & `accreditation-export.ts`**: 1-click ATS dynamic PDF resume generator (`jspdf`) and NAAC Criterion 5 / NIRF PDF + multi-sheet `.xlsx` export suite (`jspdf-autotable`, `xlsx`).

---

### Phase 3: Multi-Agent AI Layer (`src/lib/agents/`)

Powered by **Google Gemini (`gemini-2.5-flash`) via Vercel AI SDK (`generateObject`)**, with Zod schemas, audit logging, and deterministic fallbacks (`agent-fallbacks.ts`):

1. **`competency-profiler-agent.ts`**: Maps repo metadata, READMEs, labs, and certificates to ESCO/O*NET/NSQF skills with confidence rationales.
2. **`industry-gap-agent.ts`**: Scans JDs & hiring trends vs cohort verified skills → flags rising gaps → stages proactive workshop proposals in `agent_action_queue`.
3. **`mock-interview-agent.ts`**: Generates role-specific questions + **repo-specific walkthrough & live modification tasks** (integrity without unreliable AI-code detection), grades answers, and creates proof-producing Personal Learning Paths.
4. **`predictive-analytics-agent.ts`**: Forecasts batch placement rate and stages proposed at-risk student flags into `agent_action_queue` (respecting DPDP under-18 no-behavioural-monitoring rules).
5. **`drive-allocator-agent.ts`**: Parses inbound recruiter scheduling emails, checks the campus calendar for clashes, and proposes clash-free slots + draft eligibility rules into `agent_action_queue`.

---

### Phase 4: API Routes & 3 Decoupled Role Workspaces (`src/app/`)

- **Shared Shell (`src/components/shell/`)**: Active Tenant & Role badges, **One-Click Persona Switcher** (real `supabase.auth.signInWithPassword` across seeded role/tenant accounts), and quick Audit Trail access.
- **Student Workspace (`/student/*`)**:
  - `/student` — Dynamic Verified Skill Profile, Evidence Drawer, W3C VC JSON-LD download, 1-Click PDF Resume.
  - `/student/import` — Safe Consent-Gated GitHub/LeetCode sync + non-repo proofs (labs, certs, contests, mentor attestation).
  - `/student/mock-drive` — 3-Round Interactive Studio (30-Q randomized aptitude + 2x10-mark coding IDE + role/repo-walkthrough AI interview) & Personal Report.
  - `/student/learning-path` — Proof-producing roadmap & Mock Drive retake loop.
  - `/student/drives` — Best-fit Target Companies + Skill Gaps, Upcoming Drives, Deterministic Eligibility Breakdown & Appeal submission.
  - `/student/privacy` — DPDP Act 2023 + Rules 2025 Consent Center, instant GitHub revocation, under-18 protections, score explainers, data export/erasure.
- **T&P Officer / Admin Workspace (`/admin/*`)**:
  - `/admin` — Cohort Skill-Gap Heatmap, Unified KPIs, Mock Drive analytics, Pre/Post workshop gains, PDF/Excel report export.
  - `/admin/approvals` — **HITL Approval Inbox** ("AI Helps, Human Decides") for all queued AI proposals & appeals.
  - `/admin/intelligence` — Industry Skill-Gap Profiler & Predictive Placement Analytics dashboards.
  - `/admin/drives` — Unified clash-free calendar, Bulk Mail Campaign Studio, and Interactive Recruiter Reply Simulator (live email-to-slot auto-allocation).
  - `/admin/eligibility` — Declarative Versioned Eligibility Rule Builder (`v1`, `v2`...) & Reproducible Decision Inspector.
  - `/admin/mock-setup` — Aptitude/coding question bank CRUD, AI interview question review, cohort mock reports.
  - `/admin/governance` — 4/5ths Fairness Check & Rule Simulator, NAAC/NIRF One-Click PDF/Excel Export, Tamper-Evident Audit Trail + **Verify Chain Integrity**, and **Live Cross-Tenant RLS Leak Test Runner**.
- **Recruiter Workspace (`/recruiter/*`)**:
  - `/recruiter` — Verified-Skill Talent Discovery with explicit Match Reason Codes & linked evidence.
  - `/recruiter/jds` — JD Ingestion & Skill Demand Parser.
  - `/recruiter/drives` — Shortlists, Structured Interview Feedback, and Offer Tracking.

---

## Verification Plan

### Automated Tests (`npx vitest run`)
1. `tests/skill-engine.test.ts` — Evidence-gated transitions, 365-day automatic expiry, W3C VC JSON-LD validation.
2. `tests/eligibility-engine.test.ts` — Deterministic rule evaluation, immutable version snapshots, reason codes, reproducibility.
3. `tests/fairness-engine.test.ts` — Four-Fifths (`0.80`) impact ratio calculations & disparity flagging.
4. `tests/audit-chain.test.ts` — SHA-256 hash chaining & tamper detection.
5. `tests/rls-cross-tenant.test.ts` — Live PostgreSQL Cross-Tenant Leak Test authenticating as Tenant A (VPPCOE&VA) and asserting `0` rows returned/mutated on Tenant B (Partner Tech Institute).

### Build & Type Checks
- `npx tsc --noEmit`
- `npm run build`

### 5-Minute Live Demo Flow
1. **Student (Rahul @ VPPCOE&VA)**: Sync GitHub/LeetCode → verify skills & 1-yr expiry → 1-Click Resume PDF → 3-Round Mock Drive (code execution + repo walkthrough) → Personal Report & proof-producing Learning Path → Eligibility breakdown & Appeal → DPDP GitHub consent revocation.
2. **T&P Officer (Prof. Deshmukh @ VPPCOE&VA)**: Cohort Skill Heatmap & Pre/Post SQL workshop gain → Industry Skill-Gap Profiler → Predictive Placement Analytics + HITL Approval Inbox → Recruiter Reply Simulator auto-slot allocation → 4/5ths Fairness Alert → NAAC/NIRF PDF/Excel export → Verify Audit Hash Chain & Live Cross-Tenant RLS Leak Test.
3. **Recruiter (Razorpay)**: Verified-skill search with Match Reason Codes & evidence links → Structured feedback & offer tracking.
