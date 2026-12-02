import { createSupabaseServerClient } from './supabase/server';

export interface AuthenticatedProfile {
  id: string;
  auth_user_id: string | null;
  tenant_id: string;
  university_id: string;
  department_id: string | null;
  email: string;
  full_name: string;
  role: 'university_admin' | 'college_admin' | 'dept_hod' | 'tp_officer' | 'student' | 'recruiter';
  branch: string;
  batch_year: number;
  college_tier: string;
  gender: string;
  category: string;
  cgpa: number;
  active_backlogs: number;
  existing_offers: number;
  placement_status: string;
  offered_ctc_lpa: number | null;
  placed_company: string | null;
  is_minor: boolean;
  parental_consent_verified: boolean;
  parental_guardian_email: string | null;
  recruiter_approved: boolean;
  recruiter_company: string | null;
  github_username: string | null;
  leetcode_username: string | null;
  at_risk_flag: boolean;
  at_risk_reason: string | null;
  tenant?: {
    id: string;
    name: string;
    short_code: string;
    tier: string;
    city: string;
    naac_grade: string;
  } | null;
  university?: {
    id: string;
    name: string;
    short_code: string;
  } | null;
}

export function getDefaultRedirectForRole(role: string): string {
  if (role === 'student') return '/student';
  if (role === 'recruiter') return '/recruiter';
  return '/admin';
}

export function isAdminRole(role: string): boolean {
  return ['university_admin', 'college_admin', 'dept_hod', 'tp_officer'].includes(role);
}

export async function getAuthenticatedContext() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select(
      '*, tenant:tenants(id, name, short_code, tier, city, naac_grade), university:universities(id, name, short_code)'
    )
    .or(`id.eq.${user.id},auth_user_id.eq.${user.id}`)
    .maybeSingle();

  if (!profile) return null;

  return {
    supabase,
    user,
    profile: profile as AuthenticatedProfile,
  };
}
