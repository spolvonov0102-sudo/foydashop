/* Umumiy saqlash qatlami: do'kon va admin panel bir xil ma'lumotlardan foydalanadi.
   Haqiqiy versiyada bu qatlam server (API + ma'lumotlar bazasi) bilan almashtiriladi. */

const Store = (() => {
  const K = {
    products: 'fs_products', settings: 'fs_settings', orders: 'fs_orders',
    visits: 'fs_visits', subs: 'fs_subs', seeded: 'fs_seeded', rateCache: 'fs_rate_cache', reviews: 'fs_reviews',
  };
  const load = (k, def) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? def : v; }
    catch { return def; }
  };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function seed() {
    if (load(K.seeded, false)) return;
    save(K.products, clone(DEFAULT_PRODUCTS));
    save(K.settings, clone(DEFAULT_SETTINGS));
    save(K.visits, clone(DEMO_VISITS));
    const now = Date.now(), day = 86400000;
    const p = (id) => DEFAULT_PRODUCTS.find(x => x.id === id);
    const mk = (n, ago, items, src, status, pay) => ({
      id: 'FS-' + (1000 + n), date: now - ago * day, name: ['Aziz', 'Malika', 'Jasur', 'Dilnoza', 'Bekzod', 'Nodira'][n % 6],
      phone: '+998 9' + n + ' 123 45 6' + n, items: items.map(([id, q]) => ({ id, name: p(id).name, price: p(id).price, qty: q })),
      total: items.reduce((s, [id, q]) => s + p(id).price * q, 0), src, status, pay, delivery: 'tashkent', address: 'Toshkent', demo: true,
    });
    save(K.orders, [
      mk(1, 0.1, [['ip16pm', 1], ['case', 1], ['glass', 1]], 'reels_iphone16', 'new', 'nasiya-12'),
      mk(2, 0.5, [['app2', 1]], 'post_airpods', 'confirmed', 'cash'),
      mk(3, 1, [['s24u', 1]], 'bio', 'delivering', 'card'),
      mk(4, 2, [['ip16p', 1], ['charger', 1]], 'reels_iphone16', 'done', 'cash'),
      mk(5, 3, [['mba13', 1]], 'reels_macbook', 'done', 'nasiya-6'),
      mk(6, 4, [['ap4', 2]], 'stories_aksiya', 'done', 'card'),
      mk(7, 5, [['ip15', 1], ['case', 1]], 'bio', 'done', 'cash'),
    ]);
    save(K.subs, [{ id: 'ip16pm', phone: '+998 93 111 22 33', date: now - day }, { id: 'mbp14', phone: '+998 97 555 44 11', date: now - 2 * day }]);
    save(K.seeded, true);
  }

  seed();

  return {
    K, load, save,
    products: () => load(K.products, clone(DEFAULT_PRODUCTS)),
    saveProducts: (v) => save(K.products, v),
    settings: () => Object.assign(clone(DEFAULT_SETTINGS), load(K.settings, {})),
    saveSettings: (v) => save(K.settings, v),
    orders: () => load(K.orders, []),
    saveOrders: (v) => save(K.orders, v),
    visits: () => load(K.visits, {}),
    addVisit(src) { const v = this.visits(); v[src] = (v[src] || 0) + 1; save(K.visits, v); },
    subs: () => load(K.subs, []),
    reviews() { const r = load(K.reviews, null); if (r) return r; save(K.reviews, DEFAULT_REVIEWS); return clone(DEFAULT_REVIEWS); },
    saveReviews: (v) => save(K.reviews, v),
    addReview(r) { const all = this.reviews(); all.unshift(r); save(K.reviews, all); },
    addSub(id, phone) { const s = this.subs(); s.push({ id, phone, date: Date.now() }); save(K.subs, s); },
    saveSubs: (v) => save(K.subs, v),
    reset() { Object.values(K).forEach(k => localStorage.removeItem(k)); seed(); },
  };
})();

