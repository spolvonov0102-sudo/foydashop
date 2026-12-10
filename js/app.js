/* FoydaShop — do'kon sahifasi */

/* ---------- Tarjimalar ---------- */
const I18N = {
  ru: {
    search: 'Поиск товаров...', cart: 'Корзина', heroE: 'Только оригинальная техника',
    heroT: 'Ваш любимый гаджет — <span class="grad">в один клик</span>',
    heroP: 'Телефоны, наушники и ноутбуки. Оформите заказ — доставим по Ташкенту в тот же день.', heroB1: 'Перейти к покупкам',
    sPop: 'Популярные', sAsc: 'Сначала дешёвые', sDesc: 'Сначала дорогие', sRate: 'По рейтингу', empty: 'Ничего не найдено',
    revT: 'Отзывы покупателей', revP: 'Что говорят клиенты, купившие товар',
    all: 'Все товары', toCart: 'В корзину', out: 'Нет в наличии', added: 'Добавлено в корзину', cartEmpty: 'Корзина пуста',
    checkout: 'Оформить заказ', total: 'Итого', reviews: 'Отзывы', noReviews: 'Пока нет отзывов. Будьте первым!',
    writeReview: 'Оставить отзыв', yourName: 'Ваше имя', yourPhone: 'Телефон, указанный при заказе', yourText: 'Ваше впечатление о товаре',
    send: 'Отправить', thanks: 'Спасибо за отзыв!', verified: 'Проверенный покупатель', chooseRating: 'Поставьте оценку',
    specs: 'Характеристики', newItem: 'Хит продаж', perMonth: 'в мес.',
    cats: { phone: 'Телефоны', audio: 'Наушники', laptop: 'Ноутбуки', watch: 'Часы', acc: 'Аксессуары' },
  },
  uz: {
    all: 'Barcha mahsulotlar', toCart: 'Savatga', out: 'Tugagan', added: 'Savatchaga qo\'shildi', cartEmpty: 'Savatcha bo\'sh',
    checkout: 'Buyurtma berish', total: 'Jami', reviews: 'Sharhlar', noReviews: 'Hali sharh yo\'q. Birinchi bo\'ling!',
    writeReview: 'Fikr qoldirish', yourName: 'Ismingiz', yourPhone: 'Buyurtmadagi telefon raqamingiz', yourText: 'Mahsulot haqidagi taassurotingiz',
    send: 'Yuborish', thanks: 'Fikringiz uchun rahmat!', verified: 'Tasdiqlangan xaridor', chooseRating: 'Baho qo\'ying',
    specs: 'Xususiyatlari', newItem: 'Xit', perMonth: 'oyiga',
    cats: CAT_LABELS,
  },
};
let lang = localStorage.getItem('fs_lang') || 'uz';
const UZ_STATIC = {};
const t = (k) => (I18N[lang] && I18N[lang][k]) ?? I18N.uz[k] ?? k;
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.dataset.i18n;
    if (!(k in UZ_STATIC)) UZ_STATIC[k] = el.innerHTML;
    el.innerHTML = lang === 'ru' && I18N.ru[k] ? I18N.ru[k] : UZ_STATIC[k];
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    if (!el.dataset.uzPh) el.dataset.uzPh = el.placeholder;
    el.placeholder = lang === 'ru' ? I18N.ru[el.dataset.i18nPh] : el.dataset.uzPh;
  });
  document.querySelectorAll('.lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
}

/* ---------- Holat ---------- */
let S = Store.settings();
let products = Store.products();
const state = { cat: 'all', sort: 'pop', q: '' };
let cart = JSON.parse(localStorage.getItem('fs_cart') || '[]');

/* Instagram manbasini kuzatish: ?src=reels_iphone16 (&p=mahsulot) */
(function trackSource() {
  const p = new URLSearchParams(location.search);
  const src = p.get('src') || p.get('utm_source') || p.get('utm_content');
  if (src && !sessionStorage.getItem('fs_src')) { sessionStorage.setItem('fs_src', src); Store.addVisit(src); }
  else if (!sessionStorage.getItem('fs_src')) sessionStorage.setItem('fs_src', document.referrer.includes('instagram') ? 'instagram' : 'direct');
  const pid = p.get('p');
  if (pid) setTimeout(() => openProduct(pid), 50);
})();

const $ = (s) => document.querySelector(s);
const byId = (id) => products.find(p => p.id === id);
const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const dateStr = (d) => { const x = new Date(d); return lang === 'ru' ? x.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : `${x.getDate()}-${UZ_MONTHS[x.getMonth()]}`; };
function toast(msg) { const el = $('#toast'); el.innerHTML = ico('check') + esc(msg); el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200); }

