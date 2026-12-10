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

  // TEMP preview-only diagnostic: Mira and site metrics, fixed queries only.
  if (process.env.VERCEL_ENV === 'preview' && req.query?.diag) {
    const H = "properties.$host = 'www.prernakapoor.site'";
    const Q = {
      mira: `SELECT count() AS questions, count(DISTINCT properties.$session_id) AS sessions, count(DISTINCT distinct_id) AS askers,
               countIf(properties.fallback = true) AS fallbacks, quantile(0.5)(toFloat(properties.total_latency_ms)) AS p50_ms,
               sum(toFloat(properties.estimated_cost_usd)) AS cost, min(timestamp) AS first
             FROM events WHERE event = 'portfolio_assistant_response' AND ${H}`,
      modes: `SELECT properties.answer_mode AS m, properties.security_mode AS sm, count() FROM events
              WHERE event = 'portfolio_assistant_response' AND ${H} GROUP BY m, sm ORDER BY count() DESC`,
      helpful: `SELECT event, properties.helpfulness_rating AS r, properties.feedback_reason AS fr, count() FROM events
                WHERE event IN ('portfolio_assistant_helpfulness','portfolio_assistant_feedback_reason') AND ${H} GROUP BY event, r, fr`,
      questions: `SELECT lower(trim(properties.user_question)) AS q, count() AS n FROM events
                  WHERE event = 'portfolio_assistant_response' AND ${H} GROUP BY q ORDER BY n DESC LIMIT 60`,
      conv: `SELECT properties.conversion_type AS t, properties.assistant_request_id IS NOT NULL AS after_mira,
               count() AS n, count(DISTINCT properties.$session_id) AS s FROM events
             WHERE event = 'portfolio_conversion' AND ${H} GROUP BY t, after_mira`,
      site: `SELECT count(DISTINCT properties.$session_id) AS visits,
               count(DISTINCT if(event='portfolio_assistant_response', properties.$session_id, NULL)) AS mira_visits,
               count(DISTINCT if(event='amp_turned_on', properties.$session_id, NULL)) AS friday_visits,
               count(DISTINCT if(event='case_study_opened', properties.$session_id, NULL)) AS case_visits,
               count(DISTINCT if(event='resume_opened', properties.$session_id, NULL)) AS resume_visits,
               count(DISTINCT properties.$geoip_country_name) AS countries,
               count(DISTINCT properties.$geoip_city_name) AS cities
             FROM events WHERE ${H}`,
      geo: `SELECT properties.$geoip_country_name AS c, count(DISTINCT properties.$session_id) AS v FROM events
            WHERE event = '$pageview' AND ${H} GROUP BY c ORDER BY v DESC LIMIT 20`,
      events: `SELECT event, count() FROM events WHERE ${H} GROUP BY event ORDER BY count() DESC LIMIT 40`
    };
    const q = Q[String(req.query.diag)];
    if (!q) return res.status(400).json({ error: 'unknown' });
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