/* ---------- Yordamchi funksiyalar ---------- */
const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function toUzs(usd, s = Store.settings()) {
  const r = s.roundTo || 1000;
  return Math.round((usd * s.rate) / r) * r;
}
const som = (n) => fmt(n) + " so'm";
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Markaziy bank kursini olish (kuniga bir marta) */
async function refreshRate() {
  const s = Store.settings();
  if (!s.autoRate) return s.rate;
  const cache = Store.load(Store.K.rateCache, null);
  if (cache && Date.now() - cache.t < 6 * 3600000) {
    if (cache.rate !== s.rate) { s.rate = cache.rate; Store.saveSettings(s); }
    return cache.rate;
  }
  try {
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 5000);
    const r = await fetch('https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/', { signal: ctrl.signal });
    const j = await r.json();
    const rate = Math.round(parseFloat(j[0].Rate));
    if (rate > 1000) {
      s.rate = rate; Store.saveSettings(s);
      Store.save(Store.K.rateCache, { rate, t: Date.now(), date: j[0].Date });
      return rate;
    }
  } catch (e) { /* internet yoki CORS bo'lmasa — saqlangan kurs ishlatiladi */ }
  return s.rate;
}

/* Telegram'ga xabar yuborish.
   DIQQAT: demo versiyada token brauzerda saqlanadi. Haqiqiy saytda bu so'rov serverdan yuborilishi shart. */
async function sendTelegram(text) {
  const s = Store.settings();
  if (!s.tgToken || !s.tgChatId) return { ok: false, reason: 'not-configured' };
  try {
    const r = await fetch(`https://api.telegram.org/bot${s.tgToken}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: s.tgChatId, text, parse_mode: 'HTML' }),
    });
    const j = await r.json();
    return { ok: !!j.ok, reason: j.description };
  } catch (e) { return { ok: false, reason: e.message }; }
}

const CAT_LABELS = { phone: 'Telefonlar', audio: 'Quloqchinlar', laptop: 'Noutbuklar', watch: 'Soatlar', acc: 'Aksessuarlar' };
const STATUS_LABELS = { new: 'Yangi', confirmed: 'Tasdiqlandi', delivering: 'Yetkazilmoqda', done: 'Yakunlandi', cancel: 'Bekor qilindi' };
const PAY_LABELS = { cash: 'Naqd', card: 'Karta (Click/Payme)' };
function payLabel(p) { return p && p.startsWith('nasiya-') ? `Nasiya ${p.split('-')[1]} oy` : (PAY_LABELS[p] || p); }

/* Chiziqli ikonkalar (24x24) */
const ICONS = {
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 5.2h3"/>',
  audio: '<path d="M3.5 14v-2a8.5 8.5 0 0 1 17 0v2"/><rect x="3.5" y="14" width="4" height="7" rx="1.5"/><rect x="16.5" y="14" width="4" height="7" rx="1.5"/>',
  laptop: '<rect x="4" y="4.5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20"/>',
  watch: '<rect x="6" y="6" width="12" height="12" rx="3.5"/><path d="M9 6V2.5h6V6M9 18v3.5h6V18"/>',
  acc: '<path d="M9 2.5v4.5M15 2.5v4.5"/><path d="M6.5 7h11v4a5.5 5.5 0 0 1-11 0z"/><path d="M12 16.5v5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
  compare: '<path d="M7 4 3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8"/>',
  send: '<path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="m10 13 4.5-4.5"/>',
  call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM21 14v.01M14 21h.01M17.5 21H21v-3.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pin: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
};
const ico = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
function fillIcons(root = document) { root.querySelectorAll('i[data-ico]').forEach(el => { el.outerHTML = ico(el.dataset.ico); }); }

function productImg(p, cls = '') {
  return p.img
    ? `<img class="pimg ${cls}" src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy">`
    : `<div class="pimg ph cat-${p.cat} ${cls}" role="img" aria-label="${esc(p.name)}"><svg viewBox="0 0 24 24">${ICONS[p.cat] || ICONS.acc}</svg></div>`;
}

/* Mahsulot reytingi */
function ratingOf(pid, reviews = Store.reviews()) {
  const r = reviews.filter(x => x.pid === pid);
  return { n: r.length, avg: r.length ? r.reduce((s, x) => s + x.rating, 0) / r.length : 0 };
}
const stars = (v) => '<span class="stars">' + [1, 2, 3, 4, 5].map(i => `<i class="${i <= Math.round(v) ? 'on' : ''}">★</i>`).join('') + '</span>';
