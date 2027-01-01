import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  Clock3,
  Heart,
  MapPin,
  ShieldCheck,
  Tag,
  UserRound,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdCard } from '@/components/AdCard';
import { PageIntro } from '@/components/PageIntro';
import { Button } from '@/components/ui/button';
import { CATEGORIES, fmtMoney, fmtTime, TAGS } from '@/lib/data';
import { sendContactMessage } from '@/lib/api';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';

const inputCls =
  'w-full rounded-xl border border-[rgba(44,37,29,.16)] bg-cream2 px-4 py-2.5 text-sm text-ink outline-none placeholder:text-muted focus:border-gold';

type ContactStatus = 'idle' | 'sent' | 'stored' | 'error';

export function AdDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    lang,
    t,
    apiStatus,
    ads,
    sharedAds,
    favs,
    toggleFav,
    resetFilters,
    setCategory,
  } = useSite();
  const copy = siteCopy[lang];
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<ContactStatus>('idle');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setName('');
    setEmail('');
    setMessage('');
    setStatus('idle');
    setBusy(false);
  }, [id]);

  const ad = ads.find((item) => String(item.id) === id);

  if (!ad) {
    return (
      <PageIntro
        eyebrow={copy.ad.eyebrow}
        title={copy.ad.notFound}
        description={copy.ad.notFoundText}
      >
        <Button variant="gold" onClick={() => navigate('/annonces')}>
          {copy.common.backAds}
        </Button>
      </PageIntro>
    );
  }

  const isShared = sharedAds.some((item) => String(item.id) === String(ad.id));
  const categoryName = CATEGORIES.find((item) => item.key === ad.cat)?.name[lang] || ad.cat;
  const conditionName =
    ad.condition === 'new' ? t.condNew : ad.condition === 'like' ? t.condLike : t.condUsed;
  const isFav = favs.has(ad.id);
  const related = sharedAds
    .filter((item) => item.id !== ad.id && item.cat === ad.cat)
    .slice(0, 3);
  const description =
    ad.description?.[lang] ||
    (lang === 'fr'
      ? 'Contactez le vendeur pour en savoir plus sur cet article, son état et les conditions de remise.'
      : 'Contact the seller to learn more about this item, its condition and handover options.');

  const submitContact = async (event: FormEvent) => {
    event.preventDefault();
    if (!ad || !name.trim() || !email.trim() || !message.trim()) return;
    setBusy(true);
    setStatus('idle');
    try {
      const result = await sendContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject: `Davipromo — ${ad.title[lang]}`,
        message: message.trim(),
        adId: isShared && typeof ad.remoteId === 'number' ? ad.id : undefined,
      });
      if (!result.stored) throw new Error('Message was not stored');
      setStatus(result.emailSent ? 'sent' : 'stored');
      setMessage('');
    } catch {
      setStatus('error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1160px] px-5 pt-6">
      <Link to="/annonces" className="inline-flex items-center gap-2 text-sm text-signal hover:text-ink">
        <ArrowLeft className="size-4" />
        {copy.ad.back}
      </Link>

      <div className="mt-4 grid items-start gap-6 lg:grid-cols-[1.12fr_.88fr]">
        <article className="glass overflow-hidden">
          <div className="relative h-[280px] overflow-hidden bg-[#d8c9b9] sm:h-[390px]">
            <img
              src={ad.img}
              alt={ad.title[lang]}
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.opacity = '0.25';
              }}
            />
            <span className="absolute top-4 left-4 rounded-full bg-board/90 px-3 py-1.5 font-mono text-[10px] tracking-[.1em] text-goldlight uppercase">
              {TAGS[ad.tag][lang]}
            </span>
            <button
              type="button"
              onClick={() => toggleFav(ad.id)}
              aria-label={isFav ? copy.common.saved : copy.common.save}
              aria-pressed={isFav}
              className="absolute top-4 right-4 grid size-10 cursor-pointer place-items-center rounded-full border border-white/60 bg-cream2/90 text-ink shadow-sm"
            >
              <Heart className="size-5" fill={isFav ? 'currentColor' : 'none'} />
            </button>
          </div>

          <div className="p-6 sm:p-8">
            <div className="font-mono text-[10.5px] tracking-[.16em] text-signal uppercase">
              {copy.ad.eyebrow} · {categoryName}
            </div>
            <h1 className="mt-2 font-serif text-[clamp(32px,4.5vw,50px)] leading-[1.05] font-medium text-balance">
              {ad.title[lang]}
            </h1>
            <div className="mt-4 font-mono text-[25px] font-medium tabular-nums">
              {fmtMoney(ad.price, lang)}
              {ad.per ? t.perMonth : ''}
            </div>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-[rgba(44,37,29,.14)] pt-4 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" />
                {ad.city}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-4" />
                {copy.ad.posted} · {fmtTime(ad.minutes)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Tag className="size-4" />
                {conditionName}
              </span>
            </div>
            <div className="mt-6">
              <h2 className="font-mono text-[10.5px] tracking-[.16em] text-signal uppercase">
                {copy.ad.description}
              </h2>
              <p className="mt-2 leading-[1.7] font-light text-[#5c4f3f]">{description}</p>
            </div>
            {apiStatus === 'ready' && !isShared && (
              <p className="mt-5 rounded-xl bg-cream2 p-3 text-xs leading-[1.5] text-muted">{copy.ad.localNote}</p>
            )}
          </div>
        </article>

        <aside className="grid gap-5">
          <div className="glass p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-full bg-board text-goldlight">
                <UserRound className="size-5" />
              </span>
              <div>
                <div className="font-mono text-[10px] tracking-[.14em] text-signal uppercase">
                  {copy.ad.seller}
                </div>
                <div className="mt-0.5 font-serif text-[23px] leading-none">
                  {ad.sellerName || (ad.seller === 'business' ? copy.ad.business : copy.ad.private)}
                </div>
              </div>
            </div>
            {ad.verified && (
              <div className="mt-4 inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[.1em] text-signal uppercase">
                <ShieldCheck className="size-4" />
                {copy.ad.verified}
              </div>
            )}

            <div className="mt-6 border-t border-[rgba(44,37,29,.14)] pt-5">
              <h2 className="font-serif text-[28px] leading-none font-medium">{copy.ad.contactTitle}</h2>
              <p className="mt-2 text-sm leading-[1.6] font-light text-muted">{copy.ad.contactText}</p>

              {status !== 'idle' && (
                <div
                  role={status === 'error' ? 'alert' : 'status'}
                  className={`mt-5 rounded-2xl p-4 text-sm ${status === 'error' ? 'bg-[#f3ded7] text-[#8b3f32]' : 'bg-cream2 text-ink'}`}
                >
                  <p className="font-medium">
                    {status === 'sent' && copy.ad.sent}
                    {status === 'stored' && copy.ad.stored}
                    {status === 'error' && copy.ad.error}
                  </p>
                  {status !== 'error' && (
                    <p className="mt-1 text-xs text-muted">
                      {apiStatus === 'unavailable' ? copy.ad.unavailableNote : copy.ad.demoNote}
                    </p>
                  )}
                </div>
              )}
              <form onSubmit={submitContact} className="mt-5 grid gap-3">
                <label className="grid gap-1.5 text-xs text-muted">
                  {copy.ad.nameLabel}
                  <input
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="grid gap-1.5 text-xs text-muted">
                  {copy.ad.emailLabel}
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="grid gap-1.5 text-xs text-muted">
                  {copy.ad.messageLabel}
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder={copy.ad.messagePh}
                    className={inputCls}
                  />
                </label>
                <Button variant="gold" type="submit" disabled={busy}>
                  {copy.ad.send}
                </Button>
                <p className="text-[11px] leading-[1.5] text-muted">
                  {apiStatus === 'unavailable' ? copy.ad.unavailableNote : copy.ad.demoNote}
                </p>
              </form>
            </div>

            <Button
              variant="outline"
              className="mt-5 w-full"
              onClick={() => toggleFav(ad.id)}
              aria-pressed={isFav}
            >
              <Heart className="size-4" fill={isFav ? 'currentColor' : 'none'} />
              {isFav ? copy.common.saved : copy.common.save}
            </Button>
          </div>

          <div className="board-panel rounded-[22px] p-6 text-cream">
            <ShieldCheck className="size-6 text-gold" />
            <h2 className="mt-3 font-serif text-[27px] leading-none">{copy.ad.safetyTitle}</h2>
            <p className="mt-2 text-sm leading-[1.6] font-light text-cream/75">{copy.ad.safetyText}</p>
            <Link to="/securite" className="mt-4 inline-block text-sm text-goldlight underline underline-offset-4">
              {siteCopy[lang].info.safety.ctaLabel}
            </Link>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="pt-10">
          <div className="flex items-end justify-between gap-3">
            <h2 className="font-serif text-[34px] leading-none font-medium">{copy.ad.related}</h2>
            <Link
              to={`/annonces?cat=${ad.cat}`}
              className="text-sm text-signal underline underline-offset-4"
              onClick={() => {
                resetFilters();
                setCategory(ad.cat);
              }}
            >
              {copy.common.viewAll}
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-[14px] lg:grid-cols-3">
            {related.map((item) => (
              <AdCard
                key={item.id}
                ad={item}
                lang={lang}
                t={t}
                isFav={favs.has(item.id)}
                onToggleFav={toggleFav}
                onOpen={(adId) => navigate(`/annonces/${adId}`)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