/* ---------- Katalog ---------- */
function renderCats() {
  const cats = ['all', ...Object.keys(CAT_LABELS)];
  $('#cats').innerHTML = cats.map(c => `<button data-cat="${c}" class="${state.cat === c ? 'on' : ''}">
    ${c === 'all' ? ico('grid') : ico(c)}<span>${c === 'all' ? t('all') : t('cats')[c]}</span></button>`).join('');
  $('#catTitle').textContent = state.cat === 'all' ? t('all') : t('cats')[state.cat];
}

function cardHtml(p, reviews) {
  const disc = p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const r = ratingOf(p.id, reviews);
  return `<article class="card ${p.stock ? '' : 'out'} reveal" data-open="${p.id}">
    <div class="card-img cat-${p.cat}">
      ${disc ? `<span class="tag sale">−${disc}%</span>` : ''}${p.hit ? `<span class="tag hit">${t('newItem')}</span>` : ''}
      ${!p.stock ? `<span class="tag soldout">${t('out')}</span>` : ''}
      ${productImg(p)}
    </div>
    <div class="card-body">
      <div class="rating">${r.n ? `${stars(r.avg)}<span>${r.avg.toFixed(1)} · ${r.n}</span>` : '&nbsp;'}</div>
      <h3>${esc(p.name)}</h3>
      <div class="card-foot">
        <div><div class="price">${som(toUzs(p.price, S))}</div>${disc ? `<div class="old">${som(toUzs(p.oldPrice, S))}</div>` : ''}</div>
        <button class="add" data-add="${p.id}" ${p.stock ? '' : 'disabled'} aria-label="${t('toCart')}" title="${p.stock ? t('toCart') : t('out')}">${ico('plus')}</button>
      </div>
    </div>
  </article>`;
}

function renderGrid() {
  const reviews = Store.reviews();
  let list = products.filter(p => (state.cat === 'all' || p.cat === state.cat) && (!state.q || (p.name + ' ' + p.brand).toLowerCase().includes(state.q)));
  if (state.sort === 'asc') list.sort((a, b) => a.price - b.price);
  else if (state.sort === 'desc') list.sort((a, b) => b.price - a.price);
  else if (state.sort === 'rate') list.sort((a, b) => ratingOf(b.id, reviews).avg - ratingOf(a.id, reviews).avg);
  else list.sort((a, b) => (b.stock - a.stock) || ((b.hit ? 1 : 0) - (a.hit ? 1 : 0)));
  $('#empty').hidden = list.length > 0;
  $('#grid').innerHTML = list.map(p => cardHtml(p, reviews)).join('');
  observeReveal();
}

function renderFeature() {
  const fp = byId('ip16pm') || products.find(p => p.hit) || products[0];
  if (!fp) return;
  const r = ratingOf(fp.id);
  $('#feature').dataset.open = fp.id;
  $('#feature').innerHTML = `<div class="hc-img cat-${fp.cat}">${productImg(fp)}</div>
    <div class="hc-info">
      <div>${r.n ? stars(r.avg) : ''}<h3>${esc(fp.name)}</h3></div>
      <div class="price">${som(toUzs(fp.price, S))}</div>
    </div>`;
}

function renderReviewStrip() {
  const reviews = Store.reviews().slice(0, 8);
  $('#revStrip').innerHTML = reviews.map(r => {
    const p = byId(r.pid);
    return `<div class="rev-card reveal" ${p ? `data-open="${p.id}"` : ''}>
      ${stars(r.rating)}
      <p>${esc(r.text)}</p>
      <div class="rev-meta"><div class="avatar">${esc(r.name[0] || '?')}</div><div><b>${esc(r.name)}</b>${r.verified ? `<span class="verified">${ico('check')}${t('verified')}</span>` : ''}
      <div class="muted small">${p ? esc(p.name) : ''}</div></div></div>
    </div>`;
  }).join('') + (Store.reviews().some(r => r.demo) ? `<p class="muted small demo-note">${lang === 'ru' ? 'Примеры отзывов для демонстрации' : 'Namuna sharhlar (demo uchun)'}</p>` : '');
  observeReveal();
}

/* ---------- Mahsulot oynasi ---------- */
function openModal(html) { $('#modal').innerHTML = `<button class="x" data-close aria-label="Yopish">✕</button>` + html; $('#overlay').hidden = false; document.body.style.overflow = 'hidden'; }
function closeModal() { $('#overlay').hidden = true; document.body.style.overflow = ''; }

