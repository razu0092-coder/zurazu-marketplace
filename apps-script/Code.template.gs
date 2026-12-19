/**
 * ZURAZU backend - Google Apps Script (container-bound to your Google Sheet).
 * Google Sheets = database, Google Drive = product images.
 * Setup steps are in README.md. Run setup() once, then deploy as Web App.
 */

const TABS = {
  Config: ['key', 'value'],
  Categories: ['id', 'name', 'name_bn', 'image', 'sort'],
  Banners: ['id', 'image', 'title', 'subtitle', 'link', 'active'],
  Vendors: ['id', 'shop_name', 'owner_name', 'phone', 'email', 'address', 'hash', 'salt', 'status', 'created_at'],
  Customers: ['id', 'name', 'phone', 'email', 'address', 'hash', 'salt', 'created_at'],
  Admins: ['id', 'name', 'phone', 'email', 'hash', 'salt', 'created_at'],
  Products: ['id', 'vendor_id', 'name', 'name_bn', 'category', 'price', 'old_price', 'sizes', 'colors', 'stock', 'images', 'description', 'description_bn', 'rating', 'sold', 'flash', 'status', 'created_at'],
  Orders: ['id', 'created_at', 'customer_id', 'name', 'phone', 'address', 'bkash_number', 'trx_id', 'subtotal', 'discount', 'delivery', 'total', 'payment_status'],
  SubOrders: ['id', 'order_id', 'vendor_id', 'items', 'subtotal', 'status', 'updated_at'],
  Messages: ['id', 'name', 'email', 'message', 'created_at']
};
const TEXT_COLS = ['id', 'vendor_id', 'order_id', 'customer_id', 'phone', 'bkash_number', 'trx_id', 'created_at', 'updated_at', 'hash', 'salt', 'sizes', 'colors', 'images', 'sort'];
const STATUSES = ['Order Received', 'Confirmed', 'Processing', 'Shipped', 'Delivery Confirmation'];
const PUBLIC_CFG = ['DELIVERY_CHARGE', 'FREE_DELIVERY_MIN', 'BKASH_NUMBER', 'FIRST_ORDER_DISCOUNT', 'FLASH_END', 'CONTACT_PHONE', 'CONTACT_EMAIL', 'CONTACT_ADDRESS'];
const ROLE_SHEET = { customer: 'Customers', vendor: 'Vendors', admin: 'Admins' };
const DEMO = __DEMO__;

/* ------------------------------ entry points ------------------------------ */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.secret !== prop_('SECRET')) return out_({ ok: false, error: 'Forbidden' });
  try {
    if (p.action === 'catalog') return out_({ ok: true, data: catalog_() });
    return out_({ ok: false, error: 'Unknown action' });
  } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}
function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'Bad request' }); }
  if (req.secret !== prop_('SECRET')) return out_({ ok: false, error: 'Forbidden' });
  const fn = ACTIONS[req.action];
  if (!fn) return out_({ ok: false, error: 'Unknown action' });
  try { return out_({ ok: true, data: fn(req) }); }
  catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ------------------------------ sheet helpers ------------------------------ */
