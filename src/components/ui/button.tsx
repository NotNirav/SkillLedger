import * as React from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'verified';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-foreground border border-primary shadow-[0_1px_2px_rgba(37,99,235,0.22)] hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  secondary:
    'bg-secondary text-secondary-foreground border border-transparent hover:bg-border/70 focus-visible:ring-2 focus-visible:ring-ring',
  outline:
    'bg-surface text-foreground border border-border shadow-[0_1px_2px_rgba(11,19,36,0.03)] hover:bg-surface-hover hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring',
  ghost:
    'bg-transparent text-muted border border-transparent hover:bg-surface-subtle hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
  destructive:
    'bg-destructive text-destructive-foreground border border-destructive hover:opacity-90 focus-visible:ring-2 focus-visible:ring-destructive',
  verified:
    'bg-verified text-primary-foreground border border-verified hover:opacity-92 focus-visible:ring-2 focus-visible:ring-verified',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-8.5 px-3 text-xs font-medium rounded-[var(--radius-sm)]',
  md: 'h-9.5 px-4 text-sm font-medium rounded-[var(--radius-md)]',
  lg: 'h-11 px-6 text-sm font-semibold rounded-[var(--radius-md)]',
  icon: 'h-9 w-9 p-0 rounded-[var(--radius-md)]',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center gap-2 whitespace-nowrap select-none cursor-pointer transition-[background-color,border-color,color,opacity,box-shadow,transform] duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 outline-none',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
