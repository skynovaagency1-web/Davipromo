import { ArrowUpRight, Building2, MapPin, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageIntro } from '@/components/PageIntro';
import { Button } from '@/components/ui/button';
import { CATEGORIES, PROFESSIONALS, fmtCount } from '@/lib/data';
import type { CategoryKey } from '@/lib/data';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';

export function ProfessionalsPage() {
  const { lang, ads, resetFilters, setCategory } = useSite();
  const copy = siteCopy[lang];
  const navigate = useNavigate();
  const professionalAdCount = new Set(
    PROFESSIONALS.flatMap((professional) => professional.adIds),
  ).size;
  const statsValue = `${PROFESSIONALS.length} ${lang === 'fr' ? 'enseignes' : 'businesses'} · ${professionalAdCount} ${lang === 'fr' ? 'annonces' : 'ads'}`;

  const openCategory = (category: CategoryKey) => {
    resetFilters();
    setCategory(category);
    navigate(`/annonces?cat=${category}`);
  };

  return (
    <>
      <PageIntro
        dark
        eyebrow={copy.professionals.eyebrow}
        title={copy.professionals.title}
        description={copy.professionals.subtitle}
      >
        <div className="mr-auto border-l border-cream/20 pl-4">
          <div className="font-mono text-[20px] text-goldlight">{statsValue}</div>
          <div className="mt-1 font-mono text-[9.5px] tracking-[.12em] text-cream/55 uppercase">
            {copy.professionals.statsLabel}
          </div>
        </div>
        <Button variant="gold" onClick={() => navigate('/deposer')}>
          {copy.professionals.ctaBtn}
        </Button>
      </PageIntro>

      <section id="featured" className="mx-auto max-w-[1160px] scroll-mt-28 px-5 pt-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="font-mono text-[10.5px] tracking-[.18em] text-signal uppercase">
              {copy.professionals.featuredLabel}
            </span>
            <h2 className="mt-2 font-serif text-[clamp(30px,4vw,44px)] leading-none font-medium">
              {copy.professionals.directoryTitle}
            </h2>
            <p className="mt-2 max-w-[600px] text-sm font-light text-muted">
              {copy.professionals.directoryText}
            </p>
          </div>
          <Building2 className="size-7 text-signal" strokeWidth={1.4} />
        </div>

        <div className="mt-5 grid gap-[18px] md:grid-cols-2">
          {PROFESSIONALS.map((professional) => {
            const profileAds = professional.adIds.flatMap((adId) => {
              const ad = ads.find((item) => item.id === adId);
              return ad ? [ad] : [];
            });
            const firstAd = profileAds[0];
            if (!firstAd) return null;
            const categoryName = CATEGORIES.find((item) => item.key === professional.category)?.name[lang];

            return (
              <article key={professional.id} className="glass group overflow-hidden">
                <div className="relative h-[190px] overflow-hidden bg-[#d8c9b9]">
                  <img
                    src={firstAd.img}
                    alt={professional.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-board/90 px-3 py-1.5 font-mono text-[9px] tracking-[.1em] text-goldlight uppercase">
                    {categoryName}
                  </span>
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-[28px] leading-none font-medium">{professional.name}</h3>
                      <div className="mt-2 inline-flex items-center gap-1 text-xs text-muted">
                        <MapPin className="size-3.5" />
                        {professional.city}
                      </div>
                    </div>
                    {professional.verified && (
                      <ShieldCheck className="size-5 shrink-0 text-signal" aria-label={copy.professionals.verified} />
                    )}
                  </div>
                  <p className="mt-3 text-sm leading-[1.6] font-light text-[#5c4f3f]">
                    {professional.description[lang]}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(44,37,29,.14)] pt-4">
                    <span className="font-mono text-[10px] tracking-[.08em] text-signal uppercase">
                      {fmtCount(profileAds.length, lang)} {copy.professionals.adsCount}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openCategory(professional.category)}
                    >
                      {copy.professionals.viewAds}
                      <ArrowUpRight className="size-4" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-[1160px] px-5 pt-7">
        <div className="board-panel flex flex-wrap items-center gap-5 rounded-[26px] p-7 text-cream sm:p-9">
          <div className="max-w-[580px]">
            <h2 className="font-serif text-[clamp(30px,4vw,44px)] leading-[1.05] font-medium">
              {copy.professionals.ctaTitle}
            </h2>
            <p className="mt-2 text-sm leading-[1.6] font-light text-cream/75">
              {copy.professionals.ctaText}
            </p>
          </div>
          <Button variant="gold" size="lg" className="ml-auto" onClick={() => navigate('/deposer')}>
            {copy.professionals.ctaBtn}
            <ArrowUpRight className="size-4" />
          </Button>
        </div>
      </section>
    </>
  );
}
