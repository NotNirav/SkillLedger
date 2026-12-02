'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  CheckSquare,
  ChevronRight,
  FileText,
  GitBranch,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Route,
  Scale,
  SearchCheck,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TerminalSquare,
  X,
} from 'lucide-react';
import type { AuthenticatedProfile } from '@/lib/auth-context';
import { PersonaSwitcher } from './persona-switcher';
import { AuditDrawer } from './audit-drawer';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const STUDENT_GROUPS: NavGroup[] = [
  {
    title: 'Profile and proof',
    items: [
      {
        href: '/student',
        label: 'Skill profile',
        hint: 'Verified ledger & ATS PDF',
        icon: Award,
      },
      {
        href: '/student/import',
        label: 'Code & proof import',
        hint: 'GitHub, LeetCode & labs',
        icon: GitBranch,
      },
    ],
  },
  {
    title: 'Assessment and growth',
    items: [
      {
        href: '/student/mock-drive',
        label: 'Mock drive studio',
        hint: 'Aptitude, IDE & walkthrough',
        icon: TerminalSquare,
      },
      {
        href: '/student/learning-path',
        label: 'Learning path',
        hint: 'Proof-producing gap tasks',
        icon: Route,
      },
    ],
  },
  {
    title: 'Placement and privacy',
    items: [
      {
        href: '/student/drives',
        label: 'Companies & drives',
        hint: 'JD fit, rules & appeals',
        icon: Briefcase,
      },
      {
        href: '/student/privacy',
        label: 'Privacy & DPDP',
        hint: 'Consent toggles & minor lock',
        icon: Lock,
      },
    ],
  },
];

const ADMIN_GROUPS: NavGroup[] = [
  {
    title: 'Overview and review',
    items: [
      {
        href: '/admin',
        label: 'Cohort dashboard',
        hint: 'KPIs, heatmap & NAAC export',
        icon: LayoutDashboard,
      },
      {
        href: '/admin/approvals',
        label: 'HITL approval inbox',
        hint: 'Approve AI actions & appeals',
        icon: CheckSquare,
      },
    ],
  },
  {
    title: 'AI and operations',
    items: [
      {
        href: '/admin/intelligence',
        label: 'AI gap & predictions',
        hint: 'Gemini gap & 6-mo forecast',
        icon: Sparkles,
      },
      {
        href: '/admin/drives',
        label: 'Drives & allocator',
        hint: 'Calendar, mail & clash parser',
        icon: CalendarClock,
      },
      {
        href: '/admin/eligibility',
        label: 'Versioned eligibility',
        hint: 'Immutable v1/v2 snapshots',
        icon: SlidersHorizontal,
      },
      {
        href: '/admin/mock-setup',
        label: 'Mock drive setup',
        hint: 'Question bank & AI review',
        icon: BarChart3,
      },
    ],
  },
  {
    title: 'Governance and trust',
    items: [
      {
        href: '/admin/governance',
        label: 'Fairness, NAAC & RLS',
        hint: '4/5ths check & leak test',
        icon: Scale,
      },
    ],
  },
];

const RECRUITER_GROUPS: NavGroup[] = [
  {
    title: 'Hiring pipeline',
    items: [
      {
        href: '/recruiter',
        label: 'Verified talent search',
        hint: 'Proof filters & reason codes',
        icon: SearchCheck,
      },
      {
        href: '/recruiter/jds',
        label: 'Job descriptions',
        hint: 'Ingest JDs & ESCO skills',
        icon: FileText,
      },
      {
        href: '/recruiter/drives',
        label: 'Shortlists & offers',
        hint: 'Drives & interview rubrics',
        icon: Briefcase,
      },
    ],
  },
];

function formatRoleLabel(role: string): string {
  switch (role) {
    case 'university_admin':
      return 'University Admin';
    case 'college_admin':
      return 'College Admin';
    case 'dept_hod':
      return 'Dept HOD';
    case 'tp_officer':
      return 'T&P Officer';
    case 'recruiter':
      return 'Recruiter';
    default:
      return 'Student';
  }
}

function workspaceTitle(workspace: 'student' | 'admin' | 'recruiter'): string {
  if (workspace === 'student') return 'Student workspace';
  if (workspace === 'admin') return 'T&P command center';
  return 'Recruiter hub';
}

