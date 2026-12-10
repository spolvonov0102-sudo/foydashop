/* FoydaShop — admin panel */
const $ = (s) => document.querySelector(s);
let S = Store.settings();
let tab = 'dash';
let orderFilter = 'all';
let pSearch = '';

function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2400); }
function openModal(html) { $('#modal').innerHTML = `<button class="x" data-close>✕</button>` + html; $('#overlay').hidden = false; }
function closeModal() { $('#overlay').hidden = true; }
const orderUzs = (o) => o.totalUzs ?? toUzs(o.total, S);
const dateStr = (t) => { const d = new Date(t), p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const siteBase = () => S.siteUrl || 'https://foydashop.uz/';

/* ---------- Kirish ---------- */
$('#loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if ($('#pin').value === String(S.adminPin)) { sessionStorage.setItem('fs_admin', '1'); start(); }
  else { toast('PIN noto\'g\'ri'); $('#pin').value = ''; }
});
function start() { $('#login').hidden = true; $('#app').hidden = false; render(); }
if (sessionStorage.getItem('fs_admin')) start();

/* ---------- Render ---------- */
function render() {
  S = Store.settings();
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const newN = Store.orders().filter(o => o.status === 'new').length;
  $('#newCount').textContent = newN || '';
  ({ dash, orders: ordersView, products: productsView, reviews: reviewsView, insta, settings: settingsView })[tab]();
}

/* ---------- Statistika ---------- */
function sourceStats() {
  const visits = Store.visits();
  const orders = Store.orders().filter(o => o.status !== 'cancel');
  const map = {};
  Object.entries(visits).forEach(([k, v]) => { map[k] = { src: k, visits: v, orders: 0, revenue: 0 }; });
  orders.forEach(o => {
    const k = o.src || 'direct';
    map[k] = map[k] || { src: k, visits: 0, orders: 0, revenue: 0 };
    map[k].orders++; map[k].revenue += orderUzs(o);
  });
  return Object.values(map).sort((a, b) => b.revenue - a.revenue || b.visits - a.visits);
}