/** Uses the Sheet this script is attached to. Optional: set script property SHEET_ID to use another Sheet (needed if the script is standalone). */
function ss_() { const id = prop_('SHEET_ID'); return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet(); }
function sheet_(n) { const s = ss_().getSheetByName(n); if (!s) throw new Error('Sheet "' + n + '" is missing. Run setup() first.'); return s; }
function hdr_(s) { return s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0]; }
function rows_(n) {
  const s = sheet_(n), v = s.getDataRange().getValues();
  if (v.length < 2) return [];
  const h = v[0], res = [];
  for (let i = 1; i < v.length; i++) {
    const r = v[i]; if (r.every(function (c) { return c === ''; })) continue;
    const o = { _row: i + 1 }; for (let j = 0; j < h.length; j++) o[h[j]] = r[j]; res.push(o);
  }
  return res;
}
function append_(n, obj) { const s = sheet_(n); s.appendRow(hdr_(s).map(function (k) { return obj[k] === undefined ? '' : obj[k]; })); }
function update_(n, row, obj) { const s = sheet_(n), h = hdr_(s); Object.keys(obj).forEach(function (k) { const c = h.indexOf(k); if (c > -1) s.getRange(row, c + 1).setValue(obj[k]); }); }
function delete_(n, row) { sheet_(n).deleteRow(row); }
function lock_(fn) { const l = LockService.getScriptLock(); l.waitLock(25000); try { return fn(); } finally { l.releaseLock(); } }
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function now_() { return new Date().toISOString(); }
function num_(v, d) { const n = Number(v); return isNaN(n) || v === '' ? (d === undefined ? 0 : d) : n; }
function bool_(v) { return v === true || ['TRUE', '1', 'YES'].indexOf(String(v).toUpperCase()) > -1; }
function clean_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 200); }
function list_(v) { return (Array.isArray(v) ? v : String(v || '').split(',')).map(function (x) { return String(x).trim(); }).filter(Boolean); }
function index_(arr) { const m = {}; arr.forEach(function (r) { m[r.id] = r; }); return m; }
function cfg_() {
  const c = {}; rows_('Config').forEach(function (r) { c[r.key] = r.value; });
  if (c.BKASH_NUMBER !== undefined) { c.BKASH_NUMBER = String(c.BKASH_NUMBER); if (/^1\d{9}$/.test(c.BKASH_NUMBER)) c.BKASH_NUMBER = '0' + c.BKASH_NUMBER; }
  return c;
}
function normPhone_(p) { p = String(p || '').replace(/[\s\-]/g, ''); if (/^\+?880/.test(p)) p = '0' + p.replace(/^\+?880/, ''); if (/^1[3-9]\d{8}$/.test(p)) p = '0' + p; return p; }
function validPhone_(p) { return /^01[3-9]\d{8}$/.test(p); }
function rid_(prefix) { return prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(); }
function salt_() { return Utilities.getUuid().replace(/-/g, ''); }
function hash_(pw, salt) {
  let h = salt + ':' + pw;
  for (let i = 0; i < 400; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt));
  return h;
}

/* ------------------------------ public catalog ------------------------------ */
function mapProduct_(p, vname) {
  return {
    id: p.id, vendor_id: p.vendor_id, vendor: vname || '', name: p.name, name_bn: p.name_bn, category: p.category,
    price: num_(p.price), old_price: num_(p.old_price), sizes: list_(p.sizes), colors: list_(p.colors), stock: num_(p.stock),
    images: list_(p.images), description: p.description, description_bn: p.description_bn, rating: num_(p.rating), sold: num_(p.sold),
    flash: bool_(p.flash), status: String(p.status || 'active').toLowerCase(), created_at: p.created_at
  };
}
function catalog_() {
  const vend = {}; rows_('Vendors').forEach(function (v) { if (v.status === 'approved') vend[v.id] = v.shop_name; });
  const c = cfg_(), pub = {}; PUBLIC_CFG.forEach(function (k) { if (c[k] !== undefined) pub[k] = c[k]; });
  const cats = rows_('Categories').sort(function (a, b) { return num_(a.sort, 999) - num_(b.sort, 999); }).map(function (r) { return { id: r.id, name: String(r.name), name_bn: r.name_bn, image: r.image }; });
  return {
    config: pub, categories: cats,
    banners: rows_('Banners').filter(function (b) { return bool_(b.active); }).map(function (b) { return { id: b.id, image: b.image, title: b.title, subtitle: b.subtitle, link: b.link }; }),
    vendors: Object.keys(vend).map(function (id) { return { id: id, shop_name: vend[id] }; }),
    products: rows_('Products').filter(function (p) { return vend[p.vendor_id] && String(p.status || 'active').toLowerCase() === 'active'; }).map(function (p) { return mapProduct_(p, vend[p.vendor_id]); })
  };
}

