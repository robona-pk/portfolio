/* Mission log easter egg.
   Open it by clicking the planet logo three times quickly, or by typing "orbit".
   Shows where the portfolio has been read (coverage only, no counts) and how
   cheaply Mira runs. Data comes from /api/orbit (PostHog, refreshed daily).
   Nothing loads until the egg is opened: the map JSON and stats are fetched then. */
(() => {
  const logo = document.querySelector('.nav-logo');
  let built = false, overlay = null, lastFocus = null, dataPromise = null;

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
  .orb-map .d.lit.bot{fill:var(--p,#6FD3CE)}
  .orb-key{display:inline-flex;align-items:center;gap:.4rem;margin-right:1rem}
  .orb-key i{width:8px;height:8px;border-radius:50%;display:inline-block}
  .orb-key .k-p{background:var(--s)}
  .orb-key .k-b{background:var(--p,#6FD3CE)}
  .orb-chips li.bot{border-color:rgba(111,211,206,.35);color:var(--p,#6FD3CE);background:rgba(111,211,206,.06)}
  .orb-bots{font-size:.8rem;color:var(--t2);margin:.7rem 0 0;line-height:1.5}
  .orb-bots b{color:var(--p,#6FD3CE);font-weight:600}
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
        <p class="orb-sub"><span class="orb-key"><i class="k-p"></i>Read by people</span><span class="orb-key"><i class="k-b"></i>Found by search, AI and link-preview bots</span></p>
        <div class="orb-map" id="orbMap" aria-hidden="true"></div>
        <ul class="orb-chips" id="orbChips" aria-label="Countries this portfolio has been seen from"></ul>
        <p class="orb-bots" id="orbBots" hidden></p>
        <div class="orb-sec" id="orbMira">
          <p class="orb-kicker">Mira, built on a shoestring</p>
          <div class="orb-hero"><span class="orb-big" id="orbPerDollar">&hellip;</span><span class="orb-big-l">questions answered for every $1</span></div>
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

  function loadData() {
    if (dataPromise) return dataPromise;
    const map = fetch('/assets/orbit-map.json').then(r => r.json());
    const stats = fetch('/api/orbit').then(r => (r.ok ? r.json() : null)).catch(() => null);
    dataPromise = Promise.all([map, stats]);
    return dataPromise;
  }

  function flag(code) {
    return String.fromCodePoint(...[...code.toUpperCase()].map(c => 0x1F1E6 + c.charCodeAt(0) - 65));
  }

  function drawMap(geo, visited) {
    const lit = new Set(visited.map(c => c.code));
    const botOnly = new Set(visited.filter(c => c.seenBy === 'bots').map(c => c.code));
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
            litDots += `<circle class="d lit${botOnly.has(code) ? ' bot' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" style="animation-delay:${(Math.min(n++, 400) * 3)}ms"/>`;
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
    const [geo, stats] = await loadData().catch(() => [null, null]);
    const mapEl = overlay.querySelector('#orbMap');
    const chips = overlay.querySelector('#orbChips');
    if (!geo) { mapEl.innerHTML = '<p class="orb-off">The map is offline right now.</p>'; return; }
    const visited = (stats && stats.countries) || [];
    mapEl.innerHTML = drawMap(geo, visited);
    const byName = (a, b) => a.name.localeCompare(b.name);
    const people = visited.filter(c => c.seenBy !== 'bots').sort(byName);
    const botsOnly = visited.filter(c => c.seenBy === 'bots').sort(byName);
    chips.innerHTML = people.map(c => `<li><span aria-hidden="true">${flag(c.code)}</span> ${c.name}</li>`).join('') +
      botsOnly.map(c => `<li class="bot" title="Found by bots"><span aria-hidden="true">${flag(c.code)}</span> ${c.name}</li>`).join('');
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
  .egg-sat i::before{content:"";position:absolute;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:#F2C46D;box-shadow:0 0 6px 2px rgba(242,196,109,.7);animation:eggY 2.6s ease-in-out -1.3s infinite alternate}
  @keyframes eggX{from{transform:translateX(-21px)}to{transform:translateX(21px)}}
  @keyframes eggY{from{transform:translateY(-6px)}to{transform:translateY(6px)}}
  @media(min-width:641px){.foot-in{padding-right:max(3rem,calc(150px + (1200px - 100vw)/2))}}
  @media(max-width:640px){footer{padding-bottom:7.5rem!important}}
  .egg-hint{margin:0;font-size:.65rem;letter-spacing:.08em;text-transform:uppercase;color:var(--t3)}
  .egg-hint b{color:#F2C46D;font-weight:600}
  .egg-hint button{all:unset;cursor:pointer;color:var(--t2);text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(242,196,109,.5)}
  .egg-hint button:hover,.egg-hint button:focus-visible{color:var(--t1)}
  @media(prefers-reduced-motion:reduce){.egg-sat i,.egg-sat i::before{animation:none}.egg-sat i{transform:translateX(18px)}}
  `;
  function addHints() {
    if (found) return;
    const st = document.createElement('style'); st.textContent = HINT_CSS; document.head.appendChild(st);
    if (logo) { const sat = document.createElement('span'); sat.className = 'egg-sat'; sat.setAttribute('aria-hidden', 'true'); sat.innerHTML = '<i></i>'; logo.appendChild(sat); }
    const foot = document.querySelector('footer .foot-in');
    if (foot) {
      const p = document.createElement('p'); p.className = 'egg-hint';
      p.innerHTML = '<b>&#10022;</b> Something is orbiting the planet up top &middot; <button type="button">open the mission log</button>';
      p.querySelector('button').addEventListener('click', () => open('footer_hint'));
      foot.appendChild(p);
    }
  }
  function retireHints() {
    found = true;
    try { localStorage.setItem(FOUND_KEY, '1'); } catch (e) {}
    document.querySelectorAll('.egg-sat, .egg-hint').forEach(n => n.remove());
  }
  addHints();

  // Trigger 1: three quick clicks on the planet logo (single clicks still go back to top).
  let clicks = [];
  if (logo) {
    logo.addEventListener('click', e => {
      const now = Date.now();
      clicks = clicks.filter(t => now - t < 1200).concat(now);
      if (clicks.length >= 3) { clicks = []; e.preventDefault(); open('logo_triple_click'); }
    });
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
