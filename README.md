# Market. — Petites annonces en France 🇫🇷

A France-only classified-ads marketplace, priced in euros, fully bilingual
(French by default, English via the FR|EN toggle in the header).

Built with **Vite + React 19 + TypeScript + Tailwind CSS 4** (shadcn-style
components in `src/components/ui/`, `cn()` helper in `src/lib/utils.ts`,
`@/*` path alias). Design: warm taupe backdrop, cream frosted-glass cards,
Cormorant Garamond headlines, Jost body, Martian Mono labels and prices.

## Highlights

- Dark top strip + sticky frosted pill header with live search, city filter
  (Paris, Lyon, Marseille, Lille, Nantes, Bordeaux, Toulouse, Strasbourg,
  Besançon), sign-in popover, and a language toggle remembered in
  `localStorage`.
- Hero with mono stats and a dark "À l'instant / Just posted" board — tapping
  a row filters the grid by that ad's category.
- `CarouselSqueeze` category strip (hover to grow, city overlay, action
  button filters the grid and scrolls to it).
- Marketplace grid with glass sidebar: categories, condition, verified-only
  and seller-type filters, sorting (newest / price ↑ / price ↓), favourite
  hearts persisted in `localStorage`.
- Dark CTA with a working free-posting form (title, price, city, category).
- Prices formatted with `Intl.NumberFormat` — `24 900 €` in FR,
  `€24,900` in EN, with `/mois` / `/mo` for monthly ads.
- Responsive (2-column grid and 220px carousel on mobile) and
  `prefers-reduced-motion` respected.

## Develop

```bash
npm install
npm run dev        # http://0.0.0.0:5173
npm run build      # tsc -b && vite build → dist/
npm run preview    # serve the production build
```

## Deploy (Cloudflare Workers)

`wrangler.jsonc` serves `./dist` as static assets (worker name `davipromo`,
SPA fallback) — run `npm run build` then deploy with Wrangler.
