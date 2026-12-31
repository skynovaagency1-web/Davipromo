import { useNavigate } from 'react-router-dom';
import { AdCard } from '@/components/AdCard';
import { FilterSidebar } from '@/components/FilterSidebar';
import { Button } from '@/components/ui/button';
import { CATEGORIES, fmtCount } from '@/lib/data';
import type { ConditionKey, SellerType } from '@/lib/data';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';
import { cn } from '@/lib/utils';

interface AdResultsProps {
  id?: string;
  className?: string;
}

export function AdResults({ id = 'ads', className }: AdResultsProps) {
  const {
    lang,
    t,
    sharedAds,
    category,
    setCategory,
    sort,
    setSort,
    conditions,
    setConditions,
    verifiedOnly,
    setVerifiedOnly,
    sellerTypes,
    setSellerTypes,
    filteredAds,
    favs,
    toggleFav,
    resetFilters,
  } = useSite();
  const copy = siteCopy[lang];
  const navigate = useNavigate();

  const activeCategoryName =
    category === 'All'
      ? t.titleAll
      : (CATEGORIES.find((item) => item.key === category)?.name[lang] ?? t.titleAll);

  return (
    <div
      id={id}
      className={cn(
        'mx-auto grid max-w-[1160px] scroll-mt-28 items-start gap-[22px] px-5 pt-[26px] pb-2 md:grid-cols-[218px_1fr]',
        className,
      )}
    >
      <FilterSidebar
        lang={lang}
        t={t}
        ads={sharedAds}
        activeCategory={category}
        onCategory={setCategory}
        conditions={conditions}
        onCondition={(key: ConditionKey) =>
          setConditions((previous) => ({ ...previous, [key]: !previous[key] }))
        }
        verifiedOnly={verifiedOnly}
        onVerifiedOnly={setVerifiedOnly}
        sellerTypes={sellerTypes}
        onSellerType={(key: SellerType) =>
          setSellerTypes((previous) => ({ ...previous, [key]: !previous[key] }))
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
              {fmtCount(filteredAds.length, lang)} {t.countSuffix}
            </p>
          </div>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as typeof sort)}
            aria-label={copy.common.sortLabel}
            className="cursor-pointer rounded-full border border-[rgba(44,37,29,.18)] bg-cream2/85 px-[13px] py-[9px] text-[13px] outline-none"
          >
            <option value="new">{t.sortNew}</option>
            <option value="low">{t.sortLow}</option>
            <option value="high">{t.sortHigh}</option>
          </select>
        </div>

        {filteredAds.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-[14px] lg:grid-cols-3">
            {filteredAds.map((ad) => (
              <AdCard
                key={ad.id}
                ad={ad}
                lang={lang}
                t={t}
                isFav={favs.has(ad.id)}
                onToggleFav={toggleFav}
                onOpen={(adId) => navigate(`/annonces/${adId}`)}
              />
            ))}
          </div>
        ) : (
          <div className="glass mt-4 rounded-[18px] p-9 text-center text-muted">
            <p>{t.noResults}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={resetFilters}>
              {copy.listings.clear}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
