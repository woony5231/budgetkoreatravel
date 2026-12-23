# Budget Korea Travel

Static multilingual website for foreign visitors who want to enjoy Korea travel cheaply.
Instagram: [@budgetkoreatravel](https://www.instagram.com/budgetkoreatravel/)

Pure HTML/CSS/JS — no build step, no dependencies.

Live (temporary) URL: https://budgetkoreatravel.pages.dev/ — canonical/hreflang/sitemap currently point there until the custom domain `budgetkoreatravel.com` is purchased and connected; switch them back to the .com domain at that point.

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
