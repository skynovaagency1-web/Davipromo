import { Heart, MapPin, ShieldCheck } from 'lucide-react';
import type { Ad, AdId } from '@/lib/data';
import { fmtMoney, fmtTime, TAGS } from '@/lib/data';
import type { Dict, Lang } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface AdCardProps {
  ad: Ad;
  lang: Lang;
  t: Dict;
  isFav: boolean;
  onToggleFav: (id: AdId) => void;
  onOpen?: (id: AdId) => void;
}

export function AdCard({ ad, lang, t, isFav, onToggleFav, onOpen }: AdCardProps) {
  return (
    <article
      className="glass group cursor-pointer overflow-hidden transition-transform duration-150 hover:-translate-y-[3px] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      onClick={() => onOpen?.(ad.id)}
      onKeyDown={(event) => {
        if (!onOpen || event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(ad.id);
        }
      }}
      role={onOpen ? 'link' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={onOpen ? ad.title[lang] : undefined}
    >
      <div className="relative h-[148px] overflow-hidden bg-[#d8c9b9]">
        <img
          src={ad.img}
          alt={ad.title[lang]}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.opacity = '0.25';
          }}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute top-[9px] left-[9px] rounded-full bg-[rgba(44,37,29,.9)] px-2 py-[5px] font-mono text-[9px] tracking-[.1em] text-goldlight uppercase">
          {TAGS[ad.tag][lang]}
        </span>
        <button
          type="button"
          aria-label={
            lang === 'fr'
              ? isFav
                ? 'Retirer des favoris'
                : 'Ajouter aux favoris'
              : isFav
                ? 'Remove from favourites'
                : 'Add to favourites'
          }
          aria-pressed={isFav}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav(ad.id);
          }}
          className={cn(
            'absolute top-[9px] right-[9px] grid size-8 cursor-pointer place-items-center rounded-full border transition',
            isFav
              ? 'border-transparent bg-board text-goldlight'
              : 'border-white/60 bg-cream2/90 text-ink hover:text-board',
          )}
        >
          <Heart className="size-4" fill={isFav ? 'currentColor' : 'none'} strokeWidth={1.8} />
        </button>
      </div>

      <div className="px-[13px] pt-[11px] pb-[13px]">
        <div className="font-mono text-[13.5px] font-medium tabular-nums">
          {fmtMoney(ad.price, lang)}
          {ad.per ? t.perMonth : ''}
        </div>
        <h3 className="mt-1 mb-0.5 line-clamp-2 font-serif text-[20px] leading-[1.18] font-medium">
          {ad.title[lang]}
        </h3>
        <div className="flex items-center justify-between gap-2 text-xs font-light text-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3 shrink-0" />
            {ad.city}
          </span>
          <span className="tabular-nums">{fmtTime(ad.minutes)}</span>
        </div>
        {ad.verified && (
          <div className="mt-2 flex items-center gap-1.5 font-mono text-[9.5px] tracking-[.1em] text-signal uppercase">
            <ShieldCheck className="size-3.5" />
            {t.verified}
          </div>
        )}
      </div>
    </article>
  );
}