/* ------------------------------ auth ------------------------------ */
function userOut_(role, r) { return { id: r.id, role: role, name: r.name || r.owner_name, shop_name: r.shop_name || '', phone: String(r.phone || ''), email: r.email || '', address: r.address || '' }; }
function register_(req) {
  const role = req.role; if (!ROLE_SHEET[role]) throw new Error('Invalid role');
  const phone = normPhone_(req.phone), pw = String(req.password || ''), email = clean_(req.email, 120).toLowerCase();
  if (!validPhone_(phone)) throw new Error('Please enter a valid phone number');
  if (pw.length < 6 || pw.length > 64) throw new Error('Password must be at least 6 characters');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new Error('Please enter a valid email address');
  return lock_(function () {
    const sn = ROLE_SHEET[role], ex = rows_(sn);
    if (ex.some(function (r) { return normPhone_(r.phone) === phone; })) throw new Error('This phone number is already registered');
    if (email && ex.some(function (r) { return String(r.email).toLowerCase() === email; })) throw new Error('This email is already registered');
    const salt = salt_(), h = hash_(pw, salt), c = cfg_();
    if (role === 'customer') {
      const name = clean_(req.name, 80); if (!name) throw new Error('Please enter your name');
      const r = { id: rid_('C'), name: name, phone: phone, email: email, address: '', hash: h, salt: salt, created_at: now_() };
      append_('Customers', r); return { user: userOut_('customer', r) };
    }
    if (role === 'vendor') {
      const max = num_(c.MAX_VENDORS, 15); if (ex.length >= max) throw new Error('Vendor registration is full (maximum ' + max + ' vendors).');
      const shop = clean_(req.shop_name, 80), owner = clean_(req.owner_name, 80), addr = clean_(req.address, 300);
      if (!shop || !owner || !addr || !email) throw new Error('Please fill in all required fields');
      let n = 0; ex.forEach(function (v) { n = Math.max(n, parseInt(String(v.id).replace(/\D/g, ''), 10) || 0); });
      append_('Vendors', { id: 'V' + ('00' + (n + 1)).slice(-3), shop_name: shop, owner_name: owner, phone: phone, email: email, address: addr, hash: h, salt: salt, status: 'pending', created_at: now_() });
      return { pending: true };
    }
    if (String(req.invite || '') !== String(c.CEO_INVITE_CODE || '#')) throw new Error('Invalid invite code');
    if (ex.length >= num_(c.MAX_ADMINS, 2)) throw new Error('CEO registration is closed');
    const name = clean_(req.name, 80); if (!name || !email) throw new Error('Please fill in all required fields');
    const r = { id: rid_('A'), name: name, phone: phone, email: email, hash: h, salt: salt, created_at: now_() };
    append_('Admins', r); return { user: userOut_('admin', r) };
  });
}
function login_(req) {
  const role = req.role; if (!ROLE_SHEET[role]) throw new Error('Invalid role');
  const ident = clean_(req.identifier, 120).toLowerCase(), ph = normPhone_(ident), pw = String(req.password || '');
  const r = rows_(ROLE_SHEET[role]).filter(function (x) { return (ident && String(x.email).toLowerCase() === ident) || (validPhone_(ph) && normPhone_(x.phone) === ph); })[0];
  const bad = new Error('Incorrect phone/email or password');
  if (!r) { hash_(pw, 'x'); throw bad; }
  if (hash_(pw, r.salt) !== r.hash) throw bad;
  if (role === 'vendor' && r.status === 'pending') throw new Error('Your vendor account is waiting for approval from ZURAZU.');
  if (role === 'vendor' && r.status !== 'approved') throw new Error('Your vendor account has been blocked. Please contact ZURAZU.');
  return { user: userOut_(role, r) };
}
function requireUser_(req, roles) {
  const u = req.user; roles = [].concat(roles);
  if (!u || roles.indexOf(u.role) < 0) throw new Error('Not allowed');
  const r = rows_(ROLE_SHEET[u.role]).filter(function (x) { return x.id === u.id; })[0];
  if (!r) throw new Error('Account not found');
  if (u.role === 'vendor' && r.status !== 'approved') throw new Error('Your vendor account is not active');
  r._role = u.role; return r;
}
function me_(req) { const r = requireUser_(req, ['customer', 'vendor', 'admin']); return userOut_(r._role, r); }
function customer_update_(req) {
  const r = requireUser_(req, 'customer'), o = {};
  if (req.name !== undefined) { o.name = clean_(req.name, 80); if (!o.name) throw new Error('Please enter your name'); }
  if (req.email !== undefined) { o.email = clean_(req.email, 120).toLowerCase(); if (o.email && !/^\S+@\S+\.\S+$/.test(o.email)) throw new Error('Please enter a valid email address'); }
  if (req.address !== undefined) o.address = clean_(req.address, 300);
  update_('Customers', r._row, o); return userOut_('customer', Object.assign({}, r, o));
}
function contact_(req) {
  const name = clean_(req.name, 80), email = clean_(req.email, 120), msg = clean_(req.message, 1000);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || msg.length < 5) throw new Error('Please enter your name, a valid email and a message.');
  append_('Messages', { id: rid_('M'), name: name, email: email, message: msg, created_at: now_() }); return {};
}

