# SkillLedger — Agentic Placement Intelligence Platform (Quasar 5.0)

Multi-tenant, evidence-backed, explainable, and human-controlled campus placement intelligence built for **Quasar 5.0 (EdTech Domain)**.

## Core Architecture & Domain Invariants

- **Evidence-Gated Skill Verification (`No Proof = Never Verified`)**: Strict state machine (`claimed` -> `observed` -> `evidence_linked` -> `verified` -> `expired`) with automatic 365-day expiration, ESCO / O*NET / NSQF taxonomy alignment, W3C Verifiable Credential / Open Badges 3.0 JSON-LD export, and dynamic 1-click ATS PDF resume generation.
- **Human-in-the-Loop Governance (`AI Helps, Human Decides`)**: Five Gemini AI agents (`competency-profiler`, `industry-gap`, `mock-interview`, `predictive-analytics`, `drive-allocator`) with Zod structured outputs and deterministic fallbacks stage proposals in `agent_action_queue` (`status = 'pending'`) for explicit T&P Officer Approve / Override / Reject.
- **Code Authenticity Without Unreliable AI-Code Detectors**: Verifies student work through repository walkthrough prompts, live modification tasks, commit-history coherence, and faculty attestations.
- **Database-Level Multi-Tenant RLS**: Native PostgreSQL Row-Level Security across 24 tables supporting `university_admin`, `college_admin`, `dept_hod`, `tp_officer`, `student`, and officer-approved `recruiter` roles with zero cross-tenant leakage.
- **DPDP Act 2023 + Rules 2025 Compliance**: Granular purpose-limited consent toggles, instant GitHub/LeetCode/recruiter revocation, under-18 minor parental-consent lock disabling behavioural/predictive profiling, data portability JSON export, and erasure workflow.
- **Four-Fifths (`0.80`) Fairness & Accreditation Exports**: Demographic/branch/tier adverse impact auditing with what-if rule simulation, NAAC Criterion 5 & NIRF PDF + multi-sheet `.xlsx` exports, and an append-only SHA-256 hash-chained `audit_logs` ledger.

## Workspaces

- **Student (`/student/*`)**: Verified Skill Profile + W3C VC + 1-Click PDF Resume, Safe GitHub/LeetCode & Non-Repo Proof Import, 3-Round Mock Drive Studio (30-Q Aptitude, 2x10 Coding IDE, Walkthrough AI Interview), Proof-Producing Learning Path, Target Companies & Appeals, and DPDP Privacy Center.
- **T&P Admin & Governance (`/admin/*`)**: Cohort Skill-Gap Heatmap, HITL Approval Inbox, Industry Gap & Predictive Analytics Agents, Drive Calendar + Bulk Mail + Recruiter Reply Simulator, Versioned Eligibility Rule Builder, Mock Setup, Four-Fifths Fairness + NAAC/NIRF Exports + SHA-256 Chain Verify + Live Cross-Tenant RLS Leak Test Runner.
- **Recruiter (`/recruiter/*`)**: Consent-filtered Verified-Skill Talent Discovery with Match Reason Codes & Evidence Drawer, JD Skill-Demand Parser, Shortlist HITL Proposals, Structured Interview Rubric Feedback, and Offer Tracking.

## Setup & Commands

```bash
npm install
cp .env.example .env.local   # Configure NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, GOOGLE_GENERATIVE_AI_API_KEY
npx tsx supabase/seed.ts     # Verify seeded multi-tenant personas & audit chains
npx tsc --noEmit             # Strict TypeScript check
npx vitest run               # Run unit, engine, fallback, audit-chain, and live PostgreSQL RLS tests
npm run build                # Production build
npm run dev                  # Start local server at http://localhost:3000
```
