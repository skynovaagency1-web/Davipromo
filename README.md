# Davipromo — Petites annonces en France 🇫🇷

A France-only classified-ads marketplace, priced in euros, fully bilingual
(French by default, English via the FR|EN toggle in the header).

Built with **Vite + React 19 + TypeScript + Tailwind CSS 4 + React Router** (shadcn-style
components in `src/components/ui/`, `cn()` helper in `src/lib/utils.ts`,
`@/*` path alias). Design: warm taupe backdrop, cream frosted-glass cards,
Cormorant Garamond headlines, Jost body, Martian Mono labels and prices.

## Product behavior

- Dark top strip + sticky frosted pill header with live search, city filter
  (Paris, Lyon, Marseille, Lille, Nantes, Bordeaux, Toulouse, Strasbourg,
  Besançon), account links, and a language toggle remembered in
  `localStorage`.
- Hero with mono stats and a dark "À l'instant / Just posted" board — tapping
  a row filters the grid by that ad's category.
- `CarouselSqueeze` category strip (hover to grow, city overlay, action
  button filters the grid and scrolls to it).
- Marketplace grid with glass sidebar: categories, condition, verified-only
  and seller-type filters, sorting (newest / price ↑ / price ↓), favourite
  hearts persisted in `localStorage`.
- Prices formatted with `Intl.NumberFormat` — `24 900 €` in FR,
  `€24,900` in EN, with `/mois` / `/mo` for monthly ads.
- Responsive (2-column grid and 220px carousel on mobile) and
  `prefers-reduced-motion` respected.
- Sample ads and previously saved device-only ads remain available in the
  static demo. When the API is available, shared counts, filters, favourites,
  and the “just posted” board use D1 ads; device-only demo data stays separate
  and is identified by a status notice.
- Publishing to the shared marketplace requires a server session. If the
  backend is unavailable, the posting form explicitly labels its fallback as
  device-only; it does not claim that the ad is shared.
- Sign-in uses a single-use, expiring magic link. The Worker stores only
  hashed auth tokens and session tokens in D1. Legacy `market-user` data is
  retained as a clearly labeled local demo profile, not as a server login.
- Contact forms store messages in D1 and attempt an email notification when
  Resend is configured. The UI distinguishes sent, stored-without-email, and
  failed states.

## Pages

React Router provides dedicated, directly linkable destinations (with English
aliases where useful):

| Route | Page |
| --- | --- |
| `/` | Home, hero, category carousel and marketplace |
| `/annonces` | Full searchable and filterable listings directory |
| `/annonces/:id` | Ad details and server-backed seller contact |
| `/professionnels` | Verified professional directory |
| `/deposer` | Free ad-posting form |
| `/connexion` | Magic-link sign-in and session management |
| `/favoris` | Saved favourites |
| `/aide`, `/securite`, `/contact` | Help, safety and contact |
| `/confidentialite`, `/publicite`, `/offres` | Privacy, advertising and business plans |
| `/conditions`, `/mentions-legales`, `/cookies` | Terms, legal notice and storage information |

Language, listings, filters, favourites, locally created ads and account state
are shared through `src/lib/site.tsx`; bilingual page copy lives in
`src/lib/site-copy.ts` and `src/lib/legal-copy.ts`. Existing `davipromo-*`
storage keys retain `market-*` keys as fallback so existing preferences are
not discarded.

## Backend files

- `worker.js` — Cloudflare Worker with static-asset serving, D1-backed ads,
  messages, magic-link tokens, sessions, owner-only ad updates/deletes, and
  optional Resend email delivery.
- `migrations/0001_init.sql` — D1 tables and indexes for users, auth tokens,
  sessions, ads, and messages.
- `wrangler.backend.jsonc` — full-stack Worker configuration with the `DB`
  D1 binding and SPA assets.
- `wrangler.jsonc` — existing assets-only SPA configuration; use the backend
  config for the full application.
- `src/lib/api.ts` — typed browser API client using relative `/api` URLs.
- `.dev.vars.example` — local environment-variable template. Secret values
  must not be committed.

R2 image uploads are not implemented; the current form accepts an optional
HTTP(S) image URL.

## Develop locally

```bash
npm install
npm run db:migrate:local   # create/apply the local D1 schema
npm run worker:dev         # terminal 1: Worker on 0.0.0.0:8787
npm run dev                # terminal 2: Vite on 0.0.0.0:5173
```

Vite proxies `/api` to the local Worker on port `8787`; browser code continues
to use relative URLs. Run the Worker before expecting shared listings,
magic-link sign-in, or contact storage. Without it, the UI identifies the
local demo behavior.

```bash
npm run build              # TypeScript + production Vite build
npm run test:smoke         # all FR/EN routes + storage checks
npm run test:worker        # isolated D1/API integration tests
npm run preview            # serve the production build
```

The Worker test uses an isolated local D1 database and does not send email or
require Cloudflare authentication.

## Cloudflare and email provisioning

The backend code is implemented, but remote resources and email delivery are
separate configuration steps. Authenticate Wrangler interactively first:

```bash
npx wrangler login
npx wrangler d1 create davipromo
npm run db:migrate         # applies migrations to remote D1
```

The backend config binds the database named `davipromo`. If your Wrangler
setup requires an explicit ID, add the `database_id` returned by `d1 create`
to the `d1_databases` entry in `wrangler.backend.jsonc`.

Configure a verified Resend sender and the contact inbox using Wrangler
secrets (do not put values in Git):

```bash
npx wrangler secret put RESEND_API_KEY --config wrangler.backend.jsonc
npx wrangler secret put RESEND_FROM_EMAIL --config wrangler.backend.jsonc
npx wrangler secret put CONTACT_TO_EMAIL --config wrangler.backend.jsonc
npm run worker:deploy      # build, then deploy Worker + SPA + D1 binding
```

`RESEND_FROM_EMAIL` must be an authorized Resend sender. Without these
variables, auth-link requests fail explicitly and contact messages are stored
with `emailSent: false`; they are not represented as delivered email.

No remote D1 database, Worker deployment, or email delivery is created by the
local tests.
