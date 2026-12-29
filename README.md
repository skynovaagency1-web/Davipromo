# Listingly — a classified ads directory

A clean, modern directory of classified ads across **Europe** (all prices in
EUR €). Listings span eight countries — France, Germany, Spain, the United
Kingdom, the Netherlands, Italy, Poland and Portugal — across 24 cities.
Browse twelve categories, search and filter listings, switch between grid and
a live map, open rich detail pages, save favourites, and post an ad in a
two-minute wizard.

The look takes inspiration from **21st.dev** (crisp cards, generous whitespace,
subtle gradients) and **davigoo.com** (a warm, trustworthy, local-service tone —
price upfront, verified people, human copy).

## Quick start

```bash
# from this directory
node server.js
# open http://localhost:8080
```

That single command serves the site **and** the JSON API. No `npm install`
needed — the server uses only Node built-ins.

Prefer a plain static host? Just publish the folder; the site automatically
falls back to the bundled `data.js` when `/api/health` is unreachable.

## What's inside

| File | Purpose |
| --- | --- |
| `index.html` | The whole page: header, hero, categories, listings, map, pricing, footer, modals |
| `styles.css` | Design system (light + dark themes), layout and responsive rules |
| `data.js` | Categories, countries, cities, icons and the seed directory (also the offline fallback) |
| `api.js` | Browser API client with automatic fallback to bundled data |
| `app.js` | All interactivity: filters, favourites, map, modals, wizard, theme |
| `server.js` | Dependency-free static host + REST API + JSON persistence |
| `assets/` | Listing photography and the favicon |
| `data/db.json` | Runtime database (created on first run, git-ignored) |

## Features

- **Hero search** with category and city, plus popular quick searches
- **12 categories** with live per-category counts and accent colours
- **Country & city filters** across 8 European countries and 24 cities, plus
  keyword, condition, featured-only, saved-ads and four sort orders with
  load-more paging
- **Grid ⇄ Map toggle** — Leaflet/OpenStreetMap map of Europe with price
  markers that follow your filters; graceful offline fallback
- **Listing detail modal** — photo, spec grid, seller card, safety tips and a
  contact form that posts to the API
- **Post an ad wizard** — three validated steps, photo thumbnails, published to
  the API and visible instantly
- **Favourites** synced to the server per anonymous device id (and kept in
  `localStorage` as a fallback)
- **Dark / light theme**, newsletter, toasts, animated counters, scroll reveals,
  back-to-top, fully responsive down to phones

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Liveness probe (`{ ok, listings }`) |
| GET | `/api/meta` | Categories, countries, cities, map home, currency and stats |
| GET | `/api/listings` | List with `q`, `category`, `country`, `area`, `condition`, `sort`, `featured`, `limit`, `offset` |
| GET | `/api/listings/:id` | One listing |
| POST | `/api/listings` | Create a listing (validated) |
| DELETE | `/api/listings/:id` | Delete a listing |
| GET | `/api/favourites/:deviceId` | Saved ids for a device |
| POST | `/api/favourites` | `{ deviceId, ids }` — overwrite saved ids |
| POST | `/api/contact` | `{ listingId, name, email, message }` |

Listings persist in `data/db.json`, favourites in `data/favourites.json` and
contact messages in `data/messages.json` — all git-ignored, all recreated
automatically.

## Adding your own listings

Append to `LISTINGS` in `data.js` (the seed used on first server run):

```js
{
  id: 23,
  title: 'My great thing for sale',
  category: 'electronics',          // must match a CATEGORIES slug
  price: 650,                       // EUR; 0 renders as "Free"
  unit: '',                         // '', '/mo', '/yr', '/hr'…
  area: 'Paris',                    // city — drives the city/country filters
  country: 'France',                // derived from the city when posted via the UI
  location: 'Paris, France',
  condition: 'Like new',
  posted: '2026-12-29T10:00:00Z',
  featured: false,
  image: null,                      // or 'assets/my-photo.jpg'
  description: 'Honest details sell faster…',
  attrs: { Colour: 'Black', Warranty: '1 year' },
  seller: { name: 'Your Name', rating: 5.0, reviews: 3, response: '~1 hour', verified: true },
  lat: 48.8566, lng: 2.3522         // map marker (defaults to Europe centre)
}
```

Restart the server and `data/db.json` reseeds from `data.js` if it is missing.

## Notes

- The site is front-end-first: everything works with the bundled data when the
  API is absent, and upgrades to live data when `node server.js` is running.
- All imagery is generated for this demo and safe to replace.
