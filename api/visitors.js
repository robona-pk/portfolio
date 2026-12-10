// Running count of visits (sessions) to prernakapoor.site, refreshed once a day.
//
// The count comes from PostHog (the same project the site already reports to)
// and covers every day up to the most recent IST midnight. Vercel's CDN holds
// the answer until the next IST midnight, so PostHog is queried about once a
// day no matter how many people load the page.
//
// Needs two server-side Vercel environment variables:
//   POSTHOG_PERSONAL_API_KEY  personal API key with the "query:read" scope
//   POSTHOG_PROJECT_ID        numeric PostHog project ID
// Until both are set the endpoint returns 503 and the footer shows nothing.

const POSTHOG_APP_HOST = 'https://us.posthog.com';
const PRODUCTION_HOSTS = ['prernakapoor.site', 'www.prernakapoor.site'];
const IST_OFFSET_SECONDS = 5.5 * 3600;
const REFRESH_GRACE_SECONDS = 300;

function lastIstMidnight(nowSeconds) {
  const istSeconds = nowSeconds + IST_OFFSET_SECONDS;
  return istSeconds - (istSeconds % 86400) - IST_OFFSET_SECONDS;
}

function istDate(unixSeconds) {
  return new Date((unixSeconds + IST_OFFSET_SECONDS) * 1000).toISOString().slice(0, 10);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });

  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  const projectId = String(process.env.POSTHOG_PROJECT_ID || '').trim();
  if (!apiKey || !/^\d+$/.test(projectId)) {
    return res.status(503).json({ error: 'Visitor count is not configured.' });
  }

  const now = Math.floor(Date.now() / 1000);

  // TEMP preview-only diagnostic: visits by place.
  if (process.env.VERCEL_ENV === 'preview' && req.query?.diag === 'geo') {
    const q = `SELECT properties.$geoip_country_name AS country, properties.$geoip_city_name AS city,
                 count(DISTINCT properties.$session_id) AS visits, count(DISTINCT distinct_id) AS people,
                 min(timestamp) AS first_visit, max(timestamp) AS last_visit
               FROM events WHERE event = '$pageview' AND properties.$host = 'www.prernakapoor.site'
               GROUP BY country, city ORDER BY visits DESC LIMIT 80`;
    const r = await fetch(`${POSTHOG_APP_HOST}/api/projects/${projectId}/query/`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ query: { kind: 'HogQLQuery', query: q } })
    });
    const j = await r.json().catch(() => ({}));
    return res.status(r.status).json({ columns: j.columns, results: j.results, error: j.error || j.detail });
  }
  const cutoff = lastIstMidnight(now);
  const hosts = PRODUCTION_HOSTS.map(host => `'${host}'`).join(', ');
  const query = `
    SELECT count(DISTINCT properties.$session_id) AS visits, min(timestamp) AS first_seen
    FROM events
    WHERE event = '$pageview'
      AND properties.$host IN (${hosts})
      AND properties.$session_id IS NOT NULL
      AND timestamp < fromUnixTimestamp(${cutoff})`;

  try {
    const response = await fetch(`${POSTHOG_APP_HOST}/api/projects/${projectId}/query/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ query: { kind: 'HogQLQuery', query }, name: 'portfolio_visit_count' }),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      console.error('PostHog visitor query failed', response.status, (await response.text()).slice(0, 300));
      return res.status(502).json({ error: 'Visitor count is unavailable.' });
    }
    const payload = await response.json();
    const [visits, firstSeen] = payload?.results?.[0] || [];
    const count = Number(visits);
    if (!Number.isFinite(count)) return res.status(502).json({ error: 'Visitor count is unavailable.' });

    const ttl = cutoff + 86400 + REFRESH_GRACE_SECONDS - now;
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('Vercel-CDN-Cache-Control', `public, s-maxage=${ttl}, stale-while-revalidate=86400`);
    return res.status(200).json({
      visits: count,
      since: firstSeen ? String(firstSeen).slice(0, 10) : null,
      asOf: istDate(cutoff - 1)
    });
  } catch (error) {
    console.error('PostHog visitor query error', error?.name || error);
    return res.status(502).json({ error: 'Visitor count is unavailable.' });
  }
}
