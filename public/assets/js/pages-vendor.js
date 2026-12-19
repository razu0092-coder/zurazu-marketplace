/* ZURAZU vendor panel: products (add/edit/delete + Drive image upload) and order tracker */
(function () {
  'use strict';
  var Z = window.Z, P = Z.P, $ = Z.$, $$ = Z.$$, e = Z.esc, t = Z.t;
  var page = function (h) { $('#page').innerHTML = '<div class="max-w-6xl mx-auto px-3 py-5">' + h + '</div>'; };
  var gate = function () {
    return Z.guard('vendor').then(function (me) {
      if (!me) { $('#page').innerHTML = '<div class="max-w-md mx-auto px-3 py-14 text-center"><p class="mb-4">' + t('vend_need_login') + '</p><a class="btn btn-o" href="/vendor-login.html">' + t('login') + '</a></div>'; }
      return me;
    });
  };
  var bar = function (me, active) {
    return '<div class="bg-black text-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 mb-5"><div><div class="logo text-brand text-xl">' + e(me.shop_name || me.name) + '</div><div class="text-xs text-neutral-300">' + t('vendor_panel') + '</div></div><div class="flex items-center gap-1 text-sm">' +
      [['/vendor-products.html', 'vp_products'], ['/vendor-orders.html', 'vp_orders']].map(function (l) { return '<a href="' + l[0] + '" class="px-3 py-1.5 rounded-md ' + (active === l[0] ? 'bg-brand text-white' : 'hover:text-brand') + '">' + t(l[1]) + '</a>'; }).join('') + '<button data-act="logout" class="px-3 py-1.5 rounded-md border border-white/40 hover:border-brand hover:text-brand">' + t('logout') + '</button></div></div>';
  };

  /* ---------------- products ---------------- */
  P['vendor-products'] = function () {
    return gate().then(function (me) {
      if (!me) return;
      return Z.api('vendor/products').then(function (r) {
        var list = r.ok ? r.data : []; Z.st.vp = list; if (!r.ok) Z.err(r.error);
        var low = list.filter(function (p) { return +p.stock <= 5; }).length;
        var stat = function (v, l) { return '<div class="border border-neutral-200 rounded-xl p-3 text-center"><div class="text-2xl font-extrabold text-brand">' + Z.n(v) + '</div><div class="text-xs text-neutral-600">' + t(l) + '</div></div>'; };
        page(bar(me, '/vendor-products.html') + '<div class="grid grid-cols-3 gap-3 mb-5">' + stat(list.length, 'vp_total') + stat(list.filter(function (p) { return p.status === 'active'; }).length, 'vp_active') + stat(low, 'vp_low') + '</div>' +
          '<div class="flex items-center justify-between mb-3"><h2 class="font-bold text-lg">' + t('vp_products') + '</h2><button data-act="vnew" class="btn btn-o">+ ' + t('add_product') + '</button></div>' +
          (list.length ? '<div class="space-y-2.5">' + list.map(function (p) {
            var nm = p.name;
            return '<div class="flex gap-3 items-center border border-neutral-200 rounded-xl p-2.5"><div class="w-16 h-16 rounded-lg overflow-hidden bg-neutral-100 shrink-0">' + Z.img(p.images[0], nm, 'w-full h-full object-cover') + '</div><div class="flex-1 min-w-0"><div class="font-semibold text-sm line-clamp-1">' + e(nm) + '</div><div class="text-xs text-neutral-600">' + e(p.category) + ' · ' + t('stock') + ': <b class="' + (+p.stock <= 5 ? 'text-brand' : '') + '">' + Z.n(p.stock) + '</b> · ' + (p.status === 'active' ? t('vp_active') : t('hidden')) + '</div><div class="text-brand font-bold text-sm">' + Z.tk(p.price) + '</div></div><div class="flex flex-col sm:flex-row gap-1.5"><button data-act="vedit" data-id="' + e(p.id) + '" class="btn btn-k !py-1.5 !px-3 text-xs">' + t('edit') + '</button><button data-act="vdel" data-id="' + e(p.id) + '" class="btn btn-w !py-1.5 !px-3 text-xs">' + t('delete') + '</button></div></div>';
          }).join('') + '</div>' : Z.empty(t('vp_empty'))) + '<div id="vmodal"></div>');
      });
    });
  };
  var chip = function (act, label) { return '<button type="button" data-act="' + act + '" data-v="' + label + '" class="chip">' + label + '</button>'; };
  function imgsHTML() {
    var a = Z.st.vimgs || [];
    return a.map(function (u, i) { return '<div class="relative w-20 h-20 rounded-lg overflow-hidden border ' + (i === 0 ? 'border-brand border-2' : 'border-neutral-300') + '">' + Z.img(u, 'Z', 'w-full h-full object-cover') + (i === 0 ? '<span class="absolute bottom-0 inset-x-0 bg-brand text-white text-[10px] text-center">' + t('main_img') + '</span>' : '<button type="button" data-act="vmain" data-i="' + i + '" class="absolute bottom-0 inset-x-0 bg-black/70 text-white text-[10px]">' + t('make_main') + '</button>') + '<button type="button" data-act="vrmimg" data-i="' + i + '" class="absolute top-0 right-0 bg-black text-white w-5 h-5 text-xs leading-none" aria-label="remove">×</button></div>'; }).join('');
  }
  function openForm(p) {
    p = p || { status: 'active', images: [], flash: false }; Z.st.vimgs = (p.images || []).slice(); Z.st.vedit = p.id || '';
    var cats = (Z.data.categories || []).map(function (c) { return '<option value="' + e(c.name) + '" ' + (p.category === c.name ? 'selected' : '') + '>' + e(c.name) + '</option>'; }).join('');
    $('#vmodal').innerHTML = '<div class="fixed inset-0 z-[90] bg-black/60 overflow-y-auto p-3 sm:p-6"><form data-form="vsave" class="bg-white rounded-xl max-w-2xl mx-auto p-4 sm:p-6 space-y-3.5" novalidate><div class="flex items-center justify-between"><h3 class="text-lg font-bold">' + (p.id ? t('edit_product') : t('add_product')) + '</h3><button type="button" data-act="vclose" class="text-2xl px-2" aria-label="Close">×</button></div>' +
      Z.field({ id: 'name', l: 'pf_name', req: 1, v: p.name, max: 120 }) + Z.field({ id: 'name_bn', l: 'pf_name_bn', v: p.name_bn, max: 120 }) +
      '<div class="grid sm:grid-cols-2 gap-3"><label class="block"><span class="block text-sm font-medium mb-1">' + t('category') + ' <span class="text-brand">*</span></span><select id="category" name="category" class="inp">' + cats + '</select></label>' + Z.field({ id: 'stock', l: 'stock', req: 1, type: 'number', inputmode: 'numeric', v: p.stock == null ? '' : p.stock }) + '</div>' +
      '<div class="grid sm:grid-cols-2 gap-3">' + Z.field({ id: 'price', l: 'pf_price', req: 1, type: 'number', inputmode: 'numeric', v: p.price }) + Z.field({ id: 'old_price', l: 'pf_old', type: 'number', inputmode: 'numeric', v: p.old_price || '' }) + '</div>' +
      '<div>' + Z.field({ id: 'sizes', l: 'pf_sizes', v: (p.sizes || []).join(', '), ph: 'ph_sizes' }) + '<div class="flex flex-wrap gap-1.5 mt-1.5">' + ['S', 'M', 'L', 'XL', 'XXL'].map(function (s) { return chip('vaddsize', s); }).join('') + '</div></div>' + Z.field({ id: 'colors', l: 'pf_colors', v: (p.colors || []).join(', '), ph: 'ph_colors' }) +
      Z.field({ id: 'description', l: 'pf_desc', type: 'textarea', rows: 4, v: p.description, max: 2000 }) + Z.field({ id: 'description_bn', l: 'pf_desc_bn', type: 'textarea', rows: 3, v: p.description_bn, max: 2000 }) +
      '<div><div class="text-sm font-medium mb-1">' + t('pf_images') + '</div><div id="vimgs" class="flex flex-wrap gap-2 mb-2">' + imgsHTML() + '</div><div class="flex flex-wrap items-center gap-2"><label class="btn btn-k !py-2 cursor-pointer"><input id="vfile" data-chg="vupload" type="file" accept="image/*" multiple class="hidden">' + t('upload_img') + '</label><span id="vupmsg" class="text-xs text-neutral-500">' + t('upload_hint') + '</span></div><div class="flex gap-2 mt-2"><input id="vurl" class="inp !py-2" placeholder="' + e(t('paste_url')) + '"><button type="button" data-act="vaddurl" class="btn btn-w !py-2">' + t('add') + '</button></div></div>' +
      '<div class="grid sm:grid-cols-2 gap-3 items-end"><label class="block"><span class="block text-sm font-medium mb-1">' + t('status') + '</span><select id="status" name="status" class="inp"><option value="active" ' + (p.status === 'active' ? 'selected' : '') + '>' + t('vp_active') + '</option><option value="hidden" ' + (p.status === 'hidden' ? 'selected' : '') + '>' + t('hidden') + '</option></select></label><label class="flex items-center gap-2 text-sm pb-2.5"><input id="flash" name="flash" type="checkbox" ' + (p.flash ? 'checked' : '') + ' class="accent-[#FF8A00] w-4 h-4"> ' + t('pf_flash') + '</label></div>' +
      '<div class="flex gap-2 justify-end pt-2"><button type="button" data-act="vclose" class="btn btn-k">' + t('cancel') + '</button><button id="vsavebtn" class="btn btn-o min-w-[120px]">' + t('save') + '</button></div></form></div>';
  }
  Z.acts.vnew = function () { openForm(null); };
  Z.acts.vedit = function (el) { openForm((Z.st.vp || []).filter(function (p) { return p.id === el.dataset.id; })[0]); };
  Z.acts.vclose = function () { $('#vmodal').innerHTML = ''; };
  Z.acts.vaddsize = function (el) { var i = $('#sizes'), a = i.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean), v = el.dataset.v; var k = a.indexOf(v); if (k > -1) a.splice(k, 1); else a.push(v); i.value = a.join(', '); };
  Z.acts.vmain = function (el) { var a = Z.st.vimgs, i = +el.dataset.i, x = a.splice(i, 1)[0]; a.unshift(x); $('#vimgs').innerHTML = imgsHTML(); };
  Z.acts.vrmimg = function (el) { Z.st.vimgs.splice(+el.dataset.i, 1); $('#vimgs').innerHTML = imgsHTML(); };
  Z.acts.vaddurl = function () { var i = $('#vurl'), u = Z.imgUrl(i.value); if (!u) return Z.err(t('e_url')); if (Z.st.vimgs.length >= 6) return Z.err(t('e_max_img')); Z.st.vimgs.push(i.value.trim()); i.value = ''; $('#vimgs').innerHTML = imgsHTML(); };
  function shrink(file, max) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () { var s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.85).split(',')[1]); };
      img.onerror = function () { rej(new Error('bad image')); }; img.src = url;
    });
  }
  Z.chg.vupload = function (el) {
    var files = Array.prototype.slice.call(el.files), msg = $('#vupmsg'), chain = Promise.resolve();
    files.forEach(function (f, i) {
      chain = chain.then(function () {
        if (Z.st.vimgs.length >= 6) return;
        msg.textContent = t('uploading', { i: Z.n(i + 1), n: Z.n(files.length) });
        return shrink(f, 1100).then(function (b64) { return Z.api('upload', { name: f.name, mime: 'image/jpeg', data: b64 }); }).then(function (r) {
          if (!r.ok) throw new Error(r.error); Z.st.vimgs.push(r.data.url); $('#vimgs').innerHTML = imgsHTML();
        });
      });
    });
    chain.then(function () { msg.textContent = t('upload_done'); el.value = ''; }).catch(function (x) { msg.textContent = ''; Z.err(x.message || t('err_server')); });
  };
  Z.forms.vsave = function (f) {
    var v = Z.formVals(f), list = function (s) { return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
    if (!v.name || !(+v.price > 0) || v.stock === '' || +v.stock < 0) return Z.err(t('e_product'));
    var body = { id: Z.st.vedit, name: v.name, name_bn: v.name_bn, category: v.category, price: +v.price, old_price: +v.old_price || 0, stock: Math.floor(+v.stock), sizes: list(v.sizes), colors: list(v.colors), description: v.description, description_bn: v.description_bn, images: Z.st.vimgs, status: v.status, flash: !!v.flash };
    var b = $('#vsavebtn'); b.disabled = true;
    Z.api('vendor/product', body).then(function (r) { b.disabled = false; if (!r.ok) return Z.err(r.error); try { sessionStorage.removeItem('zrz_cat'); } catch (x) { } Z.popup({ msg: t('pop_product_saved') }).then(function () { P['vendor-products'](); }); });
  };
  Z.acts.vdel = function (el) {
    var p = (Z.st.vp || []).filter(function (x) { return x.id === el.dataset.id; })[0]; if (!p) return;
    Z.popup({ type: 'ask', msg: t('confirm_delete', { n: e(p.name) }), btn: t('delete'), cancel: true }).then(function (ok) {
      if (!ok) return; Z.api('vendor/product/delete', { id: p.id }).then(function (r) { if (!r.ok) return Z.err(r.error); try { sessionStorage.removeItem('zrz_cat'); } catch (x) { } P['vendor-products'](); });
    });
  };

  /* ---------------- orders ---------------- */
  var STAT = ['Order Received', 'Confirmed', 'Processing', 'Shipped', 'Delivery Confirmation'];
  P['vendor-orders'] = function () {
    return gate().then(function (me) {
      if (!me) return;
      return Z.api('vendor/orders').then(function (r) {
        var list = r.ok ? r.data : []; if (!r.ok) Z.err(r.error); Z.st.vo = list; var f = Z.st.vof || 'all';
        var tabs = ['all'].concat(STAT);
        var shown = list.filter(function (o) { return f === 'all' || o.status === f; });
        page(bar(me, '/vendor-orders.html') + '<div class="flex gap-1.5 overflow-x-auto no-scrollbar mb-4">' + tabs.map(function (s) { var n = s === 'all' ? list.length : list.filter(function (o) { return o.status === s; }).length; return '<button data-act="vof" data-s="' + e(s) + '" class="chip whitespace-nowrap ' + (s === f ? 'chip-on' : '') + '">' + (s === 'all' ? t('all') : Z.statusName(s)) + ' (' + Z.n(n) + ')</button>'; }).join('') + '</div>' +
          (shown.length ? '<div class="space-y-4">' + shown.map(function (o) {
            var cur = STAT.indexOf(o.status), pay = o.payment_status, ok = pay === 'Verified' || pay === 'Not Required';
            var opts = STAT.slice(cur + 1).map(function (s) { return '<option value="' + e(s) + '">' + Z.statusName(s) + '</option>'; }).join('');
            return '<div class="border border-neutral-200 rounded-xl overflow-hidden"><div class="bg-black text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm"><span class="font-bold text-brand">' + e(o.order_id) + '</span><span>' + Z.date(o.created_at) + '</span></div><div class="p-4 space-y-3">' +
              '<div class="grid sm:grid-cols-2 gap-3 text-sm"><div><div class="text-xs text-neutral-500">' + t('customer') + '</div><b>' + e(o.name) + '</b> · ' + e(o.phone) + '<div class="text-neutral-700">' + e(o.address) + '</div></div><div><div class="text-xs text-neutral-500">' + t('payment') + '</div>' + (o.bkash_number ? 'bKash: <b>' + e(o.bkash_number) + '</b><br>TrxID: <b>' + e(o.trx_id) + '</b><br>' : '') + '<span class="inline-block mt-1 px-2 py-0.5 rounded text-xs font-bold ' + (ok ? 'bg-brand text-white' : 'bg-black text-white') + '">' + t({ Verified: 'pay_verified', Pending: 'pay_pending', Rejected: 'pay_rejected', 'Not Required': 'pay_na' }[pay] || 'pay_pending') + '</span></div></div>' +
              '<div class="space-y-1">' + o.items.map(function (i) { return '<div class="flex items-center gap-2 text-sm"><span class="w-10 h-10 rounded overflow-hidden bg-neutral-100 block shrink-0">' + Z.img(i.image, i.name, 'w-full h-full object-cover') + '</span><span class="flex-1 min-w-0 line-clamp-1">' + e(i.name) + ' <span class="text-xs text-neutral-500">' + [i.size, i.color].filter(Boolean).map(e).join(' / ') + '</span></span><span>× ' + Z.n(i.qty) + '</span><b>' + Z.tk(i.price * i.qty) + '</b></div>'; }).join('') + '</div>' + Z.steps(o.status) +
              '<div class="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3"><span class="text-sm">' + t('subtotal') + ': <b class="text-brand">' + Z.tk(o.subtotal) + '</b></span>' + (opts ? '<div class="flex gap-2"><select id="ns-' + e(o.id) + '" class="inp !py-2 !w-auto">' + opts + '</select><button data-act="vstatus" data-id="' + e(o.id) + '" class="btn btn-o !py-2">' + t('update_status') + '</button></div>' : '<span class="text-sm font-semibold text-brand">' + t('completed') + '</span>') + '</div>' + (!ok && opts ? '<p class="text-xs text-neutral-500">' + t('wait_payment') + '</p>' : '') + '</div></div>';
          }).join('') + '</div>' : Z.empty(t('no_orders'))));
      });
    });
  };
  Z.acts.vof = function (el) { Z.st.vof = el.dataset.s; P['vendor-orders'](); };
  Z.acts.vstatus = function (el) {
    var id = el.dataset.id, s = $('[id="ns-' + id + '"]').value;
    Z.api('vendor/order-status', { id: id, status: s }).then(function (r) { if (!r.ok) return Z.err(r.error); Z.popup({ msg: t('pop_status') }).then(function () { P['vendor-orders'](); }); });
  };
})();
