import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AdResults } from '@/components/AdResults';
import { PageIntro } from '@/components/PageIntro';
import { Button } from '@/components/ui/button';
import { CATEGORIES } from '@/lib/data';
import type { CategoryKey } from '@/lib/data';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';

export function ListingsPage() {
  const {
    lang,
    t,
    setCategory,
    setQuery,
    setCity,
  } = useSite();
  const copy = siteCopy[lang];
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paramsKey = searchParams.toString();

  useEffect(() => {
    const params = new URLSearchParams(paramsKey);
    const categoryParam = params.get('cat');
    if (categoryParam !== null) {
      const valid = CATEGORIES.some((item) => item.key === categoryParam);
      setCategory((valid ? categoryParam : 'All') as CategoryKey);
    }
    if (params.has('q')) setQuery(params.get('q') || '');
    if (params.has('city')) setCity(params.get('city') || '');
  }, [paramsKey, setCategory, setQuery, setCity]);

  return (
    <>
      <PageIntro
        eyebrow={copy.listings.eyebrow}
        title={copy.listings.title}
        description={copy.listings.subtitle}
      >
        <Button variant="gold" onClick={() => navigate('/deposer')}>
          {t.sellFree}
        </Button>
        <Button variant="outline" onClick={() => navigate('/')}>
          {copy.common.backHome}
        </Button>
      </PageIntro>
      <AdResults className="pt-2" />
    </>
  );
}
