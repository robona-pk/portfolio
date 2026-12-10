// Data for the "mission log" easter egg, refreshed once a day.
//
// 1. Coverage: countries where someone actually used prernakapoor.site
//    (scrolled, clicked, opened Mira or a case study). Link-preview bots and
//    crawlers load the page but never interact, so they are left out.
// 2. Mira economics: how many questions Mira answers per US$1 of model cost,
//    using the paid-rate estimate recorded on every live answer.
//
// Same server-side env vars as api/visitors.js:
//   POSTHOG_PERSONAL_API_KEY (query:read), POSTHOG_PROJECT_ID
// Vercel's CDN holds the response until the next IST midnight.

const POSTHOG_APP_HOST = 'https://us.posthog.com';
const HOSTS = "('prernakapoor.site', 'www.prernakapoor.site')";
const ENGAGED_EVENTS = "('scroll_depth_reached', '$autocapture', 'engagement_time', 'portfolio_assistant_opened', 'case_study_opened', 'amp_turned_on')";
const IST_OFFSET_SECONDS = 5.5 * 3600;

function lastIstMidnight(nowSeconds) {
  const ist = nowSeconds + IST_OFFSET_SECONDS;
  return ist - (ist % 86400) - IST_OFFSET_SECONDS;
}

async function hogql(projectId, apiKey, query) {
  const response = await fetch(`${POSTHOG_APP_HOST}/api/projects/${projectId}/query/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query }, name: 'portfolio_orbit' }),
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`PostHog ${response.status}: ${(await response.text()).slice(0, 200)}`);
  return (await response.json()).results || [];
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });

  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  const projectId = String(process.env.POSTHOG_PROJECT_ID || '').trim();
  if (!apiKey || !/^\d+$/.test(projectId)) return res.status(503).json({ error: 'Not configured.' });

  const now = Math.floor(Date.now() / 1000);

  // TEMP preview-only diagnostic: what do non-interacting sessions look like?
  if (process.env.VERCEL_ENV === 'preview' && req.query?.diag === 'bots') {
    const rows = await hogql(projectId, apiKey, `
      SELECT country, city, browser, os, ua, count() AS sessions, min(first) AS first_seen, max(first) AS last_seen
      FROM (
        SELECT properties.$session_id AS sid, any(properties.$geoip_country_code) AS country, any(properties.$geoip_city_name) AS city,
               any(properties.$browser) AS browser, any(properties.$os) AS os, any(substring(properties.$raw_user_agent, 1, 90)) AS ua,
               min(timestamp) AS first, max(if(event IN ${ENGAGED_EVENTS}, 1, 0)) AS eng
        FROM events WHERE properties.$host IN ${HOSTS} GROUP BY sid)
      WHERE eng = 0
      GROUP BY country, city, browser, os, ua ORDER BY sessions DESC LIMIT 60`);
    return res.status(200).json(rows);
  }
  const cutoff = lastIstMidnight(now);
  const window = `properties.$host IN ${HOSTS} AND timestamp < fromUnixTimestamp(${cutoff})`;

  try {
    const [countryRows, miraRows] = await Promise.all([
      hogql(projectId, apiKey, `
        SELECT properties.$geoip_country_code AS code, any(properties.$geoip_country_name) AS name
        FROM events
        WHERE ${window} AND event IN ${ENGAGED_EVENTS} AND properties.$geoip_country_code IS NOT NULL
        GROUP BY code ORDER BY code`),
      hogql(projectId, apiKey, `
        SELECT count() AS questions,
               countIf(toFloat(properties.estimated_cost_usd) > 0) AS model_calls,
               sum(toFloat(properties.estimated_cost_usd)) AS cost_usd,
               quantile(0.5)(toFloat(properties.total_latency_ms)) AS median_ms
        FROM events
        WHERE ${window} AND event = 'portfolio_assistant_response'`)
    ]);

    const countries = countryRows
      .filter(([code]) => /^[A-Z]{2}$/.test(String(code || '')))
      .map(([code, name]) => ({ code, name }));
    const [questions = 0, modelCalls = 0, costUsd = 0, medianMs = null] = miraRows[0] || [];
    const q = Number(questions), cost = Number(costUsd);

    const ttl = cutoff + 86400 + 300 - now;
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('Vercel-CDN-Cache-Control', `public, s-maxage=${ttl}, stale-while-revalidate=86400`);
    return res.status(200).json({
      countries,
      mira: {
        questions: q,
        questionsPerDollar: cost > 0 ? Math.floor(q / cost) : null,
        costPerQuestionUsd: q > 0 ? cost / q : null,
        answeredWithoutModelShare: q > 0 ? 1 - Number(modelCalls) / q : null,
        medianMs: medianMs == null ? null : Math.round(Number(medianMs))
      }
    });
  } catch (error) {
    console.error('orbit stats failed', String(error?.message || error).slice(0, 300));
    return res.status(502).json({ error: 'Unavailable.' });
  }
}
