import * as React from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'gold' | 'dark' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'default' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variants: Record<ButtonVariant, string> = {
  gold: 'btn-gold',
  dark: 'bg-board text-cream hover:brightness-125',
  outline:
    'bg-cream2/85 border border-[rgba(44,37,29,.18)] text-ink hover:bg-cream2',
  ghost: 'text-ink hover:bg-cream2/70',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-[13px]',
  default: 'px-5 py-[11px] text-sm',
  lg: 'px-6 py-[15px] text-[15px]',
};

export function Button({
  className,
  variant = 'dark',
  size = 'default',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-transparent font-semibold whitespace-nowrap transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
