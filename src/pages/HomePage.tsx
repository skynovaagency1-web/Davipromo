import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdResults } from '@/components/AdResults';
import { CtaSection } from '@/components/CtaSection';
import { Hero } from '@/components/Hero';
import { CarouselSqueeze } from '@/components/ui/carousel-squeeze';
import type { CarouselSlideData } from '@/components/ui/carousel-squeeze';
import { SLIDES } from '@/lib/data';
import type { CategoryKey, NewAdInput } from '@/lib/data';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';
import { preferredScrollBehavior } from '@/lib/utils';

function scrollToAds() {
  document.getElementById('ads')?.scrollIntoView({ behavior: preferredScrollBehavior() });
}

export function HomePage() {
  const {
    lang,
    t,
    sharedAds,
    boardAds,
    setCategory,
    addAd,
    resetFilters,
  } = useSite();
  const copy = siteCopy[lang];
  const [mobileCarousel, setMobileCarousel] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 639px)');
    const update = () => setMobileCarousel(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const selectCategory = useCallback(
    (category: CategoryKey) => {
      setCategory(category);
      scrollToAds();
    },
    [setCategory],
  );

  const carouselSlides: CarouselSlideData[] = useMemo(
    () =>
      SLIDES.map((slide) => ({
        id: slide.id,
        image: slide.img,
        city: slide.city,
        title: slide.title[lang],
        description: slide.desc[lang],
        actionLabel: t.slideView,
      })),
    [lang, t],
  );

  const handleSlideAction = useCallback(
    (slide: CarouselSlideData) => {
      const found = SLIDES.find((item) => item.id === slide.id);
      if (found) selectCategory(found.cat);
    },
    [selectCategory],
  );

  const handlePost = useCallback(
    async (input: NewAdInput) => {
      await addAd(input);
      resetFilters();
      window.setTimeout(scrollToAds, 60);
    },
    [addAd, resetFilters],
  );

  return (
    <>
      <Hero
        lang={lang}
        t={t}
        ads={sharedAds}
        boardAds={boardAds}
        onBoardClick={(ad) => selectCategory(ad.cat)}
      />

      <section className="mx-auto max-w-[1160px] px-5 pt-[26px]">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="font-mono text-[10.5px] tracking-[.18em] text-signal uppercase">
              {t.browseEyebrow}
            </span>
            <h2 className="mt-2 font-serif text-[clamp(28px,3.6vw,40px)] leading-none font-medium">
              {t.browseTitle}
            </h2>
          </div>
          <Link to="/annonces" className="text-sm text-signal underline underline-offset-4 hover:text-ink" onClick={resetFilters}>
            {copy.common.viewAll}
          </Link>
        </div>
        <CarouselSqueeze
          slides={carouselSlides}
          height={mobileCarousel ? 220 : 320}
          gap={16}
          slatGap={8}
          slatWidth={8}
          radius={12}
          duration={1000}
          hoverGrow
          autoplay={false}
          controls
          accent="#c9a47e"
          accentForeground="#2c251d"
          onAction={handleSlideAction}
          previousLabel={lang === 'fr' ? 'Diapositive précédente' : 'Previous slide'}
          nextLabel={lang === 'fr' ? 'Diapositive suivante' : 'Next slide'}
        />
      </section>

      <AdResults />
      <CtaSection lang={lang} t={t} onPost={handlePost} />
    </>
  );
}
