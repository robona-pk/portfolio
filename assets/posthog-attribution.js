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

  w.pkAttribution = { init: init };
})(typeof window !== 'undefined' ? window : undefined, typeof document !== 'undefined' ? document : undefined);
