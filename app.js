/* ============================================================
   Listingly — app logic
   ============================================================ */
(function () {
  'use strict';

  const $  = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const root = document.documentElement;

  /* ---------- helpers ---------- */
  const catBySlug = (slug) => CATEGORIES.find((c) => c.slug === slug);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const icon = (name, cls) =>
    `<svg class="${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  function fmtPrice(item) {
    if (!item.price) return 'Free';
    return '$' + item.price.toLocaleString('en-US') + (item.unit || '');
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

  const coverHTML = (item) => {
    const cat = catBySlug(item.category);
    if (item.image) {
      return `<img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" />`;
    }
    return `<div class="cover-ph" style="--c1:${cat.accent};--c2:${shade(cat.accent, -22)}">
      <span class="ph-icon">${icon(cat.icon, 'ph-ic')}</span>
      <span class="ph-label">${esc(cat.name)}</span>
    </div>`;
  };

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
    q: '', cat: '', sort: 'new', condition: '',
    featuredOnly: false, savedOnly: false, page: 9
  };

  let favorites = new Set();
  try { favorites = new Set(JSON.parse(localStorage.getItem('listingly-favs') || '[]')); } catch (e) {}
  const saveFavs = () => localStorage.setItem('listingly-favs', JSON.stringify(Array.from(favorites)));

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

  /* ---------- populate selects ---------- */
  const catOptions = CATEGORIES.map((c) => `<option value="${c.slug}">${esc(c.name)}</option>`).join('');
  ['#hero-cat', '#filter-cat', '#pf-cat'].forEach((sel) => {
    const el = $(sel);
    if (el) el.insertAdjacentHTML('beforeend', catOptions);
  });

  /* ---------- category grid ---------- */
  const catGrid = $('#category-grid');
  catGrid.innerHTML = CATEGORIES.map((c) => {
    const count = LISTINGS.filter((l) => l.category === c.slug).length;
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

  catGrid.addEventListener('click', (e) => {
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
      .concat(CATEGORIES.map((c) =>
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
  function cardHTML(item) {
    const cat = catBySlug(item.category);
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
            ${esc(item.location)}
          </span>
          <span class="meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
            ${timeAgo(item.posted)}
          </span>
        </div>
        <div class="card-foot">
          <span class="card-cat" style="--ac:${cat.accent}">${icon(cat.icon)} ${esc(cat.name)}</span>
          <span class="card-seller">${item.seller.verified
            ? '<svg class="v-badge" viewBox="0 0 24 24" fill="currentColor" aria-label="Verified seller"><path d="M12 2 9.9 4.6l-3-.3-.4 3L4 9.4l1.4 2.7L4 14.8l2.5 2.1.4 3 3-.3L12 22l2.1-2.4 3 .3.4-3L20 14.8l-1.4-2.7L20 9.4l-2.5-2.1-.4-3-3 .3Z"/><path d="m10.6 14.9-2.1-2.1 1.1-1.1 1 1 3.2-3.2 1.1 1.1Z" fill="#fff"/></svg>'
            : ''}${esc(item.seller.name)}</span>
        </div>
      </div>
    </article>`;
  }

  function getFiltered() {
    const q = state.q.trim().toLowerCase();
    let list = LISTINGS.filter((item) => {
      if (state.cat && item.category !== state.cat) return false;
      if (state.condition && item.condition !== state.condition) return false;
      if (state.featuredOnly && !item.featured) return false;
      if (state.savedOnly && !favorites.has(item.id)) return false;
      if (q) {
        const hay = (item.title + ' ' + item.description + ' ' + item.location + ' ' +
          catBySlug(item.category).name).toLowerCase();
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
  }

  loadMoreBtn.addEventListener('click', () => {
    state.page += 9;
    renderListings();
  });

  grid.addEventListener('click', (e) => {
    const fav = e.target.closest('[data-fav]');
    if (fav) {
      e.stopPropagation();
      toggleFav(Number(fav.dataset.fav));
      return;
    }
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
    $('#saved-count').textContent = favorites.size;
    // update heart states in place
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
    if (state.savedOnly) state.cat = '';
    syncFilterUI();
    renderListings();
    document.getElementById('browse').scrollIntoView({ behavior: 'smooth' });
  });

  /* ---------- filter bar ---------- */
  const fQ = $('#filter-q'), fCat = $('#filter-cat'), fSort = $('#filter-sort'),
        fCond = $('#filter-condition'), fFeat = $('#filter-featured');

  function syncFilterUI() {
    fQ.value = state.q;
    fCat.value = state.cat;
    fSort.value = state.sort;
    fCond.value = state.condition;
    fFeat.checked = state.featuredOnly;
    renderChips();
  }

  let debounce;
  fQ.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => { state.q = fQ.value; state.page = 9; renderListings(); }, 180);
  });
  fCat.addEventListener('change', () => { state.cat = fCat.value; state.savedOnly = false; state.page = 9; syncFilterUI(); renderListings(); });
  fSort.addEventListener('change', () => { state.sort = fSort.value; renderListings(); });
  fCond.addEventListener('change', () => { state.condition = fCond.value; state.page = 9; renderListings(); });
  fFeat.addEventListener('change', () => { state.featuredOnly = fFeat.checked; state.page = 9; renderListings(); });

  function resetFilters() {
    state.q = ''; state.cat = ''; state.sort = 'new'; state.condition = '';
    state.featuredOnly = false; state.savedOnly = false; state.page = 9;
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
      state.q = (state.q ? state.q + ' ' : '') + $('#hero-loc').value.trim();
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
      state.cat = ''; state.savedOnly = false; state.page = 9;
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
    const item = LISTINGS.find((l) => l.id === id);
    if (!item) return;
    const cat = catBySlug(item.category);
    const saved = favorites.has(item.id);
    const attrs = Object.entries(item.attrs || {}).map(([k, v]) =>
      `<div class="attr"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');

    detailBody.innerHTML = `
      <div class="detail-top">
        <div class="detail-cover">
          ${item.image
            ? `<img src="${esc(item.image)}" alt="${esc(item.title)}" />`
            : `<div class="cover-ph cover-ph-lg" style="--c1:${cat.accent};--c2:${shade(cat.accent, -22)}">
                 <span class="ph-icon">${icon(cat.icon, 'ph-ic')}</span>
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
          <div class="detail-price">${item.price === 0 ? 'Free' : '$' + item.price.toLocaleString('en-US')}<small>${item.unit || ''}</small></div>
          <ul class="detail-meta">
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10.5c0 4.5-8 11.5-8 11.5S4 15 4 10.5a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.5" r="2.6"/></svg>${esc(item.location)}</li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Posted ${timeAgo(item.posted)}</li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5c0 4.4 2.9 8.4 7 10 4.1-1.6 7-5.6 7-10V6Z"/><path d="m9 12 2 2 4-4"/></svg>${item.seller.verified ? 'Verified seller' : 'Unverified seller'}</li>
          </ul>
          <p class="detail-desc">${esc(item.description)}</p>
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

      <div class="detail-seller">
        <span class="avatar avatar-lg" style="--av:${cat.accent}">${esc(initials(item.seller.name))}</span>
        <div class="seller-info">
          <strong>${esc(item.seller.name)}</strong>
          <small>${item.seller.company ? 'Business seller · ' : ''}${item.seller.rating ? '★ ' + item.seller.rating.toFixed(1) + ' · ' + item.seller.reviews + ' reviews · ' : ''}replies ${esc(item.seller.response)}</small>
        </div>
      </div>

      <div class="safety-note">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5c0 4.4 2.9 8.4 7 10 4.1-1.6 7-5.6 7-10V6Z"/><path d="m9 12 2 2 4-4"/></svg>
        <span>Meet in a public place and inspect the item before paying. Never send money in advance.</span>
      </div>

      <div class="contact-block" id="contact-block">
        <h4>Message ${esc(item.seller.name)}</h4>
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
      setTimeout(() => $('#cf-name').focus(), 350);
    });
    detailBody.querySelector('[data-fav]').addEventListener('click', (e) => {
      toggleFav(item.id);
      e.currentTarget.innerHTML = (favorites.has(item.id)
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21 12 16.5 5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/></svg> Saved'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21 12 16.5 5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/></svg> Save ad');
    });
    $('#contact-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#cf-name').value.trim();
      const msg = $('#cf-msg').value.trim();
      if (!name || !msg) { toast('Please add your name and a message', 'warn'); return; }
      $('#contact-block').innerHTML = `
        <div class="contact-sent">
          <div class="success-icon success-sm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg></div>
          <h4>Message sent to ${esc(item.seller.name)}</h4>
          <p>${esc(item.seller.name)} usually replies ${esc(item.seller.response)}. Keep an eye on your inbox.</p>
          <button class="btn btn-outline" type="button" data-close-modal>Close</button>
        </div>`;
      toast('Message sent', 'ok');
    });
  }

  function initials(name) {
    return name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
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
      const email = $('#pf-email').value.trim();
      mark('#pf-name', $('#pf-name').value.trim().length >= 2);
      mark('#pf-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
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

  function publishAd() {
    const title = $('#pf-title').value.trim();
    const cat = $('#pf-cat').value;
    const price = Number($('#pf-price').value) || 0;
    const cond = $('#pf-condition').value;
    const loc = $('#pf-loc').value.trim();
    const desc = $('#pf-desc').value.trim();
    const name = $('#pf-name').value.trim();

    const item = {
      id: Date.now(),
      title, category: cat, price,
      unit: cat === 'jobs' ? '/yr' : (cat === 'property' ? '/mo' : ''),
      location: loc,
      condition: cat === 'jobs' || cat === 'property' ? '—' : cond,
      posted: new Date().toISOString(),
      featured: false,
      image: postedPhotos[0] ? URL.createObjectURL(postedPhotos[0]) : null,
      description: desc,
      attrs: { Condition: cond },
      seller: { name, rating: null, reviews: 0, response: 'soon', verified: false }
    };
    LISTINGS.unshift(item);

    postForm.hidden = true;
    $('#post-success').hidden = false;
    $('#post-success-text').textContent = `"${title}" is live in ${catBySlug(cat).name}. Buyers can find it right away.`;
    state.cat = ''; state.q = ''; state.savedOnly = false; state.page = 9; state.sort = 'new';
    syncFilterUI();
    renderListings();
  }

  $('#post-view').addEventListener('click', () => {
    closeModal(postModal);
    const first = LISTINGS[0];
    setTimeout(() => openDetail(first.id), 120);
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
      // reset the wizard each time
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
      setTimeout(() => $('#pf-cat').focus(), 200);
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

  /* ---------- boot ---------- */
  renderChips();
  renderListings();
  observeReveals(document);
  $('#saved-count').textContent = favorites.size;
  animateCounts();
})();
