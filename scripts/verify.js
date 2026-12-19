/* Checks that the repository has the exact structure Cloudflare Pages needs.  Run: node scripts/verify.js */
const fs = require('fs');
const pages = ['index', 'products', 'categories', 'product', 'cart', 'checkout', 'top-sales', 'about', 'contact', 'privacy', 'register', 'login', 'account', 'vendor-register', 'vendor-login', 'vendor-products', 'vendor-orders', 'ceo-register', 'ceo-login', 'ceo-panel'].map(p => `public/${p}.html`);
const need = [...pages, 'public/404.html', 'public/_headers', 'public/_routes.json', 'public/data/demo-catalog.json', 'public/assets/css/tailwind.css', 'public/assets/fonts/Righteous-Regular.ttf', 'public/assets/img/favicon.svg',
  'public/assets/js/i18n.js', 'public/assets/js/core.js', 'public/assets/js/pages.js', 'public/assets/js/pages-user.js', 'public/assets/js/pages-vendor.js', 'public/assets/js/pages-admin.js',
  'functions/api/[[path]].js', 'apps-script/Code.gs', 'package.json'];
const missing = need.filter(f => !fs.existsSync(f));
if (missing.length) { console.error('MISSING FILES (' + missing.length + '):\n  ' + missing.join('\n  ') + '\n\nThe repository folder structure is wrong or incomplete. See DEPLOY_GUIDE.md.'); process.exit(1); }
console.log('OK - all ' + need.length + ' required files are present.');
