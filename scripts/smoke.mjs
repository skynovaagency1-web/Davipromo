import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createServer } from 'vite';

const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

const cases = [
  ['/', '/', 'HomePage', {}, 'Tout à vendre', 'Everything for sale'],
  ['/annonces', '/annonces', 'ListingsPage', {}, 'Toutes les annonces', 'All ads'],
  ['/annonces/1', '/annonces/:id', 'AdDetailPage', {}, 'Retour aux annonces', 'Back to ads'],
  ['/professionnels', '/professionnels', 'ProfessionalsPage', {}, 'Espace professionnels', 'Business space'],
  ['/deposer', '/deposer', 'PostAdPage', {}, 'Dépôt gratuit', 'Free listing'],
  ['/connexion', '/connexion', 'SignInPage', {}, 'Votre compte', 'Your account'],
  ['/favoris', '/favoris', 'FavouritesPage', {}, 'Votre sélection', 'Your selection'],
  ['/aide', '/aide', 'InfoPage', { page: 'help' }, 'Centre d’aide', 'Help centre'],
  ['/securite', '/securite', 'InfoPage', { page: 'safety' }, 'Sécurité', 'Safety'],
  ['/contact', '/contact', 'ContactPage', {}, 'Parlons de Davipromo.', 'Let’s talk about Davipromo.'],
  ['/confidentialite', '/confidentialite', 'InfoPage', { page: 'privacy' }, 'Confidentialité', 'Privacy'],
  ['/conditions', '/conditions', 'InfoPage', { page: 'terms' }, 'Conditions d’utilisation', 'Terms of use'],
  ['/mentions-legales', '/mentions-legales', 'InfoPage', { page: 'legal' }, 'Mentions légales', 'Legal notice'],
  ['/cookies', '/cookies', 'InfoPage', { page: 'cookies' }, 'Cookies et stockage', 'Cookies and storage'],
  ['/publicite', '/publicite', 'InfoPage', { page: 'advertising' }, 'Publicité', 'Advertising'],
  ['/offres', '/offres', 'InfoPage', { page: 'plans' }, 'Offres professionnels', 'Business plans'],
  ['/missing', '*', 'NotFoundPage', {}, 'Erreur 404', '404 error'],
];

try {
  const { SiteProvider } = await vite.ssrLoadModule('/src/lib/site.tsx');
  const { Header } = await vite.ssrLoadModule('/src/components/Header.tsx');
  const { Footer } = await vite.ssrLoadModule('/src/components/Footer.tsx');

  for (const [path, pattern, name, props, french, english] of cases) {
    const module = await vite.ssrLoadModule(`/src/pages/${name}.tsx`);
    const Component = module[name];
    for (const [lang, expected] of [['fr', french], ['en', english]]) {
      storage.clear();
      storage.set('davipromo-lang', lang);
      const page = React.createElement(Component, props);
      const tree = React.createElement(
        SiteProvider,
        null,
        React.createElement(
          MemoryRouter,
          { initialEntries: [path] },
          React.createElement(Header),
          React.createElement(
            Routes,
            null,
            React.createElement(Route, { path: pattern, element: page }),
          ),
          React.createElement(Footer),
        ),
      );
      const html = renderToString(tree);
      assert(html.includes('Davipromo'), `${path} (${lang}) is missing the Davipromo brand`);
      assert(html.includes(expected), `${path} (${lang}) is missing expected copy: ${expected}`);
      assert(!html.includes('MARKET.'), `${path} (${lang}) still contains MARKET. branding`);
    }
    console.log(`ok ${path}`);
  }

  storage.clear();
  storage.set('davipromo-lang', 'fr');
  storage.set(
    'davipromo-ads',
    JSON.stringify([
      {
        id: 990001,
        title: { fr: 'Vélo de test persistant', en: 'Persistent test bike' },
        price: 100,
        cat: 'Home',
        city: 'Paris',
        minutes: 0,
        img: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc',
        tag: 'new',
        condition: 'like',
        verified: false,
        seller: 'private',
      },
    ]),
  );
  const { ListingsPage } = await vite.ssrLoadModule('/src/pages/ListingsPage.tsx');
  const storedTree = React.createElement(
    SiteProvider,
    null,
    React.createElement(
      MemoryRouter,
      { initialEntries: ['/annonces'] },
      React.createElement(
        Routes,
        null,
        React.createElement(Route, { path: '/annonces', element: React.createElement(ListingsPage) }),
      ),
    ),
  );
  assert(renderToString(storedTree).includes('Vélo de test persistant'));
  console.log('ok persisted custom ad loading');

  storage.clear();
  storage.set('market-lang', 'en');
  const { HomePage } = await vite.ssrLoadModule('/src/pages/HomePage.tsx');
  const legacyTree = React.createElement(
    SiteProvider,
    null,
    React.createElement(
      MemoryRouter,
      { initialEntries: ['/'] },
      React.createElement(
        Routes,
        null,
        React.createElement(Route, { path: '/', element: React.createElement(HomePage) }),
      ),
    ),
  );
  assert(renderToString(legacyTree).includes('Everything for sale'));
  console.log('ok legacy language fallback');
} finally {
  await vite.close();
}
