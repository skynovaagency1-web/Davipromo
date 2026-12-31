import { CircleHelp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageIntro } from '@/components/PageIntro';
import { Button } from '@/components/ui/button';
import { siteCopy } from '@/lib/site-copy';
import { legalCopy } from '@/lib/legal-copy';
import { useSite } from '@/lib/site';

type InfoPageKey =
  | 'help'
  | 'safety'
  | 'privacy'
  | 'advertising'
  | 'plans'
  | 'terms'
  | 'legal'
  | 'cookies';

export function InfoPage({ page }: { page: InfoPageKey }) {
  const { lang } = useSite();
  const navigate = useNavigate();
  const content =
    page === 'terms' || page === 'legal' || page === 'cookies'
      ? legalCopy[lang][page]
      : siteCopy[lang].info[page];

  return (
    <>
      <PageIntro
        dark
        eyebrow={content.eyebrow}
        title={content.title}
        description={content.subtitle}
      />

      <div className="mx-auto grid max-w-[1000px] items-start gap-6 px-5 pt-2 lg:grid-cols-[1fr_280px]">
        <div className="glass p-6 sm:p-8">
          <div className="grid gap-4">
            {content.sections.map((section, index) =>
              page === 'help' ? (
                <details key={section.title} className="group rounded-2xl border border-[rgba(44,37,29,.14)] bg-cream2/55 px-5 py-4">
                  <summary className="cursor-pointer list-none font-serif text-[24px] leading-none font-medium">
                    <span className="mr-3 font-mono text-[11px] text-signal">{String(index + 1).padStart(2, '0')}</span>
                    {section.title}
                  </summary>
                  <p className="mt-3 border-t border-[rgba(44,37,29,.12)] pt-3 text-sm leading-[1.7] font-light text-[#5c4f3f]">
                    {section.body}
                  </p>
                </details>
              ) : (
                <section key={section.title} className="border-b border-[rgba(44,37,29,.14)] pb-5 last:border-0 last:pb-0">
                  <div className="font-mono text-[10px] tracking-[.14em] text-signal uppercase">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <h2 className="mt-2 font-serif text-[28px] leading-none font-medium">{section.title}</h2>
                  <p className="mt-2 text-sm leading-[1.7] font-light text-[#5c4f3f]">{section.body}</p>
                </section>
              ),
            )}
          </div>
        </div>

        <aside className="board-panel rounded-[24px] p-6 text-cream">
          <CircleHelp className="size-7 text-gold" />
          <h2 className="mt-4 font-serif text-[30px] leading-[1.05] font-medium">{content.title}</h2>
          <p className="mt-3 text-sm leading-[1.6] font-light text-cream/70">{content.subtitle}</p>
          <Button variant="gold" className="mt-6 w-full" onClick={() => navigate(content.ctaTo)}>
            {content.ctaLabel}
          </Button>
        </aside>
      </div>
    </>
  );
}
