/*
 * PostHog attribution super properties.
 *
 * First touch (register_once, never overwritten):
 *   initial_utm_source / _medium / _campaign / _content / _term
 *   initial_referrer, initial_referring_domain
 *
 * Per session (register, refreshed whenever PostHog starts a new session):
 *   session_utm_source / _medium / _campaign / _content / _term
 *   session_referrer, session_referring_domain
 *
 * Plain-language source (both first touch and per session):
 *   initial_source / initial_channel, session_source / session_channel
 *   source  = LinkedIn, Google, ChatGPT, Perplexity, GitHub, Resume, Direct, ...
 *             (UTM source wins; otherwise the referring site; unknown sites
 *             keep their domain so nothing is hidden)
 *   channel = Social, Search, AI, Email, Owned, Content, Job search, Offline, Referral, Direct
 *
 * The session_ prefix keeps these from colliding with the utm_* / $referrer
 * properties posthog-js already manages. Missing values are null, and an empty
 * or same-site referrer is recorded as '$direct' (PostHog's own convention).
 */
(function (w, d) {
  'use strict';
  if (typeof w === 'undefined' || typeof d === 'undefined' || !w.location) return;

  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var LAST_SESSION_KEY = 'pk_attr_last_session_id';
  var DIRECT = '$direct';

  // Snapshot the landing context once per page load, before pushState changes the URL.
  var landing = (function () {
    var out = { utm: {}, referrer: DIRECT, referringDomain: DIRECT, external: false };
    try {
      var params = new URLSearchParams(w.location.search);
      UTM_KEYS.forEach(function (k) {
        var v = params.get(k);
        if (v && v.trim()) out.utm[k] = v.trim().slice(0, 200);
      });
    } catch (e) {}
    try {
      if (d.referrer) {
        var host = new URL(d.referrer).hostname;
        out.referrer = d.referrer;
        out.referringDomain = host;
        out.external = host !== w.location.hostname;
      }
    } catch (e) {}
    return out;
  })();


  // ---- plain-language source -------------------------------------------
  var UTM_SOURCES = [
    [/^(linkedin|li|lnkd)/, 'LinkedIn'], [/^github/, 'GitHub'], [/^(resume|cv)/, 'Resume'],
    [/^(email|gmail|mail|signature|outlook)/, 'Email'], [/^(chatgpt|openai)/, 'ChatGPT'],
    [/^perplexity/, 'Perplexity'], [/^gemini/, 'Gemini'], [/^(claude|anthropic)/, 'Claude'],
    [/^copilot/, 'Copilot'], [/^google/, 'Google'], [/^bing/, 'Bing'],
    [/^whatsapp/, 'WhatsApp'], [/^(twitter|x$|x\.com)/, 'X'],
    [/^(job_application|naukri|instahyre|wellfound|cutshort)/, 'Job application'],
    [/^medium/, 'Medium'], [/^substack/, 'Substack'], [/^(hackernews|hn$)/, 'Hacker News'],
    [/^topmate/, 'Topmate'], [/^(meetup|talk)/, 'Meetup']
  ];
  var REF_DOMAINS = [
    [/(^|\.)linkedin\.com$|^lnkd\.in$|^com\.linkedin\./, 'LinkedIn'],
    [/^gemini\.google\.com$|^bard\.google\.com$/, 'Gemini'],
    [/^mail\.google\.com$|outlook\.(live|office)\.com$/, 'Email'],
    [/(^|\.)google\.[a-z.]+$|^com\.google\.android\.googlequicksearchbox$/, 'Google'],
    [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'],
    [/(^|\.)chatgpt\.com$|^chat\.openai\.com$/, 'ChatGPT'], [/(^|\.)perplexity\.ai$/, 'Perplexity'],
    [/(^|\.)claude\.ai$/, 'Claude'], [/^copilot\.microsoft\.com$/, 'Copilot'],
    [/(^|\.)github\.com$/, 'GitHub'], [/^t\.co$|(^|\.)x\.com$|(^|\.)twitter\.com$/, 'X'],
    [/whatsapp/, 'WhatsApp'], [/(^|\.)naukri\.com$|(^|\.)instahyre\.com$|(^|\.)wellfound\.com$/, 'Job application'],
    [/(^|\.)medium\.com$/, 'Medium'], [/(^|\.)substack\.com$/, 'Substack'], [/^news\.ycombinator\.com$/, 'Hacker News'],
    [/(^|\.)topmate\.io$/, 'Topmate']
  ];
  var CHANNELS = {
    LinkedIn: 'Social', X: 'Social', WhatsApp: 'Social',
    Google: 'Search', Bing: 'Search', DuckDuckGo: 'Search',
    ChatGPT: 'AI', Perplexity: 'AI', Gemini: 'AI', Claude: 'AI', Copilot: 'AI',
    Email: 'Email', GitHub: 'Owned', Resume: 'Owned', Topmate: 'Owned', 'Job application': 'Job search',
    Medium: 'Content', Substack: 'Content', 'Hacker News': 'Social', Meetup: 'Offline', Direct: 'Direct'
  };
  function classify(utmSource, referringDomain) {
    var src = null;
    var u = (utmSource || '').toLowerCase();
    if (u) {
      for (var i = 0; i < UTM_SOURCES.length; i++) if (UTM_SOURCES[i][0].test(u)) { src = UTM_SOURCES[i][1]; break; }
      if (!src) src = utmSource;
    } else if (referringDomain && referringDomain !== DIRECT) {
      var r = referringDomain.toLowerCase();
      for (var j = 0; j < REF_DOMAINS.length; j++) if (REF_DOMAINS[j][0].test(r)) { src = REF_DOMAINS[j][1]; break; }
      if (!src) src = r.replace(/^www\./, '');
    } else {
      src = 'Direct';
    }
    return { source: src, channel: CHANNELS[src] || 'Referral' };
  }

  var landingApplied = false;

  function readLastSession() {
    try { return w.localStorage.getItem(LAST_SESSION_KEY); } catch (e) { return null; }
  }
  function writeLastSession(id) {
    try { if (id) w.localStorage.setItem(LAST_SESSION_KEY, id); } catch (e) {}
  }

  function registerFirstTouch(ph) {
    var props = {
      initial_referrer: landing.referrer,
      initial_referring_domain: landing.referringDomain
    };
    UTM_KEYS.forEach(function (k) { props['initial_' + k] = landing.utm[k] || null; });
    ph.register_once(props);
    // Label the stored first touch (returning visitors keep their original one).
    var get = function (k) { try { return ph.get_property(k); } catch (e) { return undefined; } };
    var firstUtm = get('initial_utm_source');
    var firstRef = get('initial_referring_domain');
    if (firstUtm === undefined && firstRef === undefined) { firstUtm = props.initial_utm_source; firstRef = props.initial_referring_domain; }
    if (firstRef === w.location.hostname) firstRef = DIRECT;
    var c = classify(firstUtm, firstRef);
    ph.register_once({ initial_source: c.source, initial_channel: c.channel });
  }

  function registerSession(ph, sessionId) {
    // Only the first session seen in this page load can use the landing
    // URL/referrer. A session that rotates later in the same tab (30 min idle)
    // has no new landing, so it is recorded as direct.
    var useLanding = !landingApplied;
    landingApplied = true;

    if (sessionId && sessionId === readLastSession()) return; // same session (e.g. reload)

    var external = useLanding && landing.external;
    var props = {
      session_referrer: external ? landing.referrer : DIRECT,
      session_referring_domain: external ? landing.referringDomain : DIRECT
    };
    UTM_KEYS.forEach(function (k) {
      props['session_' + k] = (useLanding && landing.utm[k]) || null;
    });
    var c = classify(props.session_utm_source, props.session_referring_domain);
    props.session_source = c.source;
    props.session_channel = c.channel;
    ph.register(props);
    writeLastSession(sessionId);
  }

  // Call from posthog.init's `loaded` callback. It runs before the initial
  // $pageview is captured, so that pageview already carries these properties.
  function init(ph) {
    try {
      registerFirstTouch(ph);
      registerSession(ph, ph.get_session_id());
      if (typeof ph.onSessionId === 'function') {
        ph.onSessionId(function (sid) { registerSession(ph, sid); });
      }
    } catch (e) {}
  }

  w.pkAttribution = { init: init, classify: classify };
})(typeof window !== 'undefined' ? window : undefined, typeof document !== 'undefined' ? document : undefined);