function reviewsHtml(pid) {
  const list = Store.reviews().filter(r => r.pid === pid);
  const r = ratingOf(pid);
  return `<div class="rv-head">
      <h3>${t('reviews')} <span class="muted">(${list.length})</span></h3>
      ${r.n ? `<div class="rv-avg"><b>${r.avg.toFixed(1)}</b>${stars(r.avg)}</div>` : ''}
    </div>
    <div class="rv-list">${list.map(x => `<div class="rv">
      <div class="rev-meta"><div class="avatar">${esc(x.name[0] || '?')}</div><div class="grow"><b>${esc(x.name)}</b>${x.verified ? `<span class="verified">${ico('check')}${t('verified')}</span>` : ''}<div class="muted small">${dateStr(x.date)}${x.demo ? (lang === 'ru' ? ' · пример' : ' · namuna') : ''}</div></div>${stars(x.rating)}</div>
      <p>${esc(x.text)}</p></div>`).join('') || `<p class="muted">${t('noReviews')}</p>`}</div>
    <form class="rv-form" id="rvForm" data-pid="${pid}">
      <h4>${t('writeReview')}</h4>
      <div class="star-input" id="starInput">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-star="${i}" aria-label="${i}">★</button>`).join('')}<span class="muted small">${t('chooseRating')}</span></div>
      <div class="row"><input name="name" required maxlength="40" placeholder="${t('yourName')}"><input name="phone" type="tel" placeholder="${t('yourPhone')}"></div>
      <textarea name="text" required rows="3" maxlength="600" placeholder="${t('yourText')}"></textarea>
      <button class="btn primary">${t('send')}</button>
    </form>`;
}

function openProduct(id) {
  const p = byId(id); if (!p) return;
  const specs = Object.entries(p.specs || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
  const r = ratingOf(id);
  const disc = p.oldPrice > p.price;
  openModal(`<div class="pd">
    <div class="pd-img cat-${p.cat}">${productImg(p)}</div>
    <div class="pd-info">
      <div class="muted small">${esc(p.brand)} · ${t('cats')[p.cat] || ''}</div>
      <h2>${esc(p.name)}</h2>
      ${r.n ? `<a href="#rvAnchor" class="rating">${stars(r.avg)}<span>${r.avg.toFixed(1)} · ${r.n} ${t('reviews').toLowerCase()}</span></a>` : ''}
      <div class="pd-price"><span class="price">${som(toUzs(p.price, S))}</span>${disc ? `<span class="old">${som(toUzs(p.oldPrice, S))}</span>` : ''}</div>
      <p class="desc">${esc(p.desc || '')}</p>
      <button class="btn primary lg block" data-add="${p.id}" ${p.stock ? '' : 'disabled'}>${ico('bag')} ${p.stock ? t('toCart') : t('out')}</button>
      ${specs ? `<h4 class="specs-t">${t('specs')}</h4><table class="specs">${specs}</table>` : ''}
    </div>
  </div>
  <div class="pd-reviews" id="rvAnchor">${reviewsHtml(id)}</div>`);
}

function submitReview(form) {
  const rating = +form.dataset.rating || 0;
  if (!rating) { $('#starInput').classList.add('shake'); setTimeout(() => $('#starInput').classList.remove('shake'), 500); return; }
  const fd = new FormData(form);
  const pid = form.dataset.pid;
  const digits = (fd.get('phone') || '').replace(/\D/g, '').slice(-9);
  // Xaridor tekshiruvi: shu telefon bilan shu mahsulotga buyurtma berilganmi
  const verified = digits.length === 9 && Store.orders().some(o => o.status !== 'cancel' && o.phone.replace(/\D/g, '').endsWith(digits) && o.items.some(i => i.id === pid));
  Store.addReview({ id: 'r' + Date.now().toString(36), pid, name: fd.get('name').trim(), rating, text: fd.get('text').trim(), date: Date.now(), verified });
  document.querySelector('.pd-reviews').innerHTML = reviewsHtml(pid);
  toast(t('thanks'));
  renderGrid(); renderReviewStrip();
}

/* ---------- Savatcha ---------- */
function saveCart() { localStorage.setItem('fs_cart', JSON.stringify(cart)); renderCart(); }
function addToCart(id) {
  const p = byId(id); if (!p || !p.stock) return;
  const it = cart.find(c => c.id === id);
  if (it) it.qty++; else cart.push({ id, qty: 1 });
  saveCart(); toast(t('added'));
  $('#cartBtn').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], 350);
}
function calcCart() {
  const lines = cart.map(c => ({ ...c, p: byId(c.id) })).filter(l => l.p);
  return { lines, total: lines.reduce((s, l) => s + toUzs(l.p.price, S) * l.qty, 0) };
}
function renderCart() {
  const c = calcCart();
  const n = cart.reduce((s, x) => s + x.qty, 0);
  $('#cartCount').textContent = n; $('#cartCount').classList.toggle('has', n > 0);
  if (!c.lines.length) {
    $('#cartBody').innerHTML = `<div class="empty cart-empty">${ico('bag')}<p>${t('cartEmpty')}</p></div>`;
    $('#cartFoot').innerHTML = ''; return;
  }
  $('#cartBody').innerHTML = c.lines.map(l => `<div class="ci">
    <div class="ci-img cat-${l.p.cat}">${productImg(l.p)}</div>
    <div><div class="nm">${esc(l.p.name)}</div><div class="muted small">${som(toUzs(l.p.price, S))}</div>
      <div class="qty"><button data-q="${l.id}" data-d="-1">−</button><span>${l.qty}</span><button data-q="${l.id}" data-d="1">+</button></div></div>
    <button class="rm" data-rm="${l.id}" aria-label="O'chirish">✕</button>
  </div>`).join('');
  $('#cartFoot').innerHTML = `<div class="sum-row total"><span>${t('total')}</span><span>${som(c.total)}</span></div>
    <button class="btn primary lg block" id="checkoutBtn">${t('checkout')} ${ico('arrow')}</button>`;
}
function openCart() { $('#drawer').classList.add('open'); $('#shade').hidden = false; }
function closeCart() { $('#drawer').classList.remove('open'); $('#shade').hidden = true; }

/* ---------- Buyurtma ---------- */
function openCheckout() {
  const c = calcCart(); closeCart();
  const ru = lang === 'ru';
  openModal(`<h2>${t('checkout')}</h2>
  <form class="form" id="orderForm">
    <div class="row">
      <label>${ru ? 'Имя' : 'Ismingiz'}<input name="name" required autocomplete="name"></label>
      <label>${ru ? 'Телефон' : 'Telefon'}<input name="phone" type="tel" required value="+998 " autocomplete="tel"></label>
    </div>
    <label>${ru ? 'Адрес доставки' : 'Yetkazish manzili'}<input name="address" placeholder="${ru ? 'Город, улица, дом' : 'Shahar, ko\'cha, uy'}"></label>
    <label>${ru ? 'Способ оплаты' : 'To\'lov usuli'}
      <select name="pay">
        <option value="cash">${ru ? 'Наличными при получении' : 'Qabul qilganda naqd'}</option>
        <option value="card">Click / Payme</option>
        ${S.nasiya.map(n => `<option value="nasiya-${n.months}">${ru ? 'Рассрочка' : 'Nasiya'} ${n.months} ${ru ? 'мес' : 'oy'} — ${som(c.total * (1 + n.markup / 100) / n.months)} / ${t('perMonth')}</option>`).join('')}
      </select></label>
    <div class="summary">
      ${c.lines.map(l => `<div class="sum-row"><span>${esc(l.p.name)} × ${l.qty}</span><span>${som(toUzs(l.p.price, S) * l.qty)}</span></div>`).join('')}
      <div class="sum-row total"><span>${t('total')}</span><span>${som(c.total)}</span></div>
    </div>
    <button class="btn primary lg block" type="submit">${ru ? 'Подтвердить заказ' : 'Buyurtmani tasdiqlash'}</button>
  </form>`);
}

async function submitOrder(form) {
  const fd = new FormData(form);
  const phone = fd.get('phone').trim();
  if (phone.replace(/\D/g, '').length < 12) { toast(lang === 'ru' ? 'Введите полный номер' : 'Telefon raqamni to\'liq kiriting'); return; }
  const c = calcCart();
  const orders = Store.orders();
  const order = {
    id: 'FS-' + (1001 + orders.length + Math.floor(Math.random() * 9)), date: Date.now(), name: fd.get('name').trim(), phone,
    items: c.lines.map(l => ({ id: l.id, name: l.p.name, price: l.p.price, qty: l.qty })),
    totalUzs: c.total, total: Math.round(c.total / S.rate), rate: S.rate,
    pay: fd.get('pay'), delivery: 'tashkent', address: fd.get('address'),
    src: sessionStorage.getItem('fs_src') || 'direct', status: 'new', lang,
  };
  orders.unshift(order); Store.saveOrders(orders);
  form.querySelector('button[type=submit]').disabled = true;
  const tg = await sendTelegram(`<b>Yangi buyurtma ${order.id}</b>\n${esc(order.name)} · ${esc(order.phone)}\n\n` +
    order.items.map(i => `• ${esc(i.name)} × ${i.qty}`).join('\n') +
    `\n\nJami: <b>${som(order.totalUzs)}</b>\nTo'lov: ${payLabel(order.pay)}` + (order.address ? `\nManzil: ${esc(order.address)}` : '') + `\nManba: #${esc(order.src)}`);
  cart = []; saveCart();
  const ru = lang === 'ru';
  openModal(`<div class="success"><div class="check">${ico('check')}</div>
    <h2>${ru ? 'Спасибо! Заказ принят' : 'Rahmat! Buyurtma qabul qilindi'}</h2>
    <p>${ru ? 'Номер заказа' : 'Buyurtma raqami'}: <b>${order.id}</b></p>
    <p class="muted">${ru ? 'Менеджер свяжется с вами в течение 10 минут. После получения товара будем рады вашему отзыву!' : 'Menejer 10 daqiqa ichida bog\'lanadi. Mahsulotni olganingizdan so\'ng fikringizni qoldirishni unutmang!'}</p>
    ${tg.ok ? '' : `<p class="muted small">(Demo: Telegram bot ulanmagan — buyurtma admin panelda ko'rinadi)</p>`}
  </div>`);
}

/* ---------- Animatsiya ---------- */
const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 }) : null;
function observeReveal() {
  document.querySelectorAll('.reveal:not(.in)').forEach((el, i) => {
    if (!io) { el.classList.add('in'); return; }
    el.style.transitionDelay = (i % 4) * 60 + 'ms';
    io.observe(el);
  });
}
window.addEventListener('scroll', () => $('#header').classList.toggle('scrolled', scrollY > 10), { passive: true });

/* ---------- Umumiy ---------- */
function renderStatic() {
  $('#fAddr').textContent = S.address;
  $('#fContacts').innerHTML = `<a href="tel:${esc(S.phone.replace(/\s/g, ''))}">${ico('call')}${esc(S.phone)}</a>
    <a href="https://instagram.com/${esc(S.instagram)}" target="_blank" rel="noopener">${ico('insta')}@${esc(S.instagram)}</a>
    <a href="https://t.me/${esc(S.telegram)}" target="_blank" rel="noopener">${ico('send')}@${esc(S.telegram)}</a>`;
  $('#tgFloat').href = `https://t.me/${S.telegram}`;
}
function renderAll() { applyLang(); renderStatic(); renderFeature(); renderCats(); renderGrid(); renderReviewStrip(); renderCart(); }

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-add],[data-star],[data-open],[data-cat],[data-q],[data-rm],[data-close],[data-lang]');
  if (!el) return;
  const d = el.dataset;
  if (d.add) addToCart(d.add);
  else if (d.star) {
    $('#rvForm').dataset.rating = d.star;
    document.querySelectorAll('#starInput button').forEach(b => b.classList.toggle('on', +b.dataset.star <= +d.star));
  }
  else if (d.open) openProduct(d.open);
  else if (d.cat) { state.cat = d.cat; renderCats(); renderGrid(); }
  else if (d.q) { const it = cart.find(c => c.id === d.q); it.qty += +d.d; if (it.qty < 1) cart = cart.filter(c => c !== it); saveCart(); }
  else if (d.rm) { cart = cart.filter(c => c.id !== d.rm); saveCart(); }
  else if ('close' in d) closeModal();
  else if (d.lang) { lang = d.lang; localStorage.setItem('fs_lang', lang); renderAll(); }
});
document.addEventListener('click', (e) => { if (e.target.closest('#checkoutBtn')) openCheckout(); });
$('#overlay').addEventListener('click', (e) => { if (e.target.id === 'overlay') closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); closeCart(); } });
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'orderForm') submitOrder(e.target);
  if (e.target.id === 'rvForm') submitReview(e.target);
});
$('#cartBtn').onclick = openCart; $('#drawerClose').onclick = closeCart; $('#shade').onclick = closeCart;
$('#search').addEventListener('input', (e) => { state.q = e.target.value.trim().toLowerCase(); renderGrid(); });
$('#sortSel').onchange = (e) => { state.sort = e.target.value; renderGrid(); };
window.addEventListener('storage', () => { S = Store.settings(); products = Store.products(); renderAll(); });

fillIcons();
renderAll();
refreshRate().then(r => { if (r !== S.rate) { S = Store.settings(); renderAll(); } });
