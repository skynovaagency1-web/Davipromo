import type { Ad } from '@/lib/data';
import { fmtCount, fmtMoney, fmtTime } from '@/lib/data';
import type { Dict, Lang } from '@/lib/i18n';

interface HeroProps {
  lang: Lang;
  t: Dict;
  ads: Ad[];
  boardAds: Ad[];
  onBoardClick: (ad: Ad) => void;
}

export function Hero({ lang, t, ads, boardAds, onBoardClick }: HeroProps) {
  const sellerCount = new Set(
    ads.map((ad) => ad.sellerName || `${ad.city}-${ad.seller}`),
  ).size;

  return (
    <section className="mx-auto grid max-w-[1160px] items-center gap-[30px] px-5 pt-[34px] pb-1.5 lg:grid-cols-[1.15fr_.85fr]">
      <div>
        <div className="font-mono text-[10.5px] tracking-[.18em] text-signal uppercase">
          {t.heroEyebrow}
        </div>
        <h1 className="mt-3 mb-2.5 font-serif text-[clamp(42px,6vw,68px)] leading-[.98] font-medium tracking-[-.01em] text-balance">
          {lang === 'fr' ? (
            <>
              Tout à vendre,
              <br />
              <em className="font-normal">à prix connu.</em>
            </>
          ) : (
            <>
              Everything for sale,
              <br />
              <em className="font-normal">at a known price.</em>
            </>
          )}
        </h1>
        <p className="max-w-[540px] text-[17px] leading-[1.6] font-light text-[#4f4436]">
          {t.heroSub}
        </p>
        <div className="mt-4 flex flex-wrap gap-[18px]">
          <div>
            <span className="font-mono text-[10px] tracking-[.1em] text-signal uppercase">{t.statLive}</span>
            <b className="mt-0.5 block font-mono text-[17px] font-medium tabular-nums">{fmtCount(ads.length, lang)}</b>
          </div>
          <div>
            <span className="font-mono text-[10px] tracking-[.1em] text-signal uppercase">{t.statSellers}</span>
            <b className="mt-0.5 block font-mono text-[17px] font-medium tabular-nums">{fmtCount(sellerCount, lang)}</b>
          </div>
          <div>
            <span className="font-mono text-[10px] tracking-[.1em] text-signal uppercase">{t.statComm}</span>
            <b className="mt-0.5 block font-mono text-[17px] font-medium tabular-nums">0 %</b>
          </div>
        </div>
      </div>

      <div className="board-panel overflow-hidden rounded-[24px] p-[22px] text-cream">
        <div className="font-mono text-[10.5px] tracking-[.18em] text-gold uppercase">
          {t.boardEyebrow}
        </div>
        <h3 className="mt-1 mb-1 font-serif text-[27px] font-medium">{t.boardTitle}</h3>
        <div>
          {boardAds.map((ad) => (
            <button
              key={ad.id}
              type="button"
              onClick={() => onBoardClick(ad)}
              className="flex w-full cursor-pointer items-baseline justify-between gap-3.5 border-t border-cream/15 py-2.5 text-left text-sm transition hover:bg-white/5"
            >
              <span className="min-w-0">
                <span className="mr-3 font-mono text-[11.5px] text-cream/60 tabular-nums">
                  {fmtTime(ad.minutes)}
                </span>
                <span className="text-cream/90">{ad.title[lang].split('—')[0].trim()}</span>
              </span>
              <span className="font-mono text-[13px] whitespace-nowrap text-goldlight tabular-nums">
                {fmtMoney(ad.price, lang)}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-3 font-mono text-[9.5px] tracking-[.12em] text-cream/50 uppercase">
          {t.boardNote}
        </p>
      </div>
    </section>
  );
}
