-- 003_hiring_agents_governance_schema.sql
-- Companies, JDs, Drives, Versioned Eligibility, HITL Queue, Campaigns, and Tamper-Evident Audit Trail

CREATE TABLE IF NOT EXISTS public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  industry text NOT NULL,
  tier text NOT NULL DEFAULT 'Product',
  hr_email text NOT NULL,
  hr_contact_name text NOT NULL,
  package_lpa numeric(6,2) NOT NULL DEFAULT 6.00,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.job_descriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  role_type text NOT NULL DEFAULT 'Full-Time',
  ctc_lpa numeric(6,2) NOT NULL DEFAULT 8.00,
  location text NOT NULL DEFAULT 'Mumbai / Hybrid',
  required_skills_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  preferred_skills_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  min_cgpa numeric(4,2) NOT NULL DEFAULT 7.00,
  description text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.drives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  jd_id uuid REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
  title text NOT NULL,
  drive_date date NOT NULL,
  slot_time text NOT NULL DEFAULT '10:00 AM - 04:00 PM',
  venue_or_mode text NOT NULL DEFAULT 'T&P Auditorium / Hybrid',
  status text NOT NULL DEFAULT 'open' CHECK (
    status IN ('scheduled', 'proposed', 'open', 'completed', 'cancelled')
  ),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_drives_tenant_date ON public.drives(tenant_id, drive_date);

CREATE TABLE IF NOT EXISTS public.eligibility_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  drive_id uuid NOT NULL REFERENCES public.drives(id) ON DELETE CASCADE,
  version integer NOT NULL DEFAULT 1,
  rule_json jsonb NOT NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (drive_id, version)
);

CREATE TABLE IF NOT EXISTS public.eligibility_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  drive_id uuid NOT NULL REFERENCES public.drives(id) ON DELETE CASCADE,
  rule_id uuid NOT NULL REFERENCES public.eligibility_rules(id) ON DELETE CASCADE,
  rule_version integer NOT NULL,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  eligible boolean NOT NULL,
  input_snapshot_json jsonb NOT NULL,
  reason_codes_json jsonb NOT NULL,
  summary_explanation text NOT NULL,
  evaluated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (drive_id, student_id, rule_version)
);

CREATE INDEX IF NOT EXISTS idx_elig_eval_tenant_drive ON public.eligibility_evaluations(tenant_id, drive_id, rule_version);
CREATE INDEX IF NOT EXISTS idx_elig_eval_student ON public.eligibility_evaluations(student_id);

CREATE TABLE IF NOT EXISTS public.eligibility_appeals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  evaluation_id uuid NOT NULL REFERENCES public.eligibility_evaluations(id) ON DELETE CASCADE,
  drive_id uuid NOT NULL REFERENCES public.drives(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL,
  supporting_evidence_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewer_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.drive_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  drive_id uuid NOT NULL REFERENCES public.drives(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stage text NOT NULL DEFAULT 'applied' CHECK (
    stage IN ('applied', 'shortlist_proposed', 'shortlisted', 'interviewed', 'offered', 'rejected')
  ),
  shortlist_approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  feedback_rubric_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  feedback_notes text,
  offered_ctc_lpa numeric(6,2),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (drive_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.agent_action_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  agent_name text NOT NULL,
  action_type text NOT NULL CHECK (
    action_type IN (
      'flag_at_risk',
      'propose_shortlist',
      'allocate_drive_slot',
      'propose_workshop',
      'approve_ai_question'
    )
  ),
  target_entity_type text NOT NULL,
  target_entity_id text NOT NULL,
  title text NOT NULL,
  rationale text NOT NULL,
  contributing_factors jsonb NOT NULL DEFAULT '[]'::jsonb,
  confidence_score numeric(4,2) NOT NULL DEFAULT 0.85,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'overridden', 'rejected')),
  reviewer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewer_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_hitl_tenant_status ON public.agent_action_queue(tenant_id, status);

CREATE TABLE IF NOT EXISTS public.mail_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  subject text NOT NULL,
  template_name text NOT NULL,
  body_preview text NOT NULL,
  recipient_count integer NOT NULL DEFAULT 0,
  delivery_mode text NOT NULL DEFAULT 'simulated' CHECK (delivery_mode IN ('resend', 'simulated')),
  status text NOT NULL DEFAULT 'sent',
  sent_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inbound_recruiter_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  sender_email text NOT NULL,
  subject text NOT NULL,
  body_text text NOT NULL,
  parsed_proposal_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  clash_detected boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'parsed_to_hitl', 'confirmed')),
  received_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seq_no bigserial UNIQUE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  prev_hash text NOT NULL,
  entry_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_seq ON public.audit_logs(tenant_id, seq_no);

CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and tamper-evident; % is strictly prohibited', TG_OP;
END;
$$;

CREATE OR REPLACE TRIGGER trg_audit_logs_immutable
BEFORE UPDATE OR DELETE ON public.audit_logs
FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();
