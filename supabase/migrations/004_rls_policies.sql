-- 004_rls_policies.sql
-- Native PostgreSQL Row-Level Security enforcing multi-tenant isolation,
-- hierarchical roles, university rollup, and DPDP recruiter-visibility consent.

CREATE OR REPLACE FUNCTION public.current_tenant_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    NULLIF(auth.jwt() -> 'app_metadata' ->> 'tenant_id', '')::uuid,
    (SELECT p.tenant_id FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid() LIMIT 1)
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    NULLIF(auth.jwt() -> 'app_metadata' ->> 'role', ''),
    (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid() LIMIT 1)
  );
$$;

CREATE OR REPLACE FUNCTION public.current_university_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    NULLIF(auth.jwt() -> 'app_metadata' ->> 'university_id', '')::uuid,
    (SELECT p.university_id FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid() LIMIT 1)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() IN ('university_admin', 'college_admin', 'dept_hod', 'tp_officer');
$$;

CREATE OR REPLACE FUNCTION public.is_approved_recruiter()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE (p.id = auth.uid() OR p.auth_user_id = auth.uid())
      AND p.role = 'recruiter'
      AND p.recruiter_approved = true
  );
$$;

CREATE OR REPLACE FUNCTION public.tenant_visible(target_tenant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    target_tenant_id = public.current_tenant_id()
    OR (
      public.current_user_role() = 'university_admin'
      AND EXISTS (
        SELECT 1
        FROM public.tenants t
        WHERE t.id = target_tenant_id
          AND t.university_id = public.current_university_id()
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.student_allows_recruiter(p_student_id uuid, p_tenant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles s
    JOIN public.consent_records cr
      ON cr.student_id = s.id
     AND cr.purpose = 'recruiter_visibility'
     AND cr.status = 'granted'
    WHERE s.id = p_student_id
      AND s.tenant_id = p_tenant_id
      AND s.role = 'student'
      AND (s.is_minor = false OR s.parental_consent_verified = true)
  );
$$;

CREATE OR REPLACE FUNCTION public.get_latest_audit_hash(p_tenant_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_tenant_id = public.current_tenant_id() THEN (
      SELECT a.entry_hash
      FROM public.audit_logs a
      WHERE a.tenant_id = p_tenant_id
      ORDER BY a.seq_no DESC
      LIMIT 1
    )
    ELSE NULL
  END;
$$;

-- Enable RLS on ALL tables
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_erasure_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills_taxonomy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_drive_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workshop_cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_descriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eligibility_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eligibility_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eligibility_appeals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drive_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_action_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mail_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbound_recruiter_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Reference Taxonomy (read-only for all authenticated users)
CREATE POLICY taxonomy_read_all ON public.skills_taxonomy
FOR SELECT TO authenticated USING (true);

-- Universities & Tenants
CREATE POLICY universities_select ON public.universities
FOR SELECT TO authenticated
USING (id = public.current_university_id());

CREATE POLICY tenants_select ON public.tenants
FOR SELECT TO authenticated
USING (public.tenant_visible(id));

CREATE POLICY departments_select ON public.departments
FOR SELECT TO authenticated
USING (public.tenant_visible(tenant_id));

-- Profiles
CREATE POLICY profiles_select ON public.profiles
FOR SELECT TO authenticated
USING (
  id = auth.uid()
  OR auth_user_id = auth.uid()
  OR (public.is_admin_role() AND public.tenant_visible(tenant_id))
  OR (
    public.is_approved_recruiter()
    AND tenant_id = public.current_tenant_id()
    AND role = 'student'
    AND public.student_allows_recruiter(id, tenant_id)
  )
);

CREATE POLICY profiles_update_self_or_admin ON public.profiles
FOR UPDATE TO authenticated
USING (
  id = auth.uid()
  OR auth_user_id = auth.uid()
  OR (public.is_admin_role() AND tenant_id = public.current_tenant_id())
)
WITH CHECK (
  tenant_id = public.current_tenant_id()
);

-- Consent Records & Erasure Requests
CREATE POLICY consent_select ON public.consent_records
FOR SELECT TO authenticated
USING (
  student_id = auth.uid()
  OR (public.is_admin_role() AND public.tenant_visible(tenant_id))
);

CREATE POLICY consent_insert ON public.consent_records
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND (student_id = auth.uid() OR public.is_admin_role())
);

CREATE POLICY consent_update ON public.consent_records
FOR UPDATE TO authenticated
USING (
  tenant_id = public.current_tenant_id()
  AND (student_id = auth.uid() OR public.is_admin_role())
)
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND (student_id = auth.uid() OR public.is_admin_role())
);

CREATE POLICY erasure_select ON public.data_erasure_requests
FOR SELECT TO authenticated
USING (
  student_id = auth.uid()
  OR (public.is_admin_role() AND public.tenant_visible(tenant_id))
);

CREATE POLICY erasure_insert ON public.data_erasure_requests
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND student_id = auth.uid()
);

-- Student Skills & Skill Evidence
CREATE POLICY student_skills_select ON public.student_skills
FOR SELECT TO authenticated
USING (
  student_id = auth.uid()
  OR (public.is_admin_role() AND public.tenant_visible(tenant_id))
  OR (
    public.is_approved_recruiter()
    AND tenant_id = public.current_tenant_id()
    AND public.student_allows_recruiter(student_id, tenant_id)
  )
);

CREATE POLICY student_skills_insert ON public.student_skills
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND (student_id = auth.uid() OR public.is_admin_role())
);

