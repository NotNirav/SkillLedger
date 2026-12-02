'use client';

import * as React from 'react';
import { ArrowRight, Building2, Lock, ShieldCheck } from 'lucide-react';
import { DEMO_PERSONAS, TENANT_A_ID, TENANT_B_ID, type PersonaKey } from '@/lib/demo-personas';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';

export function LandingPortal({
  activeSession,
}: {
  activeSession: { fullName: string; role: string; tenantName: string; redirectPath: string } | null;
}) {
  const [loadingPersona, setLoadingPersona] = React.useState<PersonaKey | null>(null);
  const [email, setEmail] = React.useState('rahul.sharma@vppcoe.edu.in');
  const [password, setPassword] = React.useState('SkillLedger@2026!');
  const [loggingIn, setLoggingIn] = React.useState(false);
  const { pushToast } = useToast();

  async function launchPersona(personaKey: PersonaKey) {
    setLoadingPersona(personaKey);
    try {
      const res = await fetch('/api/auth/persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personaKey }),
      });
      const json = (await res.json()) as { error?: string; redirectPath?: string };
      if (!res.ok) {
        pushToast({
          title: 'Sign in failed',
          description: json.error || 'Could not sign in as selected persona.',
          variant: 'error',
        });
        return;
      }
      window.location.assign(json.redirectPath || '/');
    } catch {
      pushToast({
        title: 'Connection error',
        description: 'Unable to reach authentication endpoint.',
        variant: 'error',
      });
    } finally {
      setLoadingPersona(null);
    }
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { error?: string; redirectPath?: string };
      if (!res.ok) {
        pushToast({
          title: 'Invalid credentials',
          description: json.error || 'Check email and password.',
          variant: 'error',
        });
        return;
      }
      window.location.assign(json.redirectPath || '/student');
    } finally {
      setLoggingIn(false);
    }
  }

  const tenantA = DEMO_PERSONAS.filter((p) => p.tenantId === TENANT_A_ID);
  const tenantB = DEMO_PERSONAS.filter((p) => p.tenantId === TENANT_B_ID);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <span className="text-lg font-bold tracking-tight">SkillLedger</span>
          </div>
          {activeSession ? (
            <Button
              size="sm"
              onClick={() => window.location.assign(activeSession.redirectPath)}
            >
              Resume as {activeSession.fullName}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <span className="text-xs text-muted">Quasar 5.0 Placement Ledger</span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
        <section className="max-w-3xl space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Evidence-backed campus placement intelligence
          </h1>
          <p className="text-base text-muted max-w-2xl">
            Replace static PDF resumes with proof-verified skill ledgers, versioned eligibility,
            and human-controlled AI workflows across isolated college tenants.
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* One-Click Demo Persona Launcher */}
          <section className="lg:col-span-8 border border-border bg-surface rounded-[var(--radius-lg)] overflow-hidden">
            <div className="border-b border-border px-5 py-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  One-Click Demo Persona Switcher
                </h2>
                <p className="text-sm text-muted mt-0.5">
                  Each button signs into a live Supabase Auth account enforcing PostgreSQL RLS.
                </p>
              </div>
              <Badge status="verified">Live Auth + RLS</Badge>
            </div>

            <div className="divide-y divide-border">
              <div className="p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Tenant A: VPPCOE&amp;VA &amp; University of Mumbai (25 students)</span>
                </div>
                <div className="divide-y divide-border border border-border rounded-[var(--radius-md)]">
                  {tenantA.map((persona) => (
                    <div
                      key={persona.key}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 hover:bg-surface-subtle/50 transition-colors duration-150"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {persona.name}
                          </span>
                          <Badge
                            status={
                              persona.key === 'ananya_minor'
                                ? 'warning'
                                : persona.role === 'recruiter'
                                  ? 'evidence_linked'
                                  : 'neutral'
                            }
                          >
                            {persona.roleLabel}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted">{persona.highlight}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={persona.key === 'rahul_student' ? 'primary' : 'outline'}
                        loading={loadingPersona === persona.key}
                        disabled={loadingPersona !== null}
                        onClick={() => launchPersona(persona.key)}
                        className="shrink-0"
                      >
                        Enter workspace
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-2.5 bg-surface-subtle/30">
                <div className="flex items-center gap-2 text-xs font-semibold text-expired">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Tenant B: Partner Tech Institute (8 isolated students)</span>
                </div>
                <div className="divide-y divide-border border border-border bg-surface rounded-[var(--radius-md)]">
                  {tenantB.map((persona) => (
                    <div
                      key={persona.key}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 hover:bg-surface-subtle/50 transition-colors duration-150"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {persona.name}
                          </span>
                          <Badge status="neutral">{persona.roleLabel}</Badge>
                        </div>
                        <p className="text-xs text-muted">{persona.highlight}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        loading={loadingPersona === persona.key}
                        disabled={loadingPersona !== null}
                        onClick={() => launchPersona(persona.key)}
                        className="shrink-0"
                      >
                        Enter workspace
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Direct Email/Password Form */}
          <aside className="lg:col-span-4 border border-border bg-surface rounded-[var(--radius-lg)] p-5 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Institutional credentials
              </h2>
              <p className="text-sm text-muted mt-1">
                Sign in directly with any seeded tenant account.
              </p>
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="text-xs font-medium text-foreground block">
                  Email address
                </label>
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="login-password" className="text-xs font-medium text-foreground block">
                  Password
                </label>
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" loading={loggingIn}>
                Sign in with credentials
              </Button>
            </form>

            <div className="border-t border-border pt-4 space-y-2 text-xs text-muted">
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <Lock className="h-3.5 w-3.5 text-primary" />
                <span>Non-negotiable invariants active</span>
              </div>
              <ul className="space-y-1 list-disc pl-4">
                <li>Evidence-gated skill verification with 365-day auto expiry</li>
                <li>HITL approval required before AI candidacy or slot changes</li>
                <li>DPDP Act 2023 consent toggles and minor protection lock</li>
                <li>Four-Fifths (0.80) fairness auditing &amp; NAAC/NIRF exports</li>
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
