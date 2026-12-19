/* ZURAZU core runtime: language, API client, cart, locked header/footer, popups */
(function () {
  'use strict';
  var Z = window.Z = { P: {}, acts: {}, chg: {}, forms: {}, st: {}, timers: [], data: null, demo: false, byId: {} };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  Z.$ = $; Z.$$ = $$;
  Z.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var e = Z.esc;
  Z.enc = encodeURIComponent;

  /* ---------- storage ---------- */
  Z.LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (x) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (x) { } },
    del: function (k) { try { localStorage.removeItem(k); } catch (x) { } }
  };

  /* ---------- language ---------- */
  Z.lang = Z.LS.get('zrz_lang', 'en') === 'bn' ? 'bn' : 'en';
  Z.t = function (k, vars) {
    var s = (I18N[Z.lang] && I18N[Z.lang][k]);
    if (s == null) s = I18N.en[k];
    if (s == null) s = k;
    if (vars) for (var x in vars) s = s.split('{' + x + '}').join(vars[x]);
    return s;
  };
  var t = Z.t;
  var BD = '০১২৩৪৫৬৭৮৯';
  Z.n = function (n) { var s = Number(n || 0).toLocaleString('en-US'); return Z.lang === 'bn' ? s.replace(/\d/g, function (d) { return BD[d]; }) : s; };
  Z.tk = function (n) { return Z.n(n) + ' ' + t('tk'); };
  Z.pn = function (p) { return (Z.lang === 'bn' && p.name_bn) ? p.name_bn : p.name; };
  Z.pd = function (p) { return (Z.lang === 'bn' && p.description_bn) ? p.description_bn : p.description; };
  Z.cn = function (c) { return (Z.lang === 'bn' && c.name_bn) ? c.name_bn : c.name; };
  Z.setLang = function (l) {
    if (l === Z.lang) return;
    Z.lang = l; Z.LS.set('zrz_lang', l); document.documentElement.lang = l === 'bn' ? 'bn' : 'en';
    Z.render();
  };

  /* ---------- user session (UI hint only; the real session is an HttpOnly cookie) ---------- */
  Z.user = function () { return Z.LS.get('zrz_user', null); };
  Z.setUser = function (u) { if (u) Z.LS.set('zrz_user', u); else Z.LS.del('zrz_user'); };
  Z.go = function (u) { location.href = u; };
  Z.home = function (u) { u = u || Z.user(); if (!u) return '/login.html'; return u.role === 'vendor' ? '/vendor-products.html' : u.role === 'admin' ? '/ceo-panel.html' : '/account.html'; };

  /* ---------- API ---------- */
  Z.api = function (path, body) {
    var o = { credentials: 'same-origin', headers: {} };
    if (body !== undefined) { o.method = 'POST'; o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    return fetch('/api/' + path, o).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: t('err_server') }; });
    }, function () { return { ok: false, error: t('err_network') }; });
  };

  /* ---------- catalog ---------- */
  var DEF_CFG = { DELIVERY_CHARGE: 120, FREE_DELIVERY_MIN: 2000, BKASH_NUMBER: '01XXXXXXXXX', FIRST_ORDER_DISCOUNT: 10, FLASH_END: '', CONTACT_PHONE: '', CONTACT_EMAIL: '', CONTACT_ADDRESS: '' };
  Z.cfg = Object.assign({}, DEF_CFG);
  function norm(d) {
    d = d || {}; d.config = Object.assign({}, DEF_CFG, d.config || {});
    d.categories = (d.categories || []).slice(); d.banners = d.banners || []; d.vendors = d.vendors || [];
    d.products = (d.products || []).map(function (p) {
      p.price = +p.price || 0; p.old_price = +p.old_price || 0; p.stock = +p.stock || 0; p.rating = +p.rating || 0; p.sold = +p.sold || 0;
      p.flash = p.flash === true || String(p.flash).toUpperCase() === 'TRUE';
      p.sizes = Array.isArray(p.sizes) ? p.sizes : []; p.colors = Array.isArray(p.colors) ? p.colors : []; p.images = Array.isArray(p.images) ? p.images : [];
      return p;
    });
    Z.cfg = d.config; Z.byId = {}; d.products.forEach(function (p) { Z.byId[p.id] = p; });
    return d;
  }
  Z.load = function () {
    var c; try { c = JSON.parse(sessionStorage.getItem('zrz_cat') || 'null'); } catch (x) { }
    if (c && Date.now() - c.t < 45000) { Z.data = norm(c.d); return Promise.resolve(Z.data); }
    return Z.api('catalog').then(function (r) {
      if (r && r.ok) { try { sessionStorage.setItem('zrz_cat', JSON.stringify({ t: Date.now(), d: r.data })); } catch (x) { } Z.data = norm(r.data); return Z.data; }
      return fetch('/data/demo-catalog.json').then(function (x) { return x.json(); }).then(function (d) { Z.demo = true; Z.data = norm(d); return Z.data; })
        .catch(function () { Z.data = norm({}); return Z.data; });
    });
  };

  /* ---------- images ---------- */
  Z.ph = function (txt) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#F2F2F2"/><circle cx="200" cy="200" r="88" fill="#000"/><text x="200" y="236" font-family="Arial,sans-serif" font-weight="700" font-size="100" text-anchor="middle" fill="#FF8A00">' + e(String(txt || 'Z').charAt(0).toUpperCase()) + '</text></svg>');
  };
  Z.imgUrl = function (s) {
    s = String(s || '').trim(); if (!s) return '';
    var m = s.match(/drive\.google\.com\/file\/d\/([\w-]+)/) || (/drive\.google\.com/.test(s) && s.match(/[?&]id=([\w-]+)/));
    var id = m ? m[1] : (/^[\w-]{25,}$/.test(s) ? s : '');
    if (id) return 'https://lh3.googleusercontent.com/d/' + id + '=w900';
    return /^https?:\/\//.test(s) || s.charAt(0) === '/' ? s : '';
  };
  document.addEventListener('error', function (ev) { var el = ev.target; if (el && el.tagName === 'IMG' && el.hasAttribute('data-ph')) Z.imgErr(el); }, true);
  Z.imgErr = function (el) { el.onerror = null; el.src = Z.ph(el.getAttribute('data-ph')); };
  Z.img = function (src, name, cls) {
    var u = Z.imgUrl(src);
    return '<img src="' + (u ? e(u) : Z.ph(name)) + '" alt="' + e(name) + '" loading="lazy" decoding="async" class="' + (cls || '') + '" data-ph="' + e(String(name || 'Z').charAt(0)) + '">';
  };

  /* ---------- cart ---------- */
  Z.cart = {
    items: function () { return Z.LS.get('zrz_cart', []); },
    save: function (a) { Z.LS.set('zrz_cart', a); Z.badge(); },
    count: function () { return this.items().reduce(function (s, i) { return s + i.qty; }, 0); },
    add: function (id, size, color, qty) {
      var a = this.items(), k = a.filter(function (x) { return x.id === id && x.size === size && x.color === color; })[0];
      var p = Z.byId[id], max = p ? p.stock : 99, cur = k ? k.qty : 0;
      qty = Math.min(qty || 1, Math.max(max - cur, 0)); if (qty < 1) return false;
      if (k) k.qty += qty; else a.push({ id: id, size: size || '', color: color || '', qty: qty });
      this.save(a); return true;
    },
    set: function (i, q) { var a = this.items(); if (!a[i]) return; var p = Z.byId[a[i].id]; a[i].qty = Math.max(1, Math.min(q, p ? p.stock : 99)); this.save(a); },
    remove: function (i) { var a = this.items(); a.splice(i, 1); this.save(a); },
    clear: function () { this.save([]); }
  };
  Z.lines = function (items) {
    var out = [];
    items.forEach(function (it, idx) { var p = Z.byId[it.id]; if (p) out.push({ idx: idx, id: it.id, size: it.size, color: it.color, qty: it.qty, p: p, total: p.price * it.qty }); });
    return out;
  };
  Z.totals = function (lines) {
    var sub = lines.reduce(function (s, l) { return s + l.total; }, 0), min = +Z.cfg.FREE_DELIVERY_MIN || 0;
    var free = sub > 0 && min > 0 && sub >= min, del = sub === 0 ? 0 : (free ? 0 : (+Z.cfg.DELIVERY_CHARGE || 0));
    return { sub: sub, del: del, free: free, total: sub + del };
  };
  Z.badge = function () { $$('.cart-badge').forEach(function (b) { var c = Z.cart.count(); b.textContent = Z.n(c); b.style.display = c ? 'flex' : 'none'; }); };

  /* ---------- UI helpers ---------- */
  Z.stars = function (r) { return '<span class="stars" style="--r:' + Math.max(0, Math.min(5, r)) / 5 * 100 + '%" aria-label="' + r + '/5"></span>'; };
  Z.disc = function (p) { return p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0; };
  Z.card = function (p) {
    var d = Z.disc(p), nm = Z.pn(p);
    return '<a href="/product.html?id=' + Z.enc(p.id) + '" class="group block bg-white border border-neutral-200 rounded-lg overflow-hidden hover:shadow-lg hover:border-brand transition">' +
      '<div class="relative aspect-square bg-neutral-100 overflow-hidden">' + Z.img(p.images[0], nm, 'w-full h-full object-cover group-hover:scale-105 transition duration-300') +
      (d ? '<span class="absolute top-2 left-2 bg-brand text-white text-[11px] font-bold px-1.5 py-0.5 rounded">-' + Z.n(d) + '%</span>' : '') +
      (p.stock <= 0 ? '<span class="absolute inset-0 bg-white/75 flex items-center justify-center text-sm font-semibold">' + t('out_of_stock') + '</span>' : '') + '</div>' +
      '<div class="p-2.5"><h3 class="text-[13px] sm:text-sm leading-snug line-clamp-2 min-h-[2.5rem]">' + e(nm) + '</h3>' +
      '<div class="mt-1 text-brand font-bold text-base">' + Z.tk(p.price) + '</div>' +
      '<div class="h-4 text-xs text-neutral-400 line-through">' + (p.old_price > p.price ? Z.tk(p.old_price) : '') + '</div>' +
      '<div class="mt-1 flex items-center gap-1 text-[11px] text-neutral-500">' + Z.stars(p.rating) + '<span>(' + Z.n(p.rating) + ')</span><span class="ml-auto">' + t('sold', { n: Z.n(p.sold) }) + '</span></div></div></a>';
  };
  Z.grid = function (list, cls) { return '<div class="' + (cls || 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4') + '">' + list.map(Z.card).join('') + '</div>'; };
  Z.empty = function (msg, link) { return '<div class="text-center py-16 px-4"><p class="text-neutral-500 mb-4">' + msg + '</p>' + (link || '') + '</div>'; };
  Z.field = function (o) {
    var req = o.req ? ' required' : '', v = o.v == null ? '' : e(o.v), cls = 'inp', ph = o.ph ? ' placeholder="' + e(t(o.ph)) + '"' : '';
    var inner = o.type === 'textarea'
      ? '<textarea id="' + o.id + '" name="' + o.id + '" rows="' + (o.rows || 3) + '" class="' + cls + '"' + req + ph + '>' + v + '</textarea>'
      : '<input id="' + o.id + '" name="' + o.id + '" type="' + (o.type || 'text') + '" value="' + v + '" class="' + cls + '"' + req + ph + (o.inputmode ? ' inputmode="' + o.inputmode + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.auto ? ' autocomplete="' + o.auto + '"' : '') + '>';
    return '<label class="block ' + (o.cls || '') + '"><span class="block text-sm font-medium mb-1">' + t(o.l) + (o.req ? ' <span class="text-brand">*</span>' : '') + '</span>' + inner + '</label>';
  };
  Z.formVals = function (f) { var o = {}; $$('input,select,textarea', f).forEach(function (i) { if (i.name) o[i.name] = i.type === 'checkbox' ? i.checked : i.value.trim(); }); return o; };
  Z.steps = function (status) {
    var S = ['Order Received', 'Confirmed', 'Processing', 'Shipped', 'Delivery Confirmation'], cur = Math.max(0, S.indexOf(status));
    return '<ol class="flex items-start w-full">' + S.map(function (s, i) {
      return '<li class="flex-1 flex flex-col items-center text-center relative"><span class="' + (i ? 'absolute top-3 right-1/2 w-full h-0.5 ' + (i <= cur ? 'bg-brand' : 'bg-neutral-200') : 'hidden') + '"></span>' +
        '<span class="relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ' + (i <= cur ? 'bg-brand text-white' : 'bg-neutral-200 text-neutral-500') + '">' + (i < cur ? '✓' : Z.n(i + 1)) + '</span>' +
        '<span class="mt-1 text-[10px] sm:text-xs leading-tight ' + (i <= cur ? 'font-semibold' : 'text-neutral-500') + '">' + t('st_' + i) + '</span></li>';
    }).join('') + '</ol>';
  };
  Z.statusName = function (s) { var i = ['Order Received', 'Confirmed', 'Processing', 'Shipped', 'Delivery Confirmation'].indexOf(s); return i < 0 ? s : t('st_' + i); };
  Z.date = function (s) { var d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString(Z.lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); };

  /* ---------- popup ---------- */
  Z.popup = function (o) {
    return new Promise(function (res) {
      var host = $('#zm'); var icon = o.type === 'error'
        ? '<span class="w-14 h-14 rounded-full bg-black text-brand flex items-center justify-center text-3xl font-bold mx-auto mb-3">!</span>'
        : '<span class="w-14 h-14 rounded-full bg-brand text-white flex items-center justify-center text-3xl font-bold mx-auto mb-3">' + (o.type === 'ask' ? '?' : '✓') + '</span>';
      host.innerHTML = '<div class="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true"><div class="pop bg-white rounded-xl max-w-sm w-full p-6 text-center shadow-2xl">' + icon +
        (o.title ? '<h3 class="text-lg font-bold mb-1">' + e(o.title) + '</h3>' : '') + '<p class="text-sm text-neutral-700 leading-relaxed">' + o.msg + '</p>' +
        '<div class="mt-5 flex gap-2 justify-center flex-wrap">' + (o.cancel ? '<button data-pop="0" class="btn btn-k">' + t('cancel') + '</button>' : '') +
        '<button data-pop="1" class="btn btn-o min-w-[110px]">' + e(o.btn || t('ok')) + '</button></div>' +
        (o.link ? '<a href="' + o.link.href + '" class="block mt-3 text-sm underline hover:text-brand">' + e(o.link.label) + '</a>' : '') + '</div></div>';
      var done = function (v) { host.innerHTML = ''; document.removeEventListener('keydown', key); res(v); };
      var key = function (ev) { if (ev.key === 'Escape') done(false); };
      document.addEventListener('keydown', key);
      host.querySelector('[data-pop="1"]').focus();
      $$('[data-pop]', host).forEach(function (b) { b.onclick = function () { done(b.getAttribute('data-pop') === '1'); }; });
    });
  };
  Z.err = function (m) { return Z.popup({ type: 'error', msg: e(m) }); };

  /* ---------- locked header / footer (identical on every page) ---------- */
  var ICO = {
    search: '<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    cart: '<svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.5l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.2a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.2"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>',
    user: '<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5"/></svg>'
  };
  Z.layout = function () {
    var u = Z.user(), path = location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    var menu = [['/', 'nav_home'], ['/products.html', 'nav_products'], ['/categories.html', 'nav_category'], ['/top-sales.html', 'nav_top'], ['/about.html', 'nav_about'], ['/contact.html', 'nav_contact']];
    var qv = ($('#q') || {}).value || new URLSearchParams(location.search).get('q') || '';
    $('#zh').innerHTML =
      '<header id="hdr" class="sticky top-0 z-40 bg-black">' +
      '<div id="topbar" class="h-[26px] flex items-center justify-center bg-black text-white text-[11px] sm:text-xs px-2 border-b border-white/15 whitespace-nowrap overflow-hidden">' + t('topbar') + '</div>' +
      '<div class="bg-black"><div class="max-w-7xl mx-auto px-3 py-2.5 flex items-center gap-x-3 gap-y-2.5 flex-wrap md:flex-nowrap">' +
      '<a href="/" class="logo text-brand text-[26px] sm:text-[32px] leading-none tracking-wide shrink-0" aria-label="ZURAZU">ZURAZU</a>' +
      '<form id="sf" role="search" class="order-3 md:order-none basis-full md:basis-auto md:flex-1 md:max-w-2xl md:mx-auto flex bg-white rounded-md overflow-hidden">' +
      '<input id="q" type="search" value="' + e(qv) + '" placeholder="' + e(t('search_ph')) + '" class="flex-1 min-w-0 px-3.5 py-2.5 text-sm text-ink outline-none" aria-label="' + e(t('search_ph')) + '">' +
      '<button class="bg-brand text-white px-4 hover:bg-white hover:text-brand transition" aria-label="' + t('search') + '">' + ICO.search + '</button></form>' +
      '<div class="ml-auto md:ml-0 flex items-center gap-2 sm:gap-3 shrink-0 text-white">' +
      '<div class="flex text-xs font-semibold border border-white/40 rounded overflow-hidden" role="group" aria-label="Language"><button data-act="lang" data-l="en" class="px-2 py-1.5 ' + (Z.lang === 'en' ? 'bg-brand text-white' : 'hover:text-brand') + '">EN</button><button data-act="lang" data-l="bn" class="px-2 py-1.5 ' + (Z.lang === 'bn' ? 'bg-brand text-white' : 'hover:text-brand') + '">BN</button></div>' +
      '<a href="/cart.html" class="relative p-1 hover:text-brand" aria-label="' + t('cart') + '">' + ICO.cart + '<span class="cart-badge absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[10px] font-bold items-center justify-center" style="display:none">0</span></a>' +
      '<a href="' + Z.home(u) + '" class="flex items-center gap-1.5 bg-brand text-white rounded-md px-2.5 sm:px-3.5 py-1.5 text-sm font-semibold hover:bg-white hover:text-brand transition max-w-[130px]">' + ICO.user + '<span class="hidden sm:inline truncate">' + (u ? e(u.name.split(' ')[0]) : t('login')) + '</span></a>' +
      '</div></div></div>' +
      '<nav class="bg-white border-b border-neutral-200" aria-label="Main"><div class="max-w-7xl mx-auto px-2 flex overflow-x-auto no-scrollbar text-sm font-medium">' +
      menu.map(function (m) { var on = (m[0] === '/' ? path === '/' || path === '' : path === m[0].replace('.html', '')); return '<a href="' + m[0] + '" class="px-3.5 py-3 whitespace-nowrap border-b-2 ' + (on ? 'border-brand text-brand' : 'border-transparent hover:text-brand') + '">' + t(m[1]) + '</a>'; }).join('') +
      '</div></nav></header>';
    var pay = '<span class="inline-flex items-center justify-center h-9 px-3 rounded-md border border-white/40 font-extrabold italic tracking-tight text-white">bKash</span>' +
      '<span class="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-white/40 text-white text-xs font-bold"><svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/></svg>' + t('cod') + '</span>';
    var li = function (h, k) { return '<li><a href="' + h + '" class="hover:text-brand">' + t(k) + '</a></li>'; };
    $('#zf').innerHTML = '<footer class="bg-black text-white mt-12"><div class="max-w-7xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 text-sm">' +
      '<div><div class="logo text-brand text-3xl mb-3">ZURAZU</div><h4 class="font-semibold mb-2">' + t('ft_about') + '</h4><p class="text-neutral-300 leading-relaxed">' + t('ft_about_txt') + '</p></div>' +
      '<div><h4 class="font-semibold mb-3 text-brand">' + t('ft_quick') + '</h4><ul class="space-y-2 text-neutral-300">' + li('/', 'nav_home') + li('/products.html', 'nav_products') + li('/top-sales.html', 'nav_top') + li('/about.html', 'nav_about') + '</ul></div>' +
      '<div><h4 class="font-semibold mb-3 text-brand">' + t('ft_care') + '</h4><ul class="space-y-2 text-neutral-300">' + li('/contact.html', 'nav_contact') + li('/privacy.html', 'ft_privacy') + li('/account.html#track', 'ft_track') + '</ul></div>' +
      '<div><h4 class="font-semibold mb-3 text-brand">' + t('ft_pay') + '</h4><div class="flex flex-wrap gap-2">' + pay + '</div><p class="text-neutral-400 text-xs mt-3">' + t('cod_note_short') + '</p></div>' +
      '</div><div class="border-t border-white/15 text-center text-xs text-neutral-400 py-4 px-3">' + t('copyright') + '</div></footer>';
    document.title = (t('title_' + document.body.dataset.page.replace(/-/g, '_')) || '') + ' | ZURAZU';
    Z.badge();
  };

  /* ---------- global events ---------- */
  Z.bind = function () {
    document.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-act]'); if (!el) return;
      var a = el.getAttribute('data-act');
      if (a === 'lang') { Z.setLang(el.getAttribute('data-l')); return; }
      if (Z.acts[a]) Z.acts[a](el, ev);
    });
    document.addEventListener('change', function (ev) { var el = ev.target.closest('[data-chg]'); if (el && Z.chg[el.getAttribute('data-chg')]) Z.chg[el.getAttribute('data-chg')](el, ev); });
    document.addEventListener('submit', function (ev) {
      var f = ev.target;
      if (f.id === 'sf') { ev.preventDefault(); var q = $('#q').value.trim(); Z.go('/products.html' + (q ? '?q=' + Z.enc(q) : '')); return; }
      if (f.hasAttribute('data-form')) { ev.preventDefault(); var fn = Z.forms[f.getAttribute('data-form')]; if (fn) fn(f); }
    });
  };
  Z.snapshot = function () {
    var s = {}; $$('#hdr input,#page input,#page select,#page textarea').forEach(function (i) { var k = i.id || i.name; if (k && !i.hasAttribute('data-nosnap') && i.type !== 'file' && i.type !== 'password') s[k] = i.type === 'checkbox' || i.type === 'radio' ? i.checked : i.value; });
    return s;
  };
  Z.restore = function (s) {
    Object.keys(s).forEach(function (k) { var i = document.getElementById(k) || $('#page [name="' + k + '"]'); if (!i) return; if (i.type === 'checkbox' || i.type === 'radio') i.checked = s[k]; else i.value = s[k]; });
  };
  Z.render = function () {
    var snap = Z.snapshot(); Z.timers.forEach(clearInterval); Z.timers = [];
    document.documentElement.lang = Z.lang === 'bn' ? 'bn' : 'en';
    Z.layout();
    var fn = Z.P[document.body.dataset.page];
    return Promise.resolve(fn ? fn() : null).then(function () { Z.restore(snap); }).catch(function (x) { console.error(x); $('#page').innerHTML = Z.empty(t('err_server')); });
  };
  Z.guard = function (role) {
    var u = Z.user();
    return Z.api('me').then(function (r) {
      if (r.ok && r.data && r.data.role === role) { Z.setUser(r.data); return r.data; }
      if (!(r.ok && r.data)) Z.setUser(null); else Z.setUser(r.data);
      return null;
    });
  };
  Z.logout = function () { return Z.api('logout', {}).then(function () { Z.setUser(null); Z.go('/'); }); };
  Z.acts.logout = function () { Z.logout(); };
  document.addEventListener('DOMContentLoaded', function () {
    Z.bind(); $('#page').innerHTML = '<div class="py-24 text-center text-neutral-400">' + t('loading') + '</div>';
    Z.layout();
    var need = document.body.dataset.catalog !== '0';
    (need ? Z.load() : Promise.resolve()).then(function () { return Z.render(); });
  });
})();
