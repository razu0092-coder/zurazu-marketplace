# ZURAZU - GitHub + Cloudflare Pages Deploy Guide (বাংলা)

> এই গাইড ঠিকঠাক অনুসরণ করলে একবারেই সাইট লাইভ হবে।

## ১. রিপোর ফোল্ডার স্ট্রাকচার (এটা হুবহু মিলতে হবে)

রিপোর **সবচেয়ে উপরের স্তরে** (root) এই জিনিসগুলো থাকবে। জিপ খুললে যে ফোল্ডার পাবেন, **তার ভেতরের** জিনিসগুলো রিপোতে তুলুন, ফোল্ডারটা নিজে নয়।

```
(রিপোর root)
├── public/                      ← ওয়েবসাইট (Cloudflare এই ফোল্ডার পাবলিশ করে)
│   ├── index.html, products.html, product.html, ... (মোট ২০টি পেজ + 404.html)
│   ├── _headers, _routes.json
│   ├── assets/
│   │   ├── css/   (tailwind.css, src.css)
│   │   ├── js/    (i18n.js, core.js, pages.js, pages-user.js, pages-vendor.js, pages-admin.js)
│   │   ├── fonts/ (Righteous-Regular.ttf)
│   │   └── img/   (favicon.svg)
│   └── data/demo-catalog.json
├── functions/
│   └── api/[[path]].js          ← সিকিউর API গেটওয়ে (নাম হুবহু এটাই)
├── apps-script/                 ← Google Apps Script কোড (Code.gs)
├── scripts/                     ← বিল্ড/চেক স্ক্রিপ্ট
├── package.json, package-lock.json, tailwind.config.js, build.py
├── README.md, DEPLOY_GUIDE.md
└── .gitignore, .dev.vars.example
```

রিপো আপলোডের পর GitHub-এ গিয়ে দেখুন `public/assets/css/src.css` ফাইলটা খুলছে কিনা। খুললে স্ট্রাকচার ঠিক আছে।

## ২. GitHub-এ আপলোড (সবচেয়ে নিরাপদ উপায়: git কমান্ড)

আগের আধা-আপলোড করা রিপোটা মুছে নতুন খালি রিপো বানান (GitHub → Settings → Delete this repository), অথবা নিচে `--force` দিয়ে পুরোটা বদলে দিন।

```bash
cd zurazu-marketplace          # জিপ খুলে পাওয়া ফোল্ডারের ভেতরে ঢুকুন
git init
git add -A
git commit -m "ZURAZU marketplace"
git branch -M main
git remote add origin https://github.com/আপনার-ইউজারনেম/রিপোর-নাম.git
git push -u origin main --force
```

কমান্ড না পারলে **GitHub Desktop** ব্যবহার করুন: File → Add local repository → ফোল্ডার বাছুন → Publish repository।

ব্রাউজারে ড্র্যাগ-ড্রপ করলে: ফোল্ডারের **ভেতরে ঢুকে সব কিছু সিলেক্ট (Ctrl+A)** করে টেনে আনুন, ফাইল একটা একটা করে নয়, তাহলে ফোল্ডারগুলো ঠিক থাকে। একবারে ১০০টার বেশি ফাইল দিলে GitHub কিছু বাদ দেয়, এই প্রজেক্টে ফাইল ৫০টির কাছাকাছি, তাই সমস্যা হওয়ার কথা নয়।

## ৩. Cloudflare Pages সেটিংস

Workers & Pages → Create → Pages → Connect to Git → রিপো বাছুন।

| সেটিং | মান |
|---|---|
| Production branch | `main` |
| Framework preset | **None** |
| Build command | **খালি রাখুন** (লিখলে `npm run build:css` লিখতে পারেন, দুটোই কাজ করবে) |
| Build output directory | **`public`** |
| Root directory | খালি (শুধু তখনই ফোল্ডারের নাম দিন যদি ভুল করে রিপোতে এক স্তর বেশি ফোল্ডার ঢুকে যায়) |

### Environment variables (Settings → Environment variables → Production)

