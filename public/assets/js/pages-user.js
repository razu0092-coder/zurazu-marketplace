/* ZURAZU auth pages (customer / vendor / CEO) + customer account */
(function () {
  'use strict';
  var Z = window.Z, P = Z.P, $ = Z.$, $$ = Z.$$, e = Z.esc, t = Z.t;
  var box = function (h) { $('#page').innerHTML = '<div class="max-w-md mx-auto px-3 py-8 sm:py-12">' + h + '</div>'; };

  var FIELDS = {
    customer: [{ id: 'name', l: 'f_name', req: 1, auto: 'name', max: 80 }, { id: 'phone', l: 'f_phone', req: 1, type: 'tel', inputmode: 'numeric', ph: 'ph_phone', auto: 'tel', max: 14 }, { id: 'email', l: 'f_email_opt', type: 'email', auto: 'email', max: 120 }, { id: 'password', l: 'f_password', req: 1, type: 'password', auto: 'new-password', max: 64 }],
    vendor: [{ id: 'shop_name', l: 'f_shop', req: 1, max: 80 }, { id: 'owner_name', l: 'f_owner', req: 1, auto: 'name', max: 80 }, { id: 'phone', l: 'f_phone', req: 1, type: 'tel', inputmode: 'numeric', ph: 'ph_phone', max: 14 }, { id: 'email', l: 'f_email', req: 1, type: 'email', max: 120 }, { id: 'address', l: 'f_address', req: 1, type: 'textarea', max: 300 }, { id: 'password', l: 'f_password', req: 1, type: 'password', auto: 'new-password', max: 64 }],
    admin: [{ id: 'name', l: 'f_name', req: 1, max: 80 }, { id: 'phone', l: 'f_phone', req: 1, type: 'tel', inputmode: 'numeric', ph: 'ph_phone', max: 14 }, { id: 'email', l: 'f_email', req: 1, type: 'email', max: 120 }, { id: 'password', l: 'f_password', req: 1, type: 'password', auto: 'new-password', max: 64 }, { id: 'invite', l: 'f_invite', req: 1, type: 'password', max: 40 }]
  };
  var META = {
    customer: { reg: '/register.html', login: '/login.html', k: 'cust' },
    vendor: { reg: '/vendor-register.html', login: '/vendor-login.html', k: 'vend' },
    admin: { reg: '/ceo-register.html', login: '/ceo-login.html', k: 'ceo' }
  };
  function regPage(role) {
    var m = META[role];
    box('<div class="border border-neutral-200 rounded-2xl p-5 sm:p-7 shadow-sm"><h1 class="text-2xl font-extrabold">' + t(m.k + '_reg_t') + '</h1><p class="text-sm text-neutral-600 mt-1 mb-5">' + t(m.k + '_reg_s') + '</p>' +
      '<form data-form="reg" data-role="' + role + '" class="space-y-3.5" novalidate>' + FIELDS[role].map(Z.field).join('') + '<button class="btn btn-o w-full !py-3">' + t('create_account') + '</button></form>' +
      '<p class="text-sm text-center mt-4">' + t('have_account') + ' <a class="text-brand font-semibold underline" href="' + m.login + '">' + t('login') + '</a></p></div>');
  }
  function loginPage(role) {
    var m = META[role];
    box('<div class="border border-neutral-200 rounded-2xl p-5 sm:p-7 shadow-sm"><h1 class="text-2xl font-extrabold">' + t(m.k + '_login_t') + '</h1><p class="text-sm text-neutral-600 mt-1 mb-5">' + t(m.k + '_login_s') + '</p>' +
      '<form data-form="login" data-role="' + role + '" class="space-y-3.5" novalidate>' + Z.field({ id: 'identifier', l: 'f_ident', req: 1, auto: 'username', max: 120 }) + Z.field({ id: 'password', l: 'f_password', req: 1, type: 'password', auto: 'current-password', max: 64 }) + '<button class="btn btn-o w-full !py-3">' + t('login') + '</button></form>' +
      '<p class="text-sm text-center mt-4">' + t('no_account') + ' <a class="text-brand font-semibold underline" href="' + m.reg + '">' + t('register') + '</a></p></div>' +
      (role === 'customer' ? '<p class="text-xs text-center text-neutral-500 mt-4"><a class="underline hover:text-brand" href="/vendor-login.html">' + t('vend_login_t') + '</a></p>' : ''));
  }
  P.register = function () { regPage('customer'); };
  P.login = function () { loginPage('customer'); };
  P['vendor-register'] = function () { regPage('vendor'); };
  P['vendor-login'] = function () { loginPage('vendor'); };
  P['ceo-register'] = function () { regPage('admin'); };
  P['ceo-login'] = function () { loginPage('admin'); };

  Z.forms.reg = function (f) {
    var role = f.dataset.role, v = Z.formVals(f); v.role = role; v.phone = (v.phone || '').replace(/[\s-]/g, '');
    if (!/^01[3-9]\d{8}$/.test(v.phone)) return Z.err(t('e_phone'));
    if ((v.password || '').length < 6) return Z.err(t('e_pw'));
    var b = f.querySelector('button'); b.disabled = true;
    Z.api('register', v).then(function (r) {
      b.disabled = false; if (!r.ok) return Z.err(r.error || t('err_server'));
      if (role === 'vendor') return Z.popup({ msg: t('pop_vendor_pending') }).then(function () { Z.go('/vendor-login.html'); });
      Z.setUser(r.data.user); Z.popup({ msg: t('pop_login') }).then(function () { Z.go(Z.home(r.data.user)); });
    });
  };
  Z.forms.login = function (f) {
    var role = f.dataset.role, v = Z.formVals(f); if (!v.identifier || !v.password) return Z.err(t('e_login'));
    var b = f.querySelector('button'); b.disabled = true;
    Z.api('login', { role: role, identifier: v.identifier, password: v.password }).then(function (r) {
      b.disabled = false; if (!r.ok) return Z.err(r.error || t('err_server'));
      Z.setUser(r.data.user); var back = new URLSearchParams(location.search).get('next');
      Z.popup({ msg: t('pop_login') }).then(function () { Z.go((back && back.charAt(0) === '/' && back.charAt(1) !== '/') ? back : Z.home(r.data.user)); });
    });
  };

  /* ---------- customer account ---------- */
  var orderCard = function (o) {
    var pay = { Verified: 'pay_verified', Pending: 'pay_pending', Rejected: 'pay_rejected', 'Not Required': 'pay_na' }[o.payment_status] || 'pay_pending';
    return '<div class="border border-neutral-200 rounded-xl overflow-hidden"><div class="bg-black text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm"><span class="font-bold text-brand">' + e(o.id) + '</span><span>' + Z.date(o.created_at) + '</span></div><div class="p-4 space-y-4">' +
      (o.subs || []).map(function (s) {
        return '<div><div class="flex gap-2 overflow-x-auto no-scrollbar mb-3">' + (s.items || []).map(function (i) { return '<div class="flex items-center gap-2 text-sm shrink-0 border border-neutral-200 rounded-lg p-1.5 pr-3"><span class="w-10 h-10 rounded overflow-hidden bg-neutral-100 block">' + Z.img(i.image, i.name, 'w-full h-full object-cover') + '</span><span class="max-w-[160px]"><span class="block line-clamp-1">' + e(Z.lang === 'bn' && i.name_bn ? i.name_bn : i.name) + '</span><span class="block text-xs text-neutral-500">' + [i.size, i.color].filter(Boolean).map(e).join(' / ') + ' × ' + Z.n(i.qty) + '</span></span></div>'; }).join('') + '</div>' + Z.steps(s.status) + '</div>';
      }).join('') +
      '<div class="flex flex-wrap justify-between gap-2 text-sm border-t border-neutral-200 pt-3"><span>' + t('payment') + ': <b>' + t(pay) + '</b></span><span>' + t('total') + ': <b class="text-brand">' + Z.tk(o.total) + '</b></span></div></div></div>';
  };
  Z.orderCard = orderCard;
  P.account = function () {
    var u = Z.user(), tab = (location.hash || '').replace('#', '') || (u ? 'orders' : 'track');
    return (u ? Z.guard('customer') : Promise.resolve(null)).then(function (me) {
      if (!me) { u = null; if (tab !== 'track') tab = 'track'; } else u = me;
      var tabs = u ? ['orders', 'address', 'profile', 'track'] : ['track'];
      var head = '<div class="flex gap-1 overflow-x-auto no-scrollbar border-b border-neutral-200 mb-5">' + tabs.map(function (k) { return '<a href="#' + k + '" class="px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 ' + (k === tab ? 'border-brand text-brand' : 'border-transparent hover:text-brand') + '">' + t('acc_' + k) + '</a>'; }).join('') + '</div>';
      $('#page').innerHTML = '<div class="max-w-4xl mx-auto px-3 py-6"><div class="flex items-center justify-between mb-4"><h1 class="text-xl sm:text-2xl font-extrabold">' + (u ? t('hello', { n: e(u.name) }) : t('nav_account')) + '</h1>' + (u ? '<button data-act="logout" class="btn btn-k !py-2">' + t('logout') + '</button>' : '<a href="/login.html?next=/account.html" class="btn btn-o !py-2">' + t('login') + '</a>') + '</div>' + head + '<div id="tabbody"><div class="py-10 text-center text-neutral-400">' + t('loading') + '</div></div></div>';
      var body = $('#tabbody');
      if (tab === 'orders') Z.api('my/orders').then(function (r) { body.innerHTML = r.ok && r.data.length ? '<div class="space-y-4">' + r.data.map(orderCard).join('') + '</div>' : Z.empty(t('no_orders'), '<a href="/products.html" class="btn btn-o">' + t('shop_now') + '</a>'); });
      else if (tab === 'address') body.innerHTML = '<form data-form="profile" class="space-y-3.5 max-w-lg">' + Z.field({ id: 'address', l: 'f_address', type: 'textarea', rows: 4, v: u.address, max: 300 }) + '<button class="btn btn-o">' + t('save') + '</button></form>';
      else if (tab === 'profile') body.innerHTML = '<form data-form="profile" class="space-y-3.5 max-w-lg">' + Z.field({ id: 'name', l: 'f_name', req: 1, v: u.name, max: 80 }) + '<label class="block"><span class="block text-sm font-medium mb-1">' + t('f_phone') + '</span><input class="inp bg-neutral-100" disabled value="' + e(u.phone || '') + '"></label>' + Z.field({ id: 'email', l: 'f_email_opt', type: 'email', v: u.email, max: 120 }) + '<button class="btn btn-o">' + t('save') + '</button></form>';
      else {
        var last = Z.LS.get('zrz_last', {});
        body.innerHTML = '<form data-form="track" class="grid sm:grid-cols-3 gap-3 items-end max-w-3xl">' + Z.field({ id: 'oid', l: 'order_id', req: 1, v: last.id || '', max: 30 }) + Z.field({ id: 'tphone', l: 'f_phone', req: 1, type: 'tel', v: last.phone || '', max: 14 }) + '<button class="btn btn-o !py-2.5">' + t('track_order') + '</button></form><div id="trk" class="mt-5"></div>';
        if (last.id) Z.forms.track($('[data-form=track]'));
      }
    });
  };
  Z.forms.profile = function (f) {
    var v = Z.formVals(f); Z.api('customer/update', v).then(function (r) { if (!r.ok) return Z.err(r.error); Z.setUser(r.data); Z.popup({ msg: t('pop_saved') }); });
  };
  Z.forms.track = function (f) {
    var v = Z.formVals(f); var trk = $('#trk'); trk.innerHTML = '<div class="text-neutral-400 py-4">' + t('loading') + '</div>';
    Z.api('track', { id: v.oid.toUpperCase(), phone: v.tphone.replace(/[\s-]/g, '') }).then(function (r) { trk.innerHTML = r.ok ? orderCard(r.data) : '<p class="text-sm bg-neutral-100 rounded-lg p-4">' + e(r.error || t('not_found')) + '</p>'; });
  };
  window.addEventListener('hashchange', function () { if (document.body.dataset.page === 'account') P.account(); });
})();
