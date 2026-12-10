// Data for the "mission log" easter egg, refreshed once a day.
//
// 1. Coverage: every country the live site has been seen from, split into
//    people and bots. Each visit (PostHog session) is classed as:
//      own    - Prerna's own Claude agents and Claude browser (user agent contains
//               "Claude"); left out completely.
//      bot    - a visit with no interaction that comes from a crawler or
//               link-preview signature: bot/crawler keywords in the user agent,
//               a headless Linux desktop browser, or a known cloud data-centre town.
//      person - everything else, including quick visits with no scrolling.
// 2. Mira economics: how many questions Mira answers per US$1 of model cost,
//    using the paid-rate estimate recorded on every live answer.
//
// Same server-side env vars as api/visitors.js:
//   POSTHOG_PERSONAL_API_KEY (query:read), POSTHOG_PROJECT_ID
// Vercel's CDN holds the response until the next IST midnight.

const POSTHOG_APP_HOST = 'https://us.posthog.com';
const HOSTS = "('prernakapoor.site', 'www.prernakapoor.site')";
const DATA_CENTRE_TOWNS = "('Boydton', 'Ashburn', 'Des Moines', 'Council Bluffs', 'Covington', 'Boardman', 'The Dalles', 'Quincy', 'Falkenstein', 'Frankfurt am Main', 'Santa Clara', 'North Charleston')";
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

  const cutoff = lastIstMidnight(now);
  const window = `properties.$host IN ${HOSTS} AND timestamp < fromUnixTimestamp(${cutoff})`;

  try {
    const [countryRows, miraRows] = await Promise.all([
      hogql(projectId, apiKey, `
        SELECT code, any(name) AS name, countIf(kind = 'person') AS people, countIf(kind = 'bot') AS bots
        FROM (
          SELECT code, name,
                 multiIf(ua ILIKE '%claude%', 'own',
                         eng = 0 AND (ua ILIKE '%bot%' OR ua ILIKE '%crawl%' OR ua ILIKE '%spider%' OR ua ILIKE '%headless%'
                                      OR ua ILIKE '%compatible;%' OR ua ILIKE '%X11; Linux x86_64%' OR city IN ${DATA_CENTRE_TOWNS}), 'bot',
                         'person') AS kind
          FROM (
            SELECT properties.$session_id AS sid,
                   any(properties.$geoip_country_code) AS code, any(properties.$geoip_country_name) AS name,
                   any(properties.$geoip_city_name) AS city, any(properties.$raw_user_agent) AS ua,
                   max(if(event IN ${ENGAGED_EVENTS}, 1, 0)) AS eng
            FROM events
            WHERE ${window} AND properties.$session_id IS NOT NULL
            GROUP BY sid))
        WHERE code IS NOT NULL
        GROUP BY code ORDER BY code`),
      hogql(projectId, apiKey, `
        SELECT count() AS questions,
               countIf(toFloat(properties.estimated_cost_usd) > 0) AS model_calls,
               sum(toFloat(properties.estimated_cost_usd)) AS cost_usd,
               quantile(0.5)(toFloat(properties.total_latency_ms)) AS median_ms
        FROM events
        WHERE ${window} AND event = 'portfolio_assistant_response'`)
    ]);

    const rows = countryRows.filter(([code]) => /^[A-Z]{2}$/.test(String(code || '')));
    const countries = rows
      .filter(([, , people, bots]) => Number(people) > 0 || Number(bots) > 0)
      .map(([code, name, people]) => ({ code, name, seenBy: Number(people) > 0 ? 'people' : 'bots' }));
    const botVisits = rows.reduce((sum, r) => sum + Number(r[3] || 0), 0);
    const botCountries = rows.filter(r => Number(r[3]) > 0).length;
    const [questions = 0, modelCalls = 0, costUsd = 0, medianMs = null] = miraRows[0] || [];
    const q = Number(questions), cost = Number(costUsd);

    const ttl = cutoff + 86400 + 300 - now;
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('Vercel-CDN-Cache-Control', `public, s-maxage=${ttl}, stale-while-revalidate=86400`);
    return res.status(200).json({
      countries,
      bots: { visits: botVisits, countries: botCountries },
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
