import * as React from 'react';
import { cn } from '@/lib/utils';

export type BadgeStatus =
  | 'verified'
  | 'evidence_linked'
  | 'observed'
  | 'claimed'
  | 'expired'
  | 'warning'
  | 'destructive'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'neutral';

const badgeStyles: Record<BadgeStatus, string> = {
  verified: 'bg-verified-bg text-verified border-verified/25',
  approved: 'bg-verified-bg text-verified border-verified/25',
  evidence_linked: 'bg-evidence-linked-bg text-evidence-linked border-evidence-linked/25',
  observed: 'bg-observed-bg text-observed border-observed/25',
  claimed: 'bg-claimed-bg text-claimed border-claimed/25',
  expired: 'bg-expired-bg text-expired border-expired/30',
  pending: 'bg-expired-bg text-expired border-expired/30',
  warning: 'bg-warning-bg text-warning border-warning/30',
  destructive: 'bg-destructive-bg text-destructive border-destructive/25',
  rejected: 'bg-destructive-bg text-destructive border-destructive/25',
  neutral: 'bg-surface-subtle text-muted border-border',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status?: BadgeStatus;
}

/**
 * Semantic status pill strictly for skill verification states, workflow statuses,
 * and compliance alerts (never used as decorative labels).
 */
export function Badge({ status = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2 py-0.5 text-xs font-medium leading-5 whitespace-nowrap',
        badgeStyles[status],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
