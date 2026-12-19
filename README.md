# ZURAZU Marketplace

> **Deploying? Read `DEPLOY_GUIDE.md` first** (folder structure, GitHub upload, Cloudflare settings, troubleshooting).

A 20-page, mobile-first marketplace (Daraz-style) for up to **15 vendors**.
HTML + CSS + JavaScript + Tailwind, hosted on **Cloudflare Pages**.
**Google Sheets is the database. Google Drive stores product images.**
Vendors add / edit / delete products and upload photos from their own panel, so you never touch the code again.

```
Browser ──> Cloudflare Pages (public/)
              └─ /api/*  (functions/api/[[path]].js)  ── signs login cookies, hides secrets
                    └─> Google Apps Script (apps-script/Code.gs)
                              ├─ Google Sheet  (products, vendors, orders, customers…)
                              └─ Google Drive  (product images)
```

## Folder map
| Path | What it is |
|---|---|
| `public/` | The website (20 HTML pages, `assets/`, `_headers`). This is the folder Cloudflare publishes. |
| `functions/api/[[path]].js` | Secure API gateway (Cloudflare Pages Function). |
| `apps-script/Code.gs` | Backend. Paste it into your Google Sheet's Apps Script editor. |
| `build.py`, `tailwind.config.js`, `scripts/` | Optional: regenerate pages / CSS (`npm install && npm run build`), and `npm run verify` to check the folder structure. |

---
## Step 1 - Google Sheet backend (10 minutes)
1. Create a new Google Sheet (name it **ZURAZU Store**). Use the Google account that will own the shop data.
2. **Extensions > Apps Script**. Delete the sample code, paste the whole of `apps-script/Code.gs`, save.
3. In the function dropdown choose **`seedDemo`** (sample categories + products) *or* **`setup`** (empty shop), click **Run**, and approve the permissions.
   - Open **View > Logs**. Copy the **SECRET** (a long string). You will need it in Step 2.
   - With `seedDemo` the log also shows a demo vendor login (phone `01700000001` + password). Delete that vendor/products later.
   - `setup` also created a Drive folder "ZURAZU Product Images" and these tabs: Config, Categories, Banners, Vendors, Customers, Admins, Products, Orders, SubOrders, Messages.
4. **Deploy > New deployment > type: Web app** - *Execute as: Me*, *Who has access: Anyone*. Deploy and copy the **Web app URL** (ends with `/exec`).
5. In the **Config** tab set: `BKASH_NUMBER` (your bKash personal number that receives the 120 Tk), `CONTACT_PHONE`, `CONTACT_EMAIL`, `CONTACT_ADDRESS`. Note the `CEO_INVITE_CODE` value - you need it to register the CEO account.

> If you edit Code.gs later: **Deploy > Manage deployments > Edit > New version > Deploy** (the URL stays the same).

## Step 2 - Cloudflare Pages
1. Put this folder in a GitHub repo (or use `npx wrangler pages deploy public`).
2. Cloudflare dashboard > **Workers & Pages > Create > Pages > Connect to Git**.
   - Framework preset: **None** - Build command: *(leave empty; `npm run build:css` also works)* - Build output directory: **`public`**
3. **Settings > Environment variables** (Production), add:
   | Name | Value |
   |---|---|
   | `APPS_SCRIPT_URL` | the Web app URL from Step 1 |
   | `APPS_SCRIPT_SECRET` | the SECRET from the Step 1 log |
   | `SESSION_SECRET` | any long random text (40+ characters) |
4. Redeploy once so the variables are applied. Open your `*.pages.dev` address. Add your own domain under **Custom domains**.

## Step 3 - First use
1. Open `/ceo-register.html`, create the CEO account with the invite code (only 2 CEO accounts are allowed; change `MAX_ADMINS` in Config).
2. Vendors register at `/vendor-register.html`. Their status is **pending**; approve them in the **CEO panel > Vendors**. (Maximum 15 vendors - `MAX_VENDORS` in Config.)
3. Vendor panel (`/vendor-products.html`): **Add Product**, upload up to 6 photos (they are resized in the browser and saved to your Drive folder), set price, old price, sizes, colors, stock, Flash Sale, hide/show, edit, delete.
4. Customers can check out as guests or register. Orders appear in the vendor's **Orders** page and the CEO panel.

### Editing data directly in Google Sheets (also works)
- **Products** tab: change price/stock/rating/sold, set `status` to `hidden`, delete a row to remove a product. `images` accepts comma-separated image links **or Google Drive share links** (the site converts them). Make the Drive file "Anyone with the link can view".
- **Categories**: the CEO can add / rename / reorder / delete categories from **CEO panel > Categories** (renaming automatically updates every product in it; a category that still has products cannot be deleted). You can also edit the **Categories** tab in the Sheet (`name`, `name_bn`, `sort`, optional `image`) - but if you rename there, also update the `category` column of its products. Vendors pick from this list.
- **Banners** tab: `image`, `title`, `subtitle`, `link`, `active` (TRUE/FALSE) for the home hero slider. Empty = built-in slides.
- **Config** tab: `FLASH_END` (e.g. `2026-12-31T23:59:00`) controls the Flash Sale timer; empty = ends every night.
- Catalog changes appear on the site within about 30-60 seconds (edge cache).

## Payment & order rules (as specified)
- Only **Cash On Delivery**. The only advance payment is the **120 Tk delivery charge via bKash Send Money**. No cards, Nagad, Rocket or full advance.
- Checkout asks for the sender's bKash number + TrxID. The server rejects reused TrxIDs.
- Prices are always recalculated on the server from the Sheet (customers cannot change prices).
- **CEO verifies each bKash payment** (CEO panel > Orders > Verify). Vendors can move an order past *Order Received* only after verification.
- Status flow per vendor: Order Received > Confirmed > Processing > Shipped > Delivery Confirmation. An order with several vendors is split into one sub-order per vendor; the 120 Tk is charged once per checkout.
- `FREE_DELIVERY_MIN` (default **2000**, matching the top bar): orders at or above it get free delivery and need no bKash. Set it to `0` in Config to always require the 120 Tk advance.
- Welcome popup promises 10% off the first order: applied automatically to a phone number's first order (`FIRST_ORDER_DISCOUNT` in Config).

## Language
EN | BN toggle in the header (default EN). All interface text is in `public/assets/js/i18n.js`. Product names/descriptions use the `name_bn` / `description_bn` columns when filled (otherwise the English text is shown).

## Security notes
- The Apps Script URL and secret never reach the browser; passwords are salted + hashed; sessions are signed HttpOnly cookies; every vendor/CEO action is re-checked on the server (a blocked vendor loses access immediately).
- Change the demo vendor password or delete it. Keep `CEO_INVITE_CODE` private.
- For extra protection against bots add Cloudflare Turnstile / rate-limiting rules on `/api/login` and `/api/register`.
- Google Apps Script has daily quotas; ~15 vendors is comfortably inside them.

## Local development
```
npm install
cp .dev.vars.example .dev.vars   # fill in the 3 values
npm run dev                       # http://localhost:8788
npm run build                     # regenerate pages + Tailwind CSS (needs Python 3)
```
Without a connected backend the site shows a **demo catalog** (`public/data/demo-catalog.json`) so you can preview the design.
