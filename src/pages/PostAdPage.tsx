import { useState } from 'react';
import type { FormEvent } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageIntro } from '@/components/PageIntro';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { CATEGORIES, CITIES } from '@/lib/data';
import type { CategoryKey, ConditionKey, SellerType } from '@/lib/data';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';

const inputCls =
  'w-full rounded-xl border border-[rgba(44,37,29,.16)] bg-cream2 px-4 py-2.5 text-sm text-ink outline-none placeholder:text-muted focus:border-gold';

export function PostAdPage() {
  const { lang, t, addAd, apiStatus } = useSite();
  const copy = siteCopy[lang];
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState(CITIES[0]);
  const [category, setCategory] = useState<Exclude<CategoryKey, 'All'>>('Electronics');
  const [condition, setCondition] = useState<ConditionKey>('like');
  const [seller, setSeller] = useState<SellerType>('private');
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const value = Number(price);
    if (!title.trim() || !Number.isFinite(value) || value <= 0) {
      setError(copy.common.required);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const ad = await addAd({
        title: title.trim(),
        description: description.trim() || undefined,
        price: value,
        city,
        cat: category,
        condition,
        seller,
        img: image.trim() || undefined,
      });
      navigate(`/annonces/${ad.id}`);
    } catch (error) {
      setError(error instanceof ApiError && error.status === 401 ? copy.post.authRequired : copy.post.publishError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageIntro
        dark
        eyebrow={copy.post.eyebrow}
        title={copy.post.title}
        description={copy.post.subtitle}
      />

      <div className="mx-auto grid max-w-[1160px] items-start gap-6 px-5 pt-2 lg:grid-cols-[1fr_300px]">
        <form onSubmit={submit} className="glass p-6 sm:p-8">
          <h2 className="font-serif text-[32px] leading-none font-medium">{copy.post.formTitle}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm sm:col-span-2">
              <span>{copy.post.titleLabel}</span>
              <input
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={copy.post.titlePh}
                className={inputCls}
              />
            </label>

            <label className="grid gap-2 text-sm sm:col-span-2">
              <span>{copy.post.descriptionLabel}</span>
              <textarea
                rows={5}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={copy.post.descriptionPh}
                className={inputCls}
              />
            </label>

            <label className="grid gap-2 text-sm">
              <span>{copy.post.priceLabel}</span>
              <input
                required
                type="number"
                min="1"
                step="1"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className={inputCls}
              />
            </label>

            <label className="grid gap-2 text-sm">
              <span>{copy.post.cityLabel}</span>
              <select value={city} onChange={(event) => setCity(event.target.value)} className={inputCls}>
                {CITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-2 text-sm">
              <span>{copy.post.categoryLabel}</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as Exclude<CategoryKey, 'All'>)}
                className={inputCls}
              >
                {CATEGORIES.filter((item) => item.key !== 'All').map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.name[lang]}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-2 text-sm">
              <span>{copy.post.conditionLabel}</span>
              <select
                value={condition}
                onChange={(event) => setCondition(event.target.value as ConditionKey)}
                className={inputCls}
              >
                <option value="new">{t.condNew}</option>
                <option value="like">{t.condLike}</option>
                <option value="used">{t.condUsed}</option>
              </select>
            </label>

            <label className="grid gap-2 text-sm">
              <span>{copy.post.sellerLabel}</span>
              <select
                value={seller}
                onChange={(event) => setSeller(event.target.value as SellerType)}
                className={inputCls}
              >
                <option value="private">{t.privateS}</option>
                <option value="business">{t.business}</option>
              </select>
            </label>

            <label className="grid gap-2 text-sm sm:col-span-2">
              <span>{copy.post.imageLabel}</span>
              <input
                type="url"
                value={image}
                onChange={(event) => setImage(event.target.value)}
                placeholder={copy.post.imagePh}
                className={inputCls}
              />
            </label>
          </div>

          {error && <p className="mt-4 text-sm text-[#8b3f32]">{error}</p>}

          <div className="mt-7 flex flex-wrap gap-3 border-t border-[rgba(44,37,29,.14)] pt-5">
            <Button variant="gold" type="submit" disabled={submitting}>
              {copy.post.submit}
            </Button>
            <Button variant="outline" onClick={() => navigate('/')}>
              {copy.post.cancel}
            </Button>
          </div>
          <p className="mt-4 text-xs leading-[1.5] text-muted">
            {apiStatus === 'ready' ? copy.post.note : copy.post.localNote}
          </p>
        </form>

        <aside className="board-panel rounded-[24px] p-6 text-cream">
          <ShieldCheck className="size-7 text-gold" />
          <h2 className="mt-4 font-serif text-[30px] leading-[1.05] font-medium">{copy.post.tipsTitle}</h2>
          <ul className="mt-5 grid gap-4 text-sm font-light text-cream/80">
            {[copy.post.tip1, copy.post.tip2, copy.post.tip3].map((tip) => (
              <li key={tip} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-gold text-board">
                  <Check className="size-3" strokeWidth={2.5} />
                </span>
                {tip}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
