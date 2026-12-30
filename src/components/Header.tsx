import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import type { Dict, Lang } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface HeaderProps {
  lang: Lang;
  onLang: (lang: Lang) => void;
  t: Dict;
  query: string;
  onQuery: (q: string) => void;
  city: string;
  onCity: (city: string) => void;
  cities: string[];
  onSellClick: () => void;
  onBusinessClick: () => void;
  onSearchSubmit: () => void;
}

export function Header({
  lang,
  onLang,
  t,
  query,
  onQuery,
  city,
  onCity,
  cities,
  onSellClick,
  onBusinessClick,
  onSearchSubmit,
}: HeaderProps) {
  const [user, setUser] = useState<string>(() => {
    try {
      return localStorage.getItem('market-user') || '';
    } catch {
      return '';
    }
  });
  const [signInOpen, setSignInOpen] = useState(false);
  const [email, setEmail] = useState('');

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  const submitSignIn = (e: FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!value) return;
    try {
      localStorage.setItem('market-user', value);
    } catch {
      /* private mode — keep in-memory only */
    }
    setUser(value);
    setSignInOpen(false);
  };

  const signOut = () => {
    try {
      localStorage.removeItem('market-user');
    } catch {
      /* ignore */
    }
    setUser('');
  };

  const langBtn = (code: Lang, label: string) => (
    <button
      key={code}
      type="button"
      onClick={() => onLang(code)}
      aria-pressed={lang === code}
      className={cn(
        'cursor-pointer rounded-full border-none bg-transparent px-3 py-[7px] font-mono text-[11px] tracking-[.06em] transition',
        lang === code ? 'bg-board text-goldlight' : 'text-muted hover:text-ink',
      )}
    >
      {label}
    </button>
  );

  return (
    <>
      <div className="bg-board px-3 py-2 text-center font-mono text-[11px] tracking-[.14em] text-goldlight uppercase">
        {t.topbar}
      </div>

      <div className="sticky top-2.5 z-50 px-5 pt-2.5">
        <div className="relative mx-auto max-w-[1160px]">
          <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2 rounded-full border border-white/55 bg-[linear-gradient(180deg,rgba(255,255,255,.4),rgba(255,255,255,.16))] px-[18px] py-[11px] shadow-[inset_0_1px_rgba(255,255,255,.75),0_18px_34px_-22px_rgba(64,48,36,.45)] backdrop-blur-[16px] max-[720px]:rounded-[22px]">
            <a href="#top" className="font-serif text-[27px] leading-none font-semibold whitespace-nowrap text-ink">
              Market<span className="text-signal">.</span>
            </a>

            <form
              onSubmit={submitSearch}
              className="flex min-w-[120px] flex-1 items-center gap-1.5 rounded-full border border-[rgba(44,37,29,.18)] bg-cream2/90 p-[5px] sm:max-w-[520px]"
              role="search"
            >
              <input
                value={query}
                onChange={(e) => onQuery(e.target.value)}
                type="text"
                placeholder={t.searchPh}
                aria-label={t.search}
                className="min-w-[70px] flex-1 bg-transparent px-3.5 py-2 text-[14.5px] outline-none placeholder:text-muted"
              />
              <select
                value={city}
                onChange={(e) => onCity(e.target.value)}
                aria-label={t.location}
                className="hidden max-w-[132px] cursor-pointer border-l border-[rgba(44,37,29,.18)] bg-transparent pr-1 pl-2 text-[13px] outline-none sm:block"
              >
                <option value="">{t.allFrance}</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <Button variant="gold" size="sm" type="submit" className="px-5 py-2.5 text-sm">
                {t.search}
              </Button>
            </form>

            <nav className="hidden items-center gap-[18px] text-sm font-medium whitespace-nowrap lg:flex" aria-label="Primary">
              <a href="#ads" className="hover:underline hover:underline-offset-4">
                {t.navAds}
              </a>
              <button type="button" onClick={onBusinessClick} className="cursor-pointer hover:underline hover:underline-offset-4">
                {t.navBiz}
              </button>
              {user ? (
                <button
                  type="button"
                  onClick={signOut}
                  title={t.signOut}
                  className="max-w-[150px] cursor-pointer truncate hover:underline hover:underline-offset-4"
                >
                  {user}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSignInOpen((v) => !v)}
                  className="cursor-pointer hover:underline hover:underline-offset-4"
                >
                  {t.navSignin}
                </button>
              )}
            </nav>

            <div className="flex shrink-0 rounded-full border border-[rgba(44,37,29,.18)] bg-cream2/85 p-[3px]" role="group" aria-label="Language / Langue">
              {langBtn('fr', 'FR')}
              {langBtn('en', 'EN')}
            </div>

            <Button variant="dark" onClick={onSellClick}>
              {t.sellFree}
            </Button>
          </div>

          {signInOpen && !user && (
            <form
              onSubmit={submitSignIn}
              className="glass absolute top-full right-0 z-50 mt-2 flex w-[290px] flex-col gap-2.5 p-4"
            >
              <label htmlFor="signin-email" className="font-mono text-[10.5px] tracking-[.14em] text-signal uppercase">
                {t.signInTitle}
              </label>
              <input
                id="signin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.signInPh}
                className="w-full rounded-full border border-[rgba(44,37,29,.18)] bg-cream2 px-4 py-2.5 text-sm outline-none placeholder:text-muted"
              />
              <Button variant="gold" type="submit" size="sm">
                {t.signInBtn}
              </Button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
