/* ZURAZU CEO control panel */
(function () {
  'use strict';
  var Z = window.Z, P = Z.P, $ = Z.$, e = Z.esc, t = Z.t;
  var STAT = ['Order Received', 'Confirmed', 'Processing', 'Shipped', 'Delivery Confirmation'];
  var badge = function (txt, on) { return '<span class="inline-block px-2 py-0.5 rounded text-xs font-bold ' + (on ? 'bg-brand text-white' : 'bg-black text-white') + '">' + txt + '</span>'; };
  var th = function (a) { return '<thead class="bg-black text-white text-left"><tr>' + a.map(function (k) { return '<th class="px-3 py-2.5 font-semibold whitespace-nowrap">' + t(k) + '</th>'; }).join('') + '</tr></thead>'; };
  var table = function (head, rows) { return '<div class="overflow-x-auto border border-neutral-200 rounded-xl"><table class="w-full text-sm">' + th(head) + '<tbody class="divide-y divide-neutral-200">' + rows + '</tbody></table></div>'; };

  P['ceo-panel'] = function () {
    return Z.guard('admin').then(function (me) {
      if (!me) { $('#page').innerHTML = '<div class="max-w-md mx-auto px-3 py-14 text-center"><p class="mb-4">' + t('ceo_need_login') + '</p><a class="btn btn-o" href="/ceo-login.html">' + t('login') + '</a></div>'; return; }
      return Z.api('admin/summary').then(function (r) {
        if (!r.ok) return Z.err(r.error);
        var D = Z.st.adm = r.data, tab = Z.st.admtab || 'overview', S = D.stats;
        var tabs = ['overview', 'vendors', 'orders', 'products', 'categories', 'customers', 'messages'];
        var card = function (v, l) { return '<div class="border border-neutral-200 rounded-xl p-4"><div class="text-2xl sm:text-3xl font-extrabold text-brand">' + v + '</div><div class="text-xs sm:text-sm text-neutral-600 mt-1">' + t(l) + '</div></div>'; };
        var body = '';
        if (tab === 'overview') {
          body = '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">' + card(Z.n(S.orders), 'ad_orders') + card(Z.n(S.vendors) + ' / ' + Z.n(S.max_vendors), 'ad_vendors') + card(Z.n(S.customers), 'ad_customers') + card(Z.tk(S.revenue), 'ad_revenue') +
            card(Z.n(S.pending_vendors), 'ad_pending_v') + card(Z.n(S.pending_payments), 'ad_pending_p') + card(Z.n(S.products), 'ad_products') + card(Z.tk(S.delivery_fees), 'ad_fees') + '</div><p class="text-xs text-neutral-500 mt-3">' + t('ad_rev_note') + '</p>';
        } else if (tab === 'vendors') {
          body = table(['shop', 'f_owner', 'f_phone', 'status', 'actions'], D.vendors.map(function (v) {
            var b = function (s, k) { return v.status === s ? '' : '<button data-act="advs" data-id="' + e(v.id) + '" data-s="' + s + '" class="btn ' + (s === 'approved' ? 'btn-o' : 'btn-k') + ' !py-1 !px-2.5 text-xs">' + t(k) + '</button>'; };
            return '<tr><td class="px-3 py-2.5"><b>' + e(v.shop_name) + '</b><div class="text-xs text-neutral-500">' + e(v.id) + ' · ' + e(v.email) + '</div></td><td class="px-3 py-2.5">' + e(v.owner_name) + '</td><td class="px-3 py-2.5">' + e(v.phone) + '</td><td class="px-3 py-2.5">' + badge(t('vs_' + v.status), v.status === 'approved') + '</td><td class="px-3 py-2.5"><div class="flex gap-1.5">' + b('approved', 'approve') + b('blocked', 'block') + '</div></td></tr>';
          }).join('') || '<tr><td colspan="5" class="p-6 text-center text-neutral-500">' + t('no_data') + '</td></tr>');
        } else if (tab === 'orders') {
          body = '<div class="space-y-3">' + (D.orders.map(function (o) {
            var pb = function (s, k) { return o.payment_status === s ? '' : '<button data-act="adpay" data-id="' + e(o.id) + '" data-s="' + s + '" class="btn ' + (s === 'Verified' ? 'btn-o' : 'btn-k') + ' !py-1 !px-2.5 text-xs">' + t(k) + '</button>'; };
            return '<div class="border border-neutral-200 rounded-xl p-3 text-sm space-y-2"><div class="flex flex-wrap justify-between gap-2"><b class="text-brand">' + e(o.id) + '</b><span class="text-neutral-500">' + Z.date(o.created_at) + '</span></div><div>' + e(o.name) + ' · ' + e(o.phone) + '<div class="text-neutral-600">' + e(o.address) + '</div></div>' +
              '<div class="flex flex-wrap items-center gap-2"><span>' + t('total') + ': <b>' + Z.tk(o.total) + '</b></span>' + (o.bkash_number ? '<span>bKash <b>' + e(o.bkash_number) + '</b> · TrxID <b>' + e(o.trx_id) + '</b></span>' : '') + badge(t({ Verified: 'pay_verified', Pending: 'pay_pending', Rejected: 'pay_rejected', 'Not Required': 'pay_na' }[o.payment_status] || 'pay_pending'), o.payment_status === 'Verified') + (o.payment_status === 'Not Required' ? '' : pb('Verified', 'verify') + pb('Rejected', 'reject')) + '</div>' +
              (o.subs || []).map(function (s) { return '<div class="flex flex-wrap items-center justify-between gap-2 bg-neutral-100 rounded-lg px-3 py-2"><span>' + e(s.vendor_name || s.vendor_id) + ' · ' + Z.tk(s.subtotal) + '</span><select data-chg="adst" data-id="' + e(s.id) + '" class="inp !py-1 !w-auto text-xs">' + STAT.map(function (x) { return '<option value="' + e(x) + '" ' + (x === s.status ? 'selected' : '') + '>' + Z.statusName(x) + '</option>'; }).join('') + '</select></div>'; }).join('') + '</div>';
          }).join('') || Z.empty(t('no_orders'))) + '</div>';
        } else if (tab === 'products') {
          body = table(['product', 'shop', 'price', 'stock', 'status', 'actions'], D.products.map(function (p) {
            return '<tr><td class="px-3 py-2"><div class="flex items-center gap-2"><span class="w-10 h-10 rounded overflow-hidden bg-neutral-100 block shrink-0">' + Z.img(p.images[0], p.name, 'w-full h-full object-cover') + '</span><span class="line-clamp-2 max-w-[220px]">' + e(p.name) + '</span></div></td><td class="px-3 py-2">' + e(p.vendor_name || p.vendor_id) + '</td><td class="px-3 py-2">' + Z.tk(p.price) + '</td><td class="px-3 py-2">' + Z.n(p.stock) + '</td><td class="px-3 py-2">' + badge(p.status === 'active' ? t('vp_active') : t('hidden'), p.status === 'active') + '</td><td class="px-3 py-2"><div class="flex gap-1.5"><button data-act="adph" data-id="' + e(p.id) + '" data-s="' + (p.status === 'active' ? 'hidden' : 'active') + '" class="btn btn-k !py-1 !px-2.5 text-xs">' + t(p.status === 'active' ? 'hide' : 'show') + '</button><button data-act="adpd" data-id="' + e(p.id) + '" class="btn btn-w !py-1 !px-2.5 text-xs">' + t('delete') + '</button></div></td></tr>';
          }).join('') || '<tr><td colspan="6" class="p-6 text-center text-neutral-500">' + t('no_data') + '</td></tr>');
        } else if (tab === 'categories') {
          var cf = function (c) {
            var inp = function (n, l, v, cls, ty) { return '<label class="block ' + cls + '"><span class="block text-xs font-medium mb-1">' + t(l) + '</span><input data-nosnap name="' + n + '" type="' + (ty || 'text') + '" value="' + e(v) + '" class="inp !py-2" maxlength="' + (n === 'image' ? 500 : 60) + '"' + (n === 'name' ? ' required' : '') + '></label>'; };
            return '<form data-form="adcat" data-id="' + e(c.id || '') + '" class="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end border ' + (c.id ? 'border-neutral-200' : 'border-brand border-2') + ' rounded-xl p-3" novalidate>' + inp('name', 'cat_name', c.name || '', 'col-span-2 sm:col-span-3') + inp('name_bn', 'cat_name_bn', c.name_bn || '', 'col-span-2 sm:col-span-3') + inp('sort', 'cat_order', c.sort == null ? '' : c.sort, 'sm:col-span-1', 'number') + inp('image', 'cat_image', c.image || '', 'col-span-2 sm:col-span-3') +
              '<div class="col-span-2 sm:col-span-2 flex gap-1.5 items-center">' + '<button class="btn ' + (c.id ? 'btn-k' : 'btn-o') + ' !py-2 !px-3 flex-1">' + t(c.id ? 'save' : 'add') + '</button>' + (c.id ? '<button type="button" data-act="adcatdel" data-id="' + e(c.id) + '" class="btn btn-w !py-2 !px-3" aria-label="' + t('delete') + '">×</button>' : '') + '</div>' + (c.id ? '<div class="col-span-2 sm:col-span-12 text-xs text-neutral-500 -mt-1">' + t('n_products', { n: Z.n(c.products) }) + '</div>' : '') + '</form>';
          };
          body = '<h3 class="font-bold mb-2">' + t('cat_add') + '</h3><div class="mb-5">' + cf({}) + '</div><p class="text-xs text-neutral-500 mb-3">' + t('cat_rename_note') + '</p><div class="space-y-2.5">' + (D.categories.map(cf).join('') || Z.empty(t('no_data'))) + '</div>';
        } else if (tab === 'customers') {
          body = table(['f_name', 'f_phone', 'f_email', 'joined'], D.customers.map(function (c) { return '<tr><td class="px-3 py-2.5">' + e(c.name) + '</td><td class="px-3 py-2.5">' + e(c.phone) + '</td><td class="px-3 py-2.5">' + e(c.email || '—') + '</td><td class="px-3 py-2.5">' + Z.date(c.created_at) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="p-6 text-center text-neutral-500">' + t('no_data') + '</td></tr>');
        } else {
          body = '<div class="space-y-2.5">' + (D.messages.map(function (m) { return '<div class="border border-neutral-200 rounded-xl p-3 text-sm"><div class="flex justify-between gap-2"><b>' + e(m.name) + '</b><span class="text-neutral-500">' + Z.date(m.created_at) + '</span></div><div class="text-brand text-xs">' + e(m.email) + '</div><p class="mt-1 whitespace-pre-line">' + e(m.message) + '</p></div>'; }).join('') || Z.empty(t('no_data'))) + '</div>';
        }
        $('#page').innerHTML = '<div class="max-w-7xl mx-auto px-3 py-5"><div class="bg-black text-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 mb-5"><div><div class="logo text-brand text-xl">' + t('ceo_panel') + '</div><div class="text-xs text-neutral-300">' + e(me.name) + '</div></div><button data-act="logout" class="px-3 py-1.5 rounded-md border border-white/40 hover:border-brand hover:text-brand text-sm">' + t('logout') + '</button></div>' +
          '<div class="flex gap-1 overflow-x-auto no-scrollbar border-b border-neutral-200 mb-5">' + tabs.map(function (k) { return '<button data-act="adtab" data-k="' + k + '" class="px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 ' + (k === tab ? 'border-brand text-brand' : 'border-transparent hover:text-brand') + '">' + t('adt_' + k) + '</button>'; }).join('') + '</div>' + body + '</div>';
      });
    });
  };
  var reload = function (r) { if (!r.ok) return Z.err(r.error); try { sessionStorage.removeItem('zrz_cat'); } catch (x) { } return P['ceo-panel'](); };
  Z.forms.adcat = function (f) {
    var v = Z.formVals(f); if (!v.name) return Z.err(t('e_catname'));
    Z.api('admin/category', { id: f.dataset.id, name: v.name, name_bn: v.name_bn, sort: v.sort, image: v.image }).then(function (r) {
      if (!r.ok) return Z.err(r.error);
      Z.popup({ msg: r.data && r.data.renamed ? t('pop_cat_renamed') : t('pop_cat_saved') }).then(function () { reload(r); });
    });
  };
  Z.acts.adcatdel = function (el) {
    Z.popup({ type: 'ask', msg: t('confirm_delete_cat'), btn: t('delete'), cancel: true }).then(function (ok) { if (ok) Z.api('admin/category-delete', { id: el.dataset.id }).then(reload); });
  };
  Z.acts.adtab = function (el) { Z.st.admtab = el.dataset.k; P['ceo-panel'](); };
  Z.acts.advs = function (el) { Z.api('admin/vendor-status', { id: el.dataset.id, status: el.dataset.s }).then(reload); };
  Z.acts.adpay = function (el) { Z.api('admin/payment', { id: el.dataset.id, status: el.dataset.s }).then(reload); };
  Z.chg.adst = function (el) { Z.api('admin/order-status', { id: el.dataset.id, status: el.value }).then(reload); };
  Z.acts.adph = function (el) { Z.api('admin/product-status', { id: el.dataset.id, status: el.dataset.s }).then(reload); };
  Z.acts.adpd = function (el) {
    Z.popup({ type: 'ask', msg: t('confirm_delete_gen'), btn: t('delete'), cancel: true }).then(function (ok) { if (ok) Z.api('admin/product-delete', { id: el.dataset.id }).then(reload); });
  };
})();
