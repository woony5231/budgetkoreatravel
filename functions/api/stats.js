// POST /api/stats { password, days } — admin aggregates.
// Password: env var ADMIN_PASSWORD (Cloudflare Pages > Settings > Variables and Secrets).
// Storage: D1 binding named DB.

function seoulDateOffset(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(d);
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function onRequest(context) {
  if (context.request.method !== 'POST') {
    return Response.json({ ok: false, error: 'method_not_allowed' },
      { status: 405, headers: { Allow: 'POST' } });
  }
  return handlePost(context);
}

async function handlePost(context) {
  const { request, env } = context;
  if (!env.ADMIN_PASSWORD) {
    return Response.json({ ok: false, error: 'password_not_set' }, { status: 503 });
  }
  if (!env.DB) {
    return Response.json({ ok: false, error: 'db_not_bound' }, { status: 503 });
  }
  let data;
  try {
    data = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'bad_json' }, { status: 400 });
  }
  // Rate limit: max 10 failed attempts per IP per 15 minutes (D1-backed,
  // IP stored only as a salted hash).
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipHashBuf = await crypto.subtle.digest('SHA-256',
    new TextEncoder().encode(String(env.ADMIN_PASSWORD) + ':' + ip));
  const ipHash = [...new Uint8Array(ipHashBuf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const windowStart = Math.floor(Date.now() / 900000);
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS auth_attempts (
    ip_hash TEXT NOT NULL, window_start INTEGER NOT NULL, count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (ip_hash, window_start))`).run();
  const attempt = await env.DB.prepare(
    'SELECT count FROM auth_attempts WHERE ip_hash = ?1 AND window_start = ?2'
  ).bind(ipHash, windowStart).first();
  if (attempt && attempt.count >= 10) {
    return Response.json({ ok: false, error: 'too_many_attempts' },
      { status: 429, headers: { 'Retry-After': '900' } });
  }
  if (!timingSafeEqual(String(data.password || '').slice(0, 200), String(env.ADMIN_PASSWORD))) {
    await env.DB.prepare(`INSERT INTO auth_attempts (ip_hash, window_start, count) VALUES (?1, ?2, 1)
      ON CONFLICT (ip_hash, window_start) DO UPDATE SET count = count + 1`)
      .bind(ipHash, windowStart).run();
    await new Promise((resolve) => setTimeout(resolve, 500));
    return Response.json({ ok: false, error: 'wrong_password' }, { status: 401 });
  }
  await env.DB.prepare('DELETE FROM auth_attempts WHERE ip_hash = ?1').bind(ipHash).run();

  const days = [1, 7, 30, 90].includes(data.days) ? data.days : 7;
  const from = seoulDateOffset(days - 1);
  const db = env.DB;

  // Tables may not exist yet if no collect event has arrived; create them
  // (same definitions as collect.js) so aggregates return zeros, not a 500.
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
    db.prepare(`CREATE TABLE IF NOT EXISTS play_visitors (
      date TEXT NOT NULL,
      vhash TEXT NOT NULL,
      PRIMARY KEY (date, vhash)
    )`),
  ]);

  const q = async (sql, ...binds) => (await db.prepare(sql).bind(...binds).all()).results || [];

  const from30 = seoulDateOffset(29);
  const [totals, uniques, daily, byLang, topPages, clickKinds, clickTargets, refs, countries, utms, uniques30,
    playTotals, playUniques, playDaily, playRefs, playCountries, playUtms] =
    await Promise.all([
      q(`SELECT kind, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind IN ('pageview','visit') GROUP BY kind`, from),
      q(`SELECT COUNT(*) AS total FROM visitors WHERE date >= ?1`, from),
      q(`SELECT date, kind, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND (kind IN ('pageview','visit') OR kind LIKE 'click:%')
         GROUP BY date, kind ORDER BY date`, from),
      q(`SELECT lang, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind = 'pageview' GROUP BY lang ORDER BY total DESC`, from),
      q(`SELECT path, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind = 'pageview' GROUP BY path ORDER BY total DESC LIMIT 20`, from),
      q(`SELECT kind, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind LIKE 'click:%' GROUP BY kind ORDER BY total DESC`, from),
      q(`SELECT kind, target, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind LIKE 'click:%' AND target != ''
         GROUP BY kind, target ORDER BY total DESC LIMIT 20`, from),
      q(`SELECT target, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind = 'ref' GROUP BY target ORDER BY total DESC LIMIT 15`, from),
      q(`SELECT target, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind = 'country' GROUP BY target ORDER BY total DESC LIMIT 15`, from),
      q(`SELECT target, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind = 'utm' GROUP BY target ORDER BY total DESC LIMIT 15`, from),
      q(`SELECT COUNT(*) AS total FROM visitors WHERE date >= ?1`, from30),
      // play.budgetkoreatravel.com (운정 한바퀴), stored with 'play:' kinds.
      q(`SELECT kind, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind IN ('play:pageview','play:visit') GROUP BY kind`, from),
      q(`SELECT COUNT(*) AS total FROM play_visitors WHERE date >= ?1`, from),
      q(`SELECT date, kind, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind IN ('play:pageview','play:visit')
         GROUP BY date, kind ORDER BY date`, from),
      q(`SELECT target, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind = 'play:ref' GROUP BY target ORDER BY total DESC LIMIT 15`, from),
      q(`SELECT target, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind = 'play:country' GROUP BY target ORDER BY total DESC LIMIT 15`, from),
      q(`SELECT target, SUM(count) AS total FROM counters
         WHERE date >= ?1 AND kind = 'play:utm' GROUP BY target ORDER BY total DESC LIMIT 15`, from),
    ]);

  const totalOf = (kind) => (totals.find((r) => r.kind === kind) || {}).total || 0;
  const clicks = clickKinds.reduce((s, r) => s + r.total, 0);

  // Build a complete daily series (fill missing days with 0).
  const dailyMap = {};
  for (const r of daily) {
    dailyMap[r.date] = dailyMap[r.date] || { date: r.date, pageviews: 0, visits: 0, clicks: 0 };
    if (r.kind === 'pageview') dailyMap[r.date].pageviews = r.total;
    else if (r.kind === 'visit') dailyMap[r.date].visits = r.total;
    else dailyMap[r.date].clicks += r.total;
  }
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = seoulDateOffset(i);
    series.push(dailyMap[d] || { date: d, pageviews: 0, visits: 0, clicks: 0 });
  }

  const playTotalOf = (kind) => (playTotals.find((r) => r.kind === kind) || {}).total || 0;
  const playDailyMap = {};
  for (const r of playDaily) {
    playDailyMap[r.date] = playDailyMap[r.date] || { date: r.date, pageviews: 0, visits: 0 };
    if (r.kind === 'play:pageview') playDailyMap[r.date].pageviews = r.total;
    else if (r.kind === 'play:visit') playDailyMap[r.date].visits = r.total;
  }
  const playSeries = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = seoulDateOffset(i);
    playSeries.push(playDailyMap[d] || { date: d, pageviews: 0, visits: 0 });
  }

  return Response.json({
    ok: true,
    days,
    from,
    summary: {
      visits: totalOf('visit'),
      uniqueVisitors: (uniques[0] || {}).total || 0,
      pageviews: totalOf('pageview'),
      clicks,
    },
    daily: series,
    byLang,
    topPages,
    clickKinds,
    clickTargets,
    refs,
    countries,
    utms,
    goal: {
      targetMonthlyVisitors: 1000,
      uniqueVisitors30d: (uniques30[0] || {}).total || 0,
      from30,
    },
    play: {
      host: 'play.budgetkoreatravel.com',
      summary: {
        visits: playTotalOf('play:visit'),
        uniqueVisitors: (playUniques[0] || {}).total || 0,
        pageviews: playTotalOf('play:pageview'),
      },
      daily: playSeries,
      refs: playRefs,
      countries: playCountries,
      utms: playUtms,
    },
  }, { headers: { 'Cache-Control': 'no-store' } });
}
