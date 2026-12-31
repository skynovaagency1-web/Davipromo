import { useNavigate } from 'react-router-dom';
import { PageIntro } from '@/components/PageIntro';
import { Button } from '@/components/ui/button';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';

export function NotFoundPage() {
  const { lang } = useSite();
  const copy = siteCopy[lang];
  const navigate = useNavigate();

  return (
    <PageIntro
      dark
      eyebrow={copy.notFound.eyebrow}
      title={copy.notFound.title}
      description={copy.notFound.text}
    >
      <Button variant="gold" onClick={() => navigate('/')}>
        {copy.notFound.button}
      </Button>
    </PageIntro>
  );
}
