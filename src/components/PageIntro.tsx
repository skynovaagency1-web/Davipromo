import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageIntroProps {
  eyebrow: string;
  title: string;
  description?: string;
  dark?: boolean;
  children?: ReactNode;
}

export function PageIntro({ eyebrow, title, description, dark = false, children }: PageIntroProps) {
  return (
    <section className="mx-auto max-w-[1160px] px-5 pt-8 pb-5">
      <div
        className={cn(
          'rounded-[26px] p-7 sm:p-9',
          dark ? 'board-panel text-cream' : 'glass',
        )}
      >
        <div
          className={cn(
            'font-mono text-[10.5px] tracking-[.18em] uppercase',
            dark ? 'text-gold' : 'text-signal',
          )}
        >
          {eyebrow}
        </div>
        <h1 className="mt-2 max-w-[760px] font-serif text-[clamp(36px,5vw,58px)] leading-[1.02] font-medium text-balance">
          {title}
        </h1>
        {description && (
          <p
            className={cn(
              'mt-3 max-w-[650px] text-[16px] leading-[1.6] font-light',
              dark ? 'text-cream/75' : 'text-[#5c4f3f]',
            )}
          >
            {description}
          </p>
        )}
        {children && <div className="mt-5 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}
