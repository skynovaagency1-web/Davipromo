/* ============================================================
   Listingly — API client
   Talks to the Node backend when it is available and silently
   falls back to the bundled data.js when it is not (static
   hosting, file:// preview, offline).
   ============================================================ */
(function (global) {
  'use strict';

  const Api = {
    available: false,
    deviceId: null,

    async init() {
      if (typeof fetch !== 'function') return false;
      try {
        const r = await fetch('/api/health', { cache: 'no-store' });
        this.available = r.ok;
      } catch (e) {
        this.available = false;
      }
      return this.available;
    },

    qs(params) {
      const p = new URLSearchParams();
      Object.entries(params || {}).forEach(([k, v]) => {
        if (v !== '' && v != null) p.set(k, v);
      });
      const s = p.toString();
      return s ? '?' + s : '';
    },

    async getListings(params) {
      const r = await fetch('/api/listings' + this.qs(params), { cache: 'no-store' });
      if (!r.ok) throw new Error('request failed');
      return r.json();
    },

    async getMeta() {
      const r = await fetch('/api/meta', { cache: 'no-store' });
      if (!r.ok) throw new Error('request failed');
      return r.json();
    },

    async createListing(data) {
      const r = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'request failed');
      return r.json();
    },

    async deleteListing(id) {
      const r = await fetch('/api/listings/' + id, { method: 'DELETE' });
      return r.ok;
    },

    async getFavourites(deviceId) {
      const r = await fetch('/api/favourites/' + encodeURIComponent(deviceId), { cache: 'no-store' });
      if (!r.ok) throw new Error('request failed');
      const body = await r.json();
      return Array.isArray(body.ids) ? body.ids : [];
    },

    async saveFavourites(deviceId, ids) {
      const r = await fetch('/api/favourites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, ids })
      });
      return r.ok;
    },

    async sendContact(data) {
      const r = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return r.ok;
    }
  };

  // Stable, anonymous device id so favourites sync across visits.
  try {
    let id = localStorage.getItem('listingly-device');
    if (!id) {
      id = (global.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : 'dev-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('listingly-device', id);
    }
    Api.deviceId = id;
  } catch (e) { /* private mode — favourites stay local */ }

  global.Api = Api;
})(typeof window !== 'undefined' ? window : this);