| নাম | মান |
|---|---|
| `APPS_SCRIPT_URL` | Apps Script Web App URL (`https://script.google.com/macros/s/.../exec`) |
| `APPS_SCRIPT_SECRET` | Apps Script-এর `SECRET` property-র মান (একদম একই) |
| `SESSION_SECRET` | যেকোনো লম্বা এলোমেলো লেখা (৪০+ অক্ষর) |

Variable বসানোর পর **Deployments → Retry/Redeploy** দিন (নইলে নতুন মান কাজ করে না)।

## ৪. Google Apps Script সেটআপ (নতুন Code.gs বসানোর পর)

1. Sheet → Extensions → Apps Script → `apps-script/Code.gs`-এর পুরো লেখা পেস্ট করুন → Save।
2. বাঁ পাশে ⚙ Project Settings → **Script properties** এ এগুলো থাকতে হবে:
   - `SECRET` = Cloudflare-এর `APPS_SCRIPT_SECRET`-এর হুবহু একই মান
   - `DRIVE_FOLDER_ID` = ছবির Google Drive ফোল্ডারের ID (ফোল্ডার URL-এর শেষের অংশ)
   - `SHEET_ID` = (শুধু স্ক্রিপ্ট যদি Sheet-এর সাথে যুক্ত না হয়ে আলাদা বানানো হয়, তখন) Sheet-এর ID
3. Deploy → Manage deployments → ✏ Edit → Version: **New version** → Deploy। (কোড বদলালে প্রতিবার এটা করতে হবে, URL একই থাকবে।)
4. Drive ফোল্ডারটা আপনার নিজের অ্যাকাউন্টের হতে হবে, আর যে অ্যাকাউন্টে Apps Script চলছে সেটাই ওই ফোল্ডারের মালিক বা এডিটর হতে হবে।

## ৫. লাইভ হওয়ার পর যাচাই

1. `https://আপনার-সাইট.pages.dev/api/catalog` খুলুন:
   - `{"ok":true,"data":{...}}` দেখালে ব্যাকএন্ড যুক্ত হয়েছে।
   - `Backend is not configured yet.` → Cloudflare-এ তিনটা variable বসেনি বা Redeploy করা হয়নি।
   - `Forbidden` → দুই জায়গার SECRET মিলছে না।
   - `Store backend returned an unexpected response` → Apps Script Web App "Anyone" অ্যাক্সেসে Deploy হয়নি বা URL ভুল।
2. হোম পেজ খুলুন: ডেমো ব্যানার না থাকলে আসল Sheet-এর ডেটা আসছে।
3. `/ceo-register.html`-এ CEO অ্যাকাউন্ট খুলুন (Config ট্যাবের `CEO_INVITE_CODE` লাগবে)।

## ৬. সমস্যা হলে

| সমস্যা | সমাধান |
|---|---|
| `Specified input file ... src.css does not exist` | আপডেট করা এই প্রজেক্টে এই বিল্ড আর ভাঙে না। তবুও রিপোতে `public/assets/css/` ফোল্ডার আছে কিনা দেখুন। না থাকলে আপলোড অসম্পূর্ণ। `git push --force` দিয়ে আবার দিন। |
| Output directory `public` not found | রিপোর root-এ `public` ফোল্ডার নেই, মানে এক স্তর বেশি ফোল্ডারে ঢুকেছে। Root directory সেটিংয়ে সেই ফোল্ডারের নাম দিন অথবা ঠিকভাবে আবার আপলোড করুন। |
| সাইট খোলে কিন্তু স্টাইল নেই | `public/assets/css/tailwind.css` আপলোড হয়নি। |
| ছবি আপলোড ব্যর্থ | `DRIVE_FOLDER_ID` ভুল, বা Deploy-এর পর নতুন Version দেওয়া হয়নি। |
| লগইন হয় কিন্তু একটু পরেই লগআউট | `SESSION_SECRET` Variable নেই। |

প্রজেক্টে ফাইল ঠিক আছে কিনা যাচাই করতে: `npm run verify`
