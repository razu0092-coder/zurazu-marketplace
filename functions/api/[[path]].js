/**
 * ZURAZU API gateway (Cloudflare Pages Function).
 * Browser  ->  /api/*  ->  this function  ->  Google Apps Script (Google Sheets + Drive).
 *
 * Environment variables (Cloudflare Pages > Settings > Environment variables):
 *   APPS_SCRIPT_URL     the Apps Script Web App URL (…/exec)
 *   APPS_SCRIPT_SECRET  same value as the SECRET script property in Apps Script
 *   SESSION_SECRET      any long random string (signs login cookies)
 *
 * The Apps Script URL + secret never reach the browser. Sessions are HMAC-signed,
 * HttpOnly cookies, so the role/id sent to Apps Script can be trusted.
 */
const COOKIE = 'zrz_session';
const MAX_AGE = 60 * 60 * 24 * 7;
const enc = new TextEncoder();

// route -> [apps script action, allowed roles]
const AUTHED = {
  'my/orders': ['my_orders', ['customer']],
  'customer/update': ['customer_update', ['customer']],
  'vendor/products': ['vendor_products', ['vendor']],
  'vendor/product': ['vendor_product_save', ['vendor']],
  'vendor/product/delete': ['vendor_product_delete', ['vendor']],
  'vendor/orders': ['vendor_orders', ['vendor']],
  'vendor/order-status': ['vendor_order_status', ['vendor']],
  'upload': ['upload', ['vendor', 'admin']],
  'admin/summary': ['admin_summary', ['admin']],
  'admin/vendor-status': ['admin_vendor_status', ['admin']],
  'admin/payment': ['admin_payment', ['admin']],
  'admin/order-status': ['admin_order_status', ['admin']],
  'admin/product-status': ['admin_product_status', ['admin']],
  'admin/product-delete': ['admin_product_delete', ['admin']],
  'admin/category': ['admin_category_save', ['admin']],
  'admin/category-delete': ['admin_category_delete', ['admin']]
};
const PUBLIC_POST = { track: 'track', contact: 'contact', order: 'order' };

const json = (obj, status = 200, headers = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
const fail = (error, status = 400) => json({ ok: false, error }, status);

const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function hmacKey(secret) { return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); }
async function sign(payload, secret) {
  const body = b64u(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(body));
  return body + '.' + b64u(sig);
}
async function verify(token, secret) {
  try {
    const [body, sig] = String(token).split('.');
    if (!body || !sig) return null;
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), fromB64u(sig), enc.encode(body));
    if (!ok) return null;
    const p = JSON.parse(new TextDecoder().decode(fromB64u(body)));
    return p.e > Date.now() / 1000 ? p : null;
  } catch (e) { return null; }
}
const readCookie = (req, name) => (req.headers.get('Cookie') || '').split(/;\s*/).map((c) => c.split('=')).filter((c) => c[0] === name).map((c) => c.slice(1).join('='))[0];
const setCookie = (val, age) => `${COOKIE}=${val}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;

async function callScript(env, payload) {
  let res;
  try {
    res = await fetch(env.APPS_SCRIPT_URL, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...payload, secret: env.APPS_SCRIPT_SECRET }) });
  } catch (e) { return { ok: false, error: 'Store backend is unreachable. Please try again.' }; }
  const text = await res.text();
  try { return JSON.parse(text); } catch (e) { return { ok: false, error: 'Store backend returned an unexpected response.' }; }
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const route = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const method = request.method;
  if (method === 'OPTIONS') return new Response(null, { status: 204 });
  if (!env.APPS_SCRIPT_URL || !env.APPS_SCRIPT_SECRET || !env.SESSION_SECRET) return fail('Backend is not configured yet.', 503);

  if (method === 'POST') { // basic CSRF guard: same-origin only
    const origin = request.headers.get('Origin');
    if (origin && new URL(origin).host !== url.host) return fail('Forbidden', 403);
  }

  /* ---- public catalog (edge-cached 30s) ---- */
  if (route === 'catalog' && method === 'GET') {
    try {
      const r = await fetch(`${env.APPS_SCRIPT_URL}?action=catalog&secret=${encodeURIComponent(env.APPS_SCRIPT_SECRET)}`, { redirect: 'follow', cf: { cacheTtl: 30, cacheEverything: true } });
      const data = JSON.parse(await r.text());
      return new Response(JSON.stringify(data), { status: data.ok ? 200 : 502, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=20' } });
    } catch (e) { return fail('Catalog unavailable', 502); }
  }

  let body = {};
  if (method === 'POST') {
    const raw = await request.text();
    if (raw.length > 9 * 1024 * 1024) return fail('Request too large', 413);
    try { body = raw ? JSON.parse(raw) : {}; } catch (e) { return fail('Invalid request'); }
  }

  const token = readCookie(request, COOKIE);
  const session = token ? await verify(token, env.SESSION_SECRET) : null;
  const user = session ? { role: session.r, id: session.i } : null;

  /* ---- auth ---- */
  if (route === 'logout') return json({ ok: true }, 200, { 'Set-Cookie': setCookie('', 0) });

  if ((route === 'login' || route === 'register') && method === 'POST') {
    const role = ['customer', 'vendor', 'admin'].includes(body.role) ? body.role : '';
    if (!role) return fail('Invalid role');
    const r = await callScript(env, { ...body, role, action: route, user: null });
    if (!r.ok) return json(r, 400);
    const u = r.data && r.data.user;
    if (!u) return json(r); // e.g. vendor registered, waiting for approval
    const tok = await sign({ r: u.role, i: u.id, e: Math.floor(Date.now() / 1000) + MAX_AGE }, env.SESSION_SECRET);
    return json(r, 200, { 'Set-Cookie': setCookie(tok, MAX_AGE) });
  }

  if (route === 'me') {
    if (!user) return json({ ok: false, error: 'Not signed in' }, 401);
    const r = await callScript(env, { action: 'me', user });
    return json(r, r.ok ? 200 : 401, r.ok ? {} : { 'Set-Cookie': setCookie('', 0) });
  }

  if (PUBLIC_POST[route] && method === 'POST') {
    const r = await callScript(env, { ...body, action: PUBLIC_POST[route], user });
    return json(r, r.ok ? 200 : 400);
  }

  const rule = AUTHED[route];
  if (rule) {
    if (!user) return fail('Please login to continue.', 401);
    if (!rule[1].includes(user.role)) return fail('You do not have access to this action.', 403);
    const r = await callScript(env, { ...body, action: rule[0], user });
    return json(r, r.ok ? 200 : 400);
  }
  return fail('Not found', 404);
}
