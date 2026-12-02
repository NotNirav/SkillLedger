'use client';

import * as React from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PageHeaderProps {
  title: string;
  description: string;
  actions?: React.ReactNode;
  guideSummary?: string;
  guidePoints?: string[];
  className?: string;
}

export function PageHeader({
  title,
  description,
  actions,
  guideSummary,
  guidePoints,
  className,
}: PageHeaderProps) {
  const [guideOpen, setGuideOpen] = React.useState(false);

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="min-w-0 max-w-3xl">
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-foreground leading-tight">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-muted leading-relaxed">{description}</p>
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
        ) : null}
      </div>

      {guideSummary ? (
        <div className="rounded-[var(--radius-md)] border border-border bg-surface shadow-[0_1px_2px_rgba(11,19,36,0.03)]">
          <button
            type="button"
            onClick={() => setGuideOpen((v) => !v)}
            aria-expanded={guideOpen}
            className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left cursor-pointer hover:bg-surface-hover rounded-[var(--radius-md)] transition-colors duration-150"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Info className="h-4 w-4 text-primary shrink-0" />
              <span className="text-xs font-medium text-foreground truncate sm:whitespace-normal">
                {guideSummary}
              </span>
            </div>
            {guidePoints && guidePoints.length > 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-primary shrink-0">
                <span>{guideOpen ? 'Hide guide' : 'How it works'}</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform duration-180 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    guideOpen && 'rotate-180'
                  )}
                />
              </span>
            ) : null}
          </button>

          {guideOpen && guidePoints && guidePoints.length > 0 ? (
            <div className="border-t border-border/80 px-4 py-3 bg-surface-hover/60 rounded-b-[var(--radius-md)]">
              <ul className="space-y-1.5 text-xs text-muted leading-relaxed list-disc pl-5">
                {guidePoints.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
