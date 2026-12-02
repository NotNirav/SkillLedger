'use client';

import * as React from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { Drawer } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDateTime, truncateHash } from '@/lib/utils';

interface AuditRow {
  id: string;
  seq_no: number;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  prev_hash: string;
  entry_hash: string;
  created_at: string;
}

export function AuditDrawer({
  open,
  onOpenChange,
  tenantName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantName: string;
}) {
  const [entries, setEntries] = React.useState<AuditRow[]>([]);
  const [loading, setLoading] = React.useState(false);

  const loadEntries = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/audit/recent');
      if (res.ok) {
        const json = (await res.json()) as { entries: AuditRow[] };
        setEntries(json.entries || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (open) {
      void loadEntries();
    }
  }, [open, loadEntries]);

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title="Tenant Audit Trail"
      description={`Append-only SHA-256 hash-chained records visible to your role in ${tenantName}.`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-xs text-verified font-medium">
          <ShieldCheck className="h-4 w-4" />
          <span>Protected by PostgreSQL immutability trigger</span>
        </div>
        <Button variant="outline" size="sm" onClick={loadEntries} loading={loading}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-muted py-6 text-center">
          No audit events visible for your current scope yet.
        </p>
      ) : (
        <div className="divide-y divide-border border border-border rounded-[var(--radius-md)]">
          {entries.map((row) => (
            <div key={row.id} className="p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground tabular-nums">
                  #{row.seq_no} {row.action}
                </span>
                <Badge status="neutral">{row.actor_role}</Badge>
              </div>
              <p className="text-xs text-muted">
                Entity: {row.entity_type} ({row.entity_id.slice(0, 18)})
              </p>
              <div className="font-mono text-[11px] text-muted bg-surface-subtle rounded-[var(--radius-sm)] px-2.5 py-1.5 break-all">
                <div>prev: {truncateHash(row.prev_hash, 12)}</div>
                <div className="text-foreground">hash: {truncateHash(row.entry_hash, 12)}</div>
              </div>
              <p className="text-[11px] text-muted tabular-nums">{formatDateTime(row.created_at)}</p>
            </div>
          ))}
        </div>
      )}
    </Drawer>
  );
}
