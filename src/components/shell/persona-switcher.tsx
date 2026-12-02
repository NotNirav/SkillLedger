'use client';

import * as React from 'react';
import { ChevronDown, UserCheck, Building2, Check } from 'lucide-react';
import { DEMO_PERSONAS, TENANT_A_ID, TENANT_B_ID, type PersonaKey } from '@/lib/demo-personas';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';

export function PersonaSwitcher({
  currentEmail,
  currentName,
  currentTenantName,
}: {
  currentEmail: string;
  currentName: string;
  currentTenantName: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [switchingKey, setSwitchingKey] = React.useState<PersonaKey | null>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const { pushToast } = useToast();

  React.useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  async function handleSwitch(personaKey: PersonaKey) {
    setSwitchingKey(personaKey);
    try {
      const res = await fetch('/api/auth/persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personaKey }),
      });
      const json = (await res.json()) as {
        error?: string;
        redirectPath?: string;
        persona?: { name: string; tenantName: string };
      };
      if (!res.ok) {
        pushToast({
          title: 'Persona switch failed',
          description: json.error || 'Unable to establish Supabase Auth session.',
          variant: 'error',
        });
        return;
      }
      pushToast({
        title: `Signed in as ${json.persona?.name ?? personaKey}`,
        description: `Active tenant: ${json.persona?.tenantName ?? ''}`,
        variant: 'success',
      });
      setOpen(false);
      window.location.assign(json.redirectPath || '/');
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not reach auth switch endpoint.',
        variant: 'error',
      });
    } finally {
      setSwitchingKey(null);
    }
  }

  const tenantAPersonas = DEMO_PERSONAS.filter((p) => p.tenantId === TENANT_A_ID);
  const tenantBPersonas = DEMO_PERSONAS.filter((p) => p.tenantId === TENANT_B_ID);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm font-medium text-foreground hover:bg-surface-subtle cursor-pointer transition-[background-color,border-color] duration-150"
      >
        <UserCheck className="h-4 w-4 text-primary shrink-0" />
        <span className="max-w-[130px] sm:max-w-[190px] truncate">{currentName}</span>
        <span className="hidden md:inline text-xs text-muted border-l border-border pl-2 truncate max-w-[140px]">
          {currentTenantName}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-muted shrink-0" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-80 sm:w-96 rounded-[var(--radius-lg)] border border-border bg-surface shadow-xl z-50 overflow-hidden"
        >
          <div className="border-b border-border bg-surface-subtle/60 px-4 py-2.5">
            <p className="text-xs font-semibold text-foreground">
              Switch Demo Persona (Live Supabase Auth + RLS)
            </p>
            <p className="text-xs text-muted mt-0.5">
              Establishes a real JWT session enforcing database tenant isolation.
            </p>
          </div>

          <div className="max-h-[70vh] overflow-y-auto divide-y divide-border">
            <div className="p-2">
              <div className="flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-primary">
                <Building2 className="h-3.5 w-3.5" />
                <span>Tenant A: VPPCOE&amp;VA &amp; Mumbai University</span>
              </div>
              {tenantAPersonas.map((p) => {
                const isActive = p.email === currentEmail;
                return (
                  <button
                    key={p.key}
                    type="button"
                    disabled={switchingKey !== null}
                    onClick={() => handleSwitch(p.key)}
                    className={cn(
                      'w-full flex items-start justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left cursor-pointer transition-colors duration-150',
                      isActive ? 'bg-primary/10' : 'hover:bg-surface-subtle'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                      <p className="text-xs text-muted">{p.roleLabel}</p>
                    </div>
                    {switchingKey === p.key ? (
                      <span className="text-xs text-primary font-medium shrink-0">Signing in...</span>
                    ) : isActive ? (
                      <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="p-2">
              <div className="flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-expired">
                <Building2 className="h-3.5 w-3.5" />
                <span>Tenant B: Partner Tech Institute (Isolated)</span>
              </div>
              {tenantBPersonas.map((p) => {
                const isActive = p.email === currentEmail;
                return (
                  <button
                    key={p.key}
                    type="button"
                    disabled={switchingKey !== null}
                    onClick={() => handleSwitch(p.key)}
                    className={cn(
                      'w-full flex items-start justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left cursor-pointer transition-colors duration-150',
                      isActive ? 'bg-primary/10' : 'hover:bg-surface-subtle'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                      <p className="text-xs text-muted">{p.roleLabel}</p>
                    </div>
                    {switchingKey === p.key ? (
                      <span className="text-xs text-primary font-medium shrink-0">Signing in...</span>
                    ) : isActive ? (
                      <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
