export type PersonaKey =
  | 'rahul_student'
  | 'ananya_minor'
  | 'deshmukh_officer'
  | 'kulkarni_univ'
  | 'priya_recruiter'
  | 'aarav_tenant_b'
  | 'mehta_officer_b';

export interface DemoPersona {
  key: PersonaKey;
  email: string;
  name: string;
  role: string;
  roleLabel: string;
  tenantId: string;
  tenantName: string;
  redirectPath: string;
  highlight: string;
}

export const TENANT_A_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const TENANT_B_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
export const UNIVERSITY_ID = '11111111-1111-4111-8111-111111111111';

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    key: 'rahul_student',
    email: 'rahul.sharma@vppcoe.edu.in',
    name: 'Rahul Sharma',
    role: 'student',
    roleLabel: 'Student (COMPS · CGPA 8.45)',
    tenantId: TENANT_A_ID,
    tenantName: 'VPPCOE&VA',
    redirectPath: '/student',
    highlight: 'Verified skills, >365d expired Java, Docker gap, Mock Drive & DPDP Privacy',
  },
  {
    key: 'ananya_minor',
    email: 'ananya.desai@vppcoe.edu.in',
    name: 'Ananya Desai',
    role: 'student',
    roleLabel: 'Student (Under-18 Minor)',
    tenantId: TENANT_A_ID,
    tenantName: 'VPPCOE&VA',
    redirectPath: '/student/privacy',
    highlight: 'DPDP Act under-18 lock: behavioural profiling & recruiter visibility disabled',
  },
  {
    key: 'deshmukh_officer',
    email: 'prof.deshmukh@vppcoe.edu.in',
    name: 'Prof. Sanjay Deshmukh',
    role: 'tp_officer',
    roleLabel: 'T&P Officer',
    tenantId: TENANT_A_ID,
    tenantName: 'VPPCOE&VA',
    redirectPath: '/admin',
    highlight: 'Skill heatmap, HITL inbox, 4/5ths fairness alert, NAAC/NIRF & RLS leak test',
  },
  {
    key: 'kulkarni_univ',
    email: 'dean.kulkarni@mu.ac.in',
    name: 'Dr. Meera Kulkarni',
    role: 'university_admin',
    roleLabel: 'University Admin (MU Rollup)',
    tenantId: TENANT_A_ID,
    tenantName: 'University of Mumbai',
    redirectPath: '/admin',
    highlight: 'Cross-college university rollup view across Mumbai University campuses',
  },
  {
    key: 'priya_recruiter',
    email: 'priya.nair@razorpay.com',
    name: 'Priya Nair',
    role: 'recruiter',
    roleLabel: 'Recruiter (Razorpay)',
    tenantId: TENANT_A_ID,
    tenantName: 'VPPCOE&VA',
    redirectPath: '/recruiter',
    highlight: 'Verified-skill search with Match Reason Codes & clickable evidence proofs',
  },
  {
    key: 'aarav_tenant_b',
    email: 'aarav.patel@partnertech.edu.in',
    name: 'Aarav Patel',
    role: 'student',
    roleLabel: 'Student (Tenant B Isolated)',
    tenantId: TENANT_B_ID,
    tenantName: 'Partner Tech Institute',
    redirectPath: '/student',
    highlight: 'Isolated college tenant proving zero cross-tenant data visibility',
  },
  {
    key: 'mehta_officer_b',
    email: 'prof.mehta@partnertech.edu.in',
    name: 'Prof. Rakesh Mehta',
    role: 'tp_officer',
    roleLabel: 'T&P Officer (Tenant B)',
    tenantId: TENANT_B_ID,
    tenantName: 'Partner Tech Institute',
    redirectPath: '/admin',
    highlight: 'Tenant B T&P workspace isolated from VPPCOE&VA',
  },
];

export const DEMO_DEFAULT_PASSWORD = 'SkillLedger@2026!';
