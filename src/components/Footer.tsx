import { Link } from 'react-router-dom';
import type { CategoryKey } from '@/lib/data';
import { CATEGORIES } from '@/lib/data';
import { siteCopy } from '@/lib/site-copy';
import { legalCopy } from '@/lib/legal-copy';
import { useSite } from '@/lib/site';

function catName(key: CategoryKey, lang: 'fr' | 'en'): string {
  return CATEGORIES.find((category) => category.key === key)?.name[lang] ?? key;
}

const h4Cls = 'mb-1 font-mono text-[10.5px] tracking-[.16em] text-ink uppercase';
const linkCls = 'block hover:underline hover:underline-offset-4';

export function Footer() {
  const { t, lang, resetFilters, setCategory } = useSite();
  const copy = siteCopy[lang];
  const legal = legalCopy[lang];

  const openCategory = (category: CategoryKey) => {
    resetFilters();
    setCategory(category);
  };

  return (
    <footer className="mt-11 border-t border-[rgba(44,37,29,.18)] pt-8 pb-6 text-sm font-light text-[#5c4f3f]">
      <div className="mx-auto max-w-[1160px] px-5">
        <div className="grid gap-6 leading-[2.1] md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" className="font-serif text-[28px] leading-none text-ink">
              Davipromo
            </Link>
            <p dangerouslySetInnerHTML={{ __html: t.footTag }} />
          </div>

          <nav aria-label={t.footExplore}>
            <h4 className={h4Cls}>{t.footExplore}</h4>
            <Link className={linkCls} to="/annonces" onClick={resetFilters}>
              {t.footAllAds}
            </Link>
            <Link className={linkCls} to="/annonces?cat=Vehicles" onClick={() => openCategory('Vehicles')}>
              {catName('Vehicles', lang)}
            </Link>
            <Link className={linkCls} to="/annonces?cat=Property" onClick={() => openCategory('Property')}>
              {catName('Property', lang)}
            </Link>
            <Link className={linkCls} to="/annonces?cat=Phones" onClick={() => openCategory('Phones')}>
              {catName('Phones', lang)}
            </Link>
            <Link className={linkCls} to="/favoris">
              {copy.common.favourites}
            </Link>
          </nav>

          <nav aria-label={t.footBiz}>
            <h4 className={h4Cls}>{t.footBiz}</h4>
            <Link className={linkCls} to="/professionnels">
              {t.footDir}
            </Link>
            <Link className={linkCls} to="/professionnels#featured">
              {t.footFeat}
            </Link>
            <Link className={linkCls} to="/publicite">
              {t.footAds}
            </Link>
            <Link className={linkCls} to="/offres">
              {t.footPlans}
            </Link>
          </nav>

          <nav aria-label={t.footHelp}>
            <h4 className={h4Cls}>{t.footHelp}</h4>
            <Link className={linkCls} to="/aide">
              {t.footCentre}
            </Link>
            <Link className={linkCls} to="/securite">
              {t.footSafety}
            </Link>
            <Link className={linkCls} to="/contact">
              {t.footContact}
            </Link>
            <Link className={linkCls} to="/confidentialite">
              {t.footPrivacy}
            </Link>
          </nav>
        </div>

        <nav
          aria-label={lang === 'fr' ? 'Informations légales' : 'Legal information'}
          className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-[rgba(44,37,29,.18)] pt-4 text-xs"
        >
          <Link to="/conditions" className="hover:underline hover:underline-offset-4">
            {legal.terms.eyebrow}
          </Link>
          <Link to="/mentions-legales" className="hover:underline hover:underline-offset-4">
            {legal.legal.eyebrow}
          </Link>
          <Link to="/cookies" className="hover:underline hover:underline-offset-4">
            {legal.cookies.eyebrow}
          </Link>
        </nav>

        <div className="mt-[22px] flex flex-wrap justify-between gap-2 border-t border-[rgba(44,37,29,.18)] pt-[15px] text-[12.5px]">
          <span>{t.copy}</span>
          <span className="font-mono text-[10px] tracking-[.1em] uppercase">{t.copyR}</span>
        </div>
      </div>
    </footer>
  );
}
