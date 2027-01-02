// POST /api/collect — pageview / visit / click counter.
// Storage: D1 binding named DB (set in Cloudflare Pages > Settings > Bindings).
// Privacy: no IP, no user-agent, no cookies. Visitor ids are SHA-256 hashed
// with the date before storage, so they cannot be linked across days.

let schemaReady = false;

async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS counters (
      date TEXT NOT NULL,
      kind TEXT NOT NULL,
      path TEXT NOT NULL DEFAULT '',
      lang TEXT NOT NULL DEFAULT '',
      target TEXT NOT NULL DEFAULT '',
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (date, kind, path, lang, target)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS visitors (
      date TEXT NOT NULL,
      vhash TEXT NOT NULL,
      PRIMARY KEY (date, vhash)
    )`),
    // play.budgetkoreatravel.com (운정 한바퀴) unique visitors, kept apart
    // from the main site so /admin can show the two separately.
    db.prepare(`CREATE TABLE IF NOT EXISTS play_visitors (
      date TEXT NOT NULL,
      vhash TEXT NOT NULL,
      PRIMARY KEY (date, vhash)
    )`),
  ]);
  schemaReady = true;
}

function seoulDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const clean = (v, max) => String(v == null ? '' : v).slice(0, max);

const ALLOWED_HOSTS = new Set([
  'budgetkoreatravel.com',
  'www.budgetkoreatravel.com',
  'budgetkoreatravel.pages.dev',
  // 운정 한바퀴 game. Its events are stored with a 'play:' kind prefix.
  'play.budgetkoreatravel.com',
]);

const PLAY_HOST = 'play.budgetkoreatravel.com';

function originHost(request) {
  // Browsers always send Origin on POST (fetch/sendBeacon), even same-origin.
  // Fall back to Referer if Origin is absent; reject when both are missing
  // or point elsewhere, so scripts cannot inject fake stats from off-site.
  const raw = request.headers.get('Origin') || request.headers.get('Referer') || '';
  if (!raw) return '';
  try {
    return new URL(raw).hostname;
  } catch {
    return '';
  }
}

function isAllowedHost(host) {
  return ALLOWED_HOSTS.has(host) || host.endsWith('.budgetkoreatravel.pages.dev');
}

// The play site posts cross-origin, so its requests need CORS headers.
// Only the exact play origin is echoed back; no credentials are involved.
function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  try {
    if (new URL(origin).hostname === PLAY_HOST) {
      return {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Vary': 'Origin',
      };
    }
  } catch { /* no Origin header */ }
  return {};
}

export async function onRequest(context) {
  const { request } = context;
  if (request.method === 'OPTIONS') {
    if (!isAllowedHost(originHost(request))) {
      return Response.json({ ok: false, error: 'forbidden_origin' }, { status: 403 });
    }
    return new Response(null, { status: 204, headers: corsHeaders(request) });
  }
  if (request.method !== 'POST') {
    return Response.json({ ok: false, error: 'method_not_allowed' },
      { status: 405, headers: { Allow: 'POST, OPTIONS', ...corsHeaders(request) } });
  }
  return handlePost(context);
}

async function handlePost(context) {
  const { request, env } = context;
  const host = originHost(request);
  if (!isAllowedHost(host)) {
    return Response.json({ ok: false, error: 'forbidden_origin' },
      { status: 403, headers: corsHeaders(request) });
  }
  const isPlay = host === PLAY_HOST;
  const prefix = isPlay ? 'play:' : '';
  if (!env.DB) {
    return Response.json({ ok: false, error: 'db_not_bound' },
      { status: 503, headers: corsHeaders(request) });
  }
  let data;
  try {
    data = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'bad_json' },
      { status: 400, headers: corsHeaders(request) });
  }

  const date = seoulDate();
  const rawPath = clean(data.path, 200) || '/';
  const path = /^\/[A-Za-z0-9/_-]*$/.test(rawPath) ? rawPath : '/';
  const ALLOWED_LANGS = new Set(['en', 'ko', 'ja', 'zh-cn', 'zh-tw', 'vi', 'th']);
  const lang = ALLOWED_LANGS.has(data.lang) ? data.lang : (isPlay ? 'ko' : 'en');
  if (!isPlay && (path.startsWith('/admin') || path.startsWith('/api'))) {
    return Response.json({ ok: true, skipped: true }, { headers: corsHeaders(request) });
  }

  await ensureSchema(env.DB);
  const bump = (kind, p, l, target) =>
    env.DB.prepare(
      `INSERT INTO counters (date, kind, path, lang, target, count) VALUES (?1, ?2, ?3, ?4, ?5, 1)
       ON CONFLICT (date, kind, path, lang, target) DO UPDATE SET count = count + 1`
    ).bind(date, kind, p, l, target);

  const stmts = [];
  if (data.type === 'pageview') {
    stmts.push(bump(prefix + 'pageview', path, lang, ''));
    if (data.visit) stmts.push(bump(prefix + 'visit', '', lang, ''));
    const refRaw = clean(data.ref, 120).replace(/[\u0000-\u001f\u007f]/g, '');
    const ref = /^[A-Za-z0-9.-]+$/.test(refRaw) ? refRaw : '';
    if (ref && !/budgetkoreatravel/.test(ref)) stmts.push(bump(prefix + 'ref', '', '', ref));
    const utmRaw = clean(data.utm, 90).toLowerCase();
    const utm = /^[a-z0-9_-]{1,40}(\/[a-z0-9_-]{1,40})?$/.test(utmRaw) ? utmRaw : '';
    if (utm) stmts.push(bump(prefix + 'utm', '', lang, utm));
    const country = request.cf && request.cf.country ? String(request.cf.country) : '';
    if (country && country !== 'XX' && country !== 'T1') stmts.push(bump(prefix + 'country', '', '', country));
    const vidRaw = clean(data.vid, 80);
    const vid = /^[A-Za-z0-9_-]{8,80}$/.test(vidRaw) ? vidRaw : '';
    if (vid) {
      const vhash = await sha256(date + ':' + prefix + vid);
      stmts.push(env.DB.prepare(
        `INSERT OR IGNORE INTO ${isPlay ? 'play_visitors' : 'visitors'} (date, vhash) VALUES (?1, ?2)`
      ).bind(date, vhash));
    }
  } else if (data.type === 'click') {
    const ALLOWED_KINDS = new Set(['guide', 'google-maps', 'instagram', 'external',
      'free-this-week', 'language-home', 'internal', 'anchor', 'affiliate',
      'affiliate-airalo', 'affiliate-klook', 'affiliate-aviasales', 'pinterest', 'share', 'kit',
      'cta-free', 'cta-guide', 'cta-calculator',
      'lang-suggest', 'lang-dismiss', 'calc-share']);
    const kind = ALLOWED_KINDS.has(data.kind) ? data.kind : 'internal';
    const target = clean(data.target, 200).replace(/[\u0000-\u001f\u007f<>"'`]/g, '');
    stmts.push(bump(prefix + 'click:' + kind, path, lang, target));
  } else {
    return Response.json({ ok: false, error: 'bad_type' },
      { status: 400, headers: corsHeaders(request) });
  }

  await env.DB.batch(stmts);
  return Response.json({ ok: true }, { headers: corsHeaders(request) });
}
