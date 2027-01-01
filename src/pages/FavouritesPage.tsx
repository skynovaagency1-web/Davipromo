import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AdCard } from '@/components/AdCard';
import { PageIntro } from '@/components/PageIntro';
import { Button } from '@/components/ui/button';
import { fmtCount } from '@/lib/data';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';

export function FavouritesPage() {
  const { lang, t, sharedAds, favs, toggleFav, resetFilters } = useSite();
  const copy = siteCopy[lang];
  const navigate = useNavigate();
  const favouriteAds = sharedAds.filter((ad) => favs.has(ad.id));

  return (
    <>
      <PageIntro
        eyebrow={copy.favourites.eyebrow}
        title={copy.favourites.title}
        description={copy.favourites.subtitle}
      >
        {favouriteAds.length > 0 && (
          <span className="font-mono text-[11px] tracking-[.1em] text-signal uppercase">
            {fmtCount(favouriteAds.length, lang)} {copy.favourites.count}
          </span>
        )}
      </PageIntro>

      <section className="mx-auto max-w-[1160px] px-5 pt-2">
        {favouriteAds.length > 0 ? (
          <div className="grid grid-cols-2 gap-[14px] lg:grid-cols-3">
            {favouriteAds.map((ad) => (
              <AdCard
                key={ad.id}
                ad={ad}
                lang={lang}
                t={t}
                isFav
                onToggleFav={toggleFav}
                onOpen={(adId) => navigate(`/annonces/${adId}`)}
              />
            ))}
          </div>
        ) : (
          <div className="glass flex flex-col items-center rounded-[24px] px-6 py-14 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-board text-goldlight">
              <Heart className="size-6" />
            </span>
            <h2 className="mt-5 font-serif text-[34px] leading-none font-medium">{copy.favourites.emptyTitle}</h2>
            <p className="mt-2 max-w-[420px] text-sm leading-[1.6] font-light text-muted">{copy.favourites.emptyText}</p>
            <Button
              variant="gold"
              className="mt-6"
              onClick={() => {
                resetFilters();
                navigate('/annonces');
              }}
            >
              {copy.favourites.emptyBtn}
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
