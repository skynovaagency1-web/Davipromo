import type { CategoryKey } from '@/lib/data';
import { CATEGORIES } from '@/lib/data';
import type { Dict, Lang } from '@/lib/i18n';

interface FooterProps {
  t: Dict;
  lang: Lang;
  onCategory: (cat: CategoryKey) => void;
}

function catName(key: CategoryKey, lang: Lang): string {
  return CATEGORIES.find((c) => c.key === key)?.name[lang] ?? key;
}

const h4Cls =
  'mb-1 font-mono text-[10.5px] tracking-[.16em] text-ink uppercase';
const linkCls = 'block hover:underline hover:underline-offset-4';

export function Footer({ t, lang, onCategory }: FooterProps) {
  return (
    <footer className="mt-11 border-t border-[rgba(44,37,29,.18)] pt-8 pb-6 text-sm font-light text-[#5c4f3f]">
      <div className="mx-auto max-w-[1160px] px-5">
        <div className="grid gap-6 leading-[2.1] md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <div className="font-serif text-[28px] leading-none text-ink">
              Market<span className="text-signal">.</span>
            </div>
            <p dangerouslySetInnerHTML={{ __html: t.footTag }} />
          </div>

          <nav aria-label={t.footExplore}>
            <h4 className={h4Cls}>{t.footExplore}</h4>
            <button type="button" className={`${linkCls} cursor-pointer bg-transparent`} onClick={() => onCategory('All')}>
              {t.footAllAds}
            </button>
            <button type="button" className={`${linkCls} cursor-pointer bg-transparent`} onClick={() => onCategory('Vehicles')}>
              {catName('Vehicles', lang)}
            </button>
            <button type="button" className={`${linkCls} cursor-pointer bg-transparent`} onClick={() => onCategory('Property')}>
              {catName('Property', lang)}
            </button>
            <button type="button" className={`${linkCls} cursor-pointer bg-transparent`} onClick={() => onCategory('Phones')}>
              {catName('Phones', lang)}
            </button>
          </nav>

          <nav aria-label={t.footBiz}>
            <h4 className={h4Cls}>{t.footBiz}</h4>
            <a className={linkCls} href="#ads">
              {t.footDir}
            </a>
            <a className={linkCls} href="#ads">
              {t.footFeat}
            </a>
            <a className={linkCls} href="#post">
              {t.footAds}
            </a>
            <a className={linkCls} href="#post">
              {t.footPlans}
            </a>
          </nav>

          <nav aria-label={t.footHelp}>
            <h4 className={h4Cls}>{t.footHelp}</h4>
            <a className={linkCls} href="#top">
              {t.footCentre}
            </a>
            <a className={linkCls} href="#ads">
              {t.footSafety}
            </a>
            <a className={linkCls} href="#post">
              {t.footContact}
            </a>
            <a className={linkCls} href="#top">
              {t.footPrivacy}
            </a>
          </nav>
        </div>

        <div className="mt-[22px] flex flex-wrap justify-between gap-2 border-t border-[rgba(44,37,29,.18)] pt-[15px] text-[12.5px]">
          <span>{t.copy}</span>
          <span className="font-mono text-[10px] tracking-[.1em] uppercase">{t.copyR}</span>
        </div>
      </div>
    </footer>
  );
}
