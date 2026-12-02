-- 002_skills_evidence_mock_schema.sql
-- ESCO/O*NET/NSQF taxonomy, evidence-gated skill graph, mock drives, learning paths, workshops

CREATE TABLE IF NOT EXISTS public.skills_taxonomy (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL,
  esco_uri text NOT NULL,
  esco_code text NOT NULL,
  onet_code text NOT NULL,
  nsqf_level integer NOT NULL CHECK (nsqf_level BETWEEN 1 AND 10),
  description text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.student_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  taxonomy_id uuid NOT NULL REFERENCES public.skills_taxonomy(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'claimed' CHECK (
    status IN ('claimed', 'observed', 'evidence_linked', 'verified', 'expired')
  ),
  proficiency_score integer NOT NULL DEFAULT 0 CHECK (proficiency_score BETWEEN 0 AND 100),
  confidence_rationale text,
  last_verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, taxonomy_id)
);

CREATE INDEX IF NOT EXISTS idx_student_skills_tenant_student ON public.student_skills(tenant_id, student_id);

CREATE TABLE IF NOT EXISTS public.skill_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_skill_id uuid NOT NULL REFERENCES public.student_skills(id) ON DELETE CASCADE,
  source_type text NOT NULL CHECK (
    source_type IN (
      'github_repo',
      'leetcode_stats',
      'lab_submission',
      'certificate',
      'hackathon',
      'mentor_attestation',
      'learning_project'
    )
  ),
  title text NOT NULL,
  source_url text,
  evidence_date timestamptz NOT NULL DEFAULT now(),
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  verifier_name text,
  is_valid boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_skill_evidence_skill ON public.skill_evidence(student_skill_id);
CREATE INDEX IF NOT EXISTS idx_skill_evidence_tenant ON public.skill_evidence(tenant_id, student_id);

CREATE TABLE IF NOT EXISTS public.mock_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  round_type text NOT NULL CHECK (round_type IN ('aptitude', 'coding', 'interview')),
  topic text NOT NULL,
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  prompt text NOT NULL,
  options_json jsonb,
  correct_option text,
  starter_code_json jsonb,
  test_cases_json jsonb,
  expected_rubric text,
  is_ai_generated boolean NOT NULL DEFAULT false,
  approval_status text NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mock_questions_tenant_type ON public.mock_questions(tenant_id, round_type, approval_status);

CREATE TABLE IF NOT EXISTS public.mock_drive_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_role text NOT NULL DEFAULT 'Full-Stack Software Engineer',
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  aptitude_question_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  aptitude_answers_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  aptitude_score numeric(5,2) NOT NULL DEFAULT 0,
  coding_question_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  coding_submissions_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  coding_score numeric(5,2) NOT NULL DEFAULT 0,
  interview_questions_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  interview_answers_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  interview_score numeric(5,2) NOT NULL DEFAULT 0,
  total_score numeric(5,2) NOT NULL DEFAULT 0,
  personal_report_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_mock_attempts_tenant_student ON public.mock_drive_attempts(tenant_id, student_id);

CREATE TABLE IF NOT EXISTS public.learning_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempt_id uuid REFERENCES public.mock_drive_attempts(id) ON DELETE SET NULL,
  title text NOT NULL,
  target_role text NOT NULL,
  milestones_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workshop_cohorts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  title text NOT NULL,
  skill_slug text NOT NULL,
  conducted_date date NOT NULL,
  participants_count integer NOT NULL DEFAULT 0,
  pre_avg_score numeric(5,2) NOT NULL DEFAULT 0,
  post_avg_score numeric(5,2) NOT NULL DEFAULT 0,
  verified_gain_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
