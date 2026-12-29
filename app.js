/* ============================================================
   Listingly — app logic
   Data comes from the API when available, otherwise from the
   bundled data.js (so the static demo keeps working).
   ============================================================ */
(function () {
  'use strict';

  const $  = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const root = document.documentElement;

  /* ---------- bundled fallback data ---------- */
  const LOCAL_CATEGORIES = (typeof CATEGORIES !== 'undefined') ? CATEGORIES : [];
  const LOCAL_ICONS      = (typeof ICONS !== 'undefined') ? ICONS : {};
  const LOCAL_LISTINGS   = (typeof LISTINGS !== 'undefined') ? LISTINGS : [];
  const LOCAL_CITIES     = (typeof CITIES !== 'undefined') ? CITIES : [];
  const LOCAL_COUNTRIES  = (typeof COUNTRIES !== 'undefined') ? COUNTRIES : [];
  const LOCAL_MAP_HOME   = (typeof MAP_HOME !== 'undefined') ? MAP_HOME : { center: [50.5, 10.5], zoom: 4 };
  const CUR              = (typeof CURRENCY !== 'undefined') ? CURRENCY : { code: 'EUR', label: '€' };
  const countryOfCity    = (typeof countryOf === 'function') ? countryOf : (() => '');

  /* ---------- helpers ---------- */
  const catBySlug = (slug) => LOCAL_CATEGORIES.find((c) => c.slug === slug);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const icon = (name, cls) =>
    `<svg class="${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LOCAL_ICONS[name] || ''}</svg>`;

  /* Ugandan shilling money formatting: compact above 1M, full below. */
  function money(n) {
    if (!n) return 'Free';
    const abs = Math.abs(n);
    const base = abs >= 1e6
      ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'
      : n.toLocaleString('en-US');
    return CUR.label + base;
  }
  function fmtPrice(item) {
    return item.price ? money(item.price) + (item.unit || '') : 'Free';
  }
  function initials(name) {
    return String(name).split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }

  function timeAgo(iso) {
    const then = new Date(iso).getTime();
    const s = Math.max(0, Math.floor((Date.now() - then) / 1000));
    if (s < 60) return 'Just now';
    const m = Math.floor(s / 60);
    if (m < 60) return m + ' min ago';
    const h = Math.floor(m / 60);
    if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    const d = Math.floor(h / 24);
    if (d === 1) return 'Yesterday';
    if (d < 7) return d + ' days ago';
    if (d < 30) return Math.floor(d / 7) + (Math.floor(d / 7) === 1 ? ' week ago' : ' weeks ago');
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  // darken/lighten a hex colour for gradient covers
  function shade(hex, pct) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const t = pct < 0 ? 0 : 255;
    const p = Math.abs(pct) / 100;
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  /* ---------- state ---------- */
  const state = {
    q: '', cat: '', country: '', area: '', sort: 'new', condition: '',
    featuredOnly: false, verifiedOnly: false, savedOnly: false, page: 9, view: 'grid'
  };

  let allListings = LOCAL_LISTINGS.slice();
  let usingAPI = false;

  /* ---------- favourites ---------- */
  let favorites = new Set();
  try { favorites = new Set(JSON.parse(localStorage.getItem('listingly-favs') || '[]')); } catch (e) {}
  const saveFavs = () => localStorage.setItem('listingly-favs', JSON.stringify(Array.from(favorites)));
  const syncFavs = () => {
    if (!usingAPI || !window.Api || !Api.deviceId) return;
    Api.saveFavourites(Api.deviceId, Array.from(favorites)).catch(() => {});
  };
  const updateSavedCount = () => { $('#saved-count').textContent = favorites.size; };

  /* ---------- toast ---------- */
  const toastWrap = $('#toast-wrap');
  function toast(msg, type) {
    const t = document.createElement('div');
    t.className = 'toast' + (type ? ' toast-' + type : '');
    t.innerHTML = `<span class="toast-dot"></span><span>${esc(msg)}</span>`;
    toastWrap.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 350); }, 3400);
  }

  /* ---------- theme ---------- */
  const themeBtn = $('#theme-toggle');
  function applyTheme(theme) {
    root.dataset.theme = theme;
    localStorage.setItem('listingly-theme', theme);
    themeBtn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
  }
  applyTheme(localStorage.getItem('listingly-theme') ||
    (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  themeBtn.addEventListener('click', () =>
    applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

  /* ---------- selects ---------- */
  const catOptions = LOCAL_CATEGORIES.map((c) => `<option value="${c.slug}">${esc(c.name)}</option>`).join('');
  ['#hero-cat', '#filter-cat', '#pf-cat'].forEach((sel) => {
    const el = $(sel);
    if (el) el.insertAdjacentHTML('beforeend', catOptions);
  });

  function fillCities(cities) {
    const opts = cities.map((c) => `<option value="${esc(c.name)}">${esc(c.name)} · ${esc(c.country)}</option>`).join('');
    const el = $('#filter-area');
    if (el) el.innerHTML = '<option value="">All cities</option>' + opts;
  }
  fillCities(LOCAL_CITIES);

  function fillCountries(countries) {
    const opts = countries.map((c) => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('');
    const el = $('#filter-country');
    if (el) el.innerHTML = '<option value="">All countries</option>' + opts;
  }
  fillCountries(LOCAL_COUNTRIES);

  /* ---------- category grid ---------- */
  const catGrid = $('#category-grid');
  function renderSideCats() {
    const wrap = $('#sidecats');
    if (!wrap) return;
    const rows = [{ slug: '', name: 'All categories' }].concat(LOCAL_CATEGORIES);
    wrap.innerHTML = rows.map((c) => {
      const n = c.slug ? allListings.filter((l) => l.category === c.slug).length : allListings.length;
      const active = (state.cat || '') === c.slug;
      return `<button type="button" class="side-link${active ? ' active' : ''}" data-sidecat="${c.slug}"><span>${esc(c.name)}</span><span class="n tnum">${n}</span></button>`;
    }).join('');
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-sidecat]');
    if (!link) return;
    state.cat = link.dataset.sidecat;
    state.savedOnly = false;
    state.page = 9;
    syncFilterUI();
    renderListings();
  });

  function renderCategoryGrid() {
    if (!catGrid) return;
    catGrid.innerHTML = LOCAL_CATEGORIES.map((c) => {
      const count = allListings.filter((l) => l.category === c.slug).length;
      return `<button class="cat-card reveal" type="button" data-cat="${c.slug}" style="--ac:${c.accent}">
        <span class="cat-icon">${icon(c.icon)}</span>
        <span class="cat-name">${esc(c.name)}</span>
        <span class="cat-blurb">${esc(c.blurb)}</span>
        <span class="cat-count">${count} ad${count === 1 ? '' : 's'}</span>
        <span class="cat-go" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </span>
      </button>`;
    }).join('');
    observeReveals(catGrid);
  }

  if (catGrid) catGrid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-cat]');
    if (!card) return;
    state.cat = card.dataset.cat;
    state.savedOnly = false;
    syncFilterUI();
    renderListings();
    document.getElementById('browse').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- chips ---------- */
  const chipsWrap = $('#chips');
  function renderChips() {
    const all = [`<button class="chip${!state.cat && !state.savedOnly ? ' is-active' : ''}" type="button" data-chip="">All ads</button>`]
      .concat(LOCAL_CATEGORIES.map((c) =>
        `<button class="chip${state.cat === c.slug ? ' is-active' : ''}" type="button" data-chip="${c.slug}" style="--ac:${c.accent}">${esc(c.name)}</button>`))
      .concat([`<button class="chip chip-saved${state.savedOnly ? ' is-active' : ''}" type="button" data-chip="__saved">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21 12 16.5 5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/></svg>
        Saved (${favorites.size})</button>`]);
    chipsWrap.innerHTML = all.join('');
  }
  chipsWrap.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-chip]');
    if (!chip) return;
    const v = chip.dataset.chip;
    if (v === '__saved') { state.savedOnly = true; state.cat = ''; }
    else { state.cat = v; state.savedOnly = false; }
    syncFilterUI();
    renderListings();
  });

  /* ---------- listing card ---------- */
  /* Wallpapers used behind ads that have no photo of their own. */
  const PHOTO_BGS = [
    'assets/bg/bg-hello-curl.jpg',
    'assets/bg/bg-yellow-peel.jpg',
    'assets/bg/bg-yellow-curl.jpg',
    'assets/bg/bg-orange-dots.jpg',
    'assets/bg/bg-sunset-peel.jpg',
    'assets/bg/bg-red-mic.jpg',
    'assets/bg/bg-navy-wave.jpg'
  ];
  const photoBg = (item) => PHOTO_BGS[Math.abs(Number(item.id) || 0) % PHOTO_BGS.length];

  const coverHTML = (item) => {
    const cat = catBySlug(item.category) || LOCAL_CATEGORIES[0];
    if (item.image) return `<img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" />`;
    return `<div class="cover-photo" style="background-image:url('${photoBg(item)}')" role="img" aria-label="${esc(cat.name)} illustration">
      <span class="ph-label">${esc(cat.name)}</span>
    </div>`;
  };

  function cardHTML(item) {
    const cat = catBySlug(item.category) || LOCAL_CATEGORIES[0];
    const saved = favorites.has(item.id);
    const badges = [];
    if (item.featured) badges.push('<span class="badge badge-featured">Featured</span>');
    if (item.condition && item.condition !== '—') badges.push(`<span class="badge badge-cond">${esc(item.condition)}</span>`);
    if (!item.price) badges.push('<span class="badge badge-free">Free</span>');
    return `<article class="listing-card reveal" data-id="${item.id}" tabindex="0" role="button" aria-label="${esc(item.title)}">
      <div class="card-cover">
        ${coverHTML(item)}
        <div class="card-badges">${badges.join('')}</div>
        <button class="heart ${saved ? 'is-on' : ''}" type="button" data-fav="${item.id}" aria-label="Save ad" aria-pressed="${saved}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21 12 16.5 5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/></svg>
        </button>
      </div>
      <div class="card-body">
        <div class="card-price">${fmtPrice(item)}</div>
        <h3 class="card-title">${esc(item.title)}</h3>
        <div class="card-meta">
          <span class="meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10.5c0 4.5-8 11.5-8 11.5S4 15 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.6"/></svg>
            ${esc(item.location || item.area || '')}
          </span>
          <span class="meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
            ${timeAgo(item.posted)}
          </span>
        </div>
        <div class="card-foot">
          <span class="card-cat" style="--ac:${cat.accent}">${icon(cat.icon)} ${esc(cat.name)}</span>
          <span class="card-seller">${item.seller && item.seller.verified
            ? '<svg class="v-badge" viewBox="0 0 24 24" fill="currentColor" aria-label="Verified seller"><path d="M12 2 9.9 4.6l-3-.3-.4 3L4 9.4l1.4 2.7L4 14.8l2.5 2.1.4 3 3-.3L12 22l2.1-2.4 3 .3.4-3L20 14.8l-1.4-2.7L20 9.4l-2.5-2.1-.4-3-3 .3Z"/><path d="m10.6 14.9-2.1-2.1 1.1-1.1 1 1 3.2-3.2 1.1 1.1Z" fill="#fff"/></svg>'
            : ''}${esc(item.seller ? item.seller.name : '')}</span>
        </div>
      </div>
    </article>`;
  }

  function getFiltered() {
    const q = state.q.trim().toLowerCase();
    let list = allListings.filter((item) => {
      if (state.cat && item.category !== state.cat) return false;
      if (state.country && item.country !== state.country) return false;
      if (state.area && item.area !== state.area) return false;
      if (state.condition && item.condition !== state.condition) return false;
      if (state.featuredOnly && !item.featured) return false;
      if (state.verifiedOnly && !(item.seller && item.seller.verified)) return false;
      if (state.savedOnly && !favorites.has(item.id)) return false;
      if (q) {
        const cat = catBySlug(item.category);
        const hay = (item.title + ' ' + (item.description || '') + ' ' + (item.location || '') +
          ' ' + (item.area || '') + ' ' + (cat ? cat.name : '')).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const by = {
      new: (a, b) => new Date(b.posted) - new Date(a.posted),
      featured: (a, b) => (b.featured - a.featured) || (new Date(b.posted) - new Date(a.posted)),
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price
    };
    return list.sort(by[state.sort] || by.new);
  }

  const grid = $('#listing-grid');
  const emptyState = $('#empty-state');
  const loadMoreBtn = $('#load-more');
  const resultsCount = $('#results-count');

  function renderListings() {
    const filtered = getFiltered();
    const shown = filtered.slice(0, state.page);
    grid.innerHTML = shown.map(cardHTML).join('');
    resultsCount.textContent = filtered.length + ' ad' + (filtered.length === 1 ? '' : 's');
    emptyState.hidden = filtered.length !== 0;
    loadMoreBtn.hidden = filtered.length <= state.page;
    observeReveals(grid);
    if (map && state.view === 'map') renderMarkers();
    renderBoard();
    renderSideCats();
  }

  loadMoreBtn.addEventListener('click', () => {
    state.page += 9;
    renderListings();
  });

  grid.addEventListener('click', (e) => {
    const fav = e.target.closest('[data-fav]');
    if (fav) { e.stopPropagation(); toggleFav(Number(fav.dataset.fav)); return; }
    const card = e.target.closest('.listing-card');
    if (card) openDetail(Number(card.dataset.id));
  });
  grid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('.listing-card');
    if (card) { e.preventDefault(); openDetail(Number(card.dataset.id)); }
  });

  function toggleFav(id) {
    if (favorites.has(id)) { favorites.delete(id); toast('Removed from saved ads'); }
    else { favorites.add(id); toast('Saved — find it under the Saved filter', 'ok'); }
    saveFavs();
    syncFavs();
    updateSavedCount();
    $$(`[data-fav="${id}"]`).forEach((h) => {
      const on = favorites.has(id);
      h.classList.toggle('is-on', on);
      h.setAttribute('aria-pressed', on);
    });
    if (state.savedOnly) renderListings();
    renderChips();
  }
  $('#saved-btn').addEventListener('click', () => {
    state.savedOnly = !state.savedOnly;
    if (state.savedOnly) { state.cat = ''; state.country = ''; state.area = ''; }
    syncFilterUI();
    renderListings();
    document.getElementById('browse').scrollIntoView({ behavior: 'smooth' });
  });

  /* ---------- map view ---------- */
  let map = null;
  let markers = [];

  function initMap() {
    if (map) return true;
    if (typeof L === 'undefined') return false;
    try {
      map = L.map('map', { scrollWheelZoom: false }).setView(LOCAL_MAP_HOME.center, LOCAL_MAP_HOME.zoom);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
      }).addTo(map);
      return true;
    } catch (e) { return false; }
  }

  function renderMarkers() {
    if (!map) return;
    markers.forEach((m) => map.removeLayer(m));
    markers = [];
    getFiltered().forEach((item) => {
      if (item.lat == null || item.lng == null) return;
      const cat = catBySlug(item.category) || LOCAL_CATEGORIES[0];
      const marker = L.circleMarker([item.lat, item.lng], {
        radius: 15, color: '#ffffff', weight: 2, fillColor: cat.accent, fillOpacity: 1
      }).addTo(map);
      marker.bindTooltip(
        `<strong>${esc(item.title)}</strong><br><span style="font-weight:700">${fmtPrice(item)}</span>`,
        { direction: 'top', offset: [0, -12], className: 'map-tip' }
      );
      marker.on('click', () => openDetail(item.id));
      markers.push(marker);
    });
    if (markers.length) map.fitBounds(L.featureGroup(markers).getBounds().pad(0.12));
  }

  function setView(v) {
    state.view = v;
    $('#view-grid').classList.toggle('is-active', v === 'grid');
    $('#view-map').classList.toggle('is-active', v === 'map');
    $('#grid-view').hidden = v !== 'grid';
    const mapView = $('#map-view');
    mapView.hidden = v !== 'map';
    if (v === 'map') {
      const ok = initMap();
      $('#map-fallback').hidden = ok;
      if (ok) {
        renderMarkers();
        setTimeout(() => { if (map) map.invalidateSize(); }, 80);
      }
    }
  }
  $('#view-grid').addEventListener('click', () => setView('grid'));
  $('#view-map').addEventListener('click', () => setView('map'));
  const mapBack = $('#map-back');
  if (mapBack) mapBack.addEventListener('click', () => setView('grid'));
  const exploreMap = $('#explore-map');
  if (exploreMap) exploreMap.addEventListener('click', () => setView('map'));

  /* ---------- filter bar ---------- */
  const fQ = $('#filter-q'), fCat = $('#filter-cat'), fCountry = $('#filter-country'),
        fArea = $('#filter-area'), fSort = $('#filter-sort'),
        fCond = $('#filter-condition'), fFeat = $('#filter-featured'), fVer = $('#filter-verified');

  function syncFilterUI() {
    fQ.value = state.q;
    fCat.value = state.cat;
    fCountry.value = state.country;
    fArea.value = state.area;
    fSort.value = state.sort;
    fCond.value = state.condition;
    fFeat.checked = state.featuredOnly;
    if (fVer) fVer.checked = state.verifiedOnly;
    renderChips();
  }

  let debounce;
  fQ.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => { state.q = fQ.value; state.page = 9; renderListings(); }, 180);
  });
  fCat.addEventListener('change', () => { state.cat = fCat.value; state.savedOnly = false; state.page = 9; syncFilterUI(); renderListings(); });
  fCountry.addEventListener('change', () => { state.country = fCountry.value; state.page = 9; renderListings(); });
  fArea.addEventListener('change', () => { state.area = fArea.value; state.page = 9; renderListings(); });
  fSort.addEventListener('change', () => { state.sort = fSort.value; renderListings(); });
  fCond.addEventListener('change', () => { state.condition = fCond.value; state.page = 9; renderListings(); });
  fFeat.addEventListener('change', () => { state.featuredOnly = fFeat.checked; state.page = 9; renderListings(); });
  if (fVer) fVer.addEventListener('change', () => { state.verifiedOnly = fVer.checked; state.page = 9; renderListings(); });

  function resetFilters() {
    state.q = ''; state.cat = ''; state.country = ''; state.area = ''; state.sort = 'new'; state.condition = '';
    state.featuredOnly = false; state.verifiedOnly = false; state.savedOnly = false; state.page = 9;
    syncFilterUI();
    renderListings();
  }
  $('#filter-reset').addEventListener('click', resetFilters);
  $('#empty-reset').addEventListener('click', resetFilters);

  /* ---------- hero search ---------- */
  $('#hero-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.q = $('#hero-q').value.trim();
    if ($('#hero-loc').value.trim()) {
      state.area = $('#hero-loc').value.trim();
      state.country = '';
    }
    state.cat = $('#hero-cat').value;
    state.savedOnly = false;
    state.page = 9;
    syncFilterUI();
    renderListings();
    document.getElementById('browse').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $$('.hero-tags [data-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.q = btn.dataset.quick;
      state.cat = ''; state.country = ''; state.area = ''; state.savedOnly = false; state.page = 9;
      syncFilterUI();
      renderListings();
      document.getElementById('browse').scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---------- detail modal ---------- */
  const detailModal = $('#detail-modal');
  const detailBody = $('#detail-body');
  let lastFocus = null;

  function openDetail(id) {
    const item = allListings.find((l) => l.id === id);
    if (!item) return;
    const cat = catBySlug(item.category) || LOCAL_CATEGORIES[0];
    const saved = favorites.has(item.id);
    const attrs = Object.entries(item.attrs || {}).map(([k, v]) =>
      `<div class="attr"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');

    detailBody.innerHTML = `
      <div class="detail-top">
        <div class="detail-cover">
          ${item.image
            ? `<img src="${esc(item.image)}" alt="${esc(item.title)}" />`
            : `<div class="cover-photo" style="background-image:url('${photoBg(item)}')" role="img" aria-label="${esc(cat.name)} illustration">
                 <span class="ph-label">${esc(cat.name)}</span>
               </div>`}
        </div>
        <div class="detail-info">
          <div class="detail-badges">
            ${item.featured ? '<span class="badge badge-featured">Featured</span>' : ''}
            ${item.condition && item.condition !== '—' ? `<span class="badge badge-cond">${esc(item.condition)}</span>` : ''}
            <span class="badge badge-cat" style="--ac:${cat.accent}">${icon(cat.icon)} ${esc(cat.name)}</span>
          </div>
          <h2 id="detail-title">${esc(item.title)}</h2>
          <div class="detail-price">${item.price ? money(item.price) : 'Free'}<small>${item.unit || ''}</small></div>
          <ul class="detail-meta">
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10.5c0 4.5-8 11.5-8 11.5S4 15 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.6"/></svg>${esc(item.location || item.area || '')}</li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Posted ${timeAgo(item.posted)}</li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5c0 4.4 2.9 8.4 7 10 4.1-1.6 7-5.6 7-10V6Z"/><path d="m9 12 2 2 4-4"/></svg>${item.seller && item.seller.verified ? 'Verified seller' : 'Unverified seller'}</li>
          </ul>
          <p class="detail-desc">${esc(item.description || '')}</p>
          <div class="detail-actions">
            <button class="btn btn-primary" type="button" id="detail-contact">Contact seller</button>
            <button class="btn btn-outline" type="button" data-fav="${item.id}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21 12 16.5 5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/></svg>
              ${saved ? 'Saved' : 'Save ad'}
            </button>
          </div>
        </div>
      </div>

      ${attrs ? `<div class="detail-attrs"><h4>Details</h4><dl class="attr-grid">${attrs}</dl></div>` : ''}

      ${item.seller ? `<div class="detail-seller">
        <span class="avatar avatar-lg" style="--av:${cat.accent}">${esc(initials(item.seller.name))}</span>
        <div class="seller-info">
          <strong>${esc(item.seller.name)}</strong>
          <small>${item.seller.company ? 'Business seller · ' : ''}${item.seller.rating ? '★ ' + Number(item.seller.rating).toFixed(1) + ' · ' + item.seller.reviews + ' reviews · ' : ''}replies ${esc(item.seller.response || 'soon')}</small>
        </div>
      </div>` : ''}

      <div class="safety-note">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5c0 4.4 2.9 8.4 7 10 4.1-1.6 7-5.6 7-10V6Z"/><path d="m9 12 2 2 4-4"/></svg>
        <span>Meet in a public place and inspect the item before paying. Never send money in advance.</span>
      </div>

      <div class="contact-block" id="contact-block">
        <h4>Message ${esc(item.seller ? item.seller.name : 'seller')}</h4>
        <form id="contact-form">
          <div class="field-row">
            <div class="field"><label for="cf-name">Your name</label><input type="text" id="cf-name" required placeholder="Full name" /></div>
            <div class="field"><label for="cf-email">Your email</label><input type="email" id="cf-email" required placeholder="you@example.com" /></div>
          </div>
          <div class="field">
            <label for="cf-msg">Message</label>
            <textarea id="cf-msg" rows="3" required placeholder="Hi, is this still available? I could collect this weekend…"></textarea>
          </div>
          <button class="btn btn-primary" type="submit">Send message</button>
        </form>
      </div>`;

    openModal(detailModal);
    lastFocus = document.activeElement;

    $('#detail-contact').addEventListener('click', () => {
      $('#contact-block').scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => { const f = $('#cf-name'); if (f) f.focus(); }, 350);
    });
    const favBtn = detailBody.querySelector('[data-fav]');
    favBtn.addEventListener('click', () => {
      toggleFav(item.id);
      const on = favorites.has(item.id);
      favBtn.innerHTML = (on ? 'Saved' : 'Save ad') +
        ' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M19 21 12 16.5 5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/></svg>';
    });
    $('#contact-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#cf-name').value.trim();
      const email = $('#cf-email').value.trim();
      const msg = $('#cf-msg').value.trim();
      if (!name || !msg) { toast('Please add your name and a message', 'warn'); return; }
      if (usingAPI) Api.sendContact({ listingId: item.id, name, email, message: msg }).catch(() => {});
      $('#contact-block').innerHTML = `
        <div class="contact-sent">
          <div class="success-icon success-sm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg></div>
          <h4>Message sent to ${esc(item.seller ? item.seller.name : 'seller')}</h4>
          <p>${esc(item.seller ? item.seller.name : 'The seller')} usually replies ${esc(item.seller && item.seller.response ? item.seller.response : 'soon')}. Keep an eye on your inbox.</p>
          <button class="btn btn-outline" type="button" data-close-modal>Close</button>
        </div>`;
      toast('Message sent', 'ok');
    });
  }

  /* ---------- post ad modal ---------- */
  const postModal = $('#post-modal');
  const postForm = $('#post-form');
  const postSteps = $$('.post-step', postForm);
  const postBar = $('#post-bar');
  const postLabel = $('#post-step-label');
  const postBack = $('#post-back');
  const postNext = $('#post-next');
  let postStep = 1;
  const postedPhotos = [];

  function setStep(n) {
    postStep = n;
    postSteps.forEach((fs) => {
      const s = Number(fs.dataset.step);
      fs.classList.toggle('is-active', s === n);
      fs.disabled = s !== n;
    });
    postBar.style.width = (n / 3 * 100) + '%';
    postLabel.textContent = 'Step ' + n + ' of 3 · ' + ['', 'The basics', 'Details', 'Photos & contact'][n];
    postBack.disabled = n === 1;
    postNext.innerHTML = n === 3
      ? 'Publish my ad <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
      : 'Continue';
  }

  function validateStep(n) {
    let ok = true;
    const mark = (sel, good) => {
      const f = $(sel); if (f) f.classList.toggle('is-invalid', !good);
      if (!good) ok = false;
    };
    if (n === 1) {
      mark('#pf-cat', !!$('#pf-cat').value);
      mark('#pf-title', $('#pf-title').value.trim().length >= 8);
      mark('#pf-price', $('#pf-price').value !== '' && Number($('#pf-price').value) >= 0);
    } else if (n === 2) {
      mark('#pf-loc', $('#pf-loc').value.trim().length >= 2);
      mark('#pf-desc', $('#pf-desc').value.trim().length >= 10);
    } else if (n === 3) {
      mark('#pf-name', $('#pf-name').value.trim().length >= 2);
      mark('#pf-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('#pf-email').value.trim()));
      mark('#pf-agree', $('#pf-agree').checked);
    }
    const err = $(`[data-error="${n}"]`, postForm);
    if (err) err.hidden = ok;
    if (!ok) toast('A few fields need attention', 'warn');
    return ok;
  }

  postBack.addEventListener('click', () => setStep(Math.max(1, postStep - 1)));
  postNext.addEventListener('click', () => {
    if (!validateStep(postStep)) return;
    if (postStep < 3) { setStep(postStep + 1); return; }
    publishAd();
  });

  $('#pf-title').addEventListener('input', (e) => { $('#pf-title-count').textContent = e.target.value.length; });
  $('#pf-desc').addEventListener('input', (e) => { $('#pf-desc-count').textContent = e.target.value.length; });

  $('#pf-photos').addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []).slice(0, 12);
    postedPhotos.push(...files);
    renderPhotoThumbs();
  });

  function renderPhotoThumbs() {
    const wrap = $('#photo-thumbs');
    wrap.innerHTML = postedPhotos.map((f, i) =>
      `<span class="thumb"><img src="${URL.createObjectURL(f)}" alt="Upload ${i + 1}" />${i === 0 ? '<em>Cover</em>' : ''}</span>`).join('');
    $('#photo-label').textContent = postedPhotos.length
      ? postedPhotos.length + ' photo' + (postedPhotos.length === 1 ? '' : 's') + ' selected'
      : 'Click to upload or drag photos here';
  }

  async function publishAd() {
    const title = $('#pf-title').value.trim();
    const cat = $('#pf-cat').value;
    const data = {
      title,
      category: cat,
      price: Number($('#pf-price').value) || 0,
      unit: cat === 'jobs' ? '/yr' : (cat === 'property' ? '/mo' : ''),
      area: $('#pf-loc').value.trim(),
      country: countryOfCity($('#pf-loc').value.trim()),
      location: $('#pf-loc').value.trim(),
      condition: (cat === 'jobs' || cat === 'property') ? '—' : $('#pf-condition').value,
      description: $('#pf-desc').value.trim(),
      image: postedPhotos[0] ? URL.createObjectURL(postedPhotos[0]) : null,
      seller: { name: $('#pf-name').value.trim() }
    };

    if (usingAPI) {
      try {
        await Api.createListing(data);
        await loadRemote();
        showPostSuccess(title, cat);
        return;
      } catch (e) {
        toast('Server unreachable — saved locally instead', 'warn');
      }
    }
    allListings.unshift(Object.assign({ id: Date.now(), posted: new Date().toISOString(), featured: false, attrs: {} }, data));
    showPostSuccess(title, cat);
  }

  function showPostSuccess(title, cat) {
    postForm.hidden = true;
    $('#post-success').hidden = false;
    $('#post-success-text').textContent = `"${title}" is live in ${(catBySlug(cat) || {}).name || 'the directory'}. Buyers can find it right away.`;
    state.cat = ''; state.country = ''; state.area = ''; state.q = ''; state.savedOnly = false; state.page = 9; state.sort = 'new';
    syncFilterUI();
    renderListings();
    renderCategoryGrid();
  }

  $('#post-view').addEventListener('click', () => {
    closeModal(postModal);
    const first = allListings[0];
    setTimeout(() => { if (first) openDetail(first.id); }, 140);
  });

  /* ---------- modal plumbing ---------- */
  function openModal(m) {
    m.hidden = false;
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => m.classList.add('is-open'));
  }
  function closeModal(m) {
    m.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    setTimeout(() => { m.hidden = true; }, 220);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $$('.modal').forEach((m) => {
    m.addEventListener('click', (e) => { if (e.target.closest('[data-close-modal]')) closeModal(m); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const open = $$('.modal').find((m) => !m.hidden);
      if (open) closeModal(open);
    }
  });

  $$('[data-open-post]').forEach((b) => {
    b.addEventListener('click', (e) => {
      if (b.tagName === 'A') e.preventDefault();
      postForm.reset();
      postedPhotos.length = 0;
      renderPhotoThumbs();
      $('#pf-title-count').textContent = '0';
      $('#pf-desc-count').textContent = '0';
      $$('.is-invalid', postForm).forEach((f) => f.classList.remove('is-invalid'));
      $$('[data-error]', postForm).forEach((er) => { er.hidden = true; });
      $('#post-success').hidden = true;
      postForm.hidden = false;
      setStep(1);
      openModal(postModal);
      setTimeout(() => { const f = $('#pf-cat'); if (f) f.focus(); }, 200);
    });
  });

  /* ---------- newsletter ---------- */
  $('#news-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = $('#news-email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Please enter a valid email', 'warn'); return; }
    $('#news-email').value = '';
    toast('Subscribed — see you in your inbox on Friday', 'ok');
  });

  /* ---------- header / nav / to-top ---------- */
  const header = $('#site-header');
  const menuBtn = $('#menu-btn');
  const nav = $('#nav');
  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 8);
    $('#to-top').classList.toggle('show', window.scrollY > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  menuBtn.addEventListener('click', () => {
    const open = header.classList.toggle('nav-open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  nav.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') { header.classList.remove('nav-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  });
  $('#to-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  function observeReveals(scope) {
    $$('.reveal', scope).forEach((el) => { if (!el.classList.contains('in')) io.observe(el); });
  }

  /* ---------- animated counters ---------- */
  function animateCounts() {
    $$('[data-count]').forEach((el) => {
      if (el.id === 'stat-live') return; // set directly from the directory
      const target = Number(el.dataset.count);
      const dur = 1400;
      const t0 = performance.now();
      function tick(t) {
        const p = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString('en-US');
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }


  /* ---------- hero board (fresh ads, DaviGoo-style) ---------- */
  function renderBoard() {
    const wrap = $('#board-rows');
    if (!wrap) return;
    const latest = allListings.slice().sort((a, b) => new Date(b.posted) - new Date(a.posted)).slice(0, 5);
    if (!latest.length) { wrap.innerHTML = '<div class="board-empty">No ads yet today.</div>'; return; }
    wrap.innerHTML = latest.map((item) => {
      const d = new Date(item.posted);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const cat = catBySlug(item.category);
      return `<button type="button" class="board-row" data-board-id="${item.id}">
        <span class="board-time">${hh}:${mm}</span>
        <span class="board-main">
          <span class="board-title">${esc(item.title)}</span>
          <span class="board-sub">${esc(item.location || item.area || '')}${cat ? ' · ' + esc(cat.name) : ''}</span>
        </span>
        <span class="board-price">${fmtPrice(item)}</span>
      </button>`;
    }).join('');
  }

  function startBoardClock() {
    const el = $('#board-clock');
    if (!el) return;
    const tick = () => {
      const d = new Date();
      el.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
    };
    tick();
    setInterval(tick, 1000);
  }

  const boardWrap = $('#board-rows');
  if (boardWrap) boardWrap.addEventListener('click', (e) => {
    const row = e.target.closest('[data-board-id]');
    if (row) openDetail(Number(row.dataset.boardId));
  });

  /* ---------- remote data ---------- */
  async function loadRemote() {
    if (!window.Api || !(await Api.init())) return false;
    try {
      const res = await Api.getListings({ limit: 200 });
      if (res && Array.isArray(res.listings) && res.listings.length) {
        allListings = res.listings;
        usingAPI = true;
        if (Api.deviceId) {
          try {
            const ids = await Api.getFavourites(Api.deviceId);
            ids.forEach((id) => { if (allListings.some((l) => l.id === id)) favorites.add(id); });
            saveFavs();
          } catch (e) {}
        }
        try {
          const meta = await Api.getMeta();
          if (meta && Array.isArray(meta.cities)) fillCities(meta.cities);
          if (meta && Array.isArray(meta.countries)) fillCountries(meta.countries);
        } catch (e) {}
        return true;
      }
    } catch (e) {}
    return false;
  }

  /* ---------- boot ---------- */
  (async function boot() {
    await loadRemote();
    renderCategoryGrid();
    renderChips();
    syncFilterUI();
    renderListings();
    startBoardClock();
    observeReveals(document);
    updateSavedCount();
    animateCounts();
    const live = $('#stat-live');
    if (live) {
      const n = allListings.length;
      live.dataset.count = n;
      live.textContent = n.toLocaleString('en-US');
    }
  })();
})();
