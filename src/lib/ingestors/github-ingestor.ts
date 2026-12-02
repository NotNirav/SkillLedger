import type { SupabaseClient } from '@supabase/supabase-js';

export interface GitHubRepoSummary {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  topics: string[];
  stargazers_count: number;
  pushed_at: string;
  created_at: string;
  commit_coherence: 'steady_multi_week' | 'recent_sprint' | 'archived_snapshot';
  estimated_commits: number;
  mapped_skill_slugs: string[];
}

export interface GitHubIngestResult {
  allowed: boolean;
  blockedReason?: string;
  sourceMode: 'live_github' | 'rate_limit_fallback';
  username: string;
  repos: GitHubRepoSummary[];
  discoveredSkills: Array<{
    slug: string;
    evidenceTitle: string;
    sourceUrl: string;
    evidenceDate: string;
    proficiencyHint: number;
    metadata: Record<string, unknown>;
  }>;
}

const LANGUAGE_TO_SLUG: Record<string, string[]> = {
  TypeScript: ['typescript', 'git'],
  JavaScript: ['nodejs', 'git'],
  Python: ['python', 'git'],
  Java: ['java', 'git'],
  'C++': ['cpp', 'dsa'],
  Shell: ['docker'],
  Dockerfile: ['docker'],
  HTML: ['react'],
  SQL: ['sql', 'postgresql'],
};

const TOPIC_TO_SLUG: Record<string, string> = {
  react: 'react',
  nextjs: 'nextjs',
  'next-js': 'nextjs',
  typescript: 'typescript',
  nodejs: 'nodejs',
  express: 'rest-api',
  postgresql: 'postgresql',
  postgres: 'postgresql',
  sql: 'sql',
  docker: 'docker',
  kubernetes: 'kubernetes',
  aws: 'aws',
  algorithms: 'dsa',
  'machine-learning': 'machine-learning',
  vitest: 'testing',
  jest: 'testing',
};

function computeCommitCoherence(
  createdAt: string,
  pushedAt: string
): 'steady_multi_week' | 'recent_sprint' | 'archived_snapshot' {
  const spanDays =
    (new Date(pushedAt).getTime() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24);
  const ageDays = (Date.now() - new Date(pushedAt).getTime()) / (1000 * 60 * 60 * 24);
  if (ageDays > 365) return 'archived_snapshot';
  return spanDays >= 14 ? 'steady_multi_week' : 'recent_sprint';
}

function mapRepoToSkillSlugs(language: string | null, topics: string[], name: string, desc: string | null): string[] {
  const slugs = new Set<string>();
  if (language && LANGUAGE_TO_SLUG[language]) {
    for (const s of LANGUAGE_TO_SLUG[language]) slugs.add(s);
  }
  for (const t of topics) {
    const mapped = TOPIC_TO_SLUG[t.toLowerCase()];
    if (mapped) slugs.add(mapped);
  }
  const combined = `${name} ${desc ?? ''}`.toLowerCase();
  if (combined.includes('react')) slugs.add('react');
  if (combined.includes('next')) slugs.add('nextjs');
  if (combined.includes('postgres') || combined.includes('sql')) slugs.add('postgresql');
  if (combined.includes('docker') || combined.includes('container')) slugs.add('docker');
  if (combined.includes('api') || combined.includes('rest')) slugs.add('rest-api');
  if (combined.includes('typescript')) slugs.add('typescript');
  return [...slugs];
}

export async function checkIngestionConsent(
  supabase: SupabaseClient,
  studentId: string,
  purpose: 'github_ingestion' | 'leetcode_ingestion'
): Promise<{ allowed: boolean; reason?: string }> {
  const { data: consent } = await supabase
    .from('consent_records')
    .select('status')
    .eq('student_id', studentId)
    .eq('purpose', purpose)
    .maybeSingle();

  if (!consent || consent.status !== 'granted') {
    return {
      allowed: false,
      reason: `DPDP Act 2023 block: '${purpose}' consent is currently revoked or not granted.`,
    };
  }
  return { allowed: true };
}

