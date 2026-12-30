import { useCallback, useEffect, useMemo, useState } from 'react';
import { Header } from '@/components/Header';
import { Hero } from '@/components/Hero';
import { FilterSidebar } from '@/components/FilterSidebar';
import type { ConditionState, SellerState } from '@/components/FilterSidebar';
import { AdCard } from '@/components/AdCard';
import { CtaSection } from '@/components/CtaSection';
import type { NewAdInput } from '@/components/CtaSection';
import { Footer } from '@/components/Footer';
import { CarouselSqueeze } from '@/components/ui/carousel-squeeze';
import type { CarouselSlideData } from '@/components/ui/carousel-squeeze';
import {
  ADS,
  CAT_IMAGES,
  CATEGORIES,
  CITIES,
  SLIDES,
  fmtCount,
  type Ad,
  type CategoryKey,
  type ConditionKey,
  type SellerType,
} from '@/lib/data';
import { strings, type Lang } from '@/lib/i18n';

type SortKey = 'new' | 'low' | 'high';

function scrollToAds() {
  document.getElementById('ads')?.scrollIntoView({ behavior: 'smooth' });
}

function scrollToPost() {
  document.getElementById('post')?.scrollIntoView({ behavior: 'smooth' });
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('market-lang');
      return saved === 'en' || saved === 'fr' ? saved : 'fr';
    } catch {
      return 'fr';
    }
  });
  const t = strings[lang];

  useEffect(() => {
    try {
      localStorage.setItem('market-lang', lang);
    } catch {
      /* ignore */
    }
    document.documentElement.lang = lang;
  }, [lang]);

  const [ads, setAds] = useState<Ad[]>(ADS);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState<CategoryKey>('All');
  const [sort, setSort] = useState<SortKey>('new');
  const [conditions, setConditions] = useState<ConditionState>({
    new: true,
    like: true,
    used: true,
  });
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sellerTypes, setSellerTypes] = useState<SellerState>({
    business: true,
    private: true,
  });
  const [favs, setFavs] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem('market-favs');
      return new Set(raw ? (JSON.parse(raw) as number[]) : []);
    } catch {
      return new Set();
    }
  });
  const [mobileCarousel, setMobileCarousel] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('market-favs', JSON.stringify([...favs]));
    } catch {
      /* ignore */
    }
  }, [favs]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setMobileCarousel(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const selectCategory = useCallback((cat: CategoryKey) => {
    setCategory(cat);
    scrollToAds();
  }, []);

  const toggleFav = useCallback((id: number) => {
    setFavs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = ads.filter((ad) => {
      if (category !== 'All' && ad.cat !== category) return false;
      if (city && !ad.city.startsWith(city)) return false;
      if (!conditions[ad.condition]) return false;
      if (verifiedOnly && !ad.verified) return false;
      if (!sellerTypes[ad.seller]) return false;
      if (q) {
        const catName = CATEGORIES.find((c) => c.key === ad.cat)?.name;
        const hay = `${ad.title.fr} ${ad.title.en} ${ad.city} ${catName?.fr ?? ''} ${catName?.en ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const sorted = [...list];
    if (sort === 'low') sorted.sort((a, b) => a.price - b.price);
    else if (sort === 'high') sorted.sort((a, b) => b.price - a.price);
    else sorted.sort((a, b) => a.minutes - b.minutes);
    return sorted;
  }, [ads, category, city, conditions, verifiedOnly, sellerTypes, query, sort]);

  const boardAds = useMemo(
    () => [...ads].sort((a, b) => a.minutes - b.minutes).slice(0, 4),
    [ads],
  );

  const carouselSlides: CarouselSlideData[] = useMemo(
    () =>
      SLIDES.map((s) => ({
        id: s.id,
        image: s.img,
        city: s.city,
        title: s.title[lang],
        description: s.desc[lang],
        actionLabel: t.slideView,
      })),
    [lang, t],
  );

  const handleSlideAction = useCallback(
    (slide: CarouselSlideData) => {
      const found = SLIDES.find((s) => s.id === slide.id);
      if (found) selectCategory(found.cat);
    },
    [selectCategory],
  );

  const handlePost = useCallback((input: NewAdInput) => {
    const ad: Ad = {
      id: Date.now(),
      title: { fr: input.title, en: input.title },
      price: input.price,
      cat: input.cat,
      city: input.city,
      minutes: 0,
      img: CAT_IMAGES[input.cat],
      tag: 'new',
      condition: 'like',
      verified: false,
      seller: 'private',
    };
    setAds((prev) => [ad, ...prev]);
    setCategory('All');
    setQuery('');
    setCity('');
    setConditions({ new: true, like: true, used: true });
    setVerifiedOnly(false);
    setSellerTypes({ business: true, private: true });
    window.setTimeout(scrollToAds, 60);
  }, []);

  const activeCategoryName =
    category === 'All'
      ? t.titleAll
      : (CATEGORIES.find((c) => c.key === category)?.name[lang] ?? t.titleAll);

  return (
    <div id="top">
      <Header
        lang={lang}
        onLang={setLang}
        t={t}
        query={query}
        onQuery={setQuery}
        city={city}
        onCity={setCity}
        cities={CITIES}
        onSellClick={scrollToPost}
        onBusinessClick={() => {
          setSellerTypes({ business: true, private: false });
          scrollToAds();
        }}
        onSearchSubmit={scrollToAds}
      />

      <main>
        <Hero
          lang={lang}
          t={t}
          boardAds={boardAds}
          onBoardClick={(ad) => selectCategory(ad.cat)}
        />

        <section className="mx-auto max-w-[1160px] px-5 pt-[26px]">
          <div className="mb-4">
            <span className="font-mono text-[10.5px] tracking-[.18em] text-signal uppercase">
              {t.browseEyebrow}
            </span>
            <h2 className="mt-2 font-serif text-[clamp(28px,3.6vw,40px)] leading-none font-medium">
              {t.browseTitle}
            </h2>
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
          />
        </section>

        <div
          id="ads"
          className="mx-auto grid max-w-[1160px] scroll-mt-28 items-start gap-[22px] px-5 pt-[26px] pb-2 md:grid-cols-[218px_1fr]"
        >
          <FilterSidebar
            lang={lang}
            t={t}
            activeCategory={category}
            onCategory={setCategory}
            conditions={conditions}
            onCondition={(key: ConditionKey) =>
              setConditions((prev) => ({ ...prev, [key]: !prev[key] }))
            }
            verifiedOnly={verifiedOnly}
            onVerifiedOnly={setVerifiedOnly}
            sellerTypes={sellerTypes}
            onSellerType={(key: SellerType) =>
              setSellerTypes((prev) => ({ ...prev, [key]: !prev[key] }))
            }
          />

          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3.5">
              <div>
                <span className="font-mono text-[10.5px] tracking-[.18em] text-signal uppercase">
                  {t.marketplace}
                </span>
                <h2 className="mt-2 font-serif text-[clamp(32px,4.5vw,48px)] leading-none font-medium">
                  {activeCategoryName}
                </h2>
                <p className="mt-1.5 text-sm font-light text-[#5c4f3f]">
                  {fmtCount(filtered.length, lang)} {t.countSuffix}
                </p>
              </div>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Sort"
                className="cursor-pointer rounded-full border border-[rgba(44,37,29,.18)] bg-cream2/85 px-[13px] py-[9px] text-[13px] outline-none"
              >
                <option value="new">{t.sortNew}</option>
                <option value="low">{t.sortLow}</option>
                <option value="high">{t.sortHigh}</option>
              </select>
            </div>

            {filtered.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-[14px] lg:grid-cols-3">
                {filtered.map((ad) => (
                  <AdCard
                    key={ad.id}
                    ad={ad}
                    lang={lang}
                    t={t}
                    isFav={favs.has(ad.id)}
                    onToggleFav={toggleFav}
                  />
                ))}
              </div>
            ) : (
              <p className="glass mt-4 rounded-[18px] p-9 text-center text-muted">
                {t.noResults}
              </p>
            )}
          </div>
        </div>

        <CtaSection lang={lang} t={t} onPost={handlePost} />
      </main>

      <Footer t={t} lang={lang} onCategory={selectCategory} />
    </div>
  );
}