/* ------------------------------ orders ------------------------------ */
function orderId_() {
  const ex = {}; rows_('Orders').forEach(function (o) { ex[o.id] = 1; });
  for (let i = 0; i < 20; i++) {
    const id = 'ZR' + Utilities.formatDate(new Date(), 'Asia/Dhaka', 'yyMMdd') + '-' + Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(2, 6).toUpperCase();
    if (!ex[id]) return id;
  }
  return 'ZR' + Date.now();
}
function order_(req) {
  const items = Array.isArray(req.items) ? req.items : [];
  if (!items.length || items.length > 30) throw new Error('Your cart is empty');
  const name = clean_(req.name, 80), phone = normPhone_(req.phone), address = clean_(req.address, 300);
  if (!name) throw new Error('Please enter your full name');
  if (!validPhone_(phone)) throw new Error('Please enter a valid phone number');
  if (address.length < 8) throw new Error('Please enter your full address');
  return lock_(function () {
    const c = cfg_(), delCharge = num_(c.DELIVERY_CHARGE, 120), freeMin = num_(c.FREE_DELIVERY_MIN, 2000), discPct = num_(c.FIRST_ORDER_DISCOUNT, 10);
    const prods = index_(rows_('Products')), vends = index_(rows_('Vendors')), used = {}, lines = []; let sub = 0;
    items.forEach(function (it) {
      const p = prods[it.id];
      if (!p || String(p.status || 'active').toLowerCase() !== 'active' || !vends[p.vendor_id] || vends[p.vendor_id].status !== 'approved') throw new Error('A product in your cart is no longer available');
      const qty = Math.floor(num_(it.qty, 0)); if (qty < 1 || qty > 20) throw new Error('Invalid quantity');
      used[p.id] = (used[p.id] || 0) + qty; if (used[p.id] > num_(p.stock)) throw new Error('Not enough stock for ' + p.name);
      const sizes = list_(p.sizes), colors = list_(p.colors), size = clean_(it.size, 20), color = clean_(it.color, 30);
      if (sizes.length && sizes.indexOf(size) < 0) throw new Error('Please select a size for ' + p.name);
      if (colors.length && colors.indexOf(color) < 0) throw new Error('Please select a color for ' + p.name);
      const price = num_(p.price); sub += price * qty;
      lines.push({ p: p, qty: qty, size: size, color: color, price: price });
    });
    const delivery = (freeMin > 0 && sub >= freeMin) ? 0 : delCharge;
    let bk = '', trx = '';
    if (delivery > 0) {
      bk = normPhone_(req.bkash_number); trx = clean_(req.trx_id, 40).toUpperCase();
      if (!validPhone_(bk)) throw new Error('Please enter a valid bKash number');
      if (!/^[A-Z0-9]{8,20}$/.test(trx)) throw new Error('Please enter a valid bKash Transaction ID');
    }
    const orders = rows_('Orders');
    if (trx && orders.some(function (o) { return String(o.trx_id).toUpperCase() === trx; })) throw new Error('This Transaction ID has already been used');
    const prior = orders.some(function (o) { return normPhone_(o.phone) === phone; });
    const discount = (!prior && discPct > 0) ? Math.round(sub * discPct / 100) : 0, total = sub - discount + delivery, oid = orderId_(), t = now_();
    const u = req.user;
    append_('Orders', { id: oid, created_at: t, customer_id: (u && u.role === 'customer') ? u.id : '', name: name, phone: phone, address: address, bkash_number: bk, trx_id: trx, subtotal: sub, discount: discount, delivery: delivery, total: total, payment_status: delivery > 0 ? 'Pending' : 'Not Required' });
    const byV = {};
    lines.forEach(function (l) { (byV[l.p.vendor_id] = byV[l.p.vendor_id] || []).push({ id: l.p.id, name: l.p.name, name_bn: l.p.name_bn, image: list_(l.p.images)[0] || '', price: l.price, qty: l.qty, size: l.size, color: l.color }); });
    Object.keys(byV).forEach(function (vid) {
      const its = byV[vid], st = its.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
      append_('SubOrders', { id: oid + '-' + vid, order_id: oid, vendor_id: vid, items: JSON.stringify(its), subtotal: st, status: STATUSES[0], updated_at: t });
    });
    Object.keys(used).forEach(function (pid) { update_('Products', prods[pid]._row, { stock: num_(prods[pid].stock) - used[pid] }); });
    return { order_id: oid, total: total, delivery: delivery, discount: discount };
  });
}
function subOut_(s, vmap) { let items = []; try { items = JSON.parse(s.items); } catch (x) { } return { id: s.id, vendor_id: s.vendor_id, vendor_name: vmap[s.vendor_id] ? vmap[s.vendor_id].shop_name : s.vendor_id, items: items, subtotal: num_(s.subtotal), status: s.status }; }
function orderOut_(o, subs, vmap) {
  return { id: o.id, created_at: o.created_at, name: o.name, phone: String(o.phone), address: o.address, bkash_number: String(o.bkash_number || ''), trx_id: String(o.trx_id || ''), subtotal: num_(o.subtotal), discount: num_(o.discount), delivery: num_(o.delivery), total: num_(o.total), payment_status: o.payment_status,
    subs: subs.filter(function (s) { return s.order_id === o.id; }).map(function (s) { return subOut_(s, vmap); }) };
}
function track_(req) {
  const id = clean_(req.id, 30).toUpperCase(), ph = normPhone_(req.phone);
  const o = rows_('Orders').filter(function (x) { return x.id === id && normPhone_(x.phone) === ph; })[0];
  if (!o) throw new Error('No order found with this Order ID and phone number');
  const out = orderOut_(o, rows_('SubOrders'), index_(rows_('Vendors'))); delete out.bkash_number; delete out.trx_id; return out;
}
function my_orders_(req) {
  const r = requireUser_(req, 'customer'), ph = normPhone_(r.phone), subs = rows_('SubOrders'), vm = index_(rows_('Vendors'));
  return rows_('Orders').filter(function (o) { return o.customer_id === r.id || normPhone_(o.phone) === ph; }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).map(function (o) { const x = orderOut_(o, subs, vm); delete x.bkash_number; delete x.trx_id; return x; });
}

