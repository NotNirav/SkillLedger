-- 001_core_multitenancy_schema.sql
-- Multi-tenant institutional hierarchy, user profiles, demographics, and DPDP consent tracking

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.universities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  short_code text NOT NULL UNIQUE,
  city text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  name text NOT NULL,
  short_code text NOT NULL UNIQUE,
  tier text NOT NULL DEFAULT 'Tier 2' CHECK (tier IN ('Tier 1', 'Tier 2', 'Tier 3')),
  city text NOT NULL,
  naac_grade text NOT NULL DEFAULT 'A+',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  hod_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, code)
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role text NOT NULL CHECK (
    role IN ('university_admin', 'college_admin', 'dept_hod', 'tp_officer', 'student', 'recruiter')
  ),
  branch text NOT NULL DEFAULT 'COMPS',
  batch_year integer NOT NULL DEFAULT 2027,
  college_tier text NOT NULL DEFAULT 'Tier 2',
  gender text NOT NULL DEFAULT 'Male' CHECK (gender IN ('Male', 'Female', 'Non-Binary', 'Prefer Not to Say')),
  category text NOT NULL DEFAULT 'General' CHECK (category IN ('General', 'OBC', 'SC', 'ST', 'EWS')),
  cgpa numeric(4,2) NOT NULL DEFAULT 0.00,
  active_backlogs integer NOT NULL DEFAULT 0,
  existing_offers integer NOT NULL DEFAULT 0,
  placement_status text NOT NULL DEFAULT 'unplaced' CHECK (
    placement_status IN ('unplaced', 'shortlisted', 'placed', 'higher_studies', 'opted_out')
  ),
  offered_ctc_lpa numeric(6,2),
  placed_company text,
  is_minor boolean NOT NULL DEFAULT false,
  parental_consent_verified boolean NOT NULL DEFAULT false,
  parental_guardian_email text,
  recruiter_approved boolean NOT NULL DEFAULT false,
  recruiter_company text,
  github_username text,
  leetcode_username text,
  at_risk_flag boolean NOT NULL DEFAULT false,
  at_risk_reason text,
  at_risk_approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  at_risk_approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_tenant_role ON public.profiles(tenant_id, role);
CREATE INDEX IF NOT EXISTS idx_profiles_university ON public.profiles(university_id);

CREATE TABLE IF NOT EXISTS public.consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (
    purpose IN (
      'github_ingestion',
      'leetcode_ingestion',
      'ai_profiling',
      'recruiter_visibility',
      'placement_analytics'
    )
  ),
  status text NOT NULL CHECK (status IN ('granted', 'revoked')),
  purpose_description text NOT NULL,
  granted_at timestamptz,
  revoked_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, purpose)
);

CREATE INDEX IF NOT EXISTS idx_consent_tenant_student ON public.consent_records(tenant_id, student_id);

CREATE TABLE IF NOT EXISTS public.data_erasure_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scope text NOT NULL DEFAULT 'non_statutory_profile',
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'rejected')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);
