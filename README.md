# Budget Korea Travel

Static multilingual website for foreign visitors who want to enjoy Korea travel cheaply.
Instagram: [@budgetkorea.travel](https://www.instagram.com/budgetkorea.travel/)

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
so search engines can index every public language separately.

## Korean pages (owner review only, since 2026-12-23)

The site targets foreign visitors. Korean pages under `/ko/` exist only so
the owner can review content in Korean — they are NOT for search indexing
or public discovery:

- Every `/ko/` page carries `<meta name="robots" content="noindex, nofollow">`.
- `/ko/` URLs are excluded from `sitemap.xml`, and no page (including the
  Korean pages themselves) lists `hreflang="ko"` alternates. Public
  hreflang set = en, ja, zh-CN, zh-TW, vi, th + x-default.
- The language switcher on public pages does not link to 한국어. Korean
  pages keep the full switcher so the owner can jump to other languages.
- `robots.txt` intentionally does NOT `Disallow: /ko/`: crawlers must be
  able to fetch the pages to read the noindex tag and drop any existing
  index entries. Blocking crawling could leave bare URLs indexed.
- Korean content is still kept in sync (same guides, Free This Week,
  banner, prices) — update `/ko/` with every other language. When adding
  a page: create the Korean version with the noindex meta, but add only
  the 6 public languages to the sitemap and hreflang set, and do not add
  a 한국어 link to public pages' language switchers.
- Owner access: open the Korean URL directly, e.g.
  https://budgetkoreatravel.com/ko/ (same path pattern as English).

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
- Prices are in Korean won (₩). Approximate conversions are shown only in
  the budget calculator, the homepage tier prices (₩50,000/80,000/120,000)
  and the cost guide's Quick Answer — do not add conversions elsewhere.
  Transport fares were checked in December 2026; recheck before updating.

## Exchange rates (weekly refresh)

- Rates live in one place: `FX_RATES` / `FX_DATE` at the top of
  `assets/app.js` (KRW per 1 unit; USD/JPY/CNY/TWD/VND/THB). The calculator
  result and every `[data-fx]` amount are computed from there, per page
  language (en/ko→USD, ja→JPY, zh-cn→CNY, zh-tw→TWD, vi→VND, th→THB).
- To refresh: check current mid-market rates (e.g. Finnhub), update
  `FX_RATES`, `FX_DATE` and the `FX_NOTE` date strings in `app.js`, then
  update the static fallback text inside the `[data-fx]` spans and the
  `.fx-note` / hero `.note` lines in the 7 homepages and 7 cost guides
  (amounts ₩50,000/80,000/120,000/400,000; rounding USD/CNY 1, JPY/TWD/THB
  10, VND 1,000). Conversions are reference-only; say so wherever shown.
- Last checked: 2026-12-30 (Finnhub USD/KRW; ECB-based cross rates):
  USD 1331.8, JPY 8.178, CNY 199.51, TWD 40.31, VND 0.05124, THB 39.18.
- Daily budget styles (calculator): Backpacker ₩50,000 / Comfortable ₩80,000 /
  Easygoing ₩120,000 per day including stay, food and local transport.
  The rates are the `<option value="...">` numbers in each page's calculator.
- No AI-looking images. Use typography/shapes or real photos only.

## Admin stats (/admin/)

- Page: `/admin/` (noindex, excluded from sitemap and robots).
- Collector: `assets/analytics.js` on every page → `functions/api/collect.js`
  → D1 counters (pageviews, visits, unique visitors per day, clicks by kind,
  referrer host, country, UTM source/medium, affiliate clicks split
  by Airalo/Klook). No cookies, no IP storage.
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
- **Every event card must have a photo**: first child of each
  `<article class="card event-card">` is
  `<img class="card-img" src="..." alt="..." loading="lazy">` with a
  license-safe real photo matching the event (Pexels/Pixabay/Wikimedia
  Commons only, hotlink preflight 200, no AI images, no unknown-copyright
  photos), alt text translated per language, and Wikimedia/CC credits added
  to the footer photo line. New events get a photo in the same refresh —
  never ship a text-only card.
- **Also update the Free This Week banner on every language homepage**
  (`index.html`, `ko/index.html`, ...): the item count and the soonest
  end date in the `.free-banner` link right below the hero. The banner
  intentionally shows a date (e.g. "soonest ends Dec 27"), not a D-day
  count, so it cannot go stale between refreshes — but the count/date
  still need updating each week. Wrap the deadline text in
  `<span data-banner-deadline="YYYY-MM-DD">` (the soonest end date):
  app.js hides that span once the date passes, so a stale deadline
  never shows between refreshes — update the attribute with the text.
  The banner also has a hidden
  `.banner-today` span ("Today (Wed): palaces free") that `app.js`
  reveals on Wednesdays (Seoul time) — keep it in every language.
- **Event card date attributes drive the Today/D-day logic** in
  `app.js`: each card is `<article class="card event-card" ...>` with
  `data-dates="2026-12-23,2026-12-30"` (specific free dates) and/or
  `data-end="2026-12-27"` (last day), plus `data-weekday="3"` for
  every-Wednesday items. On the day itself the card gets a Today badge
  and moves to the top; D-day counts are recomputed daily; expired
  cards are dimmed and moved last. When refreshing items, update these
  attributes in all 7 languages along with the visible text.
- Affiliate boxes (`.aff-box`) appear twice per guide (after Quick
  Answer and before Related), under the homepage calculator, and at
  the bottom of Free This Week. Klook/Airalo links are Travelpayouts
  `tpo.mx` links with `rel="noopener sponsored"`; button text is
  contextual per guide. Pages without affiliate links must say so in
  page scope ("This page has no affiliate links"), never site-wide
  ("we don't take commissions yet") — About/Privacy disclose that the
  site does earn commissions.

## Guides hub and OG images

- `/guides/` (and `/ko/guides/` etc.) is the guides hub: all 23 guides
  grouped by topic (money & prep / Seoul itineraries / transport /
  food & stays / beyond Seoul / free), cards copied from the homepage
  guide cards. When a guide is added or a homepage card changes, update
  the hub cards in all 7 languages too, plus the hub ItemList JSON-LD.
- Menu rule: the homepage "Guides" menu item keeps the in-page
  `#guides` anchor; every subpage's "Guides" menu item links to that
  language's hub (`/guides/`, `/ko/guides/`, ...). Guide breadcrumbs
  also point at the hub URL.
- OG images: every page type/guide has its own `og:image` (29 unique
  images across main, hub, Free This Week, About, Privacy, Copyright
  and the 23 guides; the 7 languages of one guide share one image).
  Images are Pexels photos already used in the guide body, at `w=1200`.
  Keep the JSON-LD Article `image`, `og:image` and `twitter:image`
  identical, and keep `og:locale` per language
  (en_US/ko_KR/ja_JP/zh_CN/zh_TW/vi_VN/th_TH).

## Canonical domain redirect and calculator cities

- `functions/_middleware.js` 301-redirects the exact production
  host `budgetkoreatravel.pages.dev` (any path) to
  `https://budgetkoreatravel.com`. Preview subdomains
  (`<hash>.budgetkoreatravel.pages.dev`) are not redirected, so
  deployment previews stay reachable. Admin/API work on `.com`.
- Budget calculator city adjustment (estimates, in `assets/app.js`):
  Busan daily rate = Seoul rate × 0.9; Seoul + Busan adds a KTX
  round trip ₩108,800 (₩54,400 each way, Dec 2026 fare). The
  homepage itinerary total still quotes transport one-way, so the
  calculator note says round trip explicitly.

## Font

- Noto Sans everywhere (chosen 2026-12-23). Each page loads only
  its language subset from Google Fonts (variable weight 400..900,
  `display=swap`, preconnect): Noto Sans for en/vi, plus Noto Sans
  KR/JP/SC/TC/Thai on ko/ja/zh-cn/zh-tw/th pages. The font stack
  lives in `assets/style.css` body; new pages must copy the three
  font `<link>` lines for their language before the style.css link.
  Admin page uses Noto Sans + KR. Prices/tables use tabular numbers.

## Mobile CTA bar, end share, related cards (2026-12-26)

- Every home/hub/Free This Week/guide page (26 per language, incl. `/ko/`)
  ends with a `.mobile-cta` bar: mobile-only (≤720px), slides in after
  480px of scroll (`assets/app.js`), two buttons reusing that language's
  nav labels — guides/home: Free This Week + Guides; hub: Free + Budget
  calculator; Free This Week: Guides + Budget calculator. Keep it when
  regenerating pages; new guides get the same bar and `/ko/` parity.
  Clicks count separately as `cta-free`/`cta-guide`/`cta-calculator`
  (analytics.js + collect.js allowlist), and share-button clicks as
  `share` — check these in /admin/ before judging the bar.
- A second share button (`.share-btn-end`, same localized label) sits in
  the bottom Instagram box, next to the follow button.
- Related-card rule: a card is either `<a class="card" href="X">` with
  X's own title/description and no inner link, or `<article class="card">`
  with an inner "Read the guide" link. Never mix them — 49 cards once
  wrapped the cost guide in another guide's link. Weakest-linked guides
  (movie locations, convenience store, meals, free things, KTX) got
  proper related cards copied from existing localized cards.

## Language suggestion banner, calculator share link (2026-12-26)

- `assets/app.js` injects a `.lang-banner` below the header when the
  browser's first mappable language (`navigator.languages`) is a public
  language (en/ja/zh-cn/zh-tw/vi/th) different from the page's, linking
  to the same path in that language (slugs are identical across
  languages; zh-TW/HK/MO/Hant map to zh-tw, other zh to zh-cn). Korean
  is never suggested, a Korean-first browser gets no banner, and `/ko/`
  pages never show one. Dismissal is remembered per suggested language
  in `localStorage` (`bkt_lang_dismissed`) only — nothing is sent to a
  server, no personal data is collected. Banner text is in the
  suggested language. No HTML carries the banner, so regenerating
  pages keeps it as long as they load `app.js`; About/Privacy/Copyright
  pages do not load `app.js` and intentionally have no banner.
- Homepage calculator state lives in the URL: `?days=&style=&city=`
  (validated against the real options, days clamped 1–60) restores a
  shared budget on load, and changing the calculator updates the URL
  with `history.replaceState`, so the generic share buttons also carry
  the current budget. The injected "Share my budget" button
  (`.calc-share-btn`, localized in all 7 languages incl. `/ko/`) shares
  that link plus `utm_source=share&utm_medium=calculator#calculator`,
  so shared-budget arrivals are separable in /admin/ UTM stats.
- Measurement: banner accept/dismiss and calculator-share clicks count
  as `lang-suggest` / `lang-dismiss` / `calc-share` (analytics.js
  `data-track` handling + collect.js allowlist), separate from UTM and
  affiliate clicks. Check these in /admin/ before judging either
  feature; `utm share/calculator` pageviews are the inflow they create.
