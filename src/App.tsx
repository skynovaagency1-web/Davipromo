import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { AdDetailPage } from '@/pages/AdDetailPage';
import { ContactPage } from '@/pages/ContactPage';
import { FavouritesPage } from '@/pages/FavouritesPage';
import { HomePage } from '@/pages/HomePage';
import { InfoPage } from '@/pages/InfoPage';
import { ListingsPage } from '@/pages/ListingsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PostAdPage } from '@/pages/PostAdPage';
import { ProfessionalsPage } from '@/pages/ProfessionalsPage';
import { SignInPage } from '@/pages/SignInPage';
import { SiteProvider, useSite } from '@/lib/site';
import { siteCopy } from '@/lib/site-copy';
import { preferredScrollBehavior } from '@/lib/utils';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) {
        window.setTimeout(() => target.scrollIntoView({ behavior: preferredScrollBehavior() }), 0);
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function BackendStatus() {
  const { apiStatus, lang, localAdCount } = useSite();
  const message = apiStatus === 'unavailable'
    ? siteCopy[lang].common.backendUnavailable
    : apiStatus === 'ready' && localAdCount > 0
      ? siteCopy[lang].common.localAdsHidden
      : '';
  if (!message) return null;
  return (
    <div className="mx-auto mt-3 max-w-[1160px] px-5">
      <p role="status" className="rounded-xl border border-[rgba(44,37,29,.14)] bg-cream2 px-4 py-2 text-xs leading-[1.5] text-muted">
        {message}
      </p>
    </div>
  );
}

function SiteLayout() {
  return (
    <div id="top">
      <ScrollManager />
      <Header />
      <BackendStatus />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/annonces" element={<ListingsPage />} />
          <Route path="/ads" element={<ListingsPage />} />
          <Route path="/annonces/:id" element={<AdDetailPage />} />
          <Route path="/ads/:id" element={<AdDetailPage />} />
          <Route path="/professionnels" element={<ProfessionalsPage />} />
          <Route path="/professionals" element={<ProfessionalsPage />} />
          <Route path="/deposer" element={<PostAdPage />} />
          <Route path="/post" element={<PostAdPage />} />
          <Route path="/connexion" element={<SignInPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/favoris" element={<FavouritesPage />} />
          <Route path="/favourites" element={<FavouritesPage />} />
          <Route path="/aide" element={<InfoPage page="help" />} />
          <Route path="/help" element={<InfoPage page="help" />} />
          <Route path="/securite" element={<InfoPage page="safety" />} />
          <Route path="/safety" element={<InfoPage page="safety" />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/confidentialite" element={<InfoPage page="privacy" />} />
          <Route path="/privacy" element={<InfoPage page="privacy" />} />
          <Route path="/conditions" element={<InfoPage page="terms" />} />
          <Route path="/terms" element={<InfoPage page="terms" />} />
          <Route path="/mentions-legales" element={<InfoPage page="legal" />} />
          <Route path="/legal" element={<InfoPage page="legal" />} />
          <Route path="/cookies" element={<InfoPage page="cookies" />} />
          <Route path="/publicite" element={<InfoPage page="advertising" />} />
          <Route path="/advertising" element={<InfoPage page="advertising" />} />
          <Route path="/offres" element={<InfoPage page="plans" />} />
          <Route path="/plans" element={<InfoPage page="plans" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SiteProvider>
        <SiteLayout />
      </SiteProvider>
    </BrowserRouter>
  );
}
