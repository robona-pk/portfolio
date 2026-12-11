/* Mission log easter egg.
   Unlock it by catching the shooting star that crosses the hero, clicking the
   planet logo, or typing "orbit".
   Shows where the portfolio has been read (coverage only, no counts) and how
   cheaply Mira runs. Data comes from /api/orbit (PostHog, refreshed daily).
   Nothing loads until the egg is opened: the map JSON and stats are fetched then. */
(() => {
  const logo = document.querySelector('.nav-logo');
  let built = false, overlay = null, lastFocus = null;

  function track(name, props) {
    try { if (window.posthog && posthog.capture) posthog.capture(name, props); } catch (e) {}
  }

  const CSS = `
  .orb-ov{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:1.25rem;background:rgba(3,2,10,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;transition:opacity .25s ease}
  .orb-ov.on{opacity:1}
  .orb-ov[hidden]{display:none}
  .orb-card{position:relative;width:min(780px,100%);max-height:calc(100vh - 2.5rem);overflow:auto;background:linear-gradient(180deg,rgba(18,14,38,.96),rgba(8,6,22,.97));border:1px solid var(--bhi,rgba(201,178,255,.26));border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.55),0 0 0 1px rgba(201,178,255,.05) inset;padding:1.6rem 1.75rem 1.4rem;color:var(--t1);transform:translateY(12px) scale(.985);transition:transform .35s cubic-bezier(.22,.61,.36,1)}
  .orb-ov.on .orb-card{transform:none}
  .orb-x{position:absolute;top:.9rem;right:.9rem;width:34px;height:34px;border-radius:50%;border:1px solid var(--border);background:transparent;color:var(--t2);font-size:1.1rem;line-height:1;cursor:pointer}
  .orb-x:hover,.orb-x:focus-visible{border-color:var(--s);color:var(--t1);outline:none}
  .orb-kicker{font-size:.62rem;letter-spacing:.2em;text-transform:uppercase;color:var(--s);font-weight:600;margin:0 0 .45rem}
  .orb-h{font-family:var(--fs,'Sora',sans-serif);font-size:clamp(1.25rem,2.6vw,1.6rem);font-weight:600;letter-spacing:-.01em;margin:0 0 .3rem}
  .orb-sub{font-size:.85rem;color:var(--t3);margin:0 0 1rem;line-height:1.5}
  .orb-map{position:relative;border:1px solid var(--border);border-radius:14px;background:radial-gradient(120% 90% at 70% 40%,rgba(123,92,255,.10),transparent 60%),rgba(5,4,14,.6);padding:.6rem .5rem .3rem;overflow:hidden}
  .orb-map svg{display:block;width:100%;height:auto}
  .orb-map .d{fill:rgba(201,178,255,.13)}
  .orb-map .d.lit{fill:var(--s);opacity:0;animation:orbLit .6s ease forwards}
  .orb-bots{font-size:.8rem;color:var(--t2);margin:.7rem 0 0;line-height:1.5}
  .orb-bots b{color:var(--s);font-weight:600}
  .orb-map .ring{fill:none;stroke:#F2C46D;stroke-width:.35;opacity:.0;transform-box:fill-box;transform-origin:center;animation:orbPing 2.8s ease-out infinite}
  .orb-map .core{fill:#F2C46D}
  @keyframes orbLit{to{opacity:1}}
  @keyframes orbPing{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(2.6)}}
  .orb-chips{display:flex;flex-wrap:wrap;gap:.4rem;margin:.85rem 0 0;padding:0;list-style:none}
  .orb-chips li{font-size:.75rem;color:var(--t2);border:1px solid var(--border);border-radius:999px;padding:.28rem .65rem;background:rgba(201,178,255,.05)}
  .orb-sec{margin-top:1.4rem;padding-top:1.2rem;border-top:1px solid var(--border)}
  .orb-hero{display:flex;align-items:baseline;gap:.6rem;flex-wrap:wrap;margin:.2rem 0 .2rem}
  .orb-big{font-family:var(--fs,'Sora',sans-serif);font-size:clamp(2rem,5vw,2.8rem);font-weight:700;color:var(--s);letter-spacing:-.02em;line-height:1}
  .orb-big-l{font-size:.95rem;color:var(--t1);font-weight:500}
  .orb-note{font-size:.78rem;color:var(--t3);margin:.15rem 0 0;line-height:1.5}
  .orb-off{font-size:.8rem;color:var(--t3);margin:.6rem 0 0}
  @media(max-width:640px){.orb-card{padding:1.3rem 1.1rem 1.1rem}}
  @media(prefers-reduced-motion:reduce){.orb-map .ring{animation:none;opacity:.6}.orb-map .d.lit{animation:none;opacity:1}.orb-ov,.orb-card{transition:none}}
  `;

  function build() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    overlay = document.createElement('div');
    overlay.className = 'orb-ov';
    overlay.hidden = true;
    overlay.innerHTML = `
      <div class="orb-card" role="dialog" aria-modal="true" aria-labelledby="orbTitle">
        <button type="button" class="orb-x" aria-label="Close mission log">&times;</button>
        <p class="orb-kicker">&#10022; Mission log &middot; you found it</p>
        <h2 class="orb-h" id="orbTitle">Where this portfolio has landed</h2>
        <p class="orb-sub">Every lit-up country is somewhere this site has been seen from.</p>
        <div class="orb-map" id="orbMap" aria-hidden="true"></div>
        <ul class="orb-chips" id="orbChips" aria-label="Countries this portfolio has been seen from"></ul>
        <p class="orb-bots" id="orbBots" hidden></p>
        <div class="orb-sec" id="orbMira" hidden>
          <p class="orb-kicker">Mira, built on a shoestring</p>
          <div class="orb-hero"><span class="orb-big" id="orbPerDollar">~</span><span class="orb-big-l">questions answered for every $1</span></div>
          <p class="orb-note" id="orbPerQ"></p>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    overlay.querySelector('.orb-x').addEventListener('click', close);
    document.addEventListener('keydown', e => {
      if (overlay.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { e.preventDefault(); overlay.querySelector('.orb-x').focus(); }
    });
    built = true;
  }

  let mapPromise = null, statsPromise = null;
  function loadMap() { return mapPromise || (mapPromise = fetch('/assets/orbit-map.json').then(r => r.json()).catch(() => null)); }
  function loadStats() { return statsPromise || (statsPromise = fetch('/api/orbit').then(r => (r.ok ? r.json() : null)).catch(() => null)); }

  function flag(code) {
    return String.fromCodePoint(...[...code.toUpperCase()].map(c => 0x1F1E6 + c.charCodeAt(0) - 65));
  }

  function drawMap(geo, visited) {
    const lit = new Set(visited.map(c => c.code));
    const step = geo.step, r = step * 0.36;
    let dots = '', litDots = '', n = 0;
    const hasDot = new Set();
    geo.rows.forEach((runs, row) => {
      const y = row * step + step / 2, off = (row % 2) * step / 2;
      runs.forEach(([start, len, code]) => {
        for (let i = 0; i < len; i++) {
          const x = (start + i) * step + off + step / 2;
          if (lit.has(code)) {
            hasDot.add(code);
            litDots += `<circle class="d lit" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" style="animation-delay:${(Math.min(n++, 400) * 3)}ms"/>`;
          } else {
            dots += `<circle class="d" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`;
          }
        }
      });
    });
    let pings = '';
    visited.forEach((c, i) => {
      const p = geo.centroids[c.code];
      if (!p) return;
      const delay = (i * 0.35).toFixed(2);
      pings += `<circle class="core" cx="${p[0]}" cy="${p[1]}" r="${hasDot.has(c.code) ? 0.9 : 1.1}"/>` +
        `<circle class="ring" cx="${p[0]}" cy="${p[1]}" r="2.4" style="animation-delay:${delay}s"/>`;
    });
    return `<svg viewBox="0 0 ${geo.w} ${geo.h}" preserveAspectRatio="xMidYMid meet"><defs><filter id="orbGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${dots}<g filter="url(#orbGlow)">${litDots}</g>${pings}</svg>`;
  }


  async function fill() {
    const mapEl = overlay.querySelector('#orbMap');
    const chips = overlay.querySelector('#orbChips');
    const statsP = loadStats();
    const geo = await loadMap();
    if (!geo) { mapEl.innerHTML = '<p class="orb-off">The map is offline right now.</p>'; return; }
    if (!mapEl.firstChild) mapEl.innerHTML = drawMap(geo, []); // dim map straight away
    const stats = await statsP;
    const visited = (stats && stats.countries) || [];
    mapEl.innerHTML = drawMap(geo, visited);
    const byName = (a, b) => a.name.localeCompare(b.name);
    chips.innerHTML = visited.slice().sort(byName)
      .map(c => `<li><span aria-hidden="true">${flag(c.code)}</span> ${c.name}</li>`).join('');
    const b = stats && stats.bots;
    if (b && b.visits > 0) {
      const botsEl = overlay.querySelector('#orbBots');
      botsEl.innerHTML = `&#129302; Plus <b>${b.visits.toLocaleString('en-IN')} visits</b> from search engines, AI crawlers and link-preview bots across ${b.countries} ${b.countries === 1 ? 'country' : 'countries'}. Someone, somewhere, is indexing this.`;
      botsEl.hidden = false;
    }
    const m = stats && stats.mira;
    const miraSec = overlay.querySelector('#orbMira');
    if (!m || !m.questionsPerDollar) { miraSec.hidden = true; return; }
    const perDollar = Math.round(m.questionsPerDollar / 100) * 100;
    overlay.querySelector('#orbPerDollar').textContent = '~' + perDollar.toLocaleString('en-IN');
    miraSec.hidden = false;
    overlay.querySelector('#orbPerQ').textContent =
      `About $${m.costPerQuestionUsd.toFixed(4)} per answer at paid Gemini rates, across every question asked on the live site.`;
  }

  function open(trigger) {
    if (!built) build();
    if (!overlay.hidden) return;
    lastFocus = document.activeElement;
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('on'));
    document.documentElement.style.overflow = 'hidden';
    overlay.querySelector('.orb-x').focus();
    fill();
    track('easter_egg_opened', { egg: 'mission_log', trigger });
    retireHints();
  }

  function close() {
    overlay.classList.remove('on');
    document.documentElement.style.overflow = '';
    setTimeout(() => { overlay.hidden = true; }, 220);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }


  /* Discoverability: a small satellite orbits the planet logo and the footer
     carries a hint. Both disappear once the visitor has found the egg. */
  const FOUND_KEY = 'pk-egg-found';
  let found = false;
  try { found = localStorage.getItem(FOUND_KEY) === '1'; } catch (e) {}
  const HINT_CSS = `
  .nav-logo{position:relative}
  .egg-sat{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none;transform:rotate(-18deg)}
  .egg-sat i{position:absolute;display:block;animation:eggX 2.6s ease-in-out infinite alternate}
  .egg-sat i::before{content:"✦";position:absolute;left:-7px;top:-9px;width:14px;text-align:center;font-size:14px;line-height:18px;color:#F2C46D;text-shadow:0 0 6px rgba(242,196,109,.95),0 0 14px rgba(242,196,109,.55);animation:eggY 2.6s ease-in-out -1.3s infinite alternate,eggTw 1.3s ease-in-out infinite alternate}
  @keyframes eggX{from{transform:translateX(-27px)}to{transform:translateX(27px)}}
  @keyframes eggY{from{transform:translateY(-9px)}to{transform:translateY(9px)}}
  @keyframes eggTw{from{opacity:.65}to{opacity:1}}
  @media(min-width:641px){.foot-in{padding-right:max(3rem,calc(150px + (1200px - 100vw)/2))}}
  @media(max-width:640px){footer{padding-bottom:7.5rem!important}}
  .egg-hint{margin:0;font-size:.65rem;letter-spacing:.08em;text-transform:uppercase;color:var(--t3)}
  .egg-hint b{color:#F2C46D;font-weight:600}
  .egg-hint button{all:unset;cursor:pointer;color:var(--t2);text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(242,196,109,.5)}
  .egg-hint button:hover,.egg-hint button:focus-visible{color:var(--t1)}
  @media(prefers-reduced-motion:reduce){.egg-sat i,.egg-sat i::before{animation:none}.egg-sat i{transform:translateX(24px)}}
  `;
  function addHints() {
    if (found) return;
    const st = document.createElement('style'); st.textContent = HINT_CSS; document.head.appendChild(st);
    if (logo) { const sat = document.createElement('span'); sat.className = 'egg-sat'; sat.setAttribute('aria-hidden', 'true'); sat.innerHTML = '<i></i>'; logo.appendChild(sat); }
    const foot = document.querySelector('footer .foot-in');
    if (foot) {
      const p = document.createElement('p'); p.className = 'egg-hint';
      p.innerHTML = '<b>&#10022;</b> A star is orbiting the planet up top. Click it &middot; <button type="button">open the mission log</button>';
      p.querySelector('button').addEventListener('click', () => open('footer_hint'));
      foot.appendChild(p);
    }
  }
  function retireHints() {
    found = true;
    try { localStorage.setItem(FOUND_KEY, '1'); } catch (e) {}
    document.querySelectorAll('.egg-sat, .egg-hint, .egg-shoot, .egg-shoot-tip').forEach(n => n.remove());
    stopShooting();
  }

  /* Mini game: catch the shooting star. While the hero is on screen, a gold star
     streaks across it every few seconds with a prompt. Catching it opens the
     mission log. Stops after the egg is found or after a few passes. */
  const SHOOT_CSS = `
  .egg-shoot{position:fixed;left:0;top:0;z-index:850;width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;padding:0;border:0;background:transparent;cursor:pointer;color:#F2C46D;font-size:32px;line-height:96px;text-align:center;text-shadow:0 0 10px rgba(242,196,109,.95),0 0 24px rgba(242,196,109,.6);will-change:transform;-webkit-tap-highlight-color:transparent}
  .egg-shoot::after{content:"";position:absolute;top:50%;left:50%;width:130px;height:2px;margin-top:-1px;transform-origin:0 50%;transform:rotate(var(--tail,0deg));background:linear-gradient(90deg,rgba(242,196,109,.75),rgba(242,196,109,0));border-radius:2px;pointer-events:none}
  .egg-shoot:hover{text-shadow:0 0 14px rgba(242,196,109,1),0 0 34px rgba(242,196,109,.8)}
  .egg-shoot:focus-visible{outline:2px solid #F2C46D;outline-offset:2px;border-radius:50%}
  .egg-shoot.caught{animation:eggPop .45s ease-out forwards}
  @keyframes eggPop{to{transform:var(--at) scale(2.4);opacity:0}}
  .egg-shoot-tip{position:fixed;left:50%;top:84px;z-index:850;transform:translate(-50%,-8px);opacity:0;pointer-events:none;transition:opacity .35s ease,transform .35s ease;font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;color:var(--t1);background:rgba(14,10,30,.85);border:1px solid rgba(242,196,109,.45);border-radius:999px;padding:.45rem .95rem;box-shadow:0 8px 30px rgba(0,0,0,.35);white-space:nowrap}
  .egg-shoot-tip b{color:#F2C46D}
  .egg-shoot-tip.on{opacity:1;transform:translate(-50%,0)}
  @media(max-width:640px){.egg-shoot-tip{top:108px;font-size:.62rem;letter-spacing:.1em}}
  `;
  let shootTimer = null, shootAnim = null, passes = 0, heroVisible = true, shootEl = null, tipEl = null;
  const MAX_PASSES = 8, FIRST_DELAY = 3000, GAP = 5000, FLIGHT_MS = 10000;
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function stopShooting() {
    clearTimeout(shootTimer); shootTimer = null;
    if (shootAnim) { try { shootAnim.cancel(); } catch (e) {} shootAnim = null; }
  }
  function hideStar() {
    if (shootEl) shootEl.style.visibility = 'hidden';
    if (tipEl) tipEl.classList.remove('on');
  }
  function schedule(delay) {
    clearTimeout(shootTimer);
    if (found || passes >= MAX_PASSES) return;
    shootTimer = setTimeout(fly, delay);
  }
  function fly() {
    if (found || !heroVisible || document.hidden || (overlay && !overlay.hidden)) return schedule(GAP);
    passes++;
    const vw = innerWidth, vh = innerHeight;
    const fromRight = passes % 2 === 1;
    const x0 = fromRight ? vw + 40 : -40, x1 = fromRight ? -40 : vw + 40;
    const y0 = vh * (0.2 + Math.random() * 0.08), y1 = vh * (0.42 + Math.random() * 0.1);
    const angle = Math.atan2(y0 - y1, x0 - x1) * 180 / Math.PI; // tail points back along the path
    shootEl.style.setProperty('--tail', angle + 'deg');
    shootEl.classList.remove('caught');
    shootEl.style.visibility = 'visible';
    tipEl.classList.add('on');
    shootAnim = shootEl.animate([
      { transform: `translate(${x0}px, ${y0}px)` },
      { transform: `translate(${x1}px, ${y1}px)` }
    ], { duration: FLIGHT_MS, easing: 'linear', fill: 'forwards' });
    shootAnim.onfinish = () => { hideStar(); schedule(GAP); };
    if (passes === 1) track('easter_egg_teased', { egg: 'mission_log', teaser: 'shooting_star' });
  }
  function catchStar() {
    if (!shootAnim) return;
    const m = new DOMMatrixReadOnly(getComputedStyle(shootEl).transform);
    shootAnim.cancel(); shootAnim = null;
    shootEl.style.transform = `translate(${m.m41}px, ${m.m42}px)`;
    shootEl.style.setProperty('--at', `translate(${m.m41}px, ${m.m42}px)`);
    shootEl.classList.add('caught');
    tipEl.classList.remove('on');
    setTimeout(() => open('shooting_star'), 280);
  }
  function startShooting() {
    if (found) return;
    const st = document.createElement('style'); st.textContent = SHOOT_CSS; document.head.appendChild(st);
    shootEl = document.createElement('button');
    shootEl.type = 'button'; shootEl.className = 'egg-shoot';
    shootEl.setAttribute('aria-label', 'Catch the shooting star to unlock the mission log');
    shootEl.textContent = '✦';
    shootEl.style.visibility = 'hidden';
    shootEl.addEventListener('click', catchStar);
    // Easier to catch: the star stops while the pointer is on it.
    shootEl.addEventListener('pointerenter', () => { if (shootAnim && shootAnim.pause) shootAnim.pause(); });
    shootEl.addEventListener('pointerleave', () => { if (shootAnim && shootAnim.play && !shootEl.classList.contains('caught')) shootAnim.play(); });
    shootEl.addEventListener('pointerdown', catchStar);
    tipEl = document.createElement('div');
    tipEl.className = 'egg-shoot-tip'; tipEl.setAttribute('aria-hidden', 'true');
    tipEl.innerHTML = '<b>&#10022;</b> Catch the shooting star to unlock a secret';
    document.body.append(shootEl, tipEl);
    if (reduceMotion) {
      // No flying: park the star in the hero and keep the prompt visible.
      shootEl.style.visibility = 'visible';
      shootEl.style.transform = `translate(${innerWidth * 0.62}px, ${innerHeight * 0.3}px)`;
      shootAnim = { cancel() {} };
      tipEl.classList.add('on');
      return;
    }
    const hero = document.getElementById('hero');
    if (hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        heroVisible = e.isIntersecting && e.intersectionRatio > 0.35;
        if (!heroVisible && shootAnim) { shootAnim.cancel(); shootAnim = null; hideStar(); schedule(GAP); }
      }, { threshold: [0, 0.35, 0.6] }).observe(hero);
    }
    schedule(FIRST_DELAY);
  }

  addHints();
  startShooting();

  // Trigger 1: one click on the planet logo.
  if (logo) {
    logo.addEventListener('click', e => { e.preventDefault(); open('logo_click'); });
  }

  // Trigger 2: type "orbit" anywhere outside a text field.
  let typed = '';
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
    typed = (typed + e.key.toLowerCase()).slice(-5);
    if (typed === 'orbit') { typed = ''; open('typed_orbit'); }
  });
})();
