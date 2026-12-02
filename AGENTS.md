# AGENTS.md — Agentic Placement Intelligence Platform (Quasar 5.0)

This repository implements the **Agentic Placement Intelligence Platform** for **Quasar 5.0 (EdTech Domain)**: a multi-tenant, evidence-backed, explainable, and human-controlled campus placement system.

All coding agents and contributors working in this codebase **MUST** follow the architecture conventions and non-negotiable governance invariants below.

---

## 1. Tech Stack & Commands

- **Framework**: Next.js (App Router, TypeScript, React 19)
- **Styling**: Tailwind CSS + `shadcn/ui` primitives backed by semantic CSS variables in `src/app/globals.css`
- **Database & Auth**: Supabase PostgreSQL with native **Row-Level Security (RLS)** and Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`)
- **AI & Agents**: Google Gemini (`gemini-2.5-flash`) via Vercel AI SDK (`ai`, `@ai-sdk/google`) + Zod structured outputs
- **Exports & Charts**: `recharts`, `jspdf` + `jspdf-autotable`, `xlsx`
- **Code Execution**: Piston / Judge0 API with sandboxed JS fallback (`src/lib/engines/code-runner.ts`)
- **Testing**: Vitest (`vitest`)

### Standard Commands
```bash
npm run dev          # Start local Next.js dev server
npx tsc --noEmit     # Strict TypeScript check
npx vitest run       # Run unit, engine, audit-chain, and RLS cross-tenant leak tests
npm run build        # Verify production build
npx tsx supabase/seed.ts  # Seed 2 isolated college tenants + real Auth demo accounts
```

---

## 2. Repository Structure

```text
├── AGENTS.md                        # Agent instructions & domain invariants (this file)
├── supabase/
│   ├── migrations/                  # Ordered SQL migrations (schema, RLS policies, audit triggers)
│   └── seed.ts                      # Multi-tenant seed (VPPCOE&VA + Partner Tech Institute)
├── src/
│   ├── app/
│   │   ├── globals.css              # Design tokens (theme-swappable for custom frontend inspo)
│   │   ├── student/                 # Student Workspace (profile, import, mock drive, path, drives, privacy)
│   │   ├── admin/                   # T&P Admin Workspace (heatmap, HITL inbox, agents, drives, eligibility, governance)
│   │   ├── recruiter/               # Recruiter Workspace (verified search, JDs, drive pipeline)
│   │   └── api/                     # Next.js Route Handlers (ingestors, agents, exports, governance, auth)
│   ├── components/
│   │   ├── ui/                      # Tokenized shadcn/ui primitives
│   │   └── shell/                   # App shell, Tenant/Role header, One-Click Demo Persona Switcher
│   └── lib/
│       ├── supabase/                # Browser, Server, and strictly-scoped Admin clients
│       ├── engines/                 # Deterministic engines: skill-engine, eligibility-engine, fairness-engine, audit-chain, code-runner
│       ├── ingestors/               # Consent-gated GitHub REST & LeetCode GraphQL ingestors
│       ├── agents/                  # 5 Gemini AI agents + deterministic agent-fallbacks.ts
│       └── exports/                 # 1-click ATS Resume PDF + NAAC/NIRF PDF & XLSX exporters
└── tests/                           # Vitest suites (engines + live PostgreSQL RLS cross-tenant leak tests)
```

---

## 3. Non-Negotiable Domain Invariants

Every PR, API route, database query, and UI component MUST uphold these 8 rules from the Quasar 5.0 problem statement:

### 3.1 Evidence-Gated Verification (No Proof = Never Verified)
- A student skill MUST NEVER be displayed or stored as `verified` without at least one valid linked proof record in `skill_evidence`.
- Enforce the exact state machine in `src/lib/engines/skill-engine.ts`:
  `claimed` → `observed` → `evidence_linked` → `verified` → `expired`.
- Any evidence older than **365 days** MUST automatically transition the skill to `expired` until refreshed.
- Every skill must map to standard taxonomies (**ESCO**, **O*NET**, **NSQF**) and support **W3C Verifiable Credential / Open Badges 3.0 JSON-LD** export.
- Students never upload static PDF resumes; resumes are generated dynamically on demand from the verified profile.

### 3.2 Human-in-the-Loop ("AI Helps, Human Decides")
- AI agents MUST NEVER directly mutate student candidacy, shortlist status, offer status, drive calendar slots, or label a student `"at-risk"` or `"failing"`.
- Every candidacy-affecting AI proposal MUST be staged in `agent_action_queue` (`status = 'pending'`) with a plain-language rationale and confidence score for explicit T&P Officer **Approve / Override / Reject**.
- Every agent invocation and officer override MUST be written to `audit_logs`.

### 3.3 Integrity Without Unreliable AI-Code Detectors
- **NEVER** implement, display, or penalize students using "AI-generated code detection" scores.
- Verify code authenticity strictly via **repo-specific walkthrough questions**, **live modification tasks**, **commit-history coherence**, and **mentor attestations**.

### 3.4 Multi-Tenant Data Isolation (DB-Level RLS)
- Every tenant-scoped table MUST include `tenant_id` (`NOT NULL`) and enable PostgreSQL **Row-Level Security (RLS)**.
- Support hierarchical roles: `university_admin` → `college_admin` → `dept_hod` → `tp_officer`, plus `student` and officer-approved `recruiter`.
- User-facing API routes and Server Components MUST use the user-scoped Supabase server client so PostgreSQL enforces RLS via JWT claims. Restrict `SUPABASE_SERVICE_ROLE_KEY` exclusively to seeding, controlled auth/persona switching, and system audit/leak-test verification utilities.
- Any schema or policy change MUST pass `tests/rls-cross-tenant.test.ts` (asserting 0 leaked rows across tenants).

### 3.5 Explainability & Declarative Versioned Eligibility
- **NEVER** rank or filter students using unexplained black-box scores.
- Eligibility rules are stored as immutable versions (`eligibility_rules.version`). Every evaluation in `eligibility_evaluations` MUST persist `rule_version`, `input_snapshot_json`, and human-readable `reason_codes_json` so every decision is reproducible and appealable.
- Recruiter search MUST filter by verified skills and render explicit **Match Reason Codes** with clickable evidence links.

### 3.6 Privacy & Consent (India DPDP Act 2023 + Rules 2025)
- Before ingesting GitHub/LeetCode data, running AI profiling, or exposing a profile to recruiters, verify an active (`status = 'granted'`) record in `consent_records`.
- Consent revocation MUST take effect immediately and block subsequent ingestion/access.
- If `profiles.is_minor = true`, require `parental_consent_verified = true` and **disable** behavioural monitoring and predictive analytics profiling for that student.

### 3.7 Fairness Monitoring (Four-Fifths Rule)
- Selection and shortlisting metrics MUST be evaluated across `gender`, `category`, `branch`, and `college_tier` in `src/lib/engines/fairness-engine.ts`.
- Any subgroup with an **Impact Ratio < 0.80** (relative to the highest-performing reference group; NYC Local Law 144 / EU AI Act aligned) MUST be flagged for T&P Officer human review.

### 3.8 Append-Only Tamper-Evident Audit Trail
- All profile changes, verification transitions, eligibility evaluations, appeals, agent actions, HITL decisions, and sensitive data reads MUST call `appendAuditLog()` in `src/lib/engines/audit-chain.ts`.
- Each entry chains `prev_hash` + canonical payload into `entry_hash` (`SHA-256`).
- `audit_logs` is protected by a PostgreSQL trigger blocking `UPDATE` and `DELETE`.

---

## 4. AI Agent Implementation Guidelines

1. All 5 agents live under `src/lib/agents/` and use Vercel AI SDK `generateObject` with strict Zod schemas:
   - `competency-profiler-agent.ts`
   - `industry-gap-agent.ts`
   - `mock-interview-agent.ts`
   - `predictive-analytics-agent.ts`
   - `drive-allocator-agent.ts`
2. **Mandatory Fallback**: Every agent MUST wrap its Gemini call in a `try/catch` that gracefully falls back to `src/lib/agents/agent-fallbacks.ts` if `GOOGLE_GENERATIVE_AI_API_KEY` is missing, rate-limited, or unreachable. Live hackathon demos must never hard-fail on external LLM errors.
3. **Plain-Language Explanations**: Every agent output schema MUST include `explanation` (readable by students, T&P officers, and recruiters) and `contributing_factors: string[]`.

---

## 5. UI & Design System Guidelines

- **Tokenized Styling**: Do NOT hardcode brand hex colors directly in components. Use semantic Tailwind classes mapped to CSS custom properties in `src/app/globals.css` (`--background`, `--foreground`, `--card`, `--primary`, `--verified`, `--claimed`, `--expired`, `--destructive`, etc.) so custom visual inspiration can be themed globally in one place.
- **No Dead Buttons**: Every interactive control across `/student`, `/admin`, and `/recruiter` must execute a real database, engine, agent, or export flow.
- **Persona Switcher**: The One-Click Demo Persona Switcher MUST perform real `supabase.auth.signInWithPassword` authentication against seeded tenant accounts so RLS remains genuinely enforced at all times.

---

## 6. Verification Before Completing Any Task

Before declaring any feature or change complete:
1. Run `npx tsc --noEmit` — must exit `0`.
2. Run `npx vitest run` — all engine, audit-chain, and RLS cross-tenant tests must pass.
3. Run `npm run build` — must succeed cleanly.
4. Confirm any new DB table has RLS enabled, tenant-scoped policies, and audit logging wired up.

---

## 7. Git Workflow — Commit & Push After Every Major Step

- Repository remote (`origin`): `https://github.com/NotNirav/SkillLedger.git` (branch: `main`).
- After completing **each and every major step / milestone** (e.g., scaffolding, database schema/migrations, deterministic engines, ingestors, AI agents, each workspace/feature area, test suites, and final verification), **stage, commit with a clear descriptive message, and push to `origin/main`**.
- Never commit secrets or `.env*` files containing credentials (ensure `.gitignore` excludes `.env*` and build artifacts before committing).