/* ------------------------------ vendor ------------------------------ */
function vendor_products_(req) {
  const v = requireUser_(req, 'vendor');
  return rows_('Products').filter(function (p) { return p.vendor_id === v.id; }).map(function (p) { return mapProduct_(p, v.shop_name); }).reverse();
}
function vendor_product_save_(req) {
  const v = requireUser_(req, 'vendor');
  const name = clean_(req.name, 120), price = num_(req.price), stock = Math.floor(num_(req.stock, -1));
  if (!name || !(price > 0) || stock < 0) throw new Error('Please enter a product name, a price above 0 and the stock quantity.');
  const cats = rows_('Categories').map(function (c) { return String(c.name); });
  const category = clean_(req.category, 60); if (cats.length && cats.indexOf(category) < 0) throw new Error('Please choose a valid category');
  const images = list_(req.images).slice(0, 6).filter(function (u) { return /^https?:\/\//.test(u) || /^[\w-]{25,}$/.test(u); }).map(function (u) { return u.slice(0, 500); });
  const rec = {
    name: name, name_bn: clean_(req.name_bn, 120), category: category, price: price, old_price: num_(req.old_price), stock: stock,
    sizes: list_(req.sizes).slice(0, 12).map(function (s) { return s.slice(0, 12); }).join(', '), colors: list_(req.colors).slice(0, 12).map(function (s) { return s.slice(0, 24); }).join(', '),
    images: images.join(', '), description: clean_(req.description, 2000), description_bn: clean_(req.description_bn, 2000),
    flash: bool_(req.flash) ? 'TRUE' : 'FALSE', status: req.status === 'hidden' ? 'hidden' : 'active'
  };
  return lock_(function () {
    if (req.id) {
      const p = rows_('Products').filter(function (x) { return x.id === req.id && x.vendor_id === v.id; })[0];
      if (!p) throw new Error('Product not found'); update_('Products', p._row, rec); return { id: p.id };
    }
    rec.id = rid_('P'); rec.vendor_id = v.id; rec.rating = 0; rec.sold = 0; rec.created_at = now_(); append_('Products', rec); return { id: rec.id };
  });
}
function vendor_product_delete_(req) {
  const v = requireUser_(req, 'vendor');
  return lock_(function () {
    const p = rows_('Products').filter(function (x) { return x.id === req.id && x.vendor_id === v.id; })[0];
    if (!p) throw new Error('Product not found'); delete_('Products', p._row); return {};
  });
}
function vendor_orders_(req) {
  const v = requireUser_(req, 'vendor'), os = index_(rows_('Orders'));
  return rows_('SubOrders').filter(function (s) { return s.vendor_id === v.id; }).map(function (s) {
    const o = os[s.order_id] || {}, so = subOut_(s, {});
    return { id: s.id, order_id: s.order_id, created_at: o.created_at, name: o.name, phone: String(o.phone || ''), address: o.address, bkash_number: String(o.bkash_number || ''), trx_id: String(o.trx_id || ''), payment_status: o.payment_status, items: so.items, subtotal: so.subtotal, status: s.status };
  }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });
}
function vendor_order_status_(req) {
  const v = requireUser_(req, 'vendor'), idx = STATUSES.indexOf(req.status);
  if (idx < 1) throw new Error('Invalid status');
  return lock_(function () {
    const s = rows_('SubOrders').filter(function (x) { return x.id === req.id && x.vendor_id === v.id; })[0];
    if (!s) throw new Error('Order not found');
    if (idx <= STATUSES.indexOf(s.status)) throw new Error('Status can only move forward');
    const o = rows_('Orders').filter(function (x) { return x.id === s.order_id; })[0];
    if (!o || !(o.payment_status === 'Verified' || o.payment_status === 'Not Required')) throw new Error('Payment is not verified yet. Please wait for ZURAZU to verify the bKash payment.');
    setStatus_(s, req.status); return {};
  });
}
function setStatus_(s, status) {
  if (status === 'Delivery Confirmation' && s.status !== status) {
    let items = []; try { items = JSON.parse(s.items); } catch (x) { }
    const prods = index_(rows_('Products'));
    items.forEach(function (i) { const p = prods[i.id]; if (p) { update_('Products', p._row, { sold: num_(p.sold) + num_(i.qty) }); p.sold = num_(p.sold) + num_(i.qty); } });
  }
  update_('SubOrders', s._row, { status: status, updated_at: now_() });
}
function upload_(req) {
  requireUser_(req, ['vendor', 'admin']);
  if (!/^image\/(jpeg|png|webp)$/.test(String(req.mime))) throw new Error('Only JPG, PNG or WEBP images are allowed');
  const bytes = Utilities.base64Decode(String(req.data || ''));
  if (!bytes.length || bytes.length > 4 * 1024 * 1024) throw new Error('Image is empty or larger than 4 MB');
  const f = DriveApp.getFolderById(prop_('DRIVE_FOLDER_ID')).createFile(Utilities.newBlob(bytes, req.mime, 'zurazu-' + Date.now() + '.jpg'));
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { id: f.getId(), url: 'https://lh3.googleusercontent.com/d/' + f.getId() + '=w1000' };
}

/* ------------------------------ admin ------------------------------ */
function admin_summary_(req) {
  requireUser_(req, 'admin');
  const vendors = rows_('Vendors'), custs = rows_('Customers'), orders = rows_('Orders'), subs = rows_('SubOrders'), prods = rows_('Products'), vm = index_(vendors), c = cfg_();
  const revenue = subs.filter(function (s) { return s.status === 'Delivery Confirmation'; }).reduce(function (a, s) { return a + num_(s.subtotal); }, 0);
  const fees = orders.filter(function (o) { return o.payment_status === 'Verified'; }).reduce(function (a, o) { return a + num_(o.delivery); }, 0);
  return {
    stats: { orders: orders.length, vendors: vendors.length, max_vendors: num_(c.MAX_VENDORS, 15), customers: custs.length, revenue: revenue, delivery_fees: fees, products: prods.length,
      pending_vendors: vendors.filter(function (v) { return v.status === 'pending'; }).length, pending_payments: orders.filter(function (o) { return o.payment_status === 'Pending'; }).length },
    vendors: vendors.map(function (v) { return { id: v.id, shop_name: v.shop_name, owner_name: v.owner_name, phone: String(v.phone), email: v.email, status: v.status }; }),
    orders: orders.sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 300).map(function (o) { return orderOut_(o, subs, vm); }),
    products: prods.map(function (p) { const m = mapProduct_(p, ''); m.vendor_name = vm[p.vendor_id] ? vm[p.vendor_id].shop_name : p.vendor_id; return m; }),
    categories: rows_('Categories').sort(function (a, b) { return num_(a.sort, 999) - num_(b.sort, 999); }).map(function (c) { return { id: c.id, name: String(c.name), name_bn: c.name_bn || '', image: c.image || '', sort: num_(c.sort, 999), products: prods.filter(function (p) { return String(p.category) === String(c.name); }).length }; }),
    customers: custs.slice(-500).reverse().map(function (x) { return { name: x.name, phone: String(x.phone), email: x.email, created_at: x.created_at }; }),
    messages: rows_('Messages').slice(-100).reverse()
  };
}
function admin_vendor_status_(req) {
  requireUser_(req, 'admin'); if (['approved', 'blocked', 'pending'].indexOf(req.status) < 0) throw new Error('Invalid status');
  return lock_(function () { const v = rows_('Vendors').filter(function (x) { return x.id === req.id; })[0]; if (!v) throw new Error('Vendor not found'); update_('Vendors', v._row, { status: req.status }); return {}; });
}
function admin_payment_(req) {
  requireUser_(req, 'admin'); if (['Verified', 'Rejected', 'Pending'].indexOf(req.status) < 0) throw new Error('Invalid status');
  return lock_(function () { const o = rows_('Orders').filter(function (x) { return x.id === req.id; })[0]; if (!o) throw new Error('Order not found'); update_('Orders', o._row, { payment_status: req.status }); return {}; });
}
function admin_order_status_(req) {
  requireUser_(req, 'admin'); if (STATUSES.indexOf(req.status) < 0) throw new Error('Invalid status');
  return lock_(function () { const s = rows_('SubOrders').filter(function (x) { return x.id === req.id; })[0]; if (!s) throw new Error('Order not found'); setStatus_(s, req.status); return {}; });
}
function admin_product_status_(req) {
  requireUser_(req, 'admin'); if (['active', 'hidden'].indexOf(req.status) < 0) throw new Error('Invalid status');
  return lock_(function () { const p = rows_('Products').filter(function (x) { return x.id === req.id; })[0]; if (!p) throw new Error('Product not found'); update_('Products', p._row, { status: req.status }); return {}; });
}
function admin_category_save_(req) {
  requireUser_(req, 'admin');
  const name = clean_(req.name, 60), bn = clean_(req.name_bn, 60), sort = num_(req.sort, 999), image = clean_(req.image, 500);
  if (!name) throw new Error('Please enter a category name');
  return lock_(function () {
    const cats = rows_('Categories');
    if (cats.some(function (c) { return String(c.name).toLowerCase() === name.toLowerCase() && c.id !== req.id; })) throw new Error('A category with this name already exists');
    if (req.id) {
      const c = cats.filter(function (x) { return x.id === req.id; })[0]; if (!c) throw new Error('Category not found');
      const old = String(c.name); let moved = 0;
      update_('Categories', c._row, { name: name, name_bn: bn, image: image, sort: sort });
      if (old !== name) rows_('Products').forEach(function (p) { if (String(p.category) === old) { update_('Products', p._row, { category: name }); moved++; } });
      return { renamed: old !== name, products_updated: moved };
    }
    let n = 0; cats.forEach(function (c) { n = Math.max(n, parseInt(String(c.id).replace(/\D/g, ''), 10) || 0); });
    append_('Categories', { id: 'K' + (n + 1), name: name, name_bn: bn, image: image, sort: sort }); return {};
  });
}
function admin_category_delete_(req) {
  requireUser_(req, 'admin');
  return lock_(function () {
    const c = rows_('Categories').filter(function (x) { return x.id === req.id; })[0]; if (!c) throw new Error('Category not found');
    const used = rows_('Products').filter(function (p) { return String(p.category) === String(c.name); }).length;
    if (used) throw new Error(used + ' product(s) still use this category. Rename it, or move/delete those products first.');
    delete_('Categories', c._row); return {};
  });
}
function admin_product_delete_(req) {
  requireUser_(req, 'admin');
  return lock_(function () { const p = rows_('Products').filter(function (x) { return x.id === req.id; })[0]; if (!p) throw new Error('Product not found'); delete_('Products', p._row); return {}; });
}

