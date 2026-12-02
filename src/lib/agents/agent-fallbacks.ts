import { z } from 'zod';

export const CompetencyProfileSchema = z.object({
  mapped_skills: z.array(
    z.object({
      slug: z.string(),
      proficiency_score: z.number().min(0).max(100),
      confidence_rationale: z.string(),
      esco_alignment_note: z.string(),
    })
  ),
  explanation: z.string(),
  contributing_factors: z.array(z.string()).min(1),
});

export const IndustryGapSchema = z.object({
  surging_gaps: z.array(
    z.object({
      skill_slug: z.string(),
      jd_demand_percent: z.number().min(0).max(100),
      cohort_verified_percent: z.number().min(0).max(100),
      gap_percent: z.number(),
      recommended_workshop_title: z.string(),
      expected_unlocked_students: z.number().int().min(0),
    })
  ),
  explanation: z.string(),
  contributing_factors: z.array(z.string()).min(1),
});

export const MockInterviewQuestionsSchema = z.object({
  questions: z.array(
    z.object({
      id: z.string(),
      category: z.enum(['repo_walkthrough', 'live_modification', 'role_architecture']),
      prompt: z.string(),
      rubric: z.string(),
    })
  ),
  explanation: z.string(),
  contributing_factors: z.array(z.string()).min(1),
});

export const MockInterviewEvaluationSchema = z.object({
  score_out_of_20: z.number().min(0).max(20),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  learning_path_milestones: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      skill_slug: z.string(),
      task: z.string(),
      proof_type: z.enum(['learning_project', 'lab_submission', 'mentor_attestation', 'github_repo']),
    })
  ),
  explanation: z.string(),
  contributing_factors: z.array(z.string()).min(1),
});

export const PredictiveAnalyticsSchema = z.object({
  forecast_placement_rate_percent: z.number().min(0).max(100),
  horizon_months: z.number().int().default(6),
  proposed_support_candidates: z.array(
    z.object({
      student_id: z.string(),
      full_name: z.string(),
      confidence_score: z.number().min(0).max(1),
      recommended_action: z.string(),
      rationale: z.string(),
      contributing_factors: z.array(z.string()),
    })
  ),
  explanation: z.string(),
  contributing_factors: z.array(z.string()).min(1),
});

export const DriveAllocatorSchema = z.object({
  company_name: z.string(),
  ctc_lpa: z.number().min(0),
  requested_date: z.string(),
  clash_detected: z.boolean(),
  clash_reason: z.string().nullable(),
  proposed_date: z.string(),
  slot_time: z.string(),
  venue: z.string(),
  draft_eligibility_rule: z.object({
    min_cgpa: z.number().min(0).max(10),
    max_backlogs: z.number().int().min(0),
    allowed_branches: z.array(z.string()),
    required_verified_skills: z.array(z.string()),
  }),
  explanation: z.string(),
  contributing_factors: z.array(z.string()).min(1),
});

export function fallbackCompetencyProfile(input: {
  artifacts: Array<{ title: string; slugs: string[]; proficiencyHint: number }>;
}): z.infer<typeof CompetencyProfileSchema> {
  const dedup = new Map<string, { score: number; titles: string[] }>();
  for (const art of input.artifacts) {
    for (const slug of art.slugs) {
      const curr = dedup.get(slug) ?? { score: art.proficiencyHint, titles: [] };
      curr.score = Math.max(curr.score, art.proficiencyHint);
      curr.titles.push(art.title);
      dedup.set(slug, curr);
    }
  }

  const mapped_skills = [...dedup.entries()].map(([slug, val]) => ({
    slug,
    proficiency_score: Math.min(95, Math.max(55, val.score)),
    confidence_rationale: `Derived from verifiable artifact(s): ${val.titles.slice(0, 2).join(', ')}.`,
    esco_alignment_note: `Mapped to ESCO/O*NET/NSQF standard competency '${slug}'.`,
  }));

  return {
    mapped_skills,
    explanation: `Classified ${mapped_skills.length} skill(s) from submitted repositories and proofs without relying on unverified self-claims.`,
    contributing_factors: mapped_skills
      .slice(0, 4)
      .map((s) => `${s.slug}: ${s.proficiency_score}/100 (${s.confidence_rationale})`),
  };
}

