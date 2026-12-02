'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  CheckSquare,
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
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDENT_NAV: NavItem[] = [
  { href: '/student', label: 'Skill profile', icon: Award },
  { href: '/student/import', label: 'Safe code & proof import', icon: GitBranch },
  { href: '/student/mock-drive', label: 'Mock drive studio', icon: TerminalSquare },
  { href: '/student/learning-path', label: 'Learning path', icon: Route },
  { href: '/student/drives', label: 'Target companies & drives', icon: Briefcase },
  { href: '/student/privacy', label: 'Privacy & DPDP consent', icon: Lock },
];

const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Cohort dashboard', icon: LayoutDashboard },
  { href: '/admin/approvals', label: 'HITL approval inbox', icon: CheckSquare },
  { href: '/admin/intelligence', label: 'AI gap & predictions', icon: Sparkles },
  { href: '/admin/drives', label: 'Drives & mail allocator', icon: CalendarClock },
  { href: '/admin/eligibility', label: 'Versioned eligibility', icon: SlidersHorizontal },
  { href: '/admin/mock-setup', label: 'Mock drive setup', icon: BarChart3 },
  { href: '/admin/governance', label: 'Fairness, NAAC & RLS', icon: Scale },
];

const RECRUITER_NAV: NavItem[] = [
  { href: '/recruiter', label: 'Verified talent search', icon: SearchCheck },
  { href: '/recruiter/jds', label: 'Job descriptions', icon: FileText },
  { href: '/recruiter/drives', label: 'Shortlists & offers', icon: Briefcase },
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

  const navItems =
    workspace === 'student'
      ? STUDENT_NAV
      : workspace === 'admin'
        ? ADMIN_NAV
        : RECRUITER_NAV;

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

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Single-Line Institutional Header */}
      <header className="sticky top-0 z-40 h-14 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle workspace navigation"
              className="lg:hidden rounded-[var(--radius-sm)] p-1.5 text-muted hover:bg-surface-subtle hover:text-foreground cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link
              href="/"
              className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground whitespace-nowrap"
            >
              <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
              <span>SkillLedger</span>
            </Link>

            <div className="hidden sm:flex items-center gap-2 border-l border-border pl-3 min-w-0">
              <Building2 className="h-3.5 w-3.5 text-muted shrink-0" />
              <span className="text-xs font-medium text-foreground truncate max-w-[180px]">
                {tenantDisplay}
              </span>
              <Badge status="evidence_linked">{formatRoleLabel(profile.role)}</Badge>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PersonaSwitcher
              currentEmail={profile.email}
              currentName={profile.full_name}
              currentTenantName={tenantDisplay}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAuditOpen(true)}
              className="hidden sm:inline-flex"
            >
              <History className="h-3.5 w-3.5" />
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

      {/* Mobile Drawer Nav */}
      {mobileMenuOpen ? (
        <div className="lg:hidden border-b border-border bg-surface px-4 py-3 space-y-1">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-border">
            <span className="text-xs font-medium text-muted">{tenantDisplay}</span>
            <Badge status="evidence_linked">{formatRoleLabel(profile.role)}</Badge>
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm transition-colors duration-150',
                  active
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-muted hover:bg-surface-subtle hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setAuditOpen(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm text-muted hover:bg-surface-subtle hover:text-foreground cursor-pointer"
          >
            <History className="h-4 w-4 shrink-0" />
            <span>Audit log</span>
          </button>
        </div>
      ) : null}

      {/* Main Content Shell */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-6 lg:px-6">
        <aside className="hidden lg:block w-60 shrink-0">
          <nav aria-label="Workspace navigation" className="sticky top-20 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm transition-colors duration-150',
                    active
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-muted hover:bg-surface-subtle hover:text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="mt-6 pt-4 border-t border-border px-3 space-y-1.5 text-xs text-muted">
              <p className="font-medium text-foreground">Governance guarantees</p>
              <p>Proof-gated verification (365d expiry)</p>
              <p>Human-in-the-loop AI staging</p>
              <p>PostgreSQL tenant RLS active</p>
            </div>
          </nav>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <AuditDrawer open={auditOpen} onOpenChange={setAuditOpen} tenantName={tenantDisplay} />
    </div>
  );
}
