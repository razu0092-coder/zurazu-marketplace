/* ZURAZU public pages: home, products, categories, product, cart, checkout, top sales, about, contact, privacy */
(function () {
  'use strict';
  var Z = window.Z, P = Z.P, $ = Z.$, $$ = Z.$$, e = Z.esc, t = Z.t, enc = Z.enc;
  var wrap = function (h, narrow) {
    $('#page').innerHTML = '<div class="' + (narrow ? 'max-w-3xl' : 'max-w-7xl') + ' mx-auto px-3 py-4 sm:py-6">' + (Z.demo ? '<div class="mb-4 text-xs bg-black text-white rounded px-3 py-2">' + t('demo_note') + '</div>' : '') + h + '</div>';
  };
  var title = function (k, extra) { return '<div class="flex items-end justify-between gap-3 mb-3"><h2 class="text-lg sm:text-xl font-bold border-l-4 border-brand pl-2.5">' + t(k) + '</h2>' + (extra || '') + '</div>'; };
  var byDesc = function (k) { return function (a, b) { return b[k] - a[k]; }; };
  var shuffleSeed = function (a) { return a.slice().sort(function (x, y) { return (x.id > y.id ? 1 : -1); }); };
  var PAY_MSG = function () { return '<div class="rounded-lg border-2 border-brand bg-white p-3 text-sm flex gap-2.5"><span class="shrink-0 w-6 h-6 rounded-full bg-brand text-white flex items-center justify-center font-bold text-xs">i</span><p>' + t('pay_msg', { n: Z.n(Z.cfg.DELIVERY_CHARGE) }) + '</p></div>'; };

  /* ===================== HOME ===================== */
  P.home = function () {
    Z.timers.forEach(clearInterval); Z.timers = [];
    var D = Z.data, pr = D.products;
    var slides = D.banners.length ? D.banners : [
      { title: t('hero1_t'), subtitle: t('hero1_s'), link: '/products.html' },
      { title: t('hero2_t'), subtitle: t('hero2_s'), link: '/top-sales.html' },
      { title: t('hero3_t'), subtitle: t('hero3_s'), link: '/categories.html' }];
    var hero = '<div class="relative rounded-xl overflow-hidden bg-black"><div id="hero" class="flex overflow-x-auto snap-x snap-mandatory no-scrollbar">' + slides.map(function (s) {
      var im = Z.imgUrl(s.image);
      return '<a href="' + e(s.link || '/products.html') + '" class="snap-center shrink-0 w-full relative h-44 sm:h-64 md:h-80 flex items-center">' + (im ? '<img src="' + e(im) + '" alt="" class="absolute inset-0 w-full h-full object-cover opacity-70">' : '') +
        '<div class="relative px-6 sm:px-14 max-w-xl"><h2 class="logo text-brand text-[26px] sm:text-4xl md:text-5xl leading-tight">' + e(s.title) + '</h2><p class="text-white mt-2 text-sm sm:text-base">' + e(s.subtitle || '') + '</p><span class="inline-block mt-4 bg-brand text-white font-semibold px-5 py-2 rounded-md text-sm">' + t('shop_now') + '</span></div></a>';
    }).join('') + '</div><div class="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">' + slides.map(function (s, i) { return '<button data-act="slide" data-i="' + i + '" class="w-2 h-2 rounded-full bg-white/60 hover:bg-brand" aria-label="' + (i + 1) + '"></button>'; }).join('') + '</div></div>';
    var cats = D.categories.length ? '<div class="flex gap-3 sm:gap-5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible">' + D.categories.map(function (c) {
      var im = Z.imgUrl(c.image);
      return '<a href="/products.html?cat=' + enc(c.name) + '" class="flex flex-col items-center gap-2 w-[72px] sm:w-24 shrink-0 group"><span class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black flex items-center justify-center overflow-hidden group-hover:ring-2 ring-brand transition">' + (im ? '<img src="' + e(im) + '" alt="" class="w-full h-full object-cover">' : '<span class="logo text-brand text-3xl">' + e(c.name.charAt(0).toUpperCase()) + '</span>') + '</span><span class="text-xs text-center line-clamp-1">' + e(Z.cn(c)) + '</span></a>';
    }).join('') + '</div>' : '';
    var flash = pr.filter(function (p) { return p.flash && p.stock > 0; });
    if (flash.length < 4) flash = flash.concat(pr.filter(function (p) { return !p.flash && p.stock > 0 && Z.disc(p) > 0; }).sort(byDesc('old_price')).slice(0, 10 - flash.length));
    flash = flash.slice(0, 10);
    var top = pr.slice().sort(byDesc('sold')).slice(0, 10);
    var jfy = shuffleSeed(pr); var shown = Math.min(Z.st.jfy || 15, jfy.length);
    wrap('<section>' + hero + '</section>' +
      (cats ? '<section class="mt-6">' + title('categories', '<a href="/categories.html" class="text-sm text-brand font-semibold">' + t('view_all') + '</a>') + '<div class="bg-white border border-neutral-200 rounded-xl p-3 sm:p-5">' + cats + '</div></section>' : '') +
      (flash.length ? '<section class="mt-8"><div class="flex items-center justify-between gap-3 bg-black text-white rounded-t-xl px-4 py-3"><div class="flex items-center gap-3 flex-wrap"><h2 class="logo text-brand text-xl sm:text-2xl">' + t('flash_sale') + '</h2><div id="cd" class="flex items-center gap-1 text-sm font-bold"></div></div><a href="/products.html?flash=1" class="text-sm font-semibold hover:text-brand">' + t('view_all') + '</a></div><div class="border border-t-0 border-neutral-200 rounded-b-xl p-3"><div class="flex gap-2.5 overflow-x-auto no-scrollbar snap-x lg:grid lg:grid-cols-5 lg:gap-4">' + flash.map(function (p) { return '<div class="w-40 sm:w-48 lg:w-auto shrink-0 snap-start">' + Z.card(p) + '</div>'; }).join('') + '</div></div></section>' : '') +
      (top.length ? '<section class="mt-8">' + title('top_sales', '<a href="/top-sales.html" class="text-sm text-brand font-semibold">' + t('view_all') + '</a>') + '<div class="flex gap-2.5 overflow-x-auto no-scrollbar snap-x lg:grid lg:grid-cols-5 lg:gap-4">' + top.slice(0, 5).concat(top.slice(5)).map(function (p) { return '<div class="w-40 sm:w-48 lg:w-auto shrink-0 snap-start">' + Z.card(p) + '</div>'; }).join('') + '</div></section>' : '') +
      '<section class="mt-8">' + title('just_for_you') + (jfy.length ? Z.grid(jfy.slice(0, shown)) : Z.empty(t('no_products'))) + (shown < jfy.length ? '<div class="text-center mt-6"><button data-act="jfymore" class="btn btn-w">' + t('load_more') + '</button></div>' : '') + '</section>');
    /* hero autoplay + flash countdown */
    var hero$ = $('#hero'), i = 0;
    if (hero$ && slides.length > 1) Z.timers.push(setInterval(function () { i = (i + 1) % slides.length; hero$.scrollTo({ left: hero$.clientWidth * i, behavior: 'smooth' }); }, 4500));
    if ($('#cd')) {
      var end = Z.cfg.FLASH_END ? new Date(Z.cfg.FLASH_END).getTime() : 0;
      if (!end || isNaN(end) || end < Date.now()) { var d = new Date(); d.setHours(23, 59, 59, 999); end = d.getTime(); }
      var tick = function () {
        var s = Math.max(0, Math.floor((end - Date.now()) / 1000)), pad = function (n) { return Z.n(('0' + n).slice(-2)); };
        var b = function (v) { return '<span class="bg-brand text-white rounded px-1.5 py-0.5 min-w-[28px] text-center">' + v + '</span>'; };
        var el = $('#cd'); if (el) el.innerHTML = '<span class="text-xs font-normal text-neutral-300 mr-1">' + t('ends_in') + '</span>' + b(pad(Math.floor(s / 3600))) + ':' + b(pad(Math.floor(s % 3600 / 60))) + ':' + b(pad(s % 60));
      };
      tick(); Z.timers.push(setInterval(tick, 1000));
    }
    try { if (!sessionStorage.getItem('zrz_welcome')) { sessionStorage.setItem('zrz_welcome', '1'); setTimeout(function () { Z.popup({ msg: t('welcome'), btn: t('shop_now') }); }, 900); } } catch (x) { }
  };
  Z.acts.slide = function (el) { var h = $('#hero'); h.scrollTo({ left: h.clientWidth * (+el.dataset.i), behavior: 'smooth' }); };
  Z.acts.jfymore = function () { Z.st.jfy = (Z.st.jfy || 15) + 15; P.home(); };

  /* ===================== ALL PRODUCTS ===================== */
  var SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
  P.products = function () {
    var D = Z.data;
    if (!Z.st.pl) { var q = new URLSearchParams(location.search); Z.st.pl = { q: q.get('q') || '', cat: q.get('cat') || '', flash: q.get('flash') === '1', sort: 'best', min: '', max: '', sizes: [], colors: [], n: 20 }; }
    var S = Z.st.pl, sizes = {}, colors = {};
    D.products.forEach(function (p) { p.sizes.forEach(function (s) { sizes[s] = 1; }); p.colors.forEach(function (c) { colors[c] = 1; }); });
    var sz = Object.keys(sizes).sort(function (a, b) { var x = SIZE_ORDER.indexOf(a), y = SIZE_ORDER.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || (a > b ? 1 : -1); });
    var cl = Object.keys(colors).sort();
    var chk = function (name, v, on) { return '<label class="flex items-center gap-2 py-1 text-sm cursor-pointer"><input type="checkbox" data-chg="fl" name="' + name + '" value="' + e(v) + '" ' + (on ? 'checked' : '') + ' class="accent-[#FF8A00] w-4 h-4"><span>' + e(v) + '</span></label>'; };
    var flt = '<div class="flex items-center justify-between mb-3 lg:hidden"><h3 class="font-bold">' + t('filters') + '</h3><button data-act="fltclose" class="text-2xl leading-none px-2" aria-label="Close">×</button></div>' +
      '<div class="border-b border-neutral-200 pb-3 mb-3"><h4 class="font-semibold mb-2">' + t('category') + '</h4><label class="flex items-center gap-2 py-1 text-sm"><input type="radio" name="fcat" data-chg="fl" value="" ' + (!S.cat ? 'checked' : '') + ' class="accent-[#FF8A00]">' + t('all') + '</label>' +
      D.categories.map(function (c) { return '<label class="flex items-center gap-2 py-1 text-sm"><input type="radio" name="fcat" data-chg="fl" value="' + e(c.name) + '" ' + (S.cat === c.name ? 'checked' : '') + ' class="accent-[#FF8A00]">' + e(Z.cn(c)) + '</label>'; }).join('') + '</div>' +
      '<div class="border-b border-neutral-200 pb-3 mb-3"><h4 class="font-semibold mb-2">' + t('price') + ' (' + t('tk') + ')</h4><div class="flex items-center gap-2"><input id="fmin" data-chg="fl" type="number" min="0" inputmode="numeric" placeholder="' + t('min') + '" value="' + e(S.min) + '" class="inp !py-2 w-full"><span>-</span><input id="fmax" data-chg="fl" type="number" min="0" inputmode="numeric" placeholder="' + t('max') + '" value="' + e(S.max) + '" class="inp !py-2 w-full"></div></div>' +
      (sz.length ? '<div class="border-b border-neutral-200 pb-3 mb-3"><h4 class="font-semibold mb-2">' + t('size') + '</h4><div class="grid grid-cols-3 gap-x-2">' + sz.map(function (s) { return chk('fsize', s, S.sizes.indexOf(s) > -1); }).join('') + '</div></div>' : '') +
      (cl.length ? '<div class="pb-3 mb-3"><h4 class="font-semibold mb-2">' + t('color') + '</h4><div class="grid grid-cols-2 gap-x-2">' + cl.map(function (c) { return chk('fcolor', c, S.colors.indexOf(c) > -1); }).join('') + '</div></div>' : '') +
      '<div class="flex gap-2"><button data-act="fltreset" class="btn btn-w flex-1">' + t('reset') + '</button><button data-act="fltclose" class="btn btn-o flex-1 lg:hidden">' + t('apply') + '</button></div>';
    wrap('<div class="flex flex-col lg:flex-row gap-6"><aside id="flt" class="hidden lg:block w-full lg:w-64 shrink-0">' + flt + '</aside><div class="flex-1 min-w-0">' +
      '<div class="flex flex-wrap items-center gap-2 justify-between mb-3"><div><h1 id="ptitle" class="text-lg sm:text-xl font-bold"></h1><p id="pcount" class="text-sm text-neutral-500"></p></div><div class="flex items-center gap-2"><button data-act="fltopen" class="btn btn-k lg:hidden !py-2">' + t('filters') + '</button><label class="flex items-center gap-2 text-sm"><span class="hidden sm:inline">' + t('sort_by') + '</span><select id="fsort" data-chg="fl" class="inp !py-2 !w-auto"><option value="best">' + t('sort_best') + '</option><option value="low">' + t('sort_low') + '</option><option value="high">' + t('sort_high') + '</option></select></label></div></div>' +
      '<div id="plist"></div></div></div>');
    $('#fsort').value = S.sort; Z.listProducts();
  };
  Z.listProducts = function () {
    var S = Z.st.pl, D = Z.data, qs = S.q.toLowerCase();
    var list = D.products.filter(function (p) {
      if (S.cat && p.category !== S.cat) return false; if (S.flash && !p.flash) return false;
      if (S.min !== '' && p.price < +S.min) return false; if (S.max !== '' && p.price > +S.max) return false;
      if (S.sizes.length && !S.sizes.some(function (s) { return p.sizes.indexOf(s) > -1; })) return false;
      if (S.colors.length && !S.colors.some(function (c) { return p.colors.indexOf(c) > -1; })) return false;
      if (qs && (p.name + ' ' + (p.name_bn || '') + ' ' + p.category + ' ' + (p.vendor || '')).toLowerCase().indexOf(qs) < 0) return false; return true;
    });
    list.sort(S.sort === 'low' ? function (a, b) { return a.price - b.price; } : S.sort === 'high' ? function (a, b) { return b.price - a.price; } : byDesc('sold'));
    var cat = D.categories.filter(function (c) { return c.name === S.cat; })[0];
    $('#ptitle').textContent = S.q ? t('results_for', { q: S.q }) : S.flash ? t('flash_sale') : cat ? Z.cn(cat) : t('nav_products');
    $('#pcount').textContent = t('n_products', { n: Z.n(list.length) });
    $('#plist').innerHTML = list.length ? Z.grid(list.slice(0, S.n), 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4') + (S.n < list.length ? '<div class="text-center mt-6"><button data-act="plmore" class="btn btn-w">' + t('load_more') + '</button></div>' : '') : Z.empty(t('no_products'), '<button data-act="fltreset" class="btn btn-o">' + t('reset') + '</button>');
  };
  Z.chg.fl = function () {
    var S = Z.st.pl, r = $('input[name=fcat]:checked');
    S.cat = r ? r.value : ''; S.min = $('#fmin').value; S.max = $('#fmax').value; S.sort = $('#fsort').value; S.n = 20; S.flash = false;
    S.sizes = $$('input[name=fsize]:checked').map(function (i) { return i.value; }); S.colors = $$('input[name=fcolor]:checked').map(function (i) { return i.value; });
    Z.listProducts();
  };
  Z.acts.plmore = function () { Z.st.pl.n += 20; Z.listProducts(); };
  Z.acts.fltopen = function () { $('#flt').classList.add('flt-open'); };
  Z.acts.fltclose = function () { $('#flt').classList.remove('flt-open'); };
  Z.acts.fltreset = function () { Z.st.pl = null; history.replaceState(null, '', '/products.html'); P.products(); };

  /* ===================== CATEGORIES ===================== */
  P.categories = function () {
    var D = Z.data;
    wrap(title('nav_category') + (D.categories.length ? '<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">' + D.categories.map(function (c) {
      var n = D.products.filter(function (p) { return p.category === c.name; }).length, im = Z.imgUrl(c.image);
      return '<a href="/products.html?cat=' + enc(c.name) + '" class="group bg-white border border-neutral-200 rounded-xl p-5 flex flex-col items-center text-center hover:border-brand hover:shadow-lg transition"><span class="w-20 h-20 rounded-full bg-black flex items-center justify-center overflow-hidden mb-3">' + (im ? '<img src="' + e(im) + '" alt="" class="w-full h-full object-cover">' : '<span class="logo text-brand text-4xl">' + e(c.name.charAt(0).toUpperCase()) + '</span>') + '</span><span class="font-semibold group-hover:text-brand">' + e(Z.cn(c)) + '</span><span class="text-xs text-neutral-500 mt-0.5">' + t('n_products', { n: Z.n(n) }) + '</span></a>';
    }).join('') + '</div>' : Z.empty(t('no_products'))));
  };

  /* ===================== PRODUCT DETAILS ===================== */
  P.product = function () {
    var id = new URLSearchParams(location.search).get('id'), p = Z.byId[id];
    if (!p) { wrap(Z.empty(t('not_found'), '<a href="/products.html" class="btn btn-o">' + t('nav_products') + '</a>')); return; }
    if (!Z.st.pp || Z.st.pp.id !== id) Z.st.pp = { id: id, size: '', color: '', qty: 1, img: 0 };
    var S = Z.st.pp, nm = Z.pn(p), d = Z.disc(p), imgs = p.images.length ? p.images : [''];
    var stock = p.stock <= 0 ? '<span class="font-semibold text-neutral-500">' + t('out_of_stock') + '</span>' : p.stock <= 5 ? '<span class="font-semibold text-brand">' + t('only_left', { n: Z.n(p.stock) }) + '</span>' : '<span class="font-semibold text-black">' + t('in_stock') + '</span>';
    var opt = function (act, arr, cur) { return arr.map(function (v) { return '<button type="button" data-act="' + act + '" data-v="' + e(v) + '" class="chip ' + (cur === v ? 'chip-on' : '') + '">' + e(v) + '</button>'; }).join(''); };
    var same = Z.data.products.filter(function (x) { return x.id !== p.id && x.stock > 0; });
    var fbt = same.filter(function (x) { return x.vendor_id === p.vendor_id; }).concat(same.filter(function (x) { return x.category === p.category && x.vendor_id !== p.vendor_id; })).slice(0, 2);
    var sim = same.filter(function (x) { return x.category === p.category; }).slice(0, 10); if (sim.length < 5) sim = sim.concat(same.filter(function (x) { return x.category !== p.category; }).slice(0, 5 - sim.length));
    Z.st.fbt = fbt;
    wrap('<nav class="text-xs text-neutral-500 mb-3"><a href="/" class="hover:text-brand">' + t('nav_home') + '</a> / <a href="/products.html?cat=' + enc(p.category) + '" class="hover:text-brand">' + e(p.category) + '</a> / <span>' + e(nm) + '</span></nav>' +
      '<div class="grid md:grid-cols-2 gap-6 lg:gap-10"><div><div class="aspect-square rounded-xl overflow-hidden border border-neutral-200 bg-neutral-100">' + '<img id="mainimg" src="' + e(Z.imgUrl(imgs[S.img]) || Z.ph(nm)) + '" data-ph="' + e(nm.charAt(0)) + '" alt="' + e(nm) + '" class="w-full h-full object-cover"></div>' +
      (imgs.length > 1 ? '<div class="flex gap-2 mt-2.5 overflow-x-auto no-scrollbar">' + imgs.map(function (im, i) { return '<button data-act="pimg" data-i="' + i + '" class="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-lg overflow-hidden border-2 ' + (i === S.img ? 'border-brand' : 'border-neutral-200') + '">' + Z.img(im, nm, 'w-full h-full object-cover') + '</button>'; }).join('') + '</div>' : '') + '</div>' +
      '<div><h1 class="text-xl sm:text-2xl font-bold leading-snug">' + e(nm) + '</h1><div class="flex items-center gap-2 mt-2 text-sm text-neutral-600">' + Z.stars(p.rating) + '<span>' + Z.n(p.rating) + '</span><span class="text-neutral-300">|</span><span>' + t('sold', { n: Z.n(p.sold) }) + '</span></div>' +
      (p.vendor ? '<p class="text-sm mt-1 text-neutral-600">' + t('sold_by') + ' <span class="font-semibold text-ink">' + e(p.vendor) + '</span></p>' : '') +
      '<div class="mt-4 flex items-baseline gap-3 flex-wrap bg-neutral-100 rounded-lg px-4 py-3"><span class="text-3xl font-extrabold text-brand">' + Z.tk(p.price) + '</span>' + (p.old_price > p.price ? '<span class="line-through text-neutral-400">' + Z.tk(p.old_price) + '</span><span class="bg-brand text-white text-xs font-bold px-2 py-0.5 rounded">-' + Z.n(d) + '%</span>' : '') + '</div>' +
      '<p class="mt-3 text-sm">' + t('availability') + ': ' + stock + '</p>' +
      (p.sizes.length ? '<div class="mt-4"><div class="text-sm font-semibold mb-2">' + t('size') + '</div><div class="flex flex-wrap gap-2" id="sizes">' + opt('psize', p.sizes, S.size) + '</div></div>' : '') +
      (p.colors.length ? '<div class="mt-4"><div class="text-sm font-semibold mb-2">' + t('color') + '</div><div class="flex flex-wrap gap-2" id="colors">' + opt('pcolor', p.colors, S.color) + '</div></div>' : '') +
      '<div class="mt-4 flex items-center gap-3"><span class="text-sm font-semibold">' + t('quantity') + '</span><div class="flex items-center border border-neutral-300 rounded-md"><button data-act="pqty" data-d="-1" class="w-9 h-9 text-lg hover:text-brand" aria-label="-">−</button><span id="pq" class="w-10 text-center font-semibold">' + Z.n(S.qty) + '</span><button data-act="pqty" data-d="1" class="w-9 h-9 text-lg hover:text-brand" aria-label="+">+</button></div></div>' +
      '<div class="mt-5 grid grid-cols-2 gap-3"><button data-act="addcart" class="btn btn-k !py-3.5" ' + (p.stock <= 0 ? 'disabled' : '') + '>' + t('add_to_cart') + '</button><button data-act="buynow" class="btn btn-o !py-3.5" ' + (p.stock <= 0 ? 'disabled' : '') + '>' + t('buy_now') + '</button></div>' +
      '<div class="mt-4">' + PAY_MSG() + '</div></div></div>' +
      '<section class="mt-8 border border-neutral-200 rounded-xl p-4 sm:p-6"><h2 class="font-bold text-lg mb-2">' + t('description') + '</h2><p class="text-sm leading-relaxed whitespace-pre-line text-neutral-700">' + e(Z.pd(p) || t('no_desc')) + '</p></section>' +
      (fbt.length ? '<section class="mt-8">' + title('fbt') + '<div class="border border-neutral-200 rounded-xl p-4"><div class="flex flex-wrap items-center gap-3">' + [p].concat(fbt).map(function (x, i) { return (i ? '<span class="text-2xl font-bold text-brand">+</span>' : '') + '<label class="block w-28 sm:w-36 cursor-pointer"><div class="aspect-square rounded-lg overflow-hidden border border-neutral-200">' + Z.img(x.images[0], Z.pn(x), 'w-full h-full object-cover') + '</div><div class="mt-1.5 flex items-start gap-1.5"><input type="checkbox" ' + (i === 0 ? 'checked disabled' : 'checked') + ' data-chg="fbt" class="mt-0.5 accent-[#FF8A00]" value="' + e(x.id) + '"><span class="text-xs leading-tight">' + e(Z.pn(x)) + '<b class="block text-brand">' + Z.tk(x.price) + '</b></span></div></label>'; }).join('') + '</div>' +
        '<div class="mt-4 flex items-center justify-between flex-wrap gap-3 border-t border-neutral-200 pt-3"><div class="text-sm">' + t('total') + ': <b id="fbtTotal" class="text-brand text-lg"></b></div><button data-act="fbtadd" class="btn btn-o">' + t('add_all') + '</button></div></div></section>' : '') +
      (sim.length ? '<section class="mt-8">' + title('similar') + '<div class="flex gap-2.5 overflow-x-auto no-scrollbar snap-x lg:grid lg:grid-cols-5 lg:gap-4">' + sim.map(function (x) { return '<div class="w-40 sm:w-48 lg:w-auto shrink-0 snap-start">' + Z.card(x) + '</div>'; }).join('') + '</div></section>' : ''));
    if (fbt.length) Z.chg.fbt();
  };
  var cur = function () { return Z.byId[Z.st.pp.id]; };
  Z.acts.pimg = function (el) { Z.st.pp.img = +el.dataset.i; P.product(); };
  Z.acts.psize = function (el) { Z.st.pp.size = el.dataset.v; $$('#sizes .chip').forEach(function (b) { b.classList.toggle('chip-on', b === el); }); };
  Z.acts.pcolor = function (el) { Z.st.pp.color = el.dataset.v; $$('#colors .chip').forEach(function (b) { b.classList.toggle('chip-on', b === el); }); };
  Z.acts.pqty = function (el) { var p = cur(), S = Z.st.pp; S.qty = Math.max(1, Math.min(S.qty + (+el.dataset.d), Math.max(p.stock, 1))); $('#pq').textContent = Z.n(S.qty); };
  var pick = function () {
    var p = cur(), S = Z.st.pp;
    if (p.sizes.length && !S.size) { Z.err(t('sel_size')); return null; }
    if (p.colors.length && !S.color) { Z.err(t('sel_color')); return null; }
    return { id: p.id, size: S.size, color: S.color, qty: S.qty };
  };
  Z.acts.addcart = function () {
    var it = pick(); if (!it) return;
    if (!Z.cart.add(it.id, it.size, it.color, it.qty)) { Z.err(t('max_stock')); return; }
    Z.popup({ msg: t('pop_added'), btn: t('view_cart'), link: { href: '/products.html', label: t('continue_shopping') } }).then(function (ok) { if (ok) Z.go('/cart.html'); });
  };
  Z.acts.buynow = function () { var it = pick(); if (!it) return; Z.LS.set('zrz_buy', [it]); Z.go('/checkout.html?mode=buy'); };
  Z.chg.fbt = function () {
    var p = cur(), sum = p.price; $$('input[data-chg=fbt]:checked').forEach(function (i) { var x = Z.byId[i.value]; if (x && x.id !== p.id) sum += x.price; });
    $('#fbtTotal').textContent = Z.tk(sum);
  };
  Z.acts.fbtadd = function () {
    var p = cur(), ok = true;
    $$('input[data-chg=fbt]:checked').forEach(function (i) {
      var x = Z.byId[i.value]; if (!x) return;
      if (x.id === p.id) { var it = pick(); if (!it) { ok = false; return; } Z.cart.add(it.id, it.size, it.color, 1); }
      else Z.cart.add(x.id, x.sizes[0] || '', x.colors[0] || '', 1);
    });
    if (ok) Z.popup({ msg: t('pop_added'), btn: t('view_cart'), link: { href: '/products.html', label: t('continue_shopping') } }).then(function (go) { if (go) Z.go('/cart.html'); });
  };

  /* ===================== CART ===================== */
  P.cart = function () {
    var lines = Z.lines(Z.cart.items()), T = Z.totals(lines);
    if (!lines.length) { wrap(title('nav_cart') + Z.empty(t('cart_empty'), '<a href="/products.html" class="btn btn-o">' + t('continue_shopping') + '</a>')); return; }
    wrap(title('nav_cart') + '<div class="grid lg:grid-cols-3 gap-6"><div class="lg:col-span-2 space-y-3">' + lines.map(function (l) {
      var nm = Z.pn(l.p);
      return '<div class="flex gap-3 border border-neutral-200 rounded-xl p-3"><a href="/product.html?id=' + enc(l.id) + '" class="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-lg overflow-hidden bg-neutral-100">' + Z.img(l.p.images[0], nm, 'w-full h-full object-cover') + '</a><div class="flex-1 min-w-0"><a href="/product.html?id=' + enc(l.id) + '" class="text-sm font-semibold line-clamp-2 hover:text-brand">' + e(nm) + '</a><p class="text-xs text-neutral-500 mt-0.5">' + [l.size && t('size') + ': ' + e(l.size), l.color && t('color') + ': ' + e(l.color)].filter(Boolean).join(' · ') + '</p><div class="text-brand font-bold mt-1">' + Z.tk(l.p.price) + '</div>' +
        '<div class="mt-2 flex items-center justify-between"><div class="flex items-center border border-neutral-300 rounded-md"><button data-act="cq" data-i="' + l.idx + '" data-d="-1" class="w-8 h-8 hover:text-brand" aria-label="-">−</button><span class="w-9 text-center text-sm font-semibold">' + Z.n(l.qty) + '</span><button data-act="cq" data-i="' + l.idx + '" data-d="1" class="w-8 h-8 hover:text-brand" aria-label="+">+</button></div><div class="flex items-center gap-3"><b>' + Z.tk(l.total) + '</b><button data-act="crm" data-i="' + l.idx + '" class="text-xs underline text-neutral-500 hover:text-brand">' + t('remove') + '</button></div></div></div></div>';
    }).join('') + '</div><aside class="lg:sticky lg:top-40 h-fit border border-neutral-200 rounded-xl p-4 space-y-3">' + summary(T) + '<div>' + PAY_MSG() + '</div><a href="/checkout.html" class="btn btn-o w-full !py-3.5">' + t('checkout') + '</a><a href="/products.html" class="btn btn-w w-full">' + t('continue_shopping') + '</a></aside></div>');
  };
  var summary = function (T, disc) {
    var row = function (a, b, cls) { return '<div class="flex justify-between text-sm ' + (cls || '') + '"><span>' + a + '</span><span>' + b + '</span></div>'; };
    return '<h3 class="font-bold">' + t('order_summary') + '</h3>' + row(t('subtotal'), Z.tk(T.sub)) + row(t('delivery_charge'), T.free ? t('free') : Z.tk(T.del)) + (disc ? row(t('first_disc', { n: Z.n(Z.cfg.FIRST_ORDER_DISCOUNT) }), '-' + Z.tk(disc), 'text-brand') : '') + '<div class="border-t border-neutral-200 pt-3">' + row(t('total'), Z.tk(T.total - (disc || 0)), 'text-lg font-extrabold') + '</div>' + (T.free ? '<p class="text-xs text-neutral-500">' + t('free_delivery_applied') + '</p>' : '');
  };
  Z.acts.cq = function (el) { var a = Z.cart.items(), i = +el.dataset.i; Z.cart.set(i, a[i].qty + (+el.dataset.d)); P.cart(); };
  Z.acts.crm = function (el) { Z.cart.remove(+el.dataset.i); P.cart(); };

  /* ===================== CHECKOUT ===================== */
  P.checkout = function () {
    var buy = new URLSearchParams(location.search).get('mode') === 'buy';
    var items = buy ? Z.LS.get('zrz_buy', []) : Z.cart.items(), lines = Z.lines(items), T = Z.totals(lines), u = Z.user();
    if (!lines.length) { wrap(title('checkout') + Z.empty(t('cart_empty'), '<a href="/products.html" class="btn btn-o">' + t('continue_shopping') + '</a>')); return; }
    var need = T.del > 0, bk = Z.cfg.BKASH_NUMBER;
    wrap(title('checkout') + '<form id="cof" data-form="order" class="grid lg:grid-cols-3 gap-6" novalidate><div class="lg:col-span-2 space-y-4">' +
      '<section class="border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-3"><h3 class="font-bold">' + t('delivery_info') + '</h3><div class="grid sm:grid-cols-2 gap-3">' +
      Z.field({ id: 'name', l: 'f_name', req: 1, v: u ? u.name : '', auto: 'name', max: 80 }) + Z.field({ id: 'phone', l: 'f_phone', req: 1, type: 'tel', inputmode: 'numeric', ph: 'ph_phone', auto: 'tel', max: 14 }) + '</div>' + Z.field({ id: 'address', l: 'f_address', req: 1, type: 'textarea', ph: 'ph_address', max: 300 }) + '</section>' +
      '<section class="border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-3"><h3 class="font-bold">' + t('payment') + '</h3><label class="flex items-center gap-2.5 border-2 border-brand rounded-lg px-3 py-2.5 text-sm font-semibold"><input type="radio" checked disabled class="accent-[#FF8A00]"> ' + t('cod_full') + '</label>' +
      '<div>' + PAY_MSG() + '</div>' +
      (need ? '<div id="bkbox" class="rounded-lg bg-black text-white p-4 text-sm space-y-2"><p>' + t('send_bkash', { n: Z.n(Z.cfg.DELIVERY_CHARGE) }) + '</p><div class="flex items-center gap-3 flex-wrap"><span class="text-2xl font-extrabold text-brand tracking-wider" id="bknum">' + e(bk) + '</span><button type="button" data-act="copybk" class="text-xs border border-white/50 rounded px-2.5 py-1 hover:bg-brand hover:border-brand">' + t('copy') + '</button></div><p class="text-neutral-300 text-xs">' + t('bkash_steps') + '</p></div>' +
        '<div class="grid sm:grid-cols-2 gap-3">' + Z.field({ id: 'bkash_number', l: 'f_bkash', req: 1, type: 'tel', inputmode: 'numeric', ph: 'ph_phone', max: 14 }) + Z.field({ id: 'trx_id', l: 'f_trx', req: 1, ph: 'ph_trx', max: 20 }) + '</div>' : '<p class="text-sm bg-neutral-100 rounded-lg p-3">' + t('free_delivery_applied') + '</p>') + '</section></div>' +
      '<aside class="lg:sticky lg:top-40 h-fit border border-neutral-200 rounded-xl p-4 space-y-3"><div class="space-y-2 max-h-56 overflow-auto pr-1">' + lines.map(function (l) { return '<div class="flex gap-2.5 text-sm"><div class="w-12 h-12 rounded overflow-hidden bg-neutral-100 shrink-0">' + Z.img(l.p.images[0], Z.pn(l.p), 'w-full h-full object-cover') + '</div><div class="flex-1 min-w-0"><div class="line-clamp-1">' + e(Z.pn(l.p)) + '</div><div class="text-xs text-neutral-500">' + [l.size, l.color].filter(Boolean).map(e).join(' / ') + ' × ' + Z.n(l.qty) + '</div></div><b>' + Z.tk(l.total) + '</b></div>'; }).join('') + '</div>' + summary(T) + '<p class="text-xs text-neutral-500">' + t('first_disc_note', { n: Z.n(Z.cfg.FIRST_ORDER_DISCOUNT) }) + '</p><button id="cob" class="btn btn-o w-full !py-3.5">' + t('confirm_order') + '</button></aside></form>');
  };
  Z.acts.copybk = function () { try { navigator.clipboard.writeText(Z.cfg.BKASH_NUMBER); } catch (x) { } Z.$('[data-act=copybk]').textContent = t('copied'); };
  Z.forms.order = function (f) {
    var buy = new URLSearchParams(location.search).get('mode') === 'buy', items = buy ? Z.LS.get('zrz_buy', []) : Z.cart.items(), v = Z.formVals(f), T = Z.totals(Z.lines(items)), phoneOk = /^01[3-9]\d{8}$/;
    v.phone = (v.phone || '').replace(/[\s-]/g, ''); if (!v.name) return Z.err(t('e_name')); if (!phoneOk.test(v.phone)) return Z.err(t('e_phone')); if (!v.address || v.address.length < 8) return Z.err(t('e_address'));
    if (T.del > 0) {
      v.bkash_number = (v.bkash_number || '').replace(/[\s-]/g, '');
      if (!v.bkash_number) return Z.err(t('e_bkash')); if (!phoneOk.test(v.bkash_number)) return Z.err(t('e_bkash_bad'));
      if (!v.trx_id) return Z.err(t('e_trx')); if (!/^[A-Za-z0-9]{8,20}$/.test(v.trx_id)) return Z.err(t('e_trx_bad'));
    }
    var b = $('#cob'); b.disabled = true; b.textContent = t('please_wait');
    Z.api('order', { items: items, name: v.name, phone: v.phone, address: v.address, bkash_number: v.bkash_number || '', trx_id: v.trx_id || '' }).then(function (r) {
      b.disabled = false; b.textContent = t('confirm_order');
      if (!r.ok) return Z.err(r.error || t('err_server'));
      if (buy) Z.LS.del('zrz_buy'); else Z.cart.clear();
      Z.LS.set('zrz_last', { id: r.data.order_id, phone: v.phone });
      var msg = T.del > 0 ? t('pop_order', { n: Z.n(Z.cfg.DELIVERY_CHARGE) }) : t('pop_order_free');
      Z.popup({ msg: msg + '<br><b class="text-brand">' + t('order_id') + ': ' + e(r.data.order_id) + '</b>', btn: t('track_order') }).then(function () { Z.go('/account.html#track'); });
    });
  };

  /* ===================== TOP SALES ===================== */
  P.top = function () {
    var list = Z.data.products.slice().sort(byDesc('sold'));
    wrap(title('top_sales') + (list.length ? '<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4">' + list.map(function (p, i) { return '<div class="relative">' + (i < 3 ? '<span class="absolute z-10 -top-2 -left-1 bg-black text-brand text-xs font-extrabold w-7 h-7 rounded-full flex items-center justify-center border-2 border-brand">' + Z.n(i + 1) + '</span>' : '') + Z.card(p) + '</div>'; }).join('') + '</div>' : Z.empty(t('no_products'))));
  };

  /* ===================== STATIC PAGES ===================== */
  var prose = function (k, n) { var h = ''; for (var i = 1; i <= n; i++) h += '<h2 class="text-lg font-bold mt-6 mb-1.5">' + t(k + i + '_h') + '</h2><p class="text-neutral-700 leading-relaxed text-[15px]">' + t(k + i + '_p') + '</p>'; return h; };
  P.about = function () { wrap('<h1 class="text-2xl sm:text-3xl font-extrabold border-l-4 border-brand pl-3">' + t('about_title') + '</h1><p class="mt-4 text-neutral-700 leading-relaxed text-[15px]">' + t('about_intro') + '</p>' + prose('about', 4) + '<div class="mt-8 grid grid-cols-3 gap-3 text-center">' + ['n1', 'n2', 'n3'].map(function (k) { return '<div class="bg-black text-white rounded-xl py-5 px-2"><div class="logo text-brand text-2xl sm:text-3xl">' + t('about_' + k) + '</div><div class="text-xs sm:text-sm mt-1">' + t('about_' + k + '_l') + '</div></div>'; }).join('') + '</div>', true); };
  P.privacy = function () { wrap('<h1 class="text-2xl sm:text-3xl font-extrabold border-l-4 border-brand pl-3">' + t('privacy_title') + '</h1><p class="mt-3 text-xs text-neutral-500">' + t('privacy_upd') + '</p>' + prose('pv', 7), true); };
  P.contact = function () {
    var c = Z.cfg, row = function (l, v) { return '<div><div class="text-xs text-neutral-500">' + t(l) + '</div><div class="font-semibold break-words">' + e(v || '—') + '</div></div>'; };
    wrap('<h1 class="text-2xl sm:text-3xl font-extrabold border-l-4 border-brand pl-3 mb-5">' + t('nav_contact') + '</h1><div class="grid md:grid-cols-5 gap-6"><div class="md:col-span-2 bg-black text-white rounded-xl p-5 space-y-4 h-fit"><h3 class="logo text-brand text-2xl">ZURAZU</h3>' + row('phone', c.CONTACT_PHONE) + row('email', c.CONTACT_EMAIL) + row('address', c.CONTACT_ADDRESS) + '</div>' +
      '<form data-form="contact" class="md:col-span-3 border border-neutral-200 rounded-xl p-5 space-y-3">' + Z.field({ id: 'name', l: 'f_name', req: 1, max: 80 }) + Z.field({ id: 'email', l: 'f_email', req: 1, type: 'email', max: 120 }) + Z.field({ id: 'message', l: 'f_message', req: 1, type: 'textarea', rows: 5, max: 1000 }) + '<button class="btn btn-o w-full sm:w-auto !px-8">' + t('send_message') + '</button></form></div>');
  };
  Z.forms.contact = function (f) {
    var v = Z.formVals(f); if (!v.name || !/^\S+@\S+\.\S+$/.test(v.email) || v.message.length < 5) return Z.err(t('e_contact'));
    Z.api('contact', v).then(function (r) { if (!r.ok) return Z.err(r.error); f.reset(); Z.popup({ msg: t('pop_contact') }); });
  };
})();
