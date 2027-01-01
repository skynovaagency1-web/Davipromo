import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { CITIES } from '@/lib/data';
import type { Lang } from '@/lib/i18n';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';
import { cn, preferredScrollBehavior } from '@/lib/utils';

function scrollToAds() {
  document.getElementById('ads')?.scrollIntoView({ behavior: preferredScrollBehavior() });
}

export function Header() {
  const {
    lang,
    setLang,
    t,
    query,
    setQuery,
    city,
    setCity,
    user,
    authMode,
    resetFilters,
  } = useSite();
  const copy = siteCopy[lang];
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setMenuOpen(false);
    if (location.pathname === '/' || location.pathname === '/annonces') {
      scrollToAds();
      return;
    }
    const params = new URLSearchParams({ cat: 'All' });
    if (query.trim()) params.set('q', query.trim());
    if (city) params.set('city', city);
    navigate(`/annonces?${params.toString()}`);
  };

  const openPost = () => {
    setMenuOpen(false);
    navigate('/deposer');
  };

  const langBtn = (code: Lang, label: string) => (
    <button
      key={code}
      type="button"
      onClick={() => setLang(code)}
      aria-pressed={lang === code}
      className={cn(
        'cursor-pointer rounded-full border-none bg-transparent px-3 py-[7px] font-mono text-[11px] tracking-[.06em] transition',
        lang === code ? 'bg-board text-goldlight' : 'text-muted hover:text-ink',
      )}
    >
      {label}
    </button>
  );

  const navLinkCls = 'hover:underline hover:underline-offset-4';

  return (
    <>
      <div className="bg-board px-3 py-2 text-center font-mono text-[11px] tracking-[.14em] text-goldlight uppercase">
        {t.topbar}
      </div>

      <div className="sticky top-2.5 z-50 px-5 pt-2.5">
        <div className="relative mx-auto max-w-[1160px]">
          <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2 rounded-full border border-white/55 bg-[linear-gradient(180deg,rgba(255,255,255,.4),rgba(255,255,255,.16))] px-[18px] py-[11px] shadow-[inset_0_1px_rgba(255,255,255,.75),0_18px_34px_-22px_rgba(64,48,36,.45)] backdrop-blur-[16px] max-[720px]:rounded-[22px]">
            <Link to="/" className="font-serif text-[27px] leading-none font-semibold whitespace-nowrap text-ink">
              Davipromo
            </Link>

            <form
              onSubmit={submitSearch}
              className="flex min-w-[120px] flex-1 items-center gap-1.5 rounded-full border border-[rgba(44,37,29,.18)] bg-cream2/90 p-[5px] sm:max-w-[520px]"
              role="search"
            >
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                type="text"
                placeholder={t.searchPh}
                aria-label={t.search}
                className="min-w-[70px] flex-1 bg-transparent px-3.5 py-2 text-[14.5px] outline-none placeholder:text-muted"
              />
              <select
                value={city}
                onChange={(event) => setCity(event.target.value)}
                aria-label={t.location}
                className="hidden max-w-[132px] cursor-pointer border-l border-[rgba(44,37,29,.18)] bg-transparent pr-1 pl-2 text-[13px] outline-none sm:block"
              >
                <option value="">{t.allFrance}</option>
                {CITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <Button variant="gold" size="sm" type="submit" className="px-5 py-2.5 text-sm">
                {t.search}
              </Button>
            </form>

            <nav
              className="hidden items-center gap-[18px] text-sm font-medium whitespace-nowrap lg:flex"
              aria-label={lang === 'fr' ? 'Navigation principale' : 'Primary navigation'}
            >
              <Link to="/annonces" className={navLinkCls} onClick={resetFilters}>
                {t.navAds}
              </Link>
              <Link to="/professionnels" className={navLinkCls}>
                {t.navBiz}
              </Link>
              <Link to="/favoris" className={navLinkCls}>
                {copy.common.favourites}
              </Link>
              <Link
                to="/connexion"
                title={user ? copy.auth.signedInTitle : t.navSignin}
                className="max-w-[150px] cursor-pointer truncate hover:underline hover:underline-offset-4"
              >
                {user && authMode === 'local' ? `${user} · ${copy.common.demo}` : user || t.navSignin}
              </Link>
            </nav>

            <button
              type="button"
              className="grid size-9 cursor-pointer place-items-center rounded-full border border-[rgba(44,37,29,.18)] bg-cream2/85 text-ink lg:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? (lang === 'fr' ? 'Fermer le menu' : 'Close menu') : (lang === 'fr' ? 'Ouvrir le menu' : 'Open menu')}
            >
              {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>

            <div className="flex shrink-0 rounded-full border border-[rgba(44,37,29,.18)] bg-cream2/85 p-[3px]" role="group" aria-label="Language / Langue">
              {langBtn('fr', 'FR')}
              {langBtn('en', 'EN')}
            </div>

            <Button variant="dark" onClick={openPost}>
              {t.sellFree}
            </Button>
          </div>

          {menuOpen && (
            <nav
              className="glass absolute top-full right-0 left-0 z-50 mt-2 grid gap-1 p-3 lg:hidden"
              aria-label={lang === 'fr' ? 'Navigation mobile' : 'Mobile navigation'}
            >
              <Link to="/" className="rounded-xl px-3 py-2.5 hover:bg-cream2">
                {copy.common.home}
              </Link>
              <Link to="/annonces" className="rounded-xl px-3 py-2.5 hover:bg-cream2" onClick={resetFilters}>
                {t.navAds}
              </Link>
              <Link to="/professionnels" className="rounded-xl px-3 py-2.5 hover:bg-cream2">
                {t.navBiz}
              </Link>
              <Link to="/favoris" className="rounded-xl px-3 py-2.5 hover:bg-cream2">
                {copy.common.favourites}
              </Link>
              <Link to="/connexion" className="rounded-xl px-3 py-2.5 hover:bg-cream2">
                {user && authMode === 'local' ? `${user} · ${copy.common.demo}` : user || t.navSignin}
              </Link>
              <button type="button" onClick={openPost} className="rounded-xl px-3 py-2.5 text-left hover:bg-cream2">
                {t.sellFree}
              </button>
            </nav>
          )}
        </div>
      </div>
    </>
  );
}