function dash() {
  const all = Store.orders();
  const orders = all.filter(o => o.status !== 'cancel');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayO = orders.filter(o => o.date >= today.getTime());
  const revenue = orders.reduce((s, o) => s + orderUzs(o), 0);
  const visits = Object.values(Store.visits()).reduce((a, b) => a + b, 0);
  const srcs = sourceStats();
  const maxRev = Math.max(1, ...srcs.map(s => s.revenue));

  const prodCount = {};
  orders.forEach(o => o.items.forEach(i => { prodCount[i.name] = (prodCount[i.name] || 0) + i.qty; }));
  const top = Object.entries(prodCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const subs = Store.subs();
  const products = Store.products();

  $('#main').innerHTML = `
  <h2>Assalomu alaykum! </h2>
  ${all.some(o => o.demo) ? `<div class="note">Bu yerdagi raqamlar namuna (demo) ma'lumotlar. Haqiqiy buyurtmalar kelishi bilan avtomatik yangilanadi.</div>` : ''}
  <div class="kpis">
    <div class="kpi"><div class="l">Bugungi buyurtmalar</div><div class="v">${todayO.length}</div><div class="s">${som(todayO.reduce((s, o) => s + orderUzs(o), 0))}</div></div>
    <div class="kpi"><div class="l">Umumiy savdo</div><div class="v">${fmt(revenue / 1e6)} mln</div><div class="s">${orders.length} ta buyurtma</div></div>
    <div class="kpi"><div class="l">O'rtacha chek</div><div class="v">${fmt((orders.length ? revenue / orders.length : 0) / 1e6)} mln</div><div class="s">so'm</div></div>
    <div class="kpi"><div class="l">Konversiya</div><div class="v">${visits ? (orders.length / visits * 100).toFixed(1) : 0}%</div><div class="s">${fmt(visits)} ta tashrif</div></div>
  </div>
  <div class="cols">
    <div class="panel">
      <h3>Qaysi Instagram post sotuv olib keldi?</h3>
      <div class="tbl-wrap"><table class="tbl">
        <tr><th>Manba</th><th>Tashrif</th><th>Buyurtma</th><th>Savdo</th><th></th></tr>
        ${srcs.map(s => `<tr><td><span class="src">#${esc(s.src)}</span></td><td>${s.visits}</td><td>${s.orders}</td><td><b>${fmt(s.revenue / 1e6)} mln</b></td>
          <td><div class="bar"><i style="width:${s.revenue / maxRev * 100}%"></i></div></td></tr>`).join('')}
      </table></div>
      <p class="muted small">Har bir post uchun alohida link "Instagram linklar" bo'limida yaratiladi.</p>
    </div>
    <div>
      <div class="panel">
        <h3>Eng ko'p sotilganlar</h3>
        <table class="tbl">${top.map(([n, q], i) => `<tr><td>${i + 1}. ${esc(n)}</td><td style="text-align:right"><b>${q} ta</b></td></tr>`).join('') || '<tr><td class="muted">Hali yo\'q</td></tr>'}</table>
      </div>
      <div class="panel">
        <h3>"Narxi tushsa xabar bering" (${subs.length})</h3>
        <table class="tbl">${subs.slice(-6).reverse().map(s => { const p = products.find(x => x.id === s.id); return `<tr><td>${esc(p ? p.name : s.id)}</td><td><a href="tel:${esc(s.phone)}">${esc(s.phone)}</a></td></tr>`; }).join('') || '<tr><td class="muted">Hali yo\'q</td></tr>'}</table>
        <p class="muted small">Narxni tushirsangiz, bu mijozlarga qo'ng'iroq qilish yoki SMS yuborish — tayyor sotuv.</p>
      </div>
    </div>
  </div>`;
}

/* ---------- Buyurtmalar ---------- */
function ordersView() {
  const all = Store.orders();
  const list = orderFilter === 'all' ? all : all.filter(o => o.status === orderFilter);
  const count = (s) => all.filter(o => o.status === s).length;
  $('#main').innerHTML = `<h2>Buyurtmalar</h2>
  <div class="filter-row">
    <button data-of="all" class="${orderFilter === 'all' ? 'on' : ''}">Hammasi (${all.length})</button>
    ${Object.entries(STATUS_LABELS).map(([k, v]) => `<button data-of="${k}" class="${orderFilter === k ? 'on' : ''}">${v} (${count(k)})</button>`).join('')}
  </div>
  <div class="orders">${list.map(o => `
    <div class="order ${o.status === 'new' ? 'is-new' : ''}">
      <div>
        <div class="top"><b>${o.id}</b><span class="st st-${o.status}">${STATUS_LABELS[o.status]}</span><span class="src">#${esc(o.src || 'direct')}</span><span class="muted small">${dateStr(o.date)}</span>${o.demo ? '<span class="muted small">(demo)</span>' : ''}</div>
        <div style="margin:6px 0"><b>${esc(o.name)}</b> · <a href="tel:${esc(o.phone.replace(/\s/g, ''))}">${esc(o.phone)}</a></div>
        <div class="items">${o.items.map(i => `${esc(i.name)} × ${i.qty}`).join(' · ')}</div>
        <div class="muted small">${payLabel(o.pay)} · ${esc(o.delivery || '')} ${o.address ? '— ' + esc(o.address) : ''}${o.tradeIn ? ` · Trade-in: ${esc(o.tradeIn.label)}` : ''}${o.comment ? ` · ${esc(o.comment)}` : ''}</div>
      </div>
      <div class="right">
        <b style="font-size:18px">${som(orderUzs(o))}</b>
        <select data-status="${o.id}">${Object.entries(STATUS_LABELS).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      </div>
    </div>`).join('') || '<p class="muted">Buyurtmalar yo\'q</p>'}</div>`;
}

/* ---------- Mahsulotlar ---------- */
function productsView() {
  const products = Store.products();
  const list = products.filter(p => !pSearch || p.name.toLowerCase().includes(pSearch));
  const subs = Store.subs();
  $('#main').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
    <h2>Mahsulotlar (${products.length})</h2>
    <div style="display:flex;gap:8px"><input id="pSearch" class="search-in" placeholder="Qidirish..." value="${esc(pSearch)}" style="padding:9px 12px;border:1px solid var(--line);border-radius:10px">
    <button class="btn primary" data-edit="new">+ Yangi mahsulot</button></div></div>
    <p class="muted small">Narxni dollarda kiriting — so'mdagi narx kurs bo'yicha avtomatik hisoblanadi (1$ = ${fmt(S.rate)} so'm).</p>
    <div class="plist">${list.map(p => {
      const sc = subs.filter(s => s.id === p.id).length;
      return `<div class="prow">
        ${productImg(p)}
        <div><div class="nm">${esc(p.name)}</div><div class="sub">${esc(p.brand)} · ${CAT_LABELS[p.cat]} ${sc ? `· ${sc} obunachi` : ''}</div></div>
        <div class="price-in"><input type="number" min="0" step="1" value="${p.price}" data-price="${p.id}"><div class="sub">${som(toUzs(p.price, S))}</div></div>
        <label class="switch" title="Mavjud / tugagan"><input type="checkbox" data-stock="${p.id}" ${p.stock ? 'checked' : ''}><span></span></label>
        <button class="btn ghost sm" data-edit="${p.id}"></button>
      </div>`;
    }).join('')}</div>`;
  $('#pSearch').addEventListener('input', (e) => { pSearch = e.target.value.toLowerCase(); const pos = e.target.selectionStart; productsView(); const i = $('#pSearch'); i.focus(); i.setSelectionRange(pos, pos); });
}

function updateProduct(id, patch) {
  const products = Store.products();
  const p = products.find(x => x.id === id);
  const oldPrice = p.price;
  Object.assign(p, patch);
  Store.saveProducts(products);
  if (patch.price !== undefined && patch.price < oldPrice) {
    const subs = Store.subs().filter(s => s.id === id);
    if (subs.length) {
      openModal(`<h2>Narx tushdi — ${subs.length} ta mijoz kutyapti!</h2>
        <p>${esc(p.name)}: <s>${som(toUzs(oldPrice, S))}</s> → <b>${som(toUzs(p.price, S))}</b></p>
        <p class="muted">Bu mijozlar aynan shu narx tushishini kutgan. Hoziroq qo'ng'iroq qiling:</p>
        <table class="tbl">${subs.map(s => `<tr><td><a href="tel:${esc(s.phone.replace(/\s/g, ''))}">${esc(s.phone)}</a></td><td class="muted small">${dateStr(s.date)}</td></tr>`).join('')}</table>
        <p class="muted small">Haqiqiy versiyada ularga SMS / Telegram xabar avtomatik yuboriladi.</p>`);
    }
  }
}

function editProduct(id) {
  const products = Store.products();
  const p = id === 'new' ? { id: '', name: '', brand: '', cat: 'phone', price: 0, stock: true, emoji: '', desc: '', specs: {} } : products.find(x => x.id === id);
  const specsTxt = Object.entries(p.specs || {}).map(([k, v]) => `${k}: ${v}`).join('\n');
  openModal(`<h2>${id === 'new' ? 'Yangi mahsulot' : 'Tahrirlash'}</h2>
  <form class="form" id="pForm">
    <label class="img-pick" id="imgPick">${productImg(p)}<span>Rasm yuklash (telefondan suratga olish mumkin)</span>
      <input type="file" accept="image/*" id="imgFile" hidden></label>
    <label>Nomi<input name="name" required value="${esc(p.name)}" placeholder="iPhone 16 Pro 256GB"></label>
    <div class="row">
      <label>Brend<input name="brand" required value="${esc(p.brand)}" placeholder="Apple"></label>
      <label>Kategoriya<select name="cat">${Object.entries(CAT_LABELS).map(([k, v]) => `<option value="${k}" ${p.cat === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    </div>
    <div class="row">
      <label>Narx ($)<input name="price" type="number" min="0" required value="${p.price || ''}"></label>
      <label>Eski narx ($, chegirma uchun)<input name="oldPrice" type="number" min="0" value="${p.oldPrice || ''}"></label>
    </div>
    <label>Qisqa tavsif<textarea name="desc" rows="2">${esc(p.desc)}</textarea></label>
    <label>Xususiyatlar (har qatorda "Nomi: qiymati")<textarea name="specs" rows="4" placeholder="Ekran: 6.1&quot; OLED\nXotira: 128 GB">${esc(specsTxt)}</textarea></label>
    <div class="row">
      <label class="chk"><input type="checkbox" name="stock" ${p.stock ? 'checked' : ''}> Mavjud</label>
      <label class="chk"><input type="checkbox" name="hit" ${p.hit ? 'checked' : ''}> Xit</label>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn primary" style="flex:1">Saqlash</button>
      ${id !== 'new' ? `<button type="button" class="btn ghost" data-del="${p.id}" style="color:var(--danger)">O'chirish</button>` : ''}
    </div>
  </form>`);
  let img = p.img || null;
  $('#imgFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    img = await resizeImage(f, 700);
    $('#imgPick').querySelector('.pimg').outerHTML = `<img class="pimg" src="${img}">`;
  });
  $('#pForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const specs = {};
    fd.get('specs').split('\n').forEach(line => { const i = line.indexOf(':'); if (i > 0) specs[line.slice(0, i).trim()] = line.slice(i + 1).trim(); });
    const data = {
      name: fd.get('name').trim(), brand: fd.get('brand').trim(), cat: fd.get('cat'),
      price: +fd.get('price'), oldPrice: +fd.get('oldPrice') || undefined, desc: fd.get('desc').trim(), specs,
      stock: fd.has('stock'), hit: fd.has('hit'), img: img || undefined,
      emoji: { phone: '', audio: '', laptop: '', watch: '', acc: '' }[fd.get('cat')],
    };
    try {
      if (id === 'new') {
        const list = Store.products();
        list.unshift({ id: 'p' + Date.now().toString(36), ...data });
        Store.saveProducts(list); closeModal(); toast('Mahsulot qo\'shildi');
      } else { closeModal(); updateProduct(id, data); toast('Saqlandi'); }
    } catch (err) { toast('Xotira to\'ldi — kichikroq rasm tanlang'); }
    render();
  });
}

function resizeImage(file, max) {
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k;
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.75));
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

/* ---------- Sharhlar ---------- */
function reviewsView() {
  const all = Store.reviews();
  const products = Store.products();
  const avg = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0;
  $('#main').innerHTML = `<h2>Mijozlar sharhlari</h2>
  <div class="kpis">
    <div class="kpi"><div class="l">Jami sharhlar</div><div class="v">${all.length}</div></div>
    <div class="kpi"><div class="l">O'rtacha baho</div><div class="v">${avg.toFixed(1)} ${stars(avg)}</div></div>
    <div class="kpi"><div class="l">Tasdiqlangan xaridorlar</div><div class="v">${all.filter(r => r.verified).length}</div></div>
    <div class="kpi"><div class="l">Past baholar (1–3)</div><div class="v">${all.filter(r => r.rating <= 3).length}</div></div>
  </div>
  <div class="note">"Tasdiqlangan xaridor" belgisi — mijoz sharh yozganda kiritgan telefon raqami shu mahsulotga berilgan buyurtmadagi raqamga mos kelsa avtomatik qo'yiladi. Nomaqbul sharhlarni o'chirib yuborishingiz mumkin.</div>
  <div class="orders">${all.map(r => { const p = products.find(x => x.id === r.pid); return `
    <div class="order">
      <div>
        <div class="top">${stars(r.rating)}<b>${esc(r.name)}</b>${r.verified ? '<span class="st st-done">Tasdiqlangan xaridor</span>' : ''}<span class="muted small">${dateStr(r.date)}</span>${r.demo ? '<span class="muted small">(namuna)</span>' : ''}</div>
        <div style="margin:6px 0">${esc(r.text)}</div>
        <div class="muted small">${p ? esc(p.name) : esc(r.pid)}</div>
      </div>
      <div class="right"><button class="btn ghost sm" data-delrev="${r.id}">O'chirish</button></div>
    </div>`; }).join('') || '<p class="muted">Hali sharhlar yo\'q</p>'}</div>`;
}

/* ---------- Instagram linklar ---------- */
function insta() {
  const products = Store.products();
  const srcs = sourceStats();
  $('#main').innerHTML = `<h2>Instagram uchun linklar</h2>
  <div class="cols">
    <div class="panel">
      <h3>Yangi post / reels uchun link yaratish</h3>
      <form class="form" id="linkForm">
        <label>Post nomi (lotincha, bo'sh joysiz)<input name="src" required placeholder="reels_iphone16_aksiya" pattern="[A-Za-z0-9_\\-]+"></label>
        <label>Qaysi mahsulot sahifasiga olib borsin? (ixtiyoriy)
          <select name="p"><option value="">— Bosh sahifa —</option>${products.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
        <button class="btn primary">Link yaratish</button>
      </form>
      <div id="linkOut" style="margin-top:12px"></div>
      <div class="note">Linkni post tavsifiga, stories'dagi "Link" stikeriga yoki bio'ga qo'ying. Mijoz shu link orqali buyurtma bersa, statistikada aynan qaysi post sotganini ko'rasiz.</div>
    </div>
    <div class="panel">
      <h3>Natijalar</h3>
      <table class="tbl"><tr><th>Manba</th><th>Tashrif</th><th>Buyurtma</th><th>Konv.</th></tr>
      ${srcs.map(s => `<tr><td><span class="src">#${esc(s.src)}</span></td><td>${s.visits}</td><td>${s.orders}</td><td>${s.visits ? (s.orders / s.visits * 100).toFixed(1) + '%' : '—'}</td></tr>`).join('')}</table>
    </div>
  </div>`;
  $('#linkForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const url = siteBase() + '?src=' + encodeURIComponent(fd.get('src')) + (fd.get('p') ? '&p=' + fd.get('p') : '');
    const local = location.href.replace(/admin\.html.*$/, 'index.html') + '?src=' + encodeURIComponent(fd.get('src')) + (fd.get('p') ? '&p=' + fd.get('p') : '');
    $('#linkOut').innerHTML = `<div class="link-out"><span>${esc(url)}</span><button class="btn dark sm" data-copy="${esc(url)}">Nusxa</button></div>
      <p class="muted small">Demo'da sinash: <a href="${esc(local)}" target="_blank">shu linkni ochish →</a></p>`;
  });
}

/* ---------- Sozlamalar ---------- */
function settingsView() {
  const cache = Store.load(Store.K.rateCache, null);
  $('#main').innerHTML = `<h2>Sozlamalar</h2>
  <form class="form" id="setForm">
  <div class="cols">
    <div>
      <div class="panel">
        <h3>Dollar kursi</h3>
        <label class="chk"><input type="checkbox" name="autoRate" ${S.autoRate ? 'checked' : ''}> Markaziy bank kursini avtomatik olish</label>
        ${cache ? `<p class="muted small">Oxirgi MB kursi: ${fmt(cache.rate)} so'm (${esc(cache.date || '')})</p>` : '<p class="muted small">MB kursi hali olinmadi — qo\'lda kiritilgan kurs ishlatilmoqda.</p>'}
        <div class="row"><label>1$ = so'm<input name="rate" type="number" value="${S.rate}"></label>
        <label>Yaxlitlash<select name="roundTo">${[1, 1000, 10000].map(v => `<option value="${v}" ${S.roundTo == v ? 'selected' : ''}>${v === 1 ? 'Yo\'q' : fmt(v) + " so'mgacha"}</option>`).join('')}</select></label></div>
      </div>
      <div class="panel">
        <h3>Nasiya rejalari</h3>
        <div id="plans">${S.nasiya.map((n, i) => `<div class="plan-row"><label>Muddat (oy)<input type="number" name="nm${i}" value="${n.months}" min="1"></label><label>Ustama (%)<input type="number" name="nk${i}" value="${n.markup}" min="0"></label><button type="button" class="btn ghost sm" data-rmplan="${i}">✕</button></div>`).join('')}</div>
        <button type="button" class="btn ghost sm" id="addPlan">+ Reja qo'shish</button>
        <label style="margin-top:12px">Komplekt chegirmasi (telefon + 2 aksessuar), %<input type="number" name="bundleDiscount" value="${S.bundleDiscount}" min="0" max="90"></label>
      </div>
    </div>
    <div>
      <div class="panel">
        <h3>Telegram bot (buyurtmalar shu yerga keladi)</h3>
        <label>Bot token (@BotFather'dan)<input name="tgToken" value="${esc(S.tgToken)}" placeholder="123456789:AA..." autocomplete="off"></label>
        <label>Chat ID (sizning yoki guruh ID'si)<input name="tgChatId" value="${esc(S.tgChatId)}" placeholder="-100123456789"></label>
        <button type="button" class="btn dark sm" id="tgTest" style="margin-top:8px">Sinov xabarini yuborish</button>
        <div class="note">Demo versiyada token shu brauzerda saqlanadi. Haqiqiy saytda u serverda yashirin saqlanadi.</div>
      </div>
      <div class="panel">
        <h3>Do'kon ma'lumotlari</h3>
        <label>Sayt manzili<input name="siteUrl" value="${esc(S.siteUrl || 'https://foydashop.uz/')}"></label>
        <label>Telefon<input name="phone" value="${esc(S.phone)}"></label>
        <label>Instagram<input name="instagram" value="${esc(S.instagram)}"></label>
        <label>Telegram<input name="telegram" value="${esc(S.telegram)}"></label>
        <label>Manzil<input name="address" value="${esc(S.address)}"></label>
        <label>Admin PIN<input name="adminPin" value="${esc(S.adminPin)}"></label>
      </div>
    </div>
  </div>
  <div style="display:flex;gap:10px;flex-wrap:wrap">
    <button class="btn primary">Saqlash</button>
    <button type="button" class="btn ghost" id="resetDemo" style="color:var(--danger)">↺ Demo ma'lumotlarni tiklash</button>
  </div>
  </form>`;
  $('#addPlan').onclick = () => { collectSettings(); S.nasiya.push({ months: 36, markup: 60 }); Store.saveSettings(S); settingsView(); };
  $('#tgTest').onclick = async () => {
    collectSettings(); Store.saveSettings(S);
    const r = await sendTelegram('FoydaShop: bot muvaffaqiyatli ulandi! Endi buyurtmalar shu yerga keladi.');
    toast(r.ok ? 'Xabar yuborildi!' : '' + (r.reason === 'not-configured' ? 'Token va Chat ID kiriting' : r.reason));
  };
  $('#resetDemo').onclick = () => { if (confirm('Barcha o\'zgarishlar o\'chib, demo ma\'lumotlar tiklanadi. Davom etamizmi?')) { Store.reset(); toast('↺ Tiklandi'); render(); } };
  $('#setForm').addEventListener('submit', (e) => { e.preventDefault(); collectSettings(); Store.saveSettings(S); toast('Saqlandi'); render(); });
}
function collectSettings() {
  const fd = new FormData($('#setForm'));
  const nasiya = [];
  for (let i = 0; fd.has('nm' + i); i++) nasiya.push({ months: Math.max(1, +fd.get('nm' + i)), markup: Math.max(0, +fd.get('nk' + i)) });
  Object.assign(S, {
    autoRate: fd.has('autoRate'), rate: +fd.get('rate') || S.rate, roundTo: +fd.get('roundTo'),
    nasiya: nasiya.sort((a, b) => a.months - b.months), bundleDiscount: +fd.get('bundleDiscount'),
    tgToken: fd.get('tgToken').trim(), tgChatId: fd.get('tgChatId').trim(), siteUrl: fd.get('siteUrl').trim(),
    phone: fd.get('phone'), instagram: fd.get('instagram').replace('@', ''), telegram: fd.get('telegram').replace('@', ''),
    address: fd.get('address'), adminPin: fd.get('adminPin') || '1234',
  });
  if (!S.autoRate) Store.save(Store.K.rateCache, null);
}

/* ---------- Hodisalar ---------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-delrev],[data-tab],[data-of],[data-edit],[data-del],[data-close],[data-copy],[data-rmplan]');
  if (!el) return;
  const d = el.dataset;
  if (d.delrev) { if (confirm('Sharh o\'chirilsinmi?')) { Store.saveReviews(Store.reviews().filter(r => r.id !== d.delrev)); render(); toast('O\'chirildi'); } }
  else if (d.tab) { tab = d.tab; render(); }
  else if (d.of) { orderFilter = d.of; render(); }
  else if (d.edit) editProduct(d.edit);
  else if (d.del) { if (confirm('Mahsulot o\'chirilsinmi?')) { Store.saveProducts(Store.products().filter(p => p.id !== d.del)); closeModal(); render(); toast('O\'chirildi'); } }
  else if ('close' in d) closeModal();
  else if (d.copy) { navigator.clipboard?.writeText(d.copy).then(() => toast('Nusxalandi')).catch(() => toast('Nusxalab bo\'lmadi')); }
  else if (d.rmplan !== undefined) { collectSettings(); S.nasiya.splice(+d.rmplan, 1); Store.saveSettings(S); settingsView(); }
});
document.addEventListener('change', (e) => {
  const d = e.target.dataset;
  if (d.status) { const o = Store.orders(); o.find(x => x.id === d.status).status = e.target.value; Store.saveOrders(o); render(); toast('Holat yangilandi'); }
  else if (d.stock) { updateProduct(d.stock, { stock: e.target.checked }); toast(e.target.checked ? 'Mavjud' : 'Tugagan deb belgilandi'); }
  else if (d.price) { const v = +e.target.value; if (v > 0) { updateProduct(d.price, { price: v }); if ($('#overlay').hidden) productsView(); toast('Narx yangilandi'); } }
});
$('#overlay').addEventListener('click', (e) => { if (e.target.id === 'overlay') closeModal(); });
window.addEventListener('storage', () => { if (!$('#app').hidden && tab !== 'settings') render(); });
refreshRate().then(() => { S = Store.settings(); });