export function AppShell({
  profile,
  workspace,
  children,
}: {
  profile: AuthenticatedProfile;
  workspace: 'student' | 'admin' | 'recruiter';
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [auditOpen, setAuditOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const navGroups =
    workspace === 'student'
      ? STUDENT_GROUPS
      : workspace === 'admin'
        ? ADMIN_GROUPS
        : RECRUITER_GROUPS;

  const allItems = navGroups.flatMap((g) => g.items);
  const activeItem = allItems.find((item) => item.href === pathname) ?? allItems[0];

  const tenantDisplay =
    profile.role === 'university_admin'
      ? profile.university?.name ?? 'University of Mumbai'
      : profile.tenant?.name ?? 'College Tenant';

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.assign('/');
    } finally {
      setSigningOut(false);
    }
  }

  function renderNavGroups(onNavigate?: () => void) {
    return (
      <div className="space-y-6">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 pb-1 text-xs font-medium text-muted">{group.title}</p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    'group flex items-start gap-3 rounded-[var(--radius-md)] px-3 py-2.5 transition-[background-color,color] duration-150',
                    active
                      ? 'bg-primary-soft text-primary'
                      : 'text-foreground hover:bg-surface-hover'
                  )}
                >
                  <Icon
                    className={cn(
                      'mt-0.5 h-4 w-4 shrink-0 transition-colors duration-150',
                      active ? 'text-primary' : 'text-muted group-hover:text-foreground'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-sm leading-tight truncate',
                        active ? 'font-semibold text-primary' : 'font-medium text-foreground'
                      )}
                    >
                      {item.label}
                    </p>
                    <p
                      className={cn(
                        'mt-0.5 text-xs truncate',
                        active ? 'text-primary/80' : 'text-muted'
                      )}
                    >
                      {item.hint}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Persistent Left Navigation Rail (Desktop) */}
      <aside className="hidden lg:flex lg:w-[272px] lg:shrink-0 lg:flex-col border-r border-border bg-surface sticky top-0 h-screen">
        {/* Brand Masthead */}
        <div className="flex h-16 items-center justify-between gap-2 border-b border-border/80 px-5">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-lg font-bold tracking-[-0.03em] text-foreground whitespace-nowrap"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-primary text-primary-foreground shadow-[0_2px_8px_rgba(37,99,235,0.22)]">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <div className="leading-none">
              <span className="block">SkillLedger</span>
              <span className="mt-0.5 block text-[11px] font-medium text-muted tracking-normal">
                {workspaceTitle(workspace)}
              </span>
            </div>
          </Link>
        </div>

        {/* Grouped Navigation */}
        <nav
          aria-label="Workspace navigation"
          className="flex-1 overflow-y-auto px-3 py-5"
        >
          {renderNavGroups()}
        </nav>

        {/* Bottom Tenant & Platform Overview Footer */}
        <div className="border-t border-border/80 p-4 space-y-3 bg-surface-hover/50">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-surface border border-border text-primary">
              <Building2 className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">{tenantDisplay}</p>
              <p className="text-xs text-muted truncate">{formatRoleLabel(profile.role)} · RLS active</p>
            </div>
          </div>

          <Link
            href="/"
            className="flex items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-2 text-xs font-medium text-muted hover:bg-surface hover:text-foreground transition-colors duration-150"
          >
            <span className="inline-flex items-center gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" />
              Platform overview
            </span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-surface/92 backdrop-blur-md">
          <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle workspace navigation"
                className="lg:hidden rounded-[var(--radius-sm)] p-2 text-muted hover:bg-surface-subtle hover:text-foreground cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>

              <Link
                href="/"
                className="lg:hidden flex items-center gap-2 text-base font-bold tracking-tight text-foreground"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-primary text-primary-foreground">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span>SkillLedger</span>
              </Link>

              {/* Contextual Breadcrumb (Desktop) */}
              <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
                <span className="text-muted truncate max-w-[200px]">{tenantDisplay}</span>
                <ChevronRight className="h-4 w-4 text-border-strong shrink-0" />
                <span className="font-semibold text-foreground truncate">
                  {activeItem?.label ?? workspaceTitle(workspace)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <PersonaSwitcher
                currentEmail={profile.email}
                currentName={profile.full_name}
                currentTenantName={tenantDisplay}
                currentRoleLabel={formatRoleLabel(profile.role)}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAuditOpen(true)}
                className="hidden sm:inline-flex"
              >
                <History className="h-3.5 w-3.5 text-muted" />
                Audit log
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                loading={signingOut}
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden md:inline">Sign out</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Mobile Slide-down Navigation */}
        {mobileMenuOpen ? (
          <div className="lg:hidden border-b border-border bg-surface px-4 py-4 space-y-4 shadow-md">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">{tenantDisplay}</p>
                <p className="text-xs text-muted">{formatRoleLabel(profile.role)}</p>
              </div>
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs font-medium text-primary hover:underline"
              >
                Platform overview
              </Link>
            </div>

            {renderNavGroups(() => setMobileMenuOpen(false))}

            <div className="pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAuditOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-muted hover:bg-surface-subtle hover:text-foreground cursor-pointer"
              >
                <History className="h-4 w-4 shrink-0" />
                <span>Inspect SHA-256 audit log</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Main Workspace Canvas */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      <AuditDrawer open={auditOpen} onOpenChange={setAuditOpen} tenantName={tenantDisplay} />
    </div>
  );
}
