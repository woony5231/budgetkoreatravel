# Budget Korea Travel

Static multilingual website for foreign visitors who want to enjoy Korea travel cheaply.
Instagram: [@budgetkoreatravel](https://www.instagram.com/budgetkoreatravel/)

Pure HTML/CSS/JS — no build step, no dependencies.

Live URL: https://budgetkoreatravel.com/ — canonical/hreflang/sitemap point to the
custom domain (connected December 2026). The Cloudflare Pages deployment address
https://budgetkoreatravel.pages.dev/ still works but is not the canonical host.

## Structure

```
index.html          English (default, /)
ja/index.html       Japanese (/ja/)
zh-cn/index.html    Simplified Chinese (/zh-cn/)
zh-tw/index.html    Traditional Chinese (/zh-tw/)
vi/index.html       Vietnamese (/vi/)
th/index.html       Thai (/th/)
assets/style.css    Shared styles (cream #FAF6EB, navy #102A43, yellow #FFC93C, red #D94841)
assets/app.js       Budget calculator
assets/logo-*.png   Brand logos
sitemap.xml         All language URLs with hreflang alternates
robots.txt
```

Each language page is a real HTML file with its own `<title>`, meta description,
canonical URL (`https://budgetkoreatravel.com/...`), hreflang tags and Open Graph tags,
so search engines can index every language separately.

## Deploy on Cloudflare Pages

1. Push this folder to a GitHub repository (e.g. `budgetkoreatravel`).
2. In Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**,
   select the repository.
3. Build settings:
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Build output directory: `/` (repository root — if this folder is a subfolder of
     the repo, set the root directory to this folder instead)
4. Deploy. You get a `*.pages.dev` URL first.
5. **Custom domains** tab → add `budgetkoreatravel.com` (and `www` if wanted).
   If the domain is registered at Cloudflare, DNS + HTTPS are set up automatically.
6. After the domain is live, submit `https://budgetkoreatravel.com/sitemap.xml`
   in Google Search Console.

Every push to the main branch redeploys automatically.

## Editing content

- Text lives directly in each language's `index.html`. Edit the same section in
  every language file to keep them in sync.
- Prices are in Korean won (₩) only — do not add exchange-rate conversions.
  Transport fares were checked in December 2026; recheck before updating.
- Daily budget styles (calculator): Backpacker ₩50,000 / Comfortable ₩80,000 /
  Easygoing ₩120,000 per day including stay, food and local transport.
  The rates are the `<option value="...">` numbers in each page's calculator.
- No AI-looking images. Use typography/shapes or real photos only.

## Admin stats (/admin/)

- Page: `/admin/` (noindex, excluded from sitemap and robots).
- Collector: `assets/analytics.js` on every page → `functions/api/collect.js`
  → D1 counters (pageviews, visits, unique visitors per day, clicks by kind,
  referrer host, country). No cookies, no IP storage.
- Dashboard data: `functions/api/stats.js`, password checked server-side.
- One-time Cloudflare setup (dashboard):
  1. Storage & Databases → D1 → Create database `budgetkoreatravel-stats`.
  2. Workers & Pages → budgetkoreatravel → Settings → Bindings → Add →
     D1 database, variable name `DB`, select the database (Production).
  3. Settings → Variables and Secrets → Add `ADMIN_PASSWORD` (encrypt,
     Production). Never commit the password to this repo.
  4. Redeploy (Deployments → Retry deployment) so bindings take effect.
  5. Optional: project → Metrics → Web Analytics → Enable for Cloudflare's
     own visitor/country/referrer stats.

## Weekly Free This Week refresh checklist

- Update every language's `free-this-week/index.html` (same items/order).
- **Also update the Free This Week banner on every language homepage**
  (`index.html`, `ko/index.html`, ...): the item count and the soonest
  end date in the `.free-banner` link right below the hero. The banner
  intentionally shows a date (e.g. "soonest ends Dec 27"), not a D-day
  count, so it cannot go stale between refreshes — but the count/date
  still need updating each week.