export function fallbackIndustryGap(input: {
  skillStats: Array<{
    slug: string;
    jdDemandPct: number;
    cohortVerifiedPct: number;
    unverifiedCount: number;
  }>;
}): z.infer<typeof IndustryGapSchema> {
  const surging_gaps = [...input.skillStats]
    .map((s) => ({
      skill_slug: s.slug,
      jd_demand_percent: Number(s.jdDemandPct.toFixed(1)),
      cohort_verified_percent: Number(s.cohortVerifiedPct.toFixed(1)),
      gap_percent: Number((s.jdDemandPct - s.cohortVerifiedPct).toFixed(1)),
      recommended_workshop_title: `Hands-On ${s.slug.toUpperCase()} Verification Lab & Mini-Project`,
      expected_unlocked_students: Math.max(2, Math.round(s.unverifiedCount * 0.65)),
    }))
    .filter((g) => g.gap_percent > 5)
    .sort((a, b) => b.gap_percent - a.gap_percent)
    .slice(0, 5);

  const top = surging_gaps[0];
  return {
    surging_gaps,
    explanation: top
      ? `Top industry mismatch: '${top.skill_slug}' appears in ${top.jd_demand_percent}% of active JDs while only ${top.cohort_verified_percent}% of the cohort has fresh verified evidence.`
      : 'Cohort verified skill coverage aligns closely with current active JDs.',
    contributing_factors:
      surging_gaps.length > 0
        ? surging_gaps.map(
            (g) => `${g.skill_slug}: ${g.jd_demand_percent}% JD demand vs ${g.cohort_verified_percent}% verified`
          )
        : ['All JD core competencies exceed minimum cohort readiness thresholds.'],
  };
}

export function fallbackMockInterviewQuestions(input: {
  targetRole: string;
  repoNames: string[];
  verifiedSlugs: string[];
}): z.infer<typeof MockInterviewQuestionsSchema> {
  const repoRef = input.repoNames[0] || 'your primary full-stack repository';
  const primarySkill = input.verifiedSlugs[0] || 'typescript';

  return {
    questions: [
      {
        id: 'iq-repo-walkthrough',
        category: 'repo_walkthrough',
        prompt: `Repo Walkthrough (${repoRef}): Explain how authentication, input validation, and database queries interact in ${repoRef}. Why did you choose your current state/data boundary?`,
        rubric: 'Verifies authentic authorship via architecture trade-offs, error boundaries, and failure paths (no AI-code detectors).',
      },
      {
        id: 'iq-live-mod',
        category: 'live_modification',
        prompt: `Live Modification Task (${primarySkill}): Suppose latency spikes 10x under concurrent traffic on your core API route. Describe the exact code/query refactor, caching or indexing change, and regression test you would add right now.`,
        rubric: 'Assesses practical debugging, query optimization, and testability under changing requirements.',
      },
      {
        id: 'iq-role-arch',
        category: 'role_architecture',
        prompt: `Role Scenario (${input.targetRole}): How do you guarantee idempotency and auditability when an external webhook or job queue retries the same event three times?`,
        rubric: 'Evaluates production reliability, unique constraints, and clean rollback behavior.',
      },
    ],
    explanation: `Generated 3 role-specific and repository-walkthrough questions tailored to '${input.targetRole}' and '${repoRef}' to verify real engineering ownership.`,
    contributing_factors: [
      `Target role: ${input.targetRole}`,
      `Repository anchor: ${repoRef}`,
      `Verified skill focus: ${input.verifiedSlugs.slice(0, 3).join(', ') || 'core fundamentals'}`,
    ],
  };
}