const ACTIONS = {
  login: login_, register: register_, me: me_, customer_update: customer_update_, contact: contact_, order: order_, track: track_, my_orders: my_orders_,
  vendor_products: vendor_products_, vendor_product_save: vendor_product_save_, vendor_product_delete: vendor_product_delete_, vendor_orders: vendor_orders_, vendor_order_status: vendor_order_status_, upload: upload_,
  admin_summary: admin_summary_, admin_vendor_status: admin_vendor_status_, admin_payment: admin_payment_, admin_order_status: admin_order_status_, admin_product_status: admin_product_status_, admin_product_delete: admin_product_delete_, admin_category_save: admin_category_save_, admin_category_delete: admin_category_delete_
};

/* ------------------------------ one-time setup (run from the editor) ------------------------------ */
function setup() {
  const ss = ss_();
  Object.keys(TABS).forEach(function (n) {
    const s = ss.getSheetByName(n) || ss.insertSheet(n), h = TABS[n];
    if (s.getLastRow() === 0) { s.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold'); s.setFrozenRows(1); }
    h.forEach(function (k, i) { if (TEXT_COLS.indexOf(k) > -1) s.getRange(2, i + 1, Math.max(s.getMaxRows() - 1, 1), 1).setNumberFormat('@'); });
  });
  const first = ss.getSheetByName('Sheet1'); if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);
  const have = {}; rows_('Config').forEach(function (r) { have[r.key] = 1; });
  const code = Math.random().toString(36).slice(2, 10).toUpperCase();
  [['DELIVERY_CHARGE', 120], ['FREE_DELIVERY_MIN', 2000], ['BKASH_NUMBER', '01XXXXXXXXX'], ['FIRST_ORDER_DISCOUNT', 10], ['MAX_VENDORS', 15], ['MAX_ADMINS', 2], ['CEO_INVITE_CODE', code], ['FLASH_END', ''], ['CONTACT_PHONE', ''], ['CONTACT_EMAIL', ''], ['CONTACT_ADDRESS', '']]
    .forEach(function (kv) { if (!have[kv[0]]) { append_('Config', { key: kv[0], value: kv[1] }); } });
  const sp = PropertiesService.getScriptProperties();
  if (!sp.getProperty('SECRET')) sp.setProperty('SECRET', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''));
  if (!sp.getProperty('DRIVE_FOLDER_ID')) sp.setProperty('DRIVE_FOLDER_ID', DriveApp.createFolder('ZURAZU Product Images').getId());
  Logger.log('SETUP DONE.\nSECRET (put in Cloudflare as APPS_SCRIPT_SECRET):\n' + sp.getProperty('SECRET') + '\nCEO invite code (Config sheet > CEO_INVITE_CODE):\n' + rows_('Config').filter(function (r) { return r.key === 'CEO_INVITE_CODE'; })[0].value);
}
/** Optional: fills the shop with sample categories + products under one demo vendor (V001). Delete them later from the Vendor/CEO panel. */
function seedDemo() {
  setup();
  if (rows_('Categories').length === 0) DEMO.categories.forEach(function (c, i) { append_('Categories', { id: 'K' + (i + 1), name: c.name, name_bn: c.name_bn, image: '', sort: i + 1 }); });
  if (!rows_('Vendors').some(function (v) { return v.id === 'V001'; })) {
    const salt = salt_(), pw = 'Demo@' + Math.floor(1000 + Math.random() * 9000);
    append_('Vendors', { id: 'V001', shop_name: 'ZURAZU Demo Store', owner_name: 'Demo Owner', phone: '01700000001', email: 'demo@zurazu.local', address: 'Dhaka', hash: hash_(pw, salt), salt: salt, status: 'approved', created_at: now_() });
    Logger.log('Demo vendor login -> phone: 01700000001  password: ' + pw);
  }
  if (rows_('Products').length === 0) DEMO.products.forEach(function (p, i) { append_('Products', Object.assign({ id: 'P' + ('000' + (i + 1)).slice(-4), vendor_id: 'V001', images: '', status: 'active', created_at: now_() }, p)); });
  Logger.log('Demo data added.');
}
