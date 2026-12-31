import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, Heart, Mail, ShieldCheck } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageIntro } from '@/components/PageIntro';
import { Button } from '@/components/ui/button';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';

const inputCls =
  'w-full rounded-xl border border-[rgba(44,37,29,.16)] bg-cream2 px-4 py-3 text-sm text-ink outline-none placeholder:text-muted focus:border-gold';

export function SignInPage() {
  const { lang, user, authMode, apiStatus, signIn, signOut, completeSignIn } = useSite();
  const copy = siteCopy[lang];
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [email, setEmail] = useState(user);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [completing, setCompleting] = useState(Boolean(token));
  const [error, setError] = useState('');
  const invalidLinkMessage = useRef(copy.auth.invalidLink);
  invalidLinkMessage.current = copy.auth.invalidLink;

  useEffect(() => {
    if (!token) return;
    let active = true;
    setCompleting(true);
    setError('');
    completeSignIn(token)
      .then(() => {
        if (active) navigate('/connexion', { replace: true });
      })
      .catch(() => {
        if (active) setError(invalidLinkMessage.current);
      })
      .finally(() => {
        if (active) setCompleting(false);
      });
    return () => {
      active = false;
    };
  }, [token, completeSignIn, navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setError('');
    try {
      await signIn(email);
      setSent(true);
      navigate('/connexion', { replace: true });
    } catch {
      setError(copy.auth.error);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await signOut();
    setSent(false);
    setEmail('');
    setError('');
  };

  return (
    <>
      <PageIntro
        dark
        eyebrow={copy.auth.eyebrow}
        title={copy.auth.title}
        description={copy.auth.subtitle}
      />

      <div className="mx-auto grid max-w-[1000px] items-start gap-6 px-5 pt-2 lg:grid-cols-[1fr_300px]">
        <section className="glass p-6 sm:p-8">
          {completing ? (
            <div>
              <span className="grid size-12 place-items-center rounded-full bg-board text-goldlight">
                <Mail className="size-5" />
              </span>
              <h2 className="mt-5 font-serif text-[34px] leading-none font-medium">{copy.auth.verifying}</h2>
            </div>
          ) : sent ? (
            <div>
              <span className="grid size-12 place-items-center rounded-full bg-board text-goldlight">
                <Mail className="size-5" />
              </span>
              <h2 className="mt-5 font-serif text-[34px] leading-none font-medium">{copy.auth.sentTitle}</h2>
              <p className="mt-3 leading-[1.6] font-light text-[#5c4f3f]">
                {copy.auth.sentText} <strong className="font-medium text-ink">{email}</strong>.
              </p>
              <p className="mt-3 text-xs leading-[1.5] text-muted">{copy.auth.demoNote}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="gold" onClick={() => navigate('/favoris')}>
                  {copy.auth.favouritesBtn}
                </Button>
                <Button variant="outline" onClick={logout}>
                  {copy.auth.signOut}
                </Button>
              </div>
            </div>
          ) : authMode === 'remote' && user ? (
            <div>
              <span className="grid size-12 place-items-center rounded-full bg-board text-goldlight">
                <ShieldCheck className="size-5" />
              </span>
              <h2 className="mt-5 font-serif text-[34px] leading-none font-medium">{copy.auth.signedInTitle}</h2>
              <p className="mt-3 leading-[1.6] font-light text-[#5c4f3f]">{copy.auth.signedInText}</p>
              <p className="mt-4 font-mono text-[12px] text-signal">{user}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="gold" onClick={() => navigate('/favoris')}>
                  {copy.auth.favouritesBtn}
                </Button>
                <Button variant="outline" onClick={() => navigate('/deposer')}>
                  {copy.auth.postBtn}
                </Button>
                <Button variant="ghost" onClick={logout}>
                  {copy.auth.signOut}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="font-serif text-[34px] leading-none font-medium">{copy.auth.eyebrow}</h2>
              {authMode === 'local' && <p className="mt-4 text-xs leading-[1.5] text-muted">{copy.auth.localNote}</p>}
              {error && <p role="alert" className="mt-4 text-sm text-[#8b3f32]">{error}</p>}
              <form onSubmit={submit} className="mt-6 grid gap-4">
                <label className="grid gap-2 text-sm">
                  <span>{copy.auth.emailLabel}</span>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={copy.auth.emailPh}
                    className={inputCls}
                  />
                </label>
                <Button variant="gold" type="submit" className="mt-1 w-full sm:w-fit" disabled={busy}>
                  {copy.auth.submit}
                  <ArrowRight className="size-4" />
                </Button>
              </form>
              <p className="mt-4 text-xs leading-[1.5] text-muted">
                {apiStatus === 'unavailable' ? copy.auth.error : copy.auth.demoNote}
              </p>
            </>
          )}
        </section>

        <aside className="glass p-6">
          <Heart className="size-6 text-signal" />
          <h2 className="mt-4 font-serif text-[28px] leading-none font-medium">{copy.auth.title}</h2>
          <ul className="mt-5 grid gap-4 text-sm font-light leading-[1.5] text-[#5c4f3f]">
            {[copy.auth.benefit1, copy.auth.benefit2, copy.auth.benefit3].map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" />
                {benefit}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