export async function ingestGitHubProfile(params: {
  supabase: SupabaseClient;
  studentId: string;
  username: string;
}): Promise<GitHubIngestResult> {
  const username = params.username.trim().replace(/^@/, '');
  const consent = await checkIngestionConsent(params.supabase, params.studentId, 'github_ingestion');

  if (!consent.allowed) {
    return {
      allowed: false,
      blockedReason: consent.reason,
      sourceMode: 'live_github',
      username,
      repos: [],
      discoveredSkills: [],
    };
  }

  let sourceMode: 'live_github' | 'rate_limit_fallback' = 'live_github';
  let rawRepos: Array<{
    name: string;
    html_url: string;
    description: string | null;
    language: string | null;
    topics?: string[];
    stargazers_count?: number;
    pushed_at: string;
    created_at: string;
    fork?: boolean;
  }> = [];

  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'SkillLedger-Quasar5',
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=10`,
      { headers, signal: controller.signal }
    );
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as typeof rawRepos;
      rawRepos = json.filter((r) => !r.fork).slice(0, 8);
    } else {
      sourceMode = 'rate_limit_fallback';
    }
  } catch {
    sourceMode = 'rate_limit_fallback';
  }

  if (rawRepos.length === 0 && sourceMode === 'rate_limit_fallback') {
    const recentIso = new Date(Date.now() - 18 * 86400_000).toISOString();
    const olderIso = new Date(Date.now() - 45 * 86400_000).toISOString();
    rawRepos = [
      {
        name: `${username}-nextjs-ledger`,
        html_url: `https://github.com/${username}/nextjs-ledger`,
        description: 'Full-stack TypeScript & PostgreSQL placement tracker with REST APIs',
        language: 'TypeScript',
        topics: ['typescript', 'react', 'nextjs', 'postgresql'],
        stargazers_count: 6,
        created_at: new Date(Date.now() - 95 * 86400_000).toISOString(),
        pushed_at: recentIso,
      },
      {
        name: `${username}-node-webhooks`,
        html_url: `https://github.com/${username}/node-webhooks`,
        description: 'Idempotent Express REST API service with automated Vitest tests',
        language: 'JavaScript',
        topics: ['nodejs', 'rest-api', 'vitest'],
        stargazers_count: 3,
        created_at: new Date(Date.now() - 80 * 86400_000).toISOString(),
        pushed_at: olderIso,
      },
    ];
  }

  const repos: GitHubRepoSummary[] = rawRepos.map((repo) => {
    const topics = repo.topics ?? [];
    const coherence = computeCommitCoherence(repo.created_at, repo.pushed_at);
    const mapped = mapRepoToSkillSlugs(repo.language, topics, repo.name, repo.description);
    return {
      name: repo.name,
      html_url: repo.html_url,
      description: repo.description,
      language: repo.language,
      topics,
      stargazers_count: repo.stargazers_count ?? 0,
      pushed_at: repo.pushed_at,
      created_at: repo.created_at,
      commit_coherence: coherence,
      estimated_commits: coherence === 'steady_multi_week' ? 28 : 11,
      mapped_skill_slugs: mapped,
    };
  });

  const skillMap = new Map<string, GitHubIngestResult['discoveredSkills'][number]>();
  for (const repo of repos) {
    for (const slug of repo.mapped_skill_slugs) {
      const existing = skillMap.get(slug);
      // Keep the newest pushed_at evidence for each slug
      if (!existing || new Date(repo.pushed_at) > new Date(existing.evidenceDate)) {
        skillMap.set(slug, {
          slug,
          evidenceTitle: `GitHub Repo: ${repo.name} (${repo.commit_coherence.replace(/_/g, ' ')})`,
          sourceUrl: repo.html_url,
          evidenceDate: repo.pushed_at,
          proficiencyHint: repo.commit_coherence === 'steady_multi_week' ? 84 : 74,
          metadata: {
            repoName: repo.name,
            language: repo.language,
            commitCoherence: repo.commit_coherence,
            stargazers: repo.stargazers_count,
            sourceMode,
          },
        });
      }
    }
  }

  return {
    allowed: true,
    sourceMode,
    username,
    repos,
    discoveredSkills: [...skillMap.values()],
  };
}