CREATE POLICY student_skills_update ON public.student_skills
FOR UPDATE TO authenticated
USING (
  tenant_id = public.current_tenant_id()
  AND (student_id = auth.uid() OR public.is_admin_role())
)
WITH CHECK (
  tenant_id = public.current_tenant_id()
);

CREATE POLICY skill_evidence_select ON public.skill_evidence
FOR SELECT TO authenticated
USING (
  student_id = auth.uid()
  OR (public.is_admin_role() AND public.tenant_visible(tenant_id))
  OR (
    public.is_approved_recruiter()
    AND tenant_id = public.current_tenant_id()
    AND public.student_allows_recruiter(student_id, tenant_id)
  )
);

CREATE POLICY skill_evidence_insert ON public.skill_evidence
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND (student_id = auth.uid() OR public.is_admin_role())
);

-- Mock Questions, Attempts, Learning Paths, Workshops
CREATE POLICY mock_questions_select ON public.mock_questions
FOR SELECT TO authenticated
USING (
  public.tenant_visible(tenant_id)
  AND (approval_status = 'approved' OR public.is_admin_role())
);

CREATE POLICY mock_questions_admin_write ON public.mock_questions
FOR ALL TO authenticated
USING (public.is_admin_role() AND tenant_id = public.current_tenant_id())
WITH CHECK (public.is_admin_role() AND tenant_id = public.current_tenant_id());

CREATE POLICY mock_attempts_select ON public.mock_drive_attempts
FOR SELECT TO authenticated
USING (
  student_id = auth.uid()
  OR (public.is_admin_role() AND public.tenant_visible(tenant_id))
);

CREATE POLICY mock_attempts_insert ON public.mock_drive_attempts
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND (student_id = auth.uid() OR public.is_admin_role())
);

CREATE POLICY mock_attempts_update ON public.mock_drive_attempts
FOR UPDATE TO authenticated
USING (
  tenant_id = public.current_tenant_id()
  AND (student_id = auth.uid() OR public.is_admin_role())
)
WITH CHECK (tenant_id = public.current_tenant_id());

CREATE POLICY learning_paths_select ON public.learning_paths
FOR SELECT TO authenticated
USING (
  student_id = auth.uid()
  OR (public.is_admin_role() AND public.tenant_visible(tenant_id))
);

CREATE POLICY learning_paths_write ON public.learning_paths
FOR ALL TO authenticated
USING (
  tenant_id = public.current_tenant_id()
  AND (student_id = auth.uid() OR public.is_admin_role())
)
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND (student_id = auth.uid() OR public.is_admin_role())
);

CREATE POLICY workshop_cohorts_select ON public.workshop_cohorts
FOR SELECT TO authenticated
USING (public.tenant_visible(tenant_id));

CREATE POLICY workshop_cohorts_admin_write ON public.workshop_cohorts
FOR ALL TO authenticated
USING (public.is_admin_role() AND tenant_id = public.current_tenant_id())
WITH CHECK (public.is_admin_role() AND tenant_id = public.current_tenant_id());

-- Companies, JDs, Drives
CREATE POLICY companies_select ON public.companies
FOR SELECT TO authenticated
USING (public.tenant_visible(tenant_id));

CREATE POLICY companies_write ON public.companies
FOR ALL TO authenticated
USING (
  tenant_id = public.current_tenant_id()
  AND (public.is_admin_role() OR public.is_approved_recruiter())
)
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND (public.is_admin_role() OR public.is_approved_recruiter())
);

CREATE POLICY jds_select ON public.job_descriptions
FOR SELECT TO authenticated
USING (public.tenant_visible(tenant_id));

CREATE POLICY jds_write ON public.job_descriptions
FOR ALL TO authenticated
USING (
  tenant_id = public.current_tenant_id()
  AND (public.is_admin_role() OR public.is_approved_recruiter())
)
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND (public.is_admin_role() OR public.is_approved_recruiter())
);

