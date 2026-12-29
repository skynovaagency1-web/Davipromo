# Listingly — a classified ads directory

A clean, modern directory of classified ads: browse twelve categories, search and
filter listings, open rich detail pages, save favourites, and post an ad in a
two-minute wizard. Built as a fast, dependency-free static site.

The look and feel take inspiration from **21st.dev** (crisp cards, generous
whitespace, subtle gradients) and **davigoo.com** (a warm, trustworthy,
local-service tone — price upfront, verified people, human copy).

## Quick start

No build step. Serve the folder with any static server:

```bash
# from this directory
python3 -m http.server 8080
# then open http://localhost:8080
```

Any static host (Nginx, GitHub Pages, Netlify, Vercel, S3…) works too — just
publish the folder as-is.

## What's inside

| File | Purpose |
| --- | --- |
| `index.html` | The whole page: header, hero, categories, listings, pricing, footer, modals |
| `styles.css` | Design system (light + dark themes), layout and responsive rules |
| `data.js` | Category definitions, SVG icon set and the sample listing directory |
| `app.js` | All interactivity (filters, favourites, modals, wizard, theme) |
| `assets/` | Listing photography and the favicon |

## Features

- **Hero search** with category and location, plus popular quick searches
- **12 categories** with per-category listing counts and accent colours
- **Filterable directory** — keyword, category, condition, featured-only, and a
  saved-ads filter, with newest / featured / price sorting and load-more paging
- **Listing detail modal** — gallery, specs, seller card, safety tips and a
  contact form with a success state
- **Post an ad wizard** — three validated steps, photo thumbnails, live preview in
  the directory the moment you publish
- **Favourites** persisted in `localStorage`, with a header counter
- **Dark / light theme** toggle persisted across visits
- **Newsletter**, toast notifications, animated counters, scroll reveals,
  back-to-top, and a fully responsive layout down to phones

## Adding your own listings

Open `data.js` and append to the `LISTINGS` array. Each listing needs a `title`,
`category`, `price`, `location`, `posted` (ISO date) and `description`; the rest
is optional:

```js
{
  id: 23,
  title: 'My great thing for sale',
  category: 'electronics',          // must match a CATEGORIES slug
  price: 120,                       // 0 renders as "Free"
  unit: '',                         // '', '/mo', '/yr', '/hr'…
  location: 'Berlin, DE',
  condition: 'Like new',
  posted: '2026-12-29T10:00:00Z',
  featured: false,
  image: null,                      // or 'assets/my-photo.jpg'
  description: 'Honest details sell faster…',
  attrs: { Colour: 'Black', Warranty: '1 year' },
  seller: { name: 'Your Name', rating: 5.0, reviews: 3, response: '~1 hour', verified: true }
}
```

## Notes

- This is a front-end demonstration: listings, favourites and theme live in the
  browser. Wiring it to a real API means swapping the `LISTINGS` array and the
  `localStorage` calls in `app.js` for network requests.
- All imagery is generated for this demo and safe to replace.