export function fallbackMockInterviewEvaluation(input: {
  targetRole: string;
  answers: Array<{ question: string; answer: string }>;
  missingSkills: string[];
  codingScoreOutOf20: number;
  aptitudeScoreOutOf30: number;
}): z.infer<typeof MockInterviewEvaluationSchema> {
  const avgLength =
    input.answers.length > 0
      ? input.answers.reduce((acc, a) => acc + a.answer.trim().length, 0) / input.answers.length
      : 0;
  const technicalTerms = ['index', 'auth', 'idempoten', 'rls', 'transaction', 'test', 'schema', 'docker', 'cache', 'error', 'async', 'complexity'];
  const joined = input.answers.map((a) => a.answer.toLowerCase()).join(' ');
  const hits = technicalTerms.filter((t) => joined.includes(t)).length;

  const score_out_of_20 = Math.min(
    19,
    Math.max(8, Math.round(7 + Math.min(6, avgLength / 45) + Math.min(6, hits * 1.1)))
  );

  const gapSkills = input.missingSkills.length > 0 ? input.missingSkills : ['docker', 'system-design'];
  const learning_path_milestones = gapSkills.slice(0, 3).map((slug, idx) => ({
    id: `lp-${idx + 1}`,
    title: `Build & Verify ${slug.toUpperCase()} Production Proof`,
    skill_slug: slug,
    task: `Implement a verifiable ${slug} artifact (Dockerfile, indexed SQL migration, or architectural README + tests), push to GitHub, and submit the URL for verification.`,
    proof_type: 'learning_project' as const,
  }));

  return {
    score_out_of_20,
    strengths: [
      hits >= 3
        ? 'Clear articulation of production engineering concepts during repository walkthrough.'
        : 'Concise walkthrough structure covering primary application flow.',
      `Aptitude (${input.aptitudeScoreOutOf30}/30) & Coding (${input.codingScoreOutOf20}/20) baseline captured.`,
    ],
    gaps: gapSkills.map((g) => `Attach fresh verified proof for '${g}' to unlock target company eligibility.`),
    learning_path_milestones,
    explanation: `Evaluated ${input.answers.length} interview responses at ${score_out_of_20}/20 for '${input.targetRole}' and generated ${learning_path_milestones.length} proof-producing learning milestones.`,
    contributing_factors: [
      `Technical depth signals detected: ${hits} architecture keywords`,
      `Average response detail: ${Math.round(avgLength)} characters`,
      `Target gap skills prioritized: ${gapSkills.join(', ')}`,
    ],
  };
}

export function fallbackPredictiveAnalytics(input: {
  totalAdultConsenting: number;
  alreadyPlacedOrShortlisted: number;
  candidates: Array<{
    student_id: string;
    full_name: string;
    cgpa: number;
    active_backlogs: number;
    verified_skill_count: number;
    mock_score_pct: number | null;
  }>;
}): z.infer<typeof PredictiveAnalyticsSchema> {
  const readyCount = input.candidates.filter(
    (c) => c.cgpa >= 7.5 && c.active_backlogs === 0 && c.verified_skill_count >= 3
  ).length;

  const forecast_placement_rate_percent =
    input.totalAdultConsenting > 0
      ? Number(
          Math.min(
            96,
            Math.max(45, ((input.alreadyPlacedOrShortlisted + readyCount * 0.72) / input.totalAdultConsenting) * 100)
          ).toFixed(1)
        )
      : 0;

  const proposed_support_candidates = input.candidates
    .filter(
      (c) =>
        c.active_backlogs > 0 ||
        c.verified_skill_count < 2 ||
        (c.mock_score_pct !== null && c.mock_score_pct < 62)
    )
    .slice(0, 4)
    .map((c) => {
      const factors: string[] = [];
      if (c.active_backlogs > 0) factors.push(`${c.active_backlogs} active backlog(s)`);
      if (c.verified_skill_count < 2) factors.push(`Only ${c.verified_skill_count} verified skill(s)`);
      if (c.mock_score_pct !== null && c.mock_score_pct < 62) {
        factors.push(`Mock readiness ${c.mock_score_pct.toFixed(1)}% (< 62%)`);
      }
      if (factors.length === 0) factors.push('Low verified alignment with active JDs');
      return {
        student_id: c.student_id,
        full_name: c.full_name,
        confidence_score: 0.83,
        recommended_action: 'Invite to targeted pre-placement lab & peer mentoring sprint',
        rationale: `6-month early support screening suggests proactive upskilling for ${c.full_name} before peak Tier-1/Product drives.`,
        contributing_factors: factors,
      };
    });

  return {
    forecast_placement_rate_percent,
    horizon_months: 6,
    proposed_support_candidates,
    explanation: `Forecasts ${forecast_placement_rate_percent}% placement rate over the next 6 months across ${input.totalAdultConsenting} consenting adult students and stages ${proposed_support_candidates.length} optional mentoring proposals for T&P Officer review.`,
    contributing_factors: [
      `Currently placed/shortlisted: ${input.alreadyPlacedOrShortlisted} students`,
      `High-readiness unplaced pool: ${readyCount} students`,
      'Under-18 minors and non-consenting profiles strictly excluded per DPDP Act 2023',
    ],
  };
}