CREATE POLICY drives_select ON public.drives
FOR SELECT TO authenticated
USING (public.tenant_visible(tenant_id));

CREATE POLICY drives_admin_write ON public.drives
FOR ALL TO authenticated
USING (public.is_admin_role() AND tenant_id = public.current_tenant_id())
WITH CHECK (public.is_admin_role() AND tenant_id = public.current_tenant_id());

-- Versioned Eligibility Rules, Evaluations, Appeals
CREATE POLICY rules_select ON public.eligibility_rules
FOR SELECT TO authenticated
USING (public.tenant_visible(tenant_id));

CREATE POLICY rules_admin_write ON public.eligibility_rules
FOR ALL TO authenticated
USING (public.is_admin_role() AND tenant_id = public.current_tenant_id())
WITH CHECK (public.is_admin_role() AND tenant_id = public.current_tenant_id());

CREATE POLICY evaluations_select ON public.eligibility_evaluations
FOR SELECT TO authenticated
USING (
  student_id = auth.uid()
  OR (public.is_admin_role() AND public.tenant_visible(tenant_id))
);

CREATE POLICY evaluations_admin_write ON public.eligibility_evaluations
FOR ALL TO authenticated
USING (public.is_admin_role() AND tenant_id = public.current_tenant_id())
WITH CHECK (public.is_admin_role() AND tenant_id = public.current_tenant_id());

CREATE POLICY appeals_select ON public.eligibility_appeals
FOR SELECT TO authenticated
USING (
  student_id = auth.uid()
  OR (public.is_admin_role() AND public.tenant_visible(tenant_id))
);

CREATE POLICY appeals_insert ON public.eligibility_appeals
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND student_id = auth.uid()
);

CREATE POLICY appeals_admin_update ON public.eligibility_appeals
FOR UPDATE TO authenticated
USING (public.is_admin_role() AND tenant_id = public.current_tenant_id())
WITH CHECK (public.is_admin_role() AND tenant_id = public.current_tenant_id());

-- Drive Applications
CREATE POLICY drive_apps_select ON public.drive_applications
FOR SELECT TO authenticated
USING (
  student_id = auth.uid()
  OR (public.is_admin_role() AND public.tenant_visible(tenant_id))
  OR (
    public.is_approved_recruiter()
    AND tenant_id = public.current_tenant_id()
    AND public.student_allows_recruiter(student_id, tenant_id)
  )
);

CREATE POLICY drive_apps_write ON public.drive_applications
FOR ALL TO authenticated
USING (
  tenant_id = public.current_tenant_id()
  AND (
    student_id = auth.uid()
    OR public.is_admin_role()
    OR (public.is_approved_recruiter() AND public.student_allows_recruiter(student_id, tenant_id))
  )
)
WITH CHECK (
  tenant_id = public.current_tenant_id()
);

-- HITL Agent Action Queue, Campaigns, Inbound Emails
CREATE POLICY hitl_select ON public.agent_action_queue
FOR SELECT TO authenticated
USING (
  (public.is_admin_role() AND public.tenant_visible(tenant_id))
  OR (public.is_approved_recruiter() AND tenant_id = public.current_tenant_id() AND action_type = 'propose_shortlist')
);

CREATE POLICY hitl_insert ON public.agent_action_queue
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = public.current_tenant_id()
  AND (public.is_admin_role() OR public.is_approved_recruiter())
);

CREATE POLICY hitl_admin_update ON public.agent_action_queue
FOR UPDATE TO authenticated
USING (public.is_admin_role() AND tenant_id = public.current_tenant_id())
WITH CHECK (public.is_admin_role() AND tenant_id = public.current_tenant_id());

CREATE POLICY mail_campaigns_admin ON public.mail_campaigns
FOR ALL TO authenticated
USING (public.is_admin_role() AND public.tenant_visible(tenant_id))
WITH CHECK (public.is_admin_role() AND tenant_id = public.current_tenant_id());

CREATE POLICY inbound_emails_admin ON public.inbound_recruiter_emails
FOR ALL TO authenticated
USING (public.is_admin_role() AND public.tenant_visible(tenant_id))
WITH CHECK (public.is_admin_role() AND tenant_id = public.current_tenant_id());

-- Audit Logs (append-only: SELECT for admin/own actor, INSERT within active tenant, NO UPDATE/DELETE)
CREATE POLICY audit_logs_select ON public.audit_logs
FOR SELECT TO authenticated
USING (
  (public.is_admin_role() AND public.tenant_visible(tenant_id))
  OR (tenant_id = public.current_tenant_id() AND actor_id = auth.uid())
);

CREATE POLICY audit_logs_insert ON public.audit_logs
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = public.current_tenant_id()
);
