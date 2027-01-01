import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import type { CategoryKey, NewAdInput } from '@/lib/data';
import { CATEGORIES, CITIES } from '@/lib/data';
import type { Dict, Lang } from '@/lib/i18n';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';

export type { NewAdInput } from '@/lib/data';

interface CtaSectionProps {
  lang: Lang;
  t: Dict;
  onPost: (input: NewAdInput) => void | Promise<void>;
}

const inputCls =
  'w-full rounded-full border border-transparent bg-cream2 px-4 py-2.5 text-sm text-ink outline-none placeholder:text-muted';

export function CtaSection({ lang, t, onPost }: CtaSectionProps) {
  const { apiStatus } = useSite();
  const copy = siteCopy[lang];
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState(CITIES[0]);
  const [cat, setCat] = useState<Exclude<CategoryKey, 'All'>>('Electronics');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = Number(price);
    if (!title.trim() || !Number.isFinite(value) || value <= 0) return;
    setSubmitting(true);
    setError('');
    try {
      await onPost({ title: title.trim(), price: value, city, cat });
      setTitle('');
      setPrice('');
      setOpen(false);
    } catch (error) {
      setError(error instanceof ApiError && error.status === 401 ? copy.post.authRequired : copy.post.publishError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="post" className="mx-auto max-w-[1160px] scroll-mt-28 px-5 pt-[26px] pb-1.5">
      <div className="board-panel flex flex-wrap items-center gap-[22px] rounded-[26px] p-[34px] text-cream">
        <div className="max-w-[560px]">
          <h2 className="font-serif text-[clamp(30px,4.5vw,46px)] leading-[1.05] font-medium text-balance">
            {lang === 'fr' ? (
              <>
                Votre article pourrait
                <br />
                <em className="text-goldlight">partir ce soir.</em>
              </>
            ) : (
              <>
                Your item could sell
                <br />
                <em className="text-goldlight">before tonight.</em>
              </>
            )}
          </h2>
          <p className="mt-2 max-w-[520px] leading-[1.6] font-light text-cream/75">{t.ctaSub}</p>
        </div>
        <p className="w-full text-xs leading-[1.5] text-cream/60">
          {apiStatus === 'ready' ? copy.post.note : copy.post.localNote}
        </p>

        {!open && (
          <Button
            variant="gold"
            size="lg"
            onClick={() => setOpen(true)}
            className="ml-auto px-[26px] py-[15px] text-[15px]"
          >
            {t.ctaBtn}
          </Button>
        )}

        {open && (
          <form
            onSubmit={submit}
            className="grid w-full gap-3 rounded-[18px] border border-cream/15 bg-white/5 p-4 sm:grid-cols-[1fr_120px_170px_180px_auto_auto]"
          >
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.fTitlePh}
              aria-label={t.fTitle}
              required
              className={inputCls}
            />
            <input
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder={t.fPrice}
              aria-label={t.fPrice}
              type="number"
              min="1"
              step="1"
              required
              className={inputCls}
            />
            <select value={city} onChange={(e) => setCity(e.target.value)} aria-label={t.fCity} className={inputCls}>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value as Exclude<CategoryKey, 'All'>)}
              aria-label={t.fCategory}
              className={inputCls}
            >
              {CATEGORIES.filter((c) => c.key !== 'All').map((c) => (
                <option key={c.key} value={c.key}>
                  {c.name[lang]}
                </option>
              ))}
            </select>
            {error && <p className="text-sm text-[#8b3f32] sm:col-span-full">{error}</p>}
            <Button variant="gold" type="submit" disabled={submitting}>
              {t.fSubmit}
            </Button>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
              {t.fCancel}
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