export function fallbackDriveAllocator(input: {
  companyName: string;
  emailText: string;
  existingDriveDates: string[];
}): z.infer<typeof DriveAllocatorSchema> {
  const lower = input.emailText.toLowerCase();
  const ctcMatch = input.emailText.match(/(\d+(?:\.\d+)?)\s*lpa/i);
  const cgpaMatch = input.emailText.match(/cgpa\s*(?:>=|>|above)?\s*(\d+(?:\.\d+)?)/i);
  const dateMatch = input.emailText.match(/(\d{4}-\d{2}-\d{2})/);

  const requestedDate =
    dateMatch?.[1] ??
    input.existingDriveDates[0] ??
    new Date(Date.now() + 21 * 86400_000).toISOString().slice(0, 10);

  const clashDetected = input.existingDriveDates.includes(requestedDate);
  let proposedDate = requestedDate;
  if (clashDetected) {
    const dt = new Date(`${requestedDate}T00:00:00Z`);
    for (let offset = 1; offset <= 14; offset++) {
      const candidate = new Date(dt.getTime() + offset * 86400_000).toISOString().slice(0, 10);
      if (!input.existingDriveDates.includes(candidate)) {
        proposedDate = candidate;
        break;
      }
    }
  }

  const skillKeywords = ['typescript', 'react', 'nodejs', 'postgresql', 'sql', 'python', 'java', 'docker', 'dsa', 'aws'];
  const extractedSkills = skillKeywords.filter((k) => lower.includes(k));
  const branches = ['COMPS', 'IT', 'AIDS', 'EXTC'].filter((b) =>
    input.emailText.toUpperCase().includes(b)
  );

  return {
    company_name: input.companyName,
    ctc_lpa: ctcMatch ? Number(ctcMatch[1]) : 12.0,
    requested_date: requestedDate,
    clash_detected: clashDetected,
    clash_reason: clashDetected
      ? `Requested date ${requestedDate} conflicts with an already scheduled campus drive.`
      : null,
    proposed_date: proposedDate,
    slot_time: '10:00 AM - 04:30 PM',
    venue: 'VPPCOE Placement Auditorium',
    draft_eligibility_rule: {
      min_cgpa: cgpaMatch ? Number(cgpaMatch[1]) : 7.5,
      max_backlogs: 0,
      allowed_branches: branches.length > 0 ? branches : ['COMPS', 'IT', 'AIDS'],
      required_verified_skills: extractedSkills.length > 0 ? extractedSkills : ['sql', 'dsa'],
    },
    explanation: clashDetected
      ? `Parsed ${input.companyName} request (${requestedDate}), detected a campus calendar clash, and proposed clash-free date ${proposedDate} for T&P Officer confirmation.`
      : `Parsed ${input.companyName} request and confirmed ${proposedDate} is clash-free on the placement calendar.`,
    contributing_factors: [
      `Requested date: ${requestedDate} (${clashDetected ? 'CLASH DETECTED' : 'Available'})`,
      `Proposed clash-free date: ${proposedDate}`,
      `Extracted skills: ${(extractedSkills.length > 0 ? extractedSkills : ['sql', 'dsa']).join(', ')}`,
    ],
  };
}
