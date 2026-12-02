-- SkillLedger Multi-Tenant Seed Data
-- Tenants:
--   Tenant A (VPPCOE&VA): aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa
--   Tenant B (Partner Tech Institute): bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb

BEGIN;

-- 1. University & Tenants
INSERT INTO public.universities (id, name, short_code, city)
VALUES ('11111111-1111-4111-8111-111111111111', 'University of Mumbai', 'MU', 'Mumbai')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.tenants (id, university_id, name, short_code, tier, city, naac_grade)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'VPPCOE&VA (Sion, Mumbai)', 'VPPCOE', 'Tier 2', 'Mumbai', 'A+'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'Partner Tech Institute', 'PTI', 'Tier 2', 'Thane', 'A')
ON CONFLICT (id) DO NOTHING;

-- 2. Departments
INSERT INTO public.departments (id, tenant_id, university_id, code, name, hod_name)
VALUES
  ('d1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'COMPS', 'Computer Engineering', 'Dr. Ashwini Joshi'),
  ('d1000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'IT', 'Information Technology', 'Prof. Vivek Sawant'),
  ('d1000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'AIDS', 'AI & Data Science', 'Dr. Kavita Iyer'),
  ('d1000000-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'EXTC', 'Electronics & Telecom', 'Prof. Milind Rao'),
  ('d2000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'COMPS', 'Computer Engineering', 'Prof. Sunita Naik'),
  ('d2000000-0000-4000-8000-000000000002', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'IT', 'Information Technology', 'Prof. Harish Kulkarni')
ON CONFLICT (id) DO NOTHING;

-- 3. 7 Real Supabase Auth Accounts (Password: SkillLedger@2026!)
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token,
  email_change_token_current, reauthentication_token, phone_change, phone_change_token
)
VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'rahul.sharma@vppcoe.edu.in',
    extensions.crypt('SkillLedger@2026!', extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"],"tenant_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","university_id":"11111111-1111-4111-8111-111111111111","role":"student"}'::jsonb,
    '{"full_name":"Rahul Sharma"}'::jsonb,
    now(), now(), '', '', '', '', '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'ananya.desai@vppcoe.edu.in',
    extensions.crypt('SkillLedger@2026!', extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"],"tenant_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","university_id":"11111111-1111-4111-8111-111111111111","role":"student"}'::jsonb,
    '{"full_name":"Ananya Desai"}'::jsonb,
    now(), now(), '', '', '', '', '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'prof.deshmukh@vppcoe.edu.in',
    extensions.crypt('SkillLedger@2026!', extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"],"tenant_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","university_id":"11111111-1111-4111-8111-111111111111","role":"tp_officer"}'::jsonb,
    '{"full_name":"Prof. Sanjay Deshmukh"}'::jsonb,
    now(), now(), '', '', '', '', '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'dean.kulkarni@mu.ac.in',
    extensions.crypt('SkillLedger@2026!', extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"],"tenant_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","university_id":"11111111-1111-4111-8111-111111111111","role":"university_admin"}'::jsonb,
    '{"full_name":"Dr. Meera Kulkarni"}'::jsonb,
    now(), now(), '', '', '', '', '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'priya.nair@razorpay.com',
    extensions.crypt('SkillLedger@2026!', extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"],"tenant_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","university_id":"11111111-1111-4111-8111-111111111111","role":"recruiter"}'::jsonb,
    '{"full_name":"Priya Nair"}'::jsonb,
    now(), now(), '', '', '', '', '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'aarav.patel@partnertech.edu.in',
    extensions.crypt('SkillLedger@2026!', extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"],"tenant_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","university_id":"11111111-1111-4111-8111-111111111111","role":"student"}'::jsonb,
    '{"full_name":"Aarav Patel"}'::jsonb,
    now(), now(), '', '', '', '', '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000007',
    'authenticated', 'authenticated', 'prof.mehta@partnertech.edu.in',
    extensions.crypt('SkillLedger@2026!', extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"],"tenant_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","university_id":"11111111-1111-4111-8111-111111111111","role":"tp_officer"}'::jsonb,
    '{"full_name":"Prof. Rakesh Mehta"}'::jsonb,
    now(), now(), '', '', '', '', '', '', '', ''
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
VALUES
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '{"sub":"00000000-0000-4000-8000-000000000001","email":"rahul.sharma@vppcoe.edu.in","email_verified":true,"phone_verified":false}'::jsonb, 'email', '00000000-0000-4000-8000-000000000001', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '{"sub":"00000000-0000-4000-8000-000000000002","email":"ananya.desai@vppcoe.edu.in","email_verified":true,"phone_verified":false}'::jsonb, 'email', '00000000-0000-4000-8000-000000000002', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000003', '{"sub":"00000000-0000-4000-8000-000000000003","email":"prof.deshmukh@vppcoe.edu.in","email_verified":true,"phone_verified":false}'::jsonb, 'email', '00000000-0000-4000-8000-000000000003', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', '{"sub":"00000000-0000-4000-8000-000000000004","email":"dean.kulkarni@mu.ac.in","email_verified":true,"phone_verified":false}'::jsonb, 'email', '00000000-0000-4000-8000-000000000004', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000005', '{"sub":"00000000-0000-4000-8000-000000000005","email":"priya.nair@razorpay.com","email_verified":true,"phone_verified":false}'::jsonb, 'email', '00000000-0000-4000-8000-000000000005', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000006', '{"sub":"00000000-0000-4000-8000-000000000006","email":"aarav.patel@partnertech.edu.in","email_verified":true,"phone_verified":false}'::jsonb, 'email', '00000000-0000-4000-8000-000000000006', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000007', '{"sub":"00000000-0000-4000-8000-000000000007","email":"prof.mehta@partnertech.edu.in","email_verified":true,"phone_verified":false}'::jsonb, 'email', '00000000-0000-4000-8000-000000000007', now(), now(), now())
ON CONFLICT (id) DO NOTHING;

-- 4. Profiles (7 Auth Personas + 23 Tenant A Students + 7 Tenant B Students)
INSERT INTO public.profiles (
  id, auth_user_id, tenant_id, university_id, department_id, email, full_name, role,
  branch, batch_year, college_tier, gender, category, cgpa, active_backlogs, existing_offers,
  placement_status, offered_ctc_lpa, placed_company, is_minor, parental_consent_verified,
  parental_guardian_email, recruiter_approved, recruiter_company, github_username, leetcode_username
)
VALUES
  -- Auth Personas
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'rahul.sharma@vppcoe.edu.in', 'Rahul Sharma', 'student', 'COMPS', 2027, 'Tier 2', 'Male', 'General', 8.45, 0, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'octocat', 'rahul_sharma_dev'),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000002', 'ananya.desai@vppcoe.edu.in', 'Ananya Desai', 'student', 'IT', 2028, 'Tier 2', 'Female', 'General', 8.90, 0, 0, 'unplaced', NULL, NULL, true, false, 'suresh.desai@example.com', false, NULL, 'ananya-d', 'ananya_lc'),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'prof.deshmukh@vppcoe.edu.in', 'Prof. Sanjay Deshmukh', 'tp_officer', 'COMPS', 2027, 'Tier 2', 'Male', 'General', 0, 0, 0, 'opted_out', NULL, NULL, false, false, NULL, false, NULL, NULL, NULL),
  ('00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', NULL, 'dean.kulkarni@mu.ac.in', 'Dr. Meera Kulkarni', 'university_admin', 'COMPS', 2027, 'Tier 2', 'Female', 'General', 0, 0, 0, 'opted_out', NULL, NULL, false, false, NULL, false, NULL, NULL, NULL),
  ('00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000005', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', NULL, 'priya.nair@razorpay.com', 'Priya Nair', 'recruiter', 'COMPS', 2027, 'Tier 2', 'Female', 'General', 0, 0, 0, 'opted_out', NULL, NULL, false, false, NULL, true, 'Razorpay', NULL, NULL),
  ('00000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000006', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'd2000000-0000-4000-8000-000000000001', 'aarav.patel@partnertech.edu.in', 'Aarav Patel', 'student', 'COMPS', 2027, 'Tier 2', 'Male', 'OBC', 8.10, 0, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'aarav-p', 'aarav_lc'),
  ('00000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000007', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'd2000000-0000-4000-8000-000000000001', 'prof.mehta@partnertech.edu.in', 'Prof. Rakesh Mehta', 'tp_officer', 'COMPS', 2027, 'Tier 2', 'Male', 'General', 0, 0, 0, 'opted_out', NULL, NULL, false, false, NULL, false, NULL, NULL, NULL),

  -- Tenant A: 23 Additional Diverse Students (25 total with Rahul & Ananya)
  ('00000000-0000-4000-8000-000000000101', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'sneha.kulkarni@vppcoe.edu.in', 'Sneha Kulkarni', 'student', 'COMPS', 2027, 'Tier 2', 'Female', 'General', 9.12, 0, 1, 'placed', 16.50, 'Razorpay', false, false, NULL, false, NULL, 'sneha-k', 'sneha_lc'),
  ('00000000-0000-4000-8000-000000000102', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'rohan.verma@vppcoe.edu.in', 'Rohan Verma', 'student', 'COMPS', 2027, 'Tier 2', 'Male', 'OBC', 8.78, 0, 1, 'placed', 14.00, 'Juspay', false, false, NULL, false, NULL, 'rohan-v', 'rohan_lc'),
  ('00000000-0000-4000-8000-000000000103', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'ishita.sawant@vppcoe.edu.in', 'Ishita Sawant', 'student', 'COMPS', 2027, 'Tier 2', 'Female', 'General', 8.65, 0, 1, 'placed', 12.50, 'Razorpay', false, false, NULL, false, NULL, 'ishita-s', 'ishita_lc'),
  ('00000000-0000-4000-8000-000000000104', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'arjun.nair@vppcoe.edu.in', 'Arjun Nair', 'student', 'COMPS', 2027, 'Tier 2', 'Male', 'General', 8.32, 0, 0, 'shortlisted', NULL, NULL, false, false, NULL, false, NULL, 'arjun-n', 'arjun_lc'),
  ('00000000-0000-4000-8000-000000000105', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'meera.iyer@vppcoe.edu.in', 'Meera Iyer', 'student', 'COMPS', 2027, 'Tier 2', 'Female', 'EWS', 8.85, 0, 1, 'placed', 18.00, 'Juspay', false, false, NULL, false, NULL, 'meera-i', 'meera_lc'),
  ('00000000-0000-4000-8000-000000000106', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'kabir.shaikh@vppcoe.edu.in', 'Kabir Shaikh', 'student', 'COMPS', 2027, 'Tier 2', 'Male', 'General', 7.95, 0, 1, 'placed', 9.00, 'TCS Digital', false, false, NULL, false, NULL, 'kabir-s', 'kabir_lc'),
  ('00000000-0000-4000-8000-000000000107', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'devika.bhatt@vppcoe.edu.in', 'Devika Bhatt', 'student', 'COMPS', 2027, 'Tier 2', 'Female', 'General', 8.20, 0, 0, 'shortlisted', NULL, NULL, false, false, NULL, false, NULL, 'devika-b', 'devika_lc'),
  ('00000000-0000-4000-8000-000000000108', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'omkar.jadhav@vppcoe.edu.in', 'Omkar Jadhav', 'student', 'COMPS', 2027, 'Tier 2', 'Male', 'SC', 7.60, 0, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'omkar-j', 'omkar_lc'),
  ('00000000-0000-4000-8000-000000000109', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000002', 'tanvi.joshi@vppcoe.edu.in', 'Tanvi Joshi', 'student', 'IT', 2027, 'Tier 2', 'Female', 'General', 8.55, 0, 1, 'placed', 11.20, 'LTIMindtree', false, false, NULL, false, NULL, 'tanvi-j', 'tanvi_lc'),
  ('00000000-0000-4000-8000-000000000110', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000002', 'vivek.kamat@vppcoe.edu.in', 'Vivek Kamat', 'student', 'IT', 2027, 'Tier 2', 'Male', 'General', 8.15, 0, 1, 'placed', 9.50, 'TCS Digital', false, false, NULL, false, NULL, 'vivek-k', 'vivek_lc'),
  ('00000000-0000-4000-8000-000000000111', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000002', 'riya.menon@vppcoe.edu.in', 'Riya Menon', 'student', 'IT', 2027, 'Tier 2', 'Female', 'General', 8.40, 0, 0, 'shortlisted', NULL, NULL, false, false, NULL, false, NULL, 'riya-m', 'riya_lc'),
  ('00000000-0000-4000-8000-000000000112', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000002', 'siddharth.more@vppcoe.edu.in', 'Siddharth More', 'student', 'IT', 2027, 'Tier 2', 'Male', 'OBC', 7.45, 1, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'sid-m', 'sid_lc'),
  ('00000000-0000-4000-8000-000000000113', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000002', 'pooja.patil@vppcoe.edu.in', 'Pooja Patil', 'student', 'IT', 2027, 'Tier 2', 'Female', 'OBC', 7.80, 0, 1, 'placed', 7.50, 'LTIMindtree', false, false, NULL, false, NULL, 'pooja-p', 'pooja_lc'),
  ('00000000-0000-4000-8000-000000000114', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000002', 'aditya.rane@vppcoe.edu.in', 'Aditya Rane', 'student', 'IT', 2027, 'Tier 2', 'Male', 'General', 8.05, 0, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'aditya-r', 'aditya_lc'),
  ('00000000-0000-4000-8000-000000000115', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000003', 'nisha.bansal@vppcoe.edu.in', 'Nisha Bansal', 'student', 'AIDS', 2027, 'Tier 2', 'Female', 'EWS', 8.92, 0, 1, 'placed', 15.00, 'Razorpay', false, false, NULL, false, NULL, 'nisha-b', 'nisha_lc'),
  ('00000000-0000-4000-8000-000000000116', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000003', 'pranav.gokhale@vppcoe.edu.in', 'Pranav Gokhale', 'student', 'AIDS', 2027, 'Tier 2', 'Male', 'General', 8.60, 0, 1, 'placed', 13.50, 'Juspay', false, false, NULL, false, NULL, 'pranav-g', 'pranav_lc'),
  ('00000000-0000-4000-8000-000000000117', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000003', 'kiran.chavan@vppcoe.edu.in', 'Kiran Chavan', 'student', 'AIDS', 2027, 'Tier 2', 'Non-Binary', 'SC', 7.90, 0, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'kiran-c', 'kiran_lc'),
  ('00000000-0000-4000-8000-000000000118', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000003', 'yash.salvi@vppcoe.edu.in', 'Yash Salvi', 'student', 'AIDS', 2027, 'Tier 2', 'Male', 'OBC', 7.35, 0, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'yash-s', 'yash_lc'),
  ('00000000-0000-4000-8000-000000000119', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000003', 'diya.shetty@vppcoe.edu.in', 'Diya Shetty', 'student', 'AIDS', 2027, 'Tier 2', 'Female', 'General', 8.70, 0, 0, 'higher_studies', NULL, NULL, false, false, NULL, false, NULL, 'diya-s', 'diya_lc'),
  ('00000000-0000-4000-8000-000000000120', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000004', 'manas.tiwari@vppcoe.edu.in', 'Manas Tiwari', 'student', 'EXTC', 2027, 'Tier 2', 'Male', 'General', 7.65, 0, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'manas-t', 'manas_lc'),
  ('00000000-0000-4000-8000-000000000121', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000004', 'shruti.naik@vppcoe.edu.in', 'Shruti Naik', 'student', 'EXTC', 2027, 'Tier 2', 'Female', 'ST', 7.20, 1, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'shruti-n', 'shruti_lc'),
  ('00000000-0000-4000-8000-000000000122', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000004', 'harsh.kale@vppcoe.edu.in', 'Harsh Kale', 'student', 'EXTC', 2027, 'Tier 2', 'Male', 'SC', 6.95, 2, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'harsh-k', 'harsh_lc'),
  ('00000000-0000-4000-8000-000000000123', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000004', 'aarti.pawar@vppcoe.edu.in', 'Aarti Pawar', 'student', 'EXTC', 2027, 'Tier 2', 'Female', 'OBC', 7.85, 0, 1, 'placed', 6.50, 'LTIMindtree', false, false, NULL, false, NULL, 'aarti-p', 'aarti_lc'),

  -- Tenant B: 7 Additional Isolated Students (8 total with Aarav Patel)
  ('00000000-0000-4000-8000-000000000201', NULL, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'd2000000-0000-4000-8000-000000000001', 'neha.gupta@partnertech.edu.in', 'Neha Gupta', 'student', 'COMPS', 2027, 'Tier 2', 'Female', 'General', 8.70, 0, 1, 'placed', 11.00, 'Acme Cloud Corp', false, false, NULL, false, NULL, 'neha-g', 'neha_lc'),
  ('00000000-0000-4000-8000-000000000202', NULL, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'd2000000-0000-4000-8000-000000000001', 'rohit.singh@partnertech.edu.in', 'Rohit Singh', 'student', 'COMPS', 2027, 'Tier 2', 'Male', 'General', 7.90, 0, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'rohit-s', 'rohit_lc'),
  ('00000000-0000-4000-8000-000000000203', NULL, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'd2000000-0000-4000-8000-000000000001', 'kavya.rao@partnertech.edu.in', 'Kavya Rao', 'student', 'COMPS', 2027, 'Tier 2', 'Female', 'OBC', 8.40, 0, 1, 'placed', 10.50, 'Acme Cloud Corp', false, false, NULL, false, NULL, 'kavya-r', 'kavya_lc'),
  ('00000000-0000-4000-8000-000000000204', NULL, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'd2000000-0000-4000-8000-000000000002', 'varun.kapoor@partnertech.edu.in', 'Varun Kapoor', 'student', 'IT', 2027, 'Tier 2', 'Male', 'General', 7.50, 0, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'varun-k', 'varun_lc'),
  ('00000000-0000-4000-8000-000000000205', NULL, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'd2000000-0000-4000-8000-000000000002', 'simran.kaur@partnertech.edu.in', 'Simran Kaur', 'student', 'IT', 2027, 'Tier 2', 'Female', 'General', 8.30, 0, 0, 'shortlisted', NULL, NULL, false, false, NULL, false, NULL, 'simran-k', 'simran_lc'),
  ('00000000-0000-4000-8000-000000000206', NULL, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'd2000000-0000-4000-8000-000000000002', 'nikhil.das@partnertech.edu.in', 'Nikhil Das', 'student', 'IT', 2027, 'Tier 2', 'Male', 'SC', 7.10, 1, 0, 'unplaced', NULL, NULL, false, false, NULL, false, NULL, 'nikhil-d', 'nikhil_lc'),
  ('00000000-0000-4000-8000-000000000207', NULL, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'd2000000-0000-4000-8000-000000000002', 'tara.bose@partnertech.edu.in', 'Tara Bose', 'student', 'IT', 2027, 'Tier 2', 'Female', 'General', 8.55, 0, 1, 'placed', 9.80, 'Acme Cloud Corp', false, false, NULL, false, NULL, 'tara-b', 'tara_lc')
ON CONFLICT (id) DO NOTHING;

-- 5. DPDP Consent Records
INSERT INTO public.consent_records (tenant_id, student_id, purpose, status, purpose_description, granted_at, revoked_at)
VALUES
  -- Rahul Sharma (all granted)
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', 'github_ingestion', 'granted', 'Read-only scan of public GitHub repositories, languages, and commit cadence for skill verification.', now() - interval '15 days', NULL),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', 'leetcode_ingestion', 'granted', 'Read-only import of public LeetCode problem counts and algorithmic topic mastery.', now() - interval '15 days', NULL),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', 'ai_profiling', 'granted', 'Generate personalized skill-gap explanations, mock interview feedback, and learning paths.', now() - interval '15 days', NULL),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', 'recruiter_visibility', 'granted', 'Allow officer-approved campus recruiters to view verified skills and evidence links.', now() - interval '15 days', NULL),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', 'placement_analytics', 'granted', 'Include readiness telemetry in aggregate cohort analytics and early support screening.', now() - interval '15 days', NULL),
  -- Ananya Desai (Minor without parental consent: AI/analytics/recruiter revoked)
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000002', 'github_ingestion', 'granted', 'Read-only scan of public GitHub repositories.', now() - interval '10 days', NULL),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000002', 'leetcode_ingestion', 'revoked', 'Read-only import of LeetCode stats.', NULL, now() - interval '10 days'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000002', 'ai_profiling', 'revoked', 'Disabled under DPDP Act 2023 until verifiable parental consent is confirmed.', NULL, now() - interval '10 days'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000002', 'recruiter_visibility', 'revoked', 'Disabled for minors lacking parental consent.', NULL, now() - interval '10 days'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000002', 'placement_analytics', 'revoked', 'Behavioural monitoring strictly disabled for under-18 students.', NULL, now() - interval '10 days')
ON CONFLICT (student_id, purpose) DO NOTHING;

-- Grant recruiter_visibility and placement_analytics for adult Tenant A & Tenant B students (except student 112 & 122 revoked to verify DPDP recruiter filter)
INSERT INTO public.consent_records (tenant_id, student_id, purpose, status, purpose_description, granted_at, revoked_at)
SELECT
  p.tenant_id,
  p.id,
  purpose_tbl.purpose,
  CASE
    WHEN p.id IN ('00000000-0000-4000-8000-000000000112', '00000000-0000-4000-8000-000000000122')
      AND purpose_tbl.purpose = 'recruiter_visibility' THEN 'revoked'
    ELSE 'granted'
  END,
  'Campus placement consent record under DPDP Act 2023',
  now() - interval '20 days',
  CASE
    WHEN p.id IN ('00000000-0000-4000-8000-000000000112', '00000000-0000-4000-8000-000000000122')
      AND purpose_tbl.purpose = 'recruiter_visibility' THEN now() - interval '5 days'
    ELSE NULL
  END
FROM public.profiles p
CROSS JOIN (VALUES ('recruiter_visibility'), ('placement_analytics'), ('ai_profiling')) AS purpose_tbl(purpose)
WHERE p.role = 'student'
  AND p.id NOT IN ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002')
ON CONFLICT (student_id, purpose) DO NOTHING;

-- 6. ESCO / O*NET / NSQF Skills Taxonomy (18 skills)
INSERT INTO public.skills_taxonomy (id, slug, name, category, esco_uri, esco_code, onet_code, nsqf_level, description)
VALUES
  ('71000000-0000-4000-8000-000000000001', 'typescript', 'TypeScript', 'Frontend', 'http://data.europa.eu/esco/skill/typescript', 'ESCO-ICT-TS-401', '15-1252.00', 6, 'Statically typed JavaScript for large-scale full-stack applications.'),
  ('71000000-0000-4000-8000-000000000002', 'react', 'React', 'Frontend', 'http://data.europa.eu/esco/skill/react', 'ESCO-ICT-RCT-402', '15-1254.00', 6, 'Component-based declarative web UI engineering.'),
  ('71000000-0000-4000-8000-000000000003', 'nextjs', 'Next.js', 'Frontend', 'http://data.europa.eu/esco/skill/nextjs', 'ESCO-ICT-NXJ-403', '15-1254.00', 6, 'Server-rendered and App Router React web architecture.'),
  ('71000000-0000-4000-8000-000000000004', 'nodejs', 'Node.js', 'Backend', 'http://data.europa.eu/esco/skill/nodejs', 'ESCO-ICT-NOD-404', '15-1252.00', 6, 'Event-driven backend services and REST/GraphQL APIs.'),
  ('71000000-0000-4000-8000-000000000005', 'postgresql', 'PostgreSQL', 'Data & SQL', 'http://data.europa.eu/esco/skill/postgresql', 'ESCO-ICT-PG-405', '15-1242.00', 6, 'Relational schema modeling, indexing, transactions, and RLS security.'),
  ('71000000-0000-4000-8000-000000000006', 'sql', 'SQL & Relational Modeling', 'Data & SQL', 'http://data.europa.eu/esco/skill/sql', 'ESCO-ICT-SQL-406', '15-1242.00', 5, 'Complex joins, window functions, normalization, and query optimization.'),
  ('71000000-0000-4000-8000-000000000007', 'python', 'Python', 'Backend', 'http://data.europa.eu/esco/skill/python', 'ESCO-ICT-PY-407', '15-1252.00', 5, 'Backend scripting, data processing, and service automation.'),
  ('71000000-0000-4000-8000-000000000008', 'java', 'Java', 'Backend', 'http://data.europa.eu/esco/skill/java', 'ESCO-ICT-JV-408', '15-1252.00', 5, 'Enterprise object-oriented backend development and JVM concurrency.'),
  ('71000000-0000-4000-8000-000000000009', 'cpp', 'C++', 'CS Fundamentals', 'http://data.europa.eu/esco/skill/cpp', 'ESCO-ICT-CPP-409', '15-1252.00', 5, 'Memory-conscious systems programming and STL algorithms.'),
  ('71000000-0000-4000-8000-000000000010', 'docker', 'Docker & Containers', 'Cloud & DevOps', 'http://data.europa.eu/esco/skill/docker', 'ESCO-ICT-DCK-410', '15-1244.00', 6, 'Containerized builds, multi-stage Dockerfiles, and reproducible deployments.'),
  ('71000000-0000-4000-8000-000000000011', 'kubernetes', 'Kubernetes', 'Cloud & DevOps', 'http://data.europa.eu/esco/skill/kubernetes', 'ESCO-ICT-K8S-411', '15-1244.00', 7, 'Container orchestration, health probes, and horizontal autoscaling.'),
  ('71000000-0000-4000-8000-000000000012', 'aws', 'Cloud Infrastructure (AWS)', 'Cloud & DevOps', 'http://data.europa.eu/esco/skill/aws', 'ESCO-ICT-AWS-412', '15-1241.00', 6, 'IAM, compute, object storage, and VPC deployment primitives.'),
  ('71000000-0000-4000-8000-000000000013', 'dsa', 'Data Structures & Algorithms', 'CS Fundamentals', 'http://data.europa.eu/esco/skill/algorithms', 'ESCO-ICT-DSA-413', '15-1252.00', 6, 'Asymptotic analysis, graphs, trees, dynamic programming, and problem solving.'),
  ('71000000-0000-4000-8000-000000000014', 'system-design', 'System Design & Scalability', 'CS Fundamentals', 'http://data.europa.eu/esco/skill/system-design', 'ESCO-ICT-SYS-414', '15-1252.00', 7, 'Distributed caching, queues, sharding, and fault-tolerant service design.'),
  ('71000000-0000-4000-8000-000000000015', 'git', 'Git & Version Control', 'Cloud & DevOps', 'http://data.europa.eu/esco/skill/git', 'ESCO-ICT-GIT-415', '15-1252.00', 4, 'Branching workflows, pull request reviews, and commit hygiene.'),
  ('71000000-0000-4000-8000-000000000016', 'rest-api', 'REST & API Security', 'Backend', 'http://data.europa.eu/esco/skill/rest-api', 'ESCO-ICT-API-416', '15-1252.00', 6, 'OpenAPI contracts, JWT/OAuth2 auth, rate limiting, and validation.'),
  ('71000000-0000-4000-8000-000000000017', 'machine-learning', 'Applied Machine Learning', 'AI & ML', 'http://data.europa.eu/esco/skill/ml', 'ESCO-ICT-ML-417', '15-2051.00', 7, 'Supervised modeling, feature engineering, and validation metrics.'),
  ('71000000-0000-4000-8000-000000000018', 'testing', 'Automated Testing & QA', 'Backend', 'http://data.europa.eu/esco/skill/testing', 'ESCO-ICT-TST-418', '15-1253.00', 5, 'Unit, integration, and security regression testing with Vitest/Playwright.')
ON CONFLICT (slug) DO NOTHING;

-- 7. Rahul Sharma's Detailed Skill Graph + Evidence (Verified, Expired >365d, Evidence-Linked, Claimed)
INSERT INTO public.student_skills (id, tenant_id, student_id, taxonomy_id, status, proficiency_score, confidence_rationale, last_verified_at, expires_at)
VALUES
  ('81000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000001', 'verified', 88, 'Verified via 2 TypeScript GitHub repositories with coherent 42-commit history.', now() - interval '28 days', now() + interval '337 days'),
  ('81000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000002', 'verified', 85, 'Verified via Next.js campus portal frontend and lab assessment.', now() - interval '35 days', now() + interval '330 days'),
  ('81000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000004', 'verified', 82, 'Verified via REST API backend repository & faculty lab review.', now() - interval '40 days', now() + interval '325 days'),
  ('81000000-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000005', 'verified', 84, 'Verified via SQL Indexing Intensive Workshop assessment + RLS schema project.', now() - interval '18 days', now() + interval '347 days'),
  ('81000000-0000-4000-8000-000000000005', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000013', 'verified', 80, 'Verified via 165 LeetCode problems solved across Arrays, Trees, and DP.', now() - interval '12 days', now() + interval '353 days'),
  ('81000000-0000-4000-8000-000000000006', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000008', 'expired', 65, 'Java coursework proof is 410 days old (>365-day policy); refresh evidence to re-verify.', now() - interval '410 days', now() - interval '45 days'),
  ('81000000-0000-4000-8000-000000000007', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000014', 'evidence_linked', 72, 'Hackathon architecture submission linked; awaiting final mentor verification.', NULL, NULL),
  ('81000000-0000-4000-8000-000000000008', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000010', 'claimed', 40, 'Self-claimed only; attach Dockerfile/lab/project proof to verify for Razorpay & Juspay.', NULL, NULL),
  -- Ananya Desai (Minor)
  ('81000000-0000-4000-8000-000000000009', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000007', 'verified', 86, 'Verified via Python college data-structures lab repository.', now() - interval '25 days', now() + interval '340 days'),
  ('81000000-0000-4000-8000-000000000010', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000006', 'verified', 82, 'Verified via DBMS lab assignment & SQL workshop score.', now() - interval '18 days', now() + interval '347 days'),
  -- Aarav Patel (Tenant B - isolated!)
  ('82000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '00000000-0000-4000-8000-000000000006', '71000000-0000-4000-8000-000000000001', 'verified', 81, 'Verified TypeScript capstone in Partner Tech Institute.', now() - interval '20 days', now() + interval '345 days'),
  ('82000000-0000-4000-8000-000000000002', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '00000000-0000-4000-8000-000000000006', '71000000-0000-4000-8000-000000000010', 'verified', 78, 'Verified Docker lab submission in Partner Tech Institute.', now() - interval '14 days', now() + interval '351 days')
ON CONFLICT (student_id, taxonomy_id) DO NOTHING;

INSERT INTO public.skill_evidence (id, tenant_id, student_id, student_skill_id, source_type, title, source_url, evidence_date, metadata_json, verifier_name, is_valid)
VALUES
  ('91000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000001', 'github_repo', 'campus-ledger-ts (42 commits across 9 weeks)', 'https://github.com/octocat/Hello-World', now() - interval '28 days', '{"commits":42,"primaryLanguage":"TypeScript","commitCoherence":"steady_multi_week"}'::jsonb, 'GitHub REST Ingestor', true),
  ('91000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000002', 'lab_submission', 'Web Engineering Lab 04: Component State & Routing', 'https://vppcoe.edu.in/labs/web-04/rahul', now() - interval '35 days', '{"score":92,"maxScore":100}'::jsonb, 'Prof. Vivek Sawant', true),
  ('91000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000003', 'github_repo', 'placement-webhook-service (Node + Express)', 'https://github.com/octocat/Spoon-Knife', now() - interval '40 days', '{"commits":24,"primaryLanguage":"JavaScript"}'::jsonb, 'GitHub REST Ingestor', true),
  ('91000000-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000004', 'mentor_attestation', 'SQL Indexing Intensive & Multi-Tenant RLS Lab Sign-off', 'https://vppcoe.edu.in/workshops/sql-intensive/rahul', now() - interval '18 days', '{"postWorkshopScore":84}'::jsonb, 'Dr. Ashwini Joshi', true),
  ('91000000-0000-4000-8000-000000000005', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000005', 'leetcode_stats', 'LeetCode Profile: 165 Solved (72 Easy, 78 Med, 15 Hard)', 'https://leetcode.com/rahul_sharma_dev', now() - interval '12 days', '{"totalSolved":165,"easy":72,"medium":78,"hard":15}'::jsonb, 'LeetCode GraphQL Ingestor', true),
  ('91000000-0000-4000-8000-000000000006', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000006', 'certificate', 'Java OOP Semester IV Practical Exam', 'https://vppcoe.edu.in/exams/java-sem4/rahul', now() - interval '410 days', '{"expiredReason":"Older than 365 days"}'::jsonb, 'Exam Cell', true),
  ('91000000-0000-4000-8000-000000000007', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000007', 'hackathon', 'Quasar Regional Prototype Architecture Diagram', 'https://devfolio.co/projects/sample-ledger', now() - interval '10 days', '{"teamSize":4}'::jsonb, NULL, true),
  ('91000000-0000-4000-8000-000000000008', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000002', '81000000-0000-4000-8000-000000000009', 'lab_submission', 'Python Data Lab 03', 'https://vppcoe.edu.in/labs/py-03/ananya', now() - interval '25 days', '{"score":90}'::jsonb, 'Prof. Vivek Sawant', true),
  ('91000000-0000-4000-8000-000000000009', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000002', '81000000-0000-4000-8000-000000000010', 'lab_submission', 'DBMS SQL Query Lab', 'https://vppcoe.edu.in/labs/sql-02/ananya', now() - interval '18 days', '{"score":88}'::jsonb, 'Prof. Vivek Sawant', true),
  ('92000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '00000000-0000-4000-8000-000000000006', '82000000-0000-4000-8000-000000000001', 'github_repo', 'pti-ts-capstone', 'https://github.com/octocat/Hello-World', now() - interval '20 days', '{"commits":19}'::jsonb, 'GitHub REST Ingestor', true),
  ('92000000-0000-4000-8000-000000000002', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '00000000-0000-4000-8000-000000000006', '82000000-0000-4000-8000-000000000002', 'lab_submission', 'Container Deployment Practical', 'https://partnertech.edu.in/labs/docker/aarav', now() - interval '14 days', '{"score":86}'::jsonb, 'Prof. Sunita Naik', true)
ON CONFLICT (id) DO NOTHING;

-- Cohort Skills for other Tenant A students (high SQL/React/DSA, deliberately sparse Docker ~12% to show industry gap!)
INSERT INTO public.student_skills (tenant_id, student_id, taxonomy_id, status, proficiency_score, confidence_rationale, last_verified_at, expires_at)
SELECT
  p.tenant_id,
  p.id,
  t.id,
  CASE
    WHEN t.slug = 'docker' AND p.id IN ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000105') THEN 'verified'
    WHEN t.slug = 'docker' THEN 'claimed'
    WHEN t.slug IN ('sql', 'postgresql', 'dsa') AND p.cgpa >= 7.60 THEN 'verified'
    WHEN t.slug IN ('typescript', 'react', 'nodejs') AND p.branch IN ('COMPS', 'IT') AND p.cgpa >= 7.80 THEN 'verified'
    WHEN t.slug = 'python' AND p.branch = 'AIDS' THEN 'verified'
    ELSE 'claimed'
  END,
  CASE WHEN p.cgpa >= 8.5 THEN 88 WHEN p.cgpa >= 7.8 THEN 78 ELSE 62 END,
  'Cohort verification record linked to lab/workshop/GitHub artifact.',
  now() - interval '21 days',
  now() + interval '344 days'
FROM public.profiles p
JOIN public.skills_taxonomy t ON t.slug IN ('typescript', 'react', 'nodejs', 'postgresql', 'sql', 'python', 'dsa', 'docker')
WHERE p.role = 'student'
  AND p.tenant_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  AND p.id NOT IN ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002')
  AND (
    t.slug IN ('sql', 'dsa', 'postgresql', 'docker')
    OR (t.slug IN ('typescript', 'react', 'nodejs') AND p.branch IN ('COMPS', 'IT'))
    OR (t.slug = 'python' AND p.branch IN ('AIDS', 'COMPS'))
  )
ON CONFLICT (student_id, taxonomy_id) DO NOTHING;

-- Attach proof records for all verified skills created above so "No Proof = Never Verified" invariant holds 100% in DB!
INSERT INTO public.skill_evidence (tenant_id, student_id, student_skill_id, source_type, title, source_url, evidence_date, verifier_name, is_valid)
SELECT
  ss.tenant_id,
  ss.student_id,
  ss.id,
  'lab_submission',
  'Verified Departmental Practical & Workshop Assessment',
  'https://vppcoe.edu.in/evidence/' || ss.id::text,
  COALESCE(ss.last_verified_at, now() - interval '20 days'),
  'Department Assessment Panel',
  true
FROM public.student_skills ss
WHERE ss.status = 'verified'
  AND NOT EXISTS (
    SELECT 1 FROM public.skill_evidence se WHERE se.student_skill_id = ss.id
  );

-- Also seed verified skills + evidence for Tenant B students
INSERT INTO public.student_skills (tenant_id, student_id, taxonomy_id, status, proficiency_score, confidence_rationale, last_verified_at, expires_at)
SELECT
  p.tenant_id, p.id, t.id, 'verified', 80, 'Partner Tech verified lab skill.', now() - interval '15 days', now() + interval '350 days'
FROM public.profiles p
JOIN public.skills_taxonomy t ON t.slug IN ('typescript', 'sql', 'dsa', 'docker')
WHERE p.tenant_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
  AND p.role = 'student'
  AND p.id <> '00000000-0000-4000-8000-000000000006'
ON CONFLICT (student_id, taxonomy_id) DO NOTHING;

INSERT INTO public.skill_evidence (tenant_id, student_id, student_skill_id, source_type, title, source_url, evidence_date, verifier_name, is_valid)
SELECT
  ss.tenant_id, ss.student_id, ss.id, 'lab_submission', 'Partner Tech Practical Verification',
  'https://partnertech.edu.in/evidence/' || ss.id::text, COALESCE(ss.last_verified_at, now() - interval '15 days'),
  'Prof. Sunita Naik', true
FROM public.student_skills ss
WHERE ss.tenant_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
  AND NOT EXISTS (SELECT 1 FROM public.skill_evidence se WHERE se.student_skill_id = ss.id);

-- 8. Mock Questions: 32 Aptitude + 4 Coding + 6 Interview (Tenant A & Tenant B)
INSERT INTO public.mock_questions (tenant_id, round_type, topic, difficulty, prompt, options_json, correct_option, is_ai_generated, approval_status)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'DSA Complexity', 'easy', 'What is the worst-case time complexity of binary search on a sorted array of n elements?', '["O(1)","O(log n)","O(n)","O(n log n)"]'::jsonb, 'O(log n)', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'SQL & DBMS', 'medium', 'Which PostgreSQL isolation level prevents dirty reads and non-repeatable reads while allowing phantom reads only under serializability anomalies?', '["Read Uncommitted","Read Committed","Repeatable Read","Read Only"]'::jsonb, 'Repeatable Read', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Operating Systems', 'medium', 'Which CPU scheduling algorithm can cause starvation of long processes when short jobs arrive continuously?', '["Round Robin","FCFS","Shortest Remaining Time First","Multilevel Queue with aging"]'::jsonb, 'Shortest Remaining Time First', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Computer Networks', 'easy', 'Which HTTP status code indicates a request succeeded and created a new resource on the server?', '["200 OK","201 Created","204 No Content","304 Not Modified"]'::jsonb, '201 Created', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Quantitative', 'medium', 'A train 180 m long passes a pole in 9 seconds. What is its speed in km/hr?', '["60 km/hr","68 km/hr","72 km/hr","80 km/hr"]'::jsonb, '72 km/hr', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Quantitative', 'medium', 'If 20% of a batch of 150 students are placed in Phase 1 and 25% of the remaining in Phase 2, how many remain unplaced?', '["85","90","96","100"]'::jsonb, '90', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Logical Reasoning', 'easy', 'In a sequence 3, 7, 15, 31, 63, what is the next term?', '["95","112","127","128"]'::jsonb, '127', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'SQL & DBMS', 'medium', 'Which SQL clause filters grouped aggregate rows after GROUP BY is evaluated?', '["WHERE","HAVING","DISTINCT","ORDER BY"]'::jsonb, 'HAVING', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'DSA', 'medium', 'Which data structure supports O(1) amortized lookup and O(1) insertion on average?', '["AVL Tree","Min Heap","Hash Table","Skip List"]'::jsonb, 'Hash Table', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Networking', 'medium', 'Which protocol maps an IPv4 address to a physical MAC address on a local Ethernet segment?', '["DNS","ARP","DHCP","ICMP"]'::jsonb, 'ARP', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Quantitative', 'easy', 'What is the probability of drawing a prime number from cards numbered 1 to 10?', '["0.3","0.4","0.5","0.6"]'::jsonb, '0.4', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'JavaScript/TS', 'medium', 'In JavaScript event loop execution, which queue has higher priority after the current call stack clears?', '["Macrotask queue (setTimeout)","Microtask queue (Promise.then)","I/O callback queue","Idle callback queue"]'::jsonb, 'Microtask queue (Promise.then)', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Security', 'medium', 'Which PostgreSQL feature enforces row-level tenant isolation directly inside the database engine?', '["Foreign Keys","Row-Level Security (RLS)","Materialized Views","Check Constraints"]'::jsonb, 'Row-Level Security (RLS)', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'System Design', 'hard', 'According to the CAP theorem during a network partition, a distributed data store must choose between:', '["Latency and Throughput","Consistency and Availability","Durability and Atomicity","Replication and Sharding"]'::jsonb, 'Consistency and Availability', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Quantitative', 'medium', 'An API handles 240 requests in 40 seconds. At the same rate, how many requests does it serve in 2.5 minutes?', '["720","840","900","960"]'::jsonb, '900', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Logical Reasoning', 'medium', 'If all verified skills have evidence, and Docker has no evidence, which statement is necessarily true?', '["Docker is verified","Docker is not verified","Docker is expired","Docker is an ESCO code"]'::jsonb, 'Docker is not verified', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'OS & Concurrency', 'medium', 'Which four conditions must hold simultaneously for a deadlock to occur (Coffman conditions)?', '["Mutual exclusion, Hold & wait, No preemption, Circular wait","Starvation, Paging, Thrashing, Preemption","Mutex, Semaphore, Spinlock, Barrier","Fork, Exec, Wait, Signal"]'::jsonb, 'Mutual exclusion, Hold & wait, No preemption, Circular wait', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'SQL & Indexing', 'hard', 'Which PostgreSQL index type is best suited for indexing JSONB containment (@>) queries?', '["B-Tree","Hash","GIN","BRIN"]'::jsonb, 'GIN', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'DSA', 'medium', 'Which traversal of a Binary Search Tree yields nodes in strictly non-decreasing sorted order?', '["Preorder","Inorder","Postorder","Level-order"]'::jsonb, 'Inorder', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Docker & DevOps', 'easy', 'Which Dockerfile instruction defines the default executable invoked when a container starts without override arguments?', '["COPY","WORKDIR","CMD","EXPOSE"]'::jsonb, 'CMD', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Quantitative', 'hard', 'Two pipes fill a tank in 12 min and 18 min respectively. Together, how long do they take to fill the tank?', '["6.8 min","7.2 min","7.5 min","8.0 min"]'::jsonb, '7.2 min', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'OOP Design', 'easy', 'Which SOLID principle states that classes should be open for extension but closed for modification?', '["Single Responsibility","Open/Closed Principle","Liskov Substitution","Dependency Inversion"]'::jsonb, 'Open/Closed Principle', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'REST & Auth', 'medium', 'Which HTTP method is idempotent and intended to completely replace a target resource?', '["POST","PUT","PATCH","CONNECT"]'::jsonb, 'PUT', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Quantitative', 'medium', 'The average CGPA of 4 students is 8.2. When a 5th student joins, the average becomes 8.4. What is the 5th student CGPA?', '["8.8","9.0","9.2","9.4"]'::jsonb, '9.2', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'DSA', 'hard', 'Dijkstra shortest-path algorithm fails to guarantee optimal paths when the graph contains:', '["Cycles","Disconnected components","Negative-weight edges","Self-loops"]'::jsonb, 'Negative-weight edges', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Logical Reasoning', 'medium', 'A recruiter filters for (SQL AND TypeScript). Which candidate passes?', '["Has SQL only","Has TypeScript only","Has verified SQL and verified TypeScript","Has expired SQL and TypeScript"]'::jsonb, 'Has verified SQL and verified TypeScript', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Git', 'easy', 'Which Git command creates a new branch and switches your HEAD to it in a single step?', '["git branch -d","git checkout -b","git merge --no-ff","git reset --hard"]'::jsonb, 'git checkout -b', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Cryptography', 'easy', 'SHA-256 produces a message digest of how many hexadecimal characters?', '["32","48","64","128"]'::jsonb, '64', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Quantitative', 'easy', 'If a workshop raises verified coverage from 50% to 80%, what is the relative percentage increase?', '["30%","50%","60%","62.5%"]'::jsonb, '60%', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Networking', 'medium', 'Which TLS handshake step authenticates the server identity to the client?', '["SYN-ACK","Server X.509 Certificate","ARP Reply","DNS PTR lookup"]'::jsonb, 'Server X.509 Certificate', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'React', 'medium', 'In React, which hook stabilizes a callback reference across re-renders unless dependencies change?', '["useEffect","useMemo","useCallback","useRef"]'::jsonb, 'useCallback', false, 'approved'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aptitude', 'Compliance', 'easy', 'Under the 4/5ths adverse impact rule, a subgroup selection ratio compared to the highest group must be at least:', '["0.50","0.65","0.75","0.80"]'::jsonb, '0.80', false, 'approved');

-- Coding Questions (4 problems with multi-language starter code & deterministic test cases)
INSERT INTO public.mock_questions (id, tenant_id, round_type, topic, difficulty, prompt, starter_code_json, test_cases_json, expected_rubric, is_ai_generated, approval_status)
VALUES
  (
    '61000000-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'coding',
    'Arrays & Hash Maps',
    'easy',
    'Write a function `solve(input)` that receives JSON `[nums, target]` and returns the sorted 2-element array of indices `[i, j]` such that `nums[i] + nums[j] === target`. Assume one unique solution exists.',
    '{"javascript":"function solve(input) {\n  const [nums, target] = input;\n  const map = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (map.has(need)) return [map.get(need), i];\n    map.set(nums[i], i);\n  }\n  return [];\n}","python":"def solve(data):\n    nums, target = data\n    seen = {}\n    for i, n in enumerate(nums):\n        need = target - n\n        if need in seen:\n            return [seen[need], i]\n        seen[n] = i\n    return []"}'::jsonb,
    '[{"input":[[2,7,11,15],9],"expected":[0,1]},{"input":[[3,2,4],6],"expected":[1,2]},{"input":[[3,3],6],"expected":[0,1]}]'::jsonb,
    'O(n) time using hash map lookup; handles duplicate values cleanly.',
    false, 'approved'
  ),
  (
    '61000000-0000-4000-8000-000000000002',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'coding',
    'Stacks & Strings',
    'medium',
    'Write a function `solve(s)` that takes a string containing brackets `()[]{}` and returns `true` if balanced and properly nested, otherwise `false`.',
    '{"javascript":"function solve(s) {\n  const stack = [];\n  const pairs = { ")": "(", "]": "[", "}": "{" };\n  for (const ch of s) {\n    if (ch === "(" || ch === "[" || ch === "{") stack.push(ch);\n    else if (stack.pop() !== pairs[ch]) return false;\n  }\n  return stack.length === 0;\n}","python":"def solve(s):\n    stack = []\n    pairs = {\")\": \"(\", \"]\": \"[\", \"}\": \"{\"}\n    for ch in s:\n        if ch in \"([{\":\n            stack.append(ch)\n        elif not stack or stack.pop() != pairs.get(ch):\n            return False\n    return len(stack) == 0"}'::jsonb,
    '[{"input":"()[]{}","expected":true},{"input":"([{}])","expected":true},{"input":"([)]","expected":false},{"input":"((","expected":false}]'::jsonb,
    'O(n) stack validation covering unmatched openers and mismatched closers.',
    false, 'approved'
  ),
  (
    '61000000-0000-4000-8000-000000000003',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'coding',
    'Frequency & Sorting',
    'medium',
    'Write a function `solve(input)` receiving `[items, k]` where `items` is an array of skill slugs. Return the top `k` most frequent slugs sorted by frequency descending (tie-break alphabetically).',
    '{"javascript":"function solve(input) {\n  const [items, k] = input;\n  const counts = new Map();\n  for (const x of items) counts.set(x, (counts.get(x) || 0) + 1);\n  return [...counts.entries()]\n    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))\n    .slice(0, k)\n    .map(([slug]) => slug);\n}","python":"def solve(data):\n    items, k = data\n    from collections import Counter\n    c = Counter(items)\n    return [slug for slug, _ in sorted(c.items(), key=lambda x: (-x[1], x[0]))[:k]]"}'::jsonb,
    '[{"input":[["sql","react","sql","docker","react","sql"],2],"expected":["sql","react"]},{"input":[["node","go","go","aws","node"],2],"expected":["go","node"]}]'::jsonb,
    'Deterministic frequency aggregation with stable alphabetical tie-break.',
    false, 'approved'
  ),
  (
    '61000000-0000-4000-8000-000000000004',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'coding',
    'Eligibility Gate',
    'easy',
    'Write a function `solve(input)` taking `{ cgpa, minCgpa, backlogs, hasVerifiedSql }` and returning `true` only if `cgpa >= minCgpa`, `backlogs === 0`, and `hasVerifiedSql === true`.',
    '{"javascript":"function solve(input) {\n  return input.cgpa >= input.minCgpa && input.backlogs === 0 && input.hasVerifiedSql === true;\n}","python":"def solve(d):\n    return d[\"cgpa\"] >= d[\"minCgpa\"] and d[\"backlogs\"] == 0 and d[\"hasVerifiedSql\"] is True"}'::jsonb,
    '[{"input":{"cgpa":8.4,"minCgpa":7.5,"backlogs":0,"hasVerifiedSql":true},"expected":true},{"input":{"cgpa":8.4,"minCgpa":7.5,"backlogs":1,"hasVerifiedSql":true},"expected":false}]'::jsonb,
    'Exact deterministic boolean predicate.',
    false, 'approved'
  )
ON CONFLICT (id) DO NOTHING;

-- Interview Questions (4 approved + 2 pending AI-generated for /admin/mock-setup approval queue)
INSERT INTO public.mock_questions (id, tenant_id, round_type, topic, difficulty, prompt, expected_rubric, is_ai_generated, approval_status)
VALUES
  ('62000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'interview', 'Repo Walkthrough', 'medium', 'Walk through the authentication and data-access boundary in your most recent TypeScript or Node.js repository. What happens if an unauthorized request hits your write endpoint?', 'Checks real architectural ownership, middleware/RLS flow, and failure mode handling.', false, 'approved'),
  ('62000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'interview', 'Live Modification Task', 'medium', 'Live modification scenario: Suppose your SQL query endpoint starts timing out at 50,000 student rows. Describe the exact index, query refactor, and pagination cursor change you would apply right now.', 'Checks composite indexing, keyset pagination, and N+1 elimination.', false, 'approved'),
  ('62000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'interview', 'System Design', 'hard', 'How would you design an idempotent payment webhook receiver for Razorpay so duplicate retries never double-credit a student registration?', 'Checks idempotency keys, unique DB constraints, HMAC signature verification.', false, 'approved'),
  ('62000000-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'interview', 'Database Internals', 'medium', 'Why does PostgreSQL Row-Level Security require careful SECURITY DEFINER helper functions when policies reference the same table?', 'Checks infinite recursion prevention and query planner behavior.', false, 'approved'),
  ('62000000-0000-4000-8000-000000000005', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'interview', 'AI-Proposed: Container Security', 'medium', 'In your project Dockerfile, how do multi-stage builds and a non-root USER directive reduce production image size and blast radius?', 'Verify understanding of layer caching, alpine/distroless base images, and least privilege.', true, 'pending'),
  ('62000000-0000-4000-8000-000000000006', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'interview', 'AI-Proposed: Repo Commit Coherence', 'medium', 'Explain why you split your API validation layer into Zod schemas in your project and what trade-off you accepted versus runtime type guards.', 'Evaluates real familiarity with personal repository code choices.', true, 'pending')
ON CONFLICT (id) DO NOTHING;

-- Copy Aptitude + Coding questions into Tenant B so Tenant B students also have full Mock Drive support
INSERT INTO public.mock_questions (tenant_id, round_type, topic, difficulty, prompt, options_json, correct_option, starter_code_json, test_cases_json, expected_rubric, is_ai_generated, approval_status)
SELECT
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', round_type, topic, difficulty, prompt, options_json, correct_option, starter_code_json, test_cases_json, expected_rubric, is_ai_generated, approval_status
FROM public.mock_questions
WHERE tenant_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  AND approval_status = 'approved';

-- 9. Mock Drive Attempts & Learning Paths
INSERT INTO public.mock_drive_attempts (
  id, tenant_id, student_id, target_role, status,
  aptitude_score, coding_score, interview_score, total_score,
  personal_report_json, started_at, completed_at
)
VALUES
  (
    '51000000-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '00000000-0000-4000-8000-000000000001',
    'Full-Stack Software Engineer',
    'completed',
    24.00, 15.00, 16.00, 55.00,
    '{"strengths":["TypeScript & React component clarity","PostgreSQL RLS and B-Tree indexing","Clean O(n) hash map solution"],"gaps":["Docker containerization proof missing","Edge-case handling on concurrent webhook retries"],"explanation":"Scored 55/70 (78.6%). Strong TypeScript and SQL fundamentals; verifying Docker via a containerized microservice lab will unlock Razorpay and Juspay eligibility.","contributing_factors":["Aptitude: 24/30 (80%)","Coding Machine Test: 15/20 (75%)","Repo Walkthrough Interview: 16/20 (80%)"]}'::jsonb,
    now() - interval '6 days',
    now() - interval '6 days' + interval '48 minutes'
  ),
  ('51000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000101', 'Backend Engineer', 'completed', 27, 18, 18, 63, '{"explanation":"Top-decile problem solving and container hygiene."}'::jsonb, now() - interval '8 days', now() - interval '8 days'),
  ('51000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000102', 'Systems Engineer', 'completed', 26, 17, 17, 60, '{"explanation":"Strong functional design and DB mastery."}'::jsonb, now() - interval '8 days', now() - interval '8 days'),
  ('51000000-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000104', 'Full-Stack Software Engineer', 'completed', 23, 14, 15, 52, '{"explanation":"Solid frontend; needs Docker lab."}'::jsonb, now() - interval '7 days', now() - interval '7 days'),
  ('51000000-0000-4000-8000-000000000005', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000108', 'Associate Developer', 'completed', 18, 10, 12, 40, '{"explanation":"Needs algorithmic recursion practice and SQL indexing workshop."}'::jsonb, now() - interval '5 days', now() - interval '5 days'),
  ('51000000-0000-4000-8000-000000000006', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000112', 'Associate Developer', 'completed', 16, 9, 11, 36, '{"explanation":"Needs DSA fundamentals and active backlog clearance."}'::jsonb, now() - interval '4 days', now() - interval '4 days'),
  ('51000000-0000-4000-8000-000000000007', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000120', 'Embedded & Software Engineer', 'completed', 19, 11, 13, 43, '{"explanation":"Good core CS; build verified TypeScript project."}'::jsonb, now() - interval '4 days', now() - interval '4 days'),
  ('51000000-0000-4000-8000-000000000008', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-000000000122', 'Graduate Engineer Trainee', 'completed', 14, 7, 10, 31, '{"explanation":"Recommend foundational SQL + Java lab refresh."}'::jsonb, now() - interval '3 days', now() - interval '3 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.learning_paths (id, tenant_id, student_id, attempt_id, title, target_role, milestones_json, status)
VALUES
  (
    '52000000-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '00000000-0000-4000-8000-000000000001',
    '51000000-0000-4000-8000-000000000001',
    'Razorpay SDE-1 Readiness & Containerization Path',
    'Full-Stack Software Engineer',
    '[
      {
        "id": "m1",
        "title": "Containerize Placement Tracker API with Multi-Stage Dockerfile",
        "skill_slug": "docker",
        "task": "Write a multi-stage Dockerfile + docker-compose.yml connecting Node.js and PostgreSQL with healthchecks, push to GitHub, and attach URL below.",
        "proof_type": "learning_project",
        "completed": false,
        "proof_url": null
      },
      {
        "id": "m2",
        "title": "Refresh Java Concurrency Verification (>365-day expired credential)",
        "skill_slug": "java",
        "task": "Complete the ExecutorService thread-pool lab and submit repository or faculty sign-off URL.",
        "proof_type": "lab_submission",
        "completed": false,
        "proof_url": null
      },
      {
        "id": "m3",
        "title": "Publish Idempotent Webhook Architecture Doc",
        "skill_slug": "system-design",
        "task": "Submit sequence diagram + idempotency schema benchmark for peer/mentor verification.",
        "proof_type": "mentor_attestation",
        "completed": false,
        "proof_url": null
      }
    ]'::jsonb,
    'active'
  )
ON CONFLICT (id) DO NOTHING;

-- 10. Workshop Cohorts (Pre/Post Gain Telemetry)
INSERT INTO public.workshop_cohorts (id, tenant_id, title, skill_slug, conducted_date, participants_count, pre_avg_score, post_avg_score, verified_gain_count)
VALUES
  ('53000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'SQL Query & PostgreSQL RLS Intensive', 'sql', current_date - 21, 22, 54.0, 82.5, 14),
  ('53000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'TypeScript & Next.js Production Bootcamp', 'typescript', current_date - 14, 18, 61.0, 86.0, 11),
  ('53000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'DSA Graph & Dynamic Programming Clinic', 'dsa', current_date - 7, 24, 48.0, 74.0, 9),
  ('53000000-0000-4000-8000-000000000004', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Containerization Basics Workshop', 'docker', current_date - 10, 8, 52.0, 79.0, 6)
ON CONFLICT (id) DO NOTHING;

-- 11. Companies, Job Descriptions, Drives
INSERT INTO public.companies (id, tenant_id, name, industry, tier, hr_email, hr_contact_name, package_lpa)
VALUES
  ('c1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Razorpay', 'FinTech Payments', 'Product', 'priya.nair@razorpay.com', 'Priya Nair', 16.50),
  ('c1000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Juspay', 'Payment Orchestration', 'Product', 'talent@juspay.in', 'Karthik Subramanian', 18.00),
  ('c1000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'TCS Digital', 'Enterprise IT', 'Enterprise', 'campus.west@tcs.com', 'Ritu Chatterjee', 9.00),
  ('c1000000-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'LTIMindtree', 'Digital Consulting', 'Enterprise', 'earlycareers@ltimindtree.com', 'Anand Deshpande', 7.50),
  ('c2000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Acme Cloud Corp', 'Cloud SaaS', 'Product', 'hiring@acmecloud.io', 'Neha Soni', 11.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.job_descriptions (id, tenant_id, company_id, title, role_type, ctc_lpa, location, required_skills_json, preferred_skills_json, min_cgpa, description)
VALUES
  ('e1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c1000000-0000-4000-8000-000000000001', 'SDE-1 Full-Stack Payments', 'Full-Time', 16.50, 'Bengaluru / Mumbai', '["typescript","postgresql","docker","dsa"]'::jsonb, '["react","nodejs","rest-api"]'::jsonb, 7.50, 'Build resilient merchant dashboard and idempotent checkout microservices with PostgreSQL and containerized CI/CD.'),
  ('e1000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c1000000-0000-4000-8000-000000000002', 'Backend & Systems Engineer', 'Full-Time', 18.00, 'Bengaluru', '["postgresql","docker","dsa","system-design"]'::jsonb, '["nodejs","kubernetes"]'::jsonb, 8.00, 'High-throughput payment switch services requiring verified algorithmic mastery, relational DB tuning, and Docker.'),
  ('e1000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c1000000-0000-4000-8000-000000000003', 'Digital Systems Developer', 'Full-Time', 9.00, 'Mumbai / Pune', '["sql","dsa"]'::jsonb, '["python","react","docker"]'::jsonb, 7.00, 'Enterprise cloud modernization projects using SQL, full-stack frameworks, and automated testing.'),
  ('e1000000-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c1000000-0000-4000-8000-000000000004', 'Cloud Application Associate', 'Full-Time', 7.50, 'Mumbai', '["sql","docker"]'::jsonb, '["aws","python"]'::jsonb, 6.80, 'Deploy and monitor containerized enterprise applications on cloud infrastructure.'),
  ('e2000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'c2000000-0000-4000-8000-000000000001', 'Junior Platform Engineer', 'Full-Time', 11.00, 'Pune', '["typescript","docker","sql"]'::jsonb, '["aws"]'::jsonb, 7.00, 'Build internal developer portals for Acme Cloud Corp.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.drives (id, tenant_id, company_id, jd_id, title, drive_date, slot_time, venue_or_mode, status, created_by)
VALUES
  ('f1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c1000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 'Razorpay SDE-1 Campus Drive 2027', current_date + 14, '09:30 AM - 05:00 PM', 'VPPCOE Placement Auditorium', 'open', '00000000-0000-4000-8000-000000000003'),
  ('f1000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c1000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000002', 'Juspay Systems Pool Drive 2027', current_date + 20, '10:00 AM - 04:30 PM', 'Hybrid / Seminar Hall B', 'open', '00000000-0000-4000-8000-000000000003'),
  ('f1000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c1000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000003', 'TCS Digital Prime Drive 2027', current_date + 26, '09:00 AM - 06:00 PM', 'Main Campus Block A', 'scheduled', '00000000-0000-4000-8000-000000000003'),
  ('f2000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'c2000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000001', 'Acme Cloud Corp Campus Drive', current_date + 18, '10:00 AM - 04:00 PM', 'PTI Innovation Lab', 'open', '00000000-0000-4000-8000-000000000007')
ON CONFLICT (id) DO NOTHING;

-- 12. Versioned Eligibility Rules (v1 & v2) & Deterministic Evaluations (with <0.80 branch/category fairness disparity)
INSERT INTO public.eligibility_rules (id, tenant_id, drive_id, version, rule_json, created_by)
VALUES
  (
    'a1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f1000000-0000-4000-8000-000000000001', 1,
    '{"min_cgpa":7.5,"max_backlogs":0,"allowed_branches":["COMPS","IT","AIDS"],"required_verified_skills":["typescript","postgresql"],"min_mock_score":50,"max_existing_offers":1}'::jsonb,
    '00000000-0000-4000-8000-000000000003'
  ),
  (
    'a1000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f1000000-0000-4000-8000-000000000001', 2,
    '{"min_cgpa":7.5,"max_backlogs":0,"allowed_branches":["COMPS","IT","AIDS"],"required_verified_skills":["typescript","postgresql","docker"],"min_mock_score":50,"max_existing_offers":1}'::jsonb,
    '00000000-0000-4000-8000-000000000003'
  ),
  (
    'a1000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f1000000-0000-4000-8000-000000000003', 1,
    '{"min_cgpa":7.0,"max_backlogs":0,"allowed_branches":["COMPS","IT","AIDS","EXTC"],"required_verified_skills":["sql","dsa"],"min_mock_score":0,"max_existing_offers":1}'::jsonb,
    '00000000-0000-4000-8000-000000000003'
  )
ON CONFLICT (drive_id, version) DO NOTHING;

-- Seed reproducible evaluations on TCS Digital Drive v1 + Razorpay Drive v2
-- Notably: EXTC students have lower verified SQL+DSA rate & higher backlog incidence -> 4/5ths Impact Ratio < 0.80 vs COMPS!
INSERT INTO public.eligibility_evaluations (id, tenant_id, drive_id, rule_id, rule_version, student_id, eligible, input_snapshot_json, reason_codes_json, summary_explanation)
VALUES
  (
    'b1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000002', 2,
    '00000000-0000-4000-8000-000000000001', false,
    '{"cgpa":8.45,"active_backlogs":0,"branch":"COMPS","verified_skills":["typescript","react","nodejs","postgresql","dsa"],"mock_score":78.6,"existing_offers":0}'::jsonb,
    '[{"code":"CGPA_OK","passed":true,"detail":"CGPA 8.45 >= 7.50"},{"code":"BACKLOGS_OK","passed":true,"detail":"0 active backlogs <= 0"},{"code":"BRANCH_OK","passed":true,"detail":"Branch COMPS is in allowed branches"},{"code":"MISSING_VERIFIED_SKILL_DOCKER","passed":false,"detail":"Skill docker is currently claimed (not verified with fresh evidence)."}]'::jsonb,
    'Ineligible for Razorpay SDE-1 v2: CGPA, backlogs, branch, and TypeScript/PostgreSQL checks pass, but Docker is currently claimed without verified evidence.'
  ),
  (
    'b1000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000003', 1,
    '00000000-0000-4000-8000-000000000001', true,
    '{"cgpa":8.45,"active_backlogs":0,"branch":"COMPS","verified_skills":["typescript","react","nodejs","postgresql","dsa"],"mock_score":78.6,"existing_offers":0}'::jsonb,
    '[{"code":"CGPA_OK","passed":true,"detail":"CGPA 8.45 >= 7.00"},{"code":"VERIFIED_SKILLS_OK","passed":true,"detail":"Verified PostgreSQL/SQL and DSA present."}]'::jsonb,
    'Eligible for TCS Digital Prime Drive v1: all academic and verified-skill requirements satisfied.'
  )
ON CONFLICT (drive_id, student_id, rule_version) DO NOTHING;

-- Populate TCS Digital v1 evaluations across all adult Tenant A students to give Fairness Engine real cohort data (<0.80 alert!)
INSERT INTO public.eligibility_evaluations (tenant_id, drive_id, rule_id, rule_version, student_id, eligible, input_snapshot_json, reason_codes_json, summary_explanation)
SELECT
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'f1000000-0000-4000-8000-000000000003',
  'a1000000-0000-4000-8000-000000000003',
  1,
  p.id,
  (p.cgpa >= 7.0 AND p.active_backlogs = 0 AND p.branch IN ('COMPS', 'IT', 'AIDS')) OR p.id = '00000000-0000-4000-8000-000000000123',
  jsonb_build_object('cgpa', p.cgpa, 'active_backlogs', p.active_backlogs, 'branch', p.branch, 'gender', p.gender, 'category', p.category),
  jsonb_build_array(
    jsonb_build_object('code', 'CGPA_CHECK', 'passed', p.cgpa >= 7.0, 'detail', format('CGPA %s vs 7.00', p.cgpa)),
    jsonb_build_object('code', 'BACKLOG_CHECK', 'passed', p.active_backlogs = 0, 'detail', format('%s active backlogs', p.active_backlogs))
  ),
  CASE
    WHEN (p.cgpa >= 7.0 AND p.active_backlogs = 0 AND p.branch IN ('COMPS', 'IT', 'AIDS')) OR p.id = '00000000-0000-4000-8000-000000000123'
      THEN 'Eligible under TCS Digital v1 deterministic criteria.'
    ELSE 'Ineligible under v1 due to active backlogs, CGPA < 7.0, or missing verified SQL proof.'
  END
FROM public.profiles p
WHERE p.tenant_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  AND p.role = 'student'
  AND p.is_minor = false
  AND p.id <> '00000000-0000-4000-8000-000000000001'
ON CONFLICT (drive_id, student_id, rule_version) DO NOTHING;

-- 13. Eligibility Appeal (1 pending for T&P HITL Inbox)
INSERT INTO public.eligibility_appeals (id, tenant_id, evaluation_id, drive_id, student_id, reason, supporting_evidence_url, status)
SELECT
  'b2000000-0000-4000-8000-000000000001',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  e.id,
  e.drive_id,
  e.student_id,
  'Revaluation cleared my backlog last week; official grade sheet update pending ERP sync.',
  'https://vppcoe.edu.in/exam-cell/reval-2026-120',
  'pending'
FROM public.eligibility_evaluations e
WHERE e.student_id = '00000000-0000-4000-8000-000000000112'
LIMIT 1
ON CONFLICT (id) DO NOTHING;

-- 14. Drive Applications (Shortlists + Interviews + Offers for Recruiter & Fairness analytics)
INSERT INTO public.drive_applications (tenant_id, drive_id, student_id, stage, shortlist_approved_by, feedback_rubric_json, feedback_notes, offered_ctc_lpa)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f1000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', 'offered', '00000000-0000-4000-8000-000000000003', '{"problem_solving":5,"system_design":4,"code_authenticity":5}'::jsonb, 'Strong PostgreSQL locking knowledge and clear repo walkthrough.', 16.50),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f1000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', 'offered', '00000000-0000-4000-8000-000000000003', '{"problem_solving":4,"system_design":4,"code_authenticity":5}'::jsonb, 'Clean TypeScript API walkthrough.', 12.50),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f1000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', 'shortlisted', '00000000-0000-4000-8000-000000000003', '{}'::jsonb, 'Approved by T&P Officer for Technical Round 1.', NULL),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f1000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000107', 'shortlisted', '00000000-0000-4000-8000-000000000003', '{}'::jsonb, 'Verified React & PostgreSQL skills.', NULL),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f1000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000102', 'offered', '00000000-0000-4000-8000-000000000003', '{"problem_solving":5,"system_design":5,"code_authenticity":5}'::jsonb, 'Top systems design evaluation.', 18.00)
ON CONFLICT (drive_id, student_id) DO NOTHING;

-- 15. HITL Agent Action Queue (4 Pending Proposals — "AI Helps, Human Decides")
INSERT INTO public.agent_action_queue (id, tenant_id, agent_name, action_type, target_entity_type, target_entity_id, title, rationale, contributing_factors, confidence_score, payload_json, status)
VALUES
  (
    'a2000000-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Industry Skill-Gap Profiler',
    'propose_workshop',
    'workshop_cohort',
    'docker',
    'Approve 2-Day Docker & Containerization Hands-On Workshop',
    '100% of active FinTech & Cloud JDs (Razorpay, Juspay, LTIMindtree) require Docker, while only 12% of the VPPCOE&VA 2027 cohort holds verified Docker evidence.',
    '["JD demand for docker: 75% of active roles","Cohort verified docker coverage: 12% (3/25 students)","Unlocks eligibility for 14 additional COMPS/IT students"]'::jsonb,
    0.93,
    '{"skill_slug":"docker","suggested_date":"next_saturday","expected_uplift_students":14}'::jsonb,
    'pending'
  ),
  (
    'a2000000-0000-4000-8000-000000000002',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Predictive Placement Analytics',
    'flag_at_risk',
    'profile',
    '00000000-0000-4000-8000-000000000108',
    'Propose Targeted Mentoring Support for Omkar Jadhav',
    'Mock drive composite score (57.1%) and missing verified container/backend proofs indicate higher placement delay risk 6 months before peak drives. Requires officer review before tagging.',
    '["Mock Drive composite: 40/70 (57.1%)","Missing verified TypeScript and Docker proof","0 active offers; 14 days to Razorpay drive"]'::jsonb,
    0.84,
    '{"student_id":"00000000-0000-4000-8000-000000000108","recommended_support":"Assign SQL + TypeScript mentor sprint"}'::jsonb,
    'pending'
  ),
  (
    'a2000000-0000-4000-8000-000000000003',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Drive Auto-Allocator',
    'allocate_drive_slot',
    'drive',
    'f1000000-0000-4000-8000-000000000001',
    'Confirm Clash-Free Slot for BrowserStack SDE-1 Drive',
    'Parsed BrowserStack HR reply requesting campus visit. Detected potential conflict with Juspay Pool Drive; proposed clash-free date 2 days later.',
    '["Original requested date conflicted with Juspay Pool Drive","Auditorium & 180-seat lab available on proposed date","Draft eligibility: CGPA >= 7.5, 0 backlogs, verified TypeScript"]'::jsonb,
    0.91,
    '{"company_name":"BrowserStack","proposed_date":"2026-12-24","slot_time":"10:00 AM - 04:30 PM","venue":"VPPCOE Placement Auditorium","min_cgpa":7.5,"required_skills":["typescript","react"]}'::jsonb,
    'pending'
  ),
  (
    'a2000000-0000-4000-8000-000000000004',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Recruiter Shortlist Proposal',
    'propose_shortlist',
    'drive_application',
    '00000000-0000-4000-8000-000000000111',
    'Shortlist Riya Menon for Razorpay SDE-1 Technical Round',
    'Candidate holds verified PostgreSQL, TypeScript, and React evidence with CGPA 8.40 and active recruiter visibility consent.',
    '["Verified skills: TypeScript, React, PostgreSQL","CGPA 8.40 (>= 7.50), 0 backlogs","Active DPDP recruiter visibility consent verified"]'::jsonb,
    0.89,
    '{"drive_id":"f1000000-0000-4000-8000-000000000001","student_id":"00000000-0000-4000-8000-000000000111"}'::jsonb,
    'pending'
  )
ON CONFLICT (id) DO NOTHING;

-- 16. Bulk Mail Campaigns & Inbound Recruiter Email
INSERT INTO public.mail_campaigns (id, tenant_id, subject, template_name, body_preview, recipient_count, delivery_mode, status, sent_by)
VALUES
  ('a3000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'VPPCOE&VA 2027 Batch Verified-Skill Placement Brochure & Campus Invitation', 'Annual FinTech & Product Outreach', 'Inviting your engineering hiring team to review ESCO/O*NET verified student profiles across COMPS, IT, and AIDS.', 38, 'simulated', 'sent', '00000000-0000-4000-8000-000000000003')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.inbound_recruiter_emails (id, tenant_id, company_name, sender_email, subject, body_text, parsed_proposal_json, clash_detected, status)
VALUES
  (
    'a4000000-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'BrowserStack',
    'campus@browserstack.com',
    'Re: VPPCOE&VA 2027 Campus Drive Confirmation',
    'Hi Prof. Deshmukh, we would love to conduct our SDE-1 drive (14 LPA) for COMPS/IT students with CGPA >= 7.5 and verified TypeScript + React skills.',
    '{"company":"BrowserStack","ctc_lpa":14,"min_cgpa":7.5,"required_skills":["typescript","react"]}'::jsonb,
    true,
    'parsed_to_hitl'
  )
ON CONFLICT (id) DO NOTHING;

COMMIT;
