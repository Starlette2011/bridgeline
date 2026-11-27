/* Landing scene behaviour + "Wren", a little watercolor helper bird.
   Wren runs fully offline: it routes people to the right part of Bridgeline, flips settings
   for them, and forwards questions about a saved notice to the Ask tab (answers stay grounded
   in the notice). No data leaves the device from this file. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
  };

  /* ------------------------------------------------------------------ landing */
  $$('.year').forEach((y) => { y.textContent = new Date().getFullYear(); });

  /* Engraved fallback scene: used if the video can't load (offline, blocked, expired link). */
  function horse(x, delay) {
    return `<g transform="translate(${x} 0)">
      <g class="sc-legs" style="animation-delay:${delay}s">
        <path class="sc-leg sc-leg--a" d="M20 292 L14 312 L18 331"/>
        <path class="sc-leg sc-leg--b" d="M30 292 L34 312 L28 331"/>
        <path class="sc-leg sc-leg--b" d="M62 290 L66 310 L70 331"/>
        <path class="sc-leg sc-leg--a" d="M70 288 L76 308 L82 330"/>
      </g>
      <path class="sc-tail" d="M3 272 C-8 274 -13 287 -15 297 C-6 293 -1 285 6 280 Z"/>
      <path class="sc-horse" d="M0 276 C4 265 20 261 40 263 L60 261 C67 249 73 239 81 235 L86 228 L90 236 L98 245 C100 250 97 253 92 251 L86 249 C82 257 78 266 75 274 C73 285 66 293 57 295 L19 295 C9 295 2 289 0 281 Z"/>
      <path class="sc-hatch-line" d="M14 272 L48 270 M12 280 L54 279 M16 287 L52 287 M64 262 L74 254"/>
      <path class="sc-mane" d="M64 258 C68 248 74 240 82 236"/>
    </g>`;
  }
  const SCENE = `
  <svg class="scene-art" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <defs>
      <pattern id="sc-brick" width="36" height="16" patternUnits="userSpaceOnUse">
        <rect width="36" height="16" fill="#fff"/>
        <path d="M0 .5H36 M0 8.5H36 M12 0V8 M30 8V16" stroke="#2b3a30" stroke-width="1" opacity=".75"/>
        <path d="M2 4H9 M15 3H26 M20 12H28 M3 13H10" stroke="#2b3a30" stroke-width=".5" opacity=".35"/>
      </pattern>
      <pattern id="sc-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <rect width="5" height="5" fill="#fff"/><path d="M0 0V5" stroke="#2b3a30" stroke-width="1.5"/>
      </pattern>
      <pattern id="sc-hatch-light" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
        <rect width="6" height="6" fill="#fff"/><path d="M0 0V6" stroke="#2b3a30" stroke-width=".7" opacity=".7"/>
      </pattern>
      <pattern id="sc-dust" width="7" height="7" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r=".8" fill="#2b3a30" opacity=".55"/><circle cx="5.5" cy="5" r=".6" fill="#2b3a30" opacity=".4"/>
      </pattern>
    </defs>
    <rect width="1600" height="600" fill="#fff"/>

    <!-- viaduct -->
    <g class="sc-bridge">
      <path fill="url(#sc-brick)" fill-rule="evenodd" d="M0 352 H1600 V600 H0 Z ${Array.from({ length: 9 }, (_, i) => { const x = i * 200 - 72; return `M${x} 600 V470 A72 72 0 0 1 ${x + 144} 470 V600 Z`; }).join(' ')}"/>
      ${Array.from({ length: 9 }, (_, i) => { const x = i * 200 - 72; return `
        <path d="M${x} 600 V470 A72 72 0 0 1 ${x + 144} 470 V600" fill="url(#sc-hatch-light)" opacity=".55"/>
        <path d="M${x + 4} 600 V470 A68 68 0 0 1 ${x + 72} 402" fill="none" stroke="url(#sc-hatch)" stroke-width="22"/>
        <path d="M${x - 9} 470 A81 81 0 0 1 ${x + 153} 470" fill="none" stroke="#2b3a30" stroke-width="16" stroke-dasharray="7 3" opacity=".85"/>
        <path d="M${x - 17} 470 A89 89 0 0 1 ${x + 161} 470" fill="none" stroke="#2b3a30" stroke-width="1.2"/>
        <path d="M${x} 470 A72 72 0 0 1 ${x + 144} 470" fill="none" stroke="#2b3a30" stroke-width="1.2"/>`; }).join('')}
      <!-- cornice and deck -->
      <rect x="0" y="336" width="1600" height="18" fill="url(#sc-hatch-light)"/>
      <path d="M0 336 H1600 M0 354 H1600 M0 345 H1600" stroke="#2b3a30" stroke-width="1.2"/>
      <path d="M0 336 H1600" stroke="#2b3a30" stroke-width="2.4"/>
    </g>

    <!-- stagecoach team -->
    <g class="sc-team">
      <g class="sc-dustcloud">
        <ellipse class="sc-puff" cx="-60" cy="312" rx="46" ry="22" fill="url(#sc-dust)" stroke="#2b3a30" stroke-width=".7" stroke-dasharray="2 3"/>
        <ellipse class="sc-puff" cx="-120" cy="298" rx="58" ry="30" fill="url(#sc-dust)" stroke="#2b3a30" stroke-width=".7" stroke-dasharray="2 3" style="animation-delay:-.6s"/>
        <ellipse class="sc-puff" cx="-190" cy="290" rx="44" ry="26" fill="url(#sc-dust)" stroke="#2b3a30" stroke-width=".6" stroke-dasharray="2 4" style="animation-delay:-1.2s"/>
      </g>
      <!-- coach -->
      <g class="sc-coach">
        <path d="M10 236 H112 V226 H10 Z" fill="url(#sc-hatch)" stroke="#2b3a30"/>
        <path d="M16 226 L22 212 H96 L104 226" fill="url(#sc-hatch-light)" stroke="#2b3a30"/>
        <path d="M30 212 V204 H60 V212 M66 212 V200 H88 V212" fill="#fff" stroke="#2b3a30"/>
        <path d="M4 238 C2 260 6 284 18 296 H108 C116 284 118 258 114 238 Z" fill="url(#sc-hatch-light)" stroke="#2b3a30" stroke-width="1.6"/>
        <rect x="18" y="246" width="28" height="22" rx="3" fill="#fff" stroke="#2b3a30" stroke-width="1.4"/>
        <rect x="56" y="246" width="20" height="34" rx="2" fill="#fff" stroke="#2b3a30" stroke-width="1.4"/>
        <rect x="84" y="246" width="22" height="22" rx="3" fill="#fff" stroke="#2b3a30" stroke-width="1.4"/>
        <path d="M2 296 H120" stroke="#2b3a30" stroke-width="3"/>
        <!-- driver -->
        <path d="M112 236 L134 236 L136 262 L116 270" fill="none" stroke="#2b3a30" stroke-width="2"/>
        <circle cx="128" cy="210" r="6" fill="#fff" stroke="#2b3a30" stroke-width="1.4"/>
        <path d="M120 204 H137 M123 204 L125 198 H132 L134 204" fill="#2b3a30" stroke="#2b3a30" stroke-width="1.4"/>
        <path d="M122 216 L136 216 L138 236 L120 236 Z" fill="url(#sc-hatch)" stroke="#2b3a30"/>
        <path d="M136 222 C190 230 260 250 336 258" fill="none" stroke="#2b3a30" stroke-width=".8"/>
        <path d="M134 218 C170 180 210 172 236 186" fill="none" stroke="#2b3a30" stroke-width="1"/>
        <!-- wheels -->
        <g transform="translate(30 304)"><g class="sc-wheel"><circle r="27" fill="none" stroke="#2b3a30" stroke-width="3"/><circle r="22" fill="none" stroke="#2b3a30" stroke-width="1"/><path d="M-22 0H22M0 -22V22M-15.5 -15.5L15.5 15.5M-15.5 15.5L15.5 -15.5" stroke="#2b3a30" stroke-width="1.4"/><circle r="4" fill="#2b3a30"/></g></g>
        <g transform="translate(98 310)"><g class="sc-wheel sc-wheel--fast"><circle r="21" fill="none" stroke="#2b3a30" stroke-width="3"/><circle r="17" fill="none" stroke="#2b3a30" stroke-width="1"/><path d="M-17 0H17M0 -17V17M-12 -12L12 12M-12 12L12 -12" stroke="#2b3a30" stroke-width="1.3"/><circle r="3.5" fill="#2b3a30"/></g></g>
        <path d="M118 300 L160 288" stroke="#2b3a30" stroke-width="2"/>
      </g>
      <!-- horses -->
      <g class="sc-horses">${horse(160, 0)}${horse(258, -0.18)}${horse(356, -0.09)}</g>
    </g>
    <g class="sc-rail">
      <!-- railing -->
      <path d="M0 304 H1600 M0 310 H1600" stroke="#2b3a30" stroke-width="2"/>
      <path d="M0 322 H1600" stroke="#2b3a30" stroke-width="1" opacity=".6"/>
      ${Array.from({ length: 17 }, (_, i) => `<rect x="${i * 100 - 5}" y="298" width="11" height="40" fill="url(#sc-hatch)" stroke="#2b3a30" stroke-width="1"/>`).join('')}
    </g>
  </svg>`;

  function useFallback(video) {
    if (!video || video.dataset.fallback) return;
    video.dataset.fallback = '1';
    video.insertAdjacentHTML('afterend', SCENE);
    video.remove();
  }

  $$('.landing__video').forEach((video) => {
    const src = video.querySelector('source');
    if (src) src.addEventListener('error', () => useFallback(video));
    video.addEventListener('error', () => useFallback(video));
    // a link that never answers is treated the same as one that fails
    setTimeout(() => { if (video.isConnected && video.readyState < 2) useFallback(video); }, 7000);
    if (reduce()) { video.removeAttribute('autoplay'); video.pause(); return; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!video.isConnected) return;
          if (e.isIntersecting) { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
          else video.pause();
        });
      }, { threshold: 0.15 }).observe(video);
    }
  });

  function toApp(focusSel) {
    const app = $('#app');
    if (app) app.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' });
    if (focusSel) setTimeout(() => { const f = $(focusSel); if (f) f.focus({ preventScroll: true }); }, reduce() ? 0 : 650);
  }
  function go(name) {
    if (name === 'demo') { const b = $('#tourBtn'); if (b) b.click(); return; }
    if (name === 'settings') { const p = $('#aiPanel'); if (p && p.hidden) $('#aiBtn').click(); toApp(); return; }
    const tab = $('#t-' + name);
    if (tab) tab.click();
    toApp(name === 'analyze' ? '#noticeText' : null);
  }
  $$('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.go); }));

  /* ------------------------------------------------------------------ Wren art */
  const ART = `
  <svg class="wren__art" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
    <defs>
      <filter id="wren-wash" x="-25%" y="-25%" width="150%" height="150%">
        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="4" result="warp"/>
        <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="wob"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="11" result="grain"/>
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.85 1.12" result="grainA"/>
        <feComposite in="wob" in2="grainA" operator="in" result="tex"/>
        <feGaussianBlur in="tex" stdDeviation="0.35"/>
      </filter>
      <filter id="wren-edge" x="-25%" y="-25%" width="150%" height="150%">
        <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="8" result="w"/>
        <feDisplacementMap in="SourceGraphic" in2="w" scale="4" xChannelSelector="R" yChannelSelector="G"/>
        <feGaussianBlur stdDeviation="0.8"/>
      </filter>
      <filter id="wren-ink" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" result="w"/>
        <feDisplacementMap in="SourceGraphic" in2="w" scale="1.3" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="wren-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
      <radialGradient id="wren-body" cx=".36" cy=".3" r=".78">
        <stop offset="0" stop-color="#d4e3cc"/><stop offset=".55" stop-color="#a9c1a2"/><stop offset="1" stop-color="#829f7f"/>
      </radialGradient>
      <radialGradient id="wren-belly" cx=".45" cy=".35" r=".7">
        <stop offset="0" stop-color="#fbf3e2"/><stop offset="1" stop-color="#efd9bd"/>
      </radialGradient>
    </defs>

    <ellipse cx="60" cy="107" rx="30" ry="4.2" fill="#2b3a30" opacity=".14" filter="url(#wren-soft)"/>

    <g class="wren__bob">
      <!-- tail -->
      <path d="M84 72 C95 62 103 47 106 35 C108 44 104 58 92 72 Z" fill="#7f9c7c" filter="url(#wren-wash)"/>
      <path d="M86 70 C94 60 99 50 101 41" fill="none" stroke="#2b3a30" stroke-width=".8" opacity=".45" filter="url(#wren-ink)"/>

      <!-- legs -->
      <g stroke="#2b3a30" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".8" filter="url(#wren-ink)">
        <path d="M55 96 L53 105 M50 105 L56 105"/>
        <path d="M66 96 L67 105 M64 105 L70 105"/>
      </g>

      <!-- body -->
      <path d="M60 29 C80 29 93 45 93 64 C93 85 78 99 58 99 C38 99 26 86 26 66 C26 44 40 29 60 29 Z" fill="url(#wren-body)" filter="url(#wren-wash)"/>
      <path d="M60 29 C80 29 93 45 93 64 C93 85 78 99 58 99 C38 99 26 86 26 66 C26 44 40 29 60 29 Z" fill="none" stroke="#6c8c6b" stroke-width="2.4" opacity=".4" filter="url(#wren-edge)"/>
      <!-- light bloom -->
      <ellipse cx="48" cy="44" rx="11" ry="7" fill="#f4f8ef" opacity=".45" filter="url(#wren-soft)"/>

      <!-- belly -->
      <ellipse cx="53" cy="79" rx="21" ry="16.5" fill="url(#wren-belly)" filter="url(#wren-wash)"/>
      <g fill="#b9864b" opacity=".35">
        <circle cx="47" cy="78" r=".9"/><circle cx="53" cy="83" r=".8"/><circle cx="58" cy="77" r=".9"/><circle cx="50" cy="88" r=".7"/><circle cx="60" cy="86" r=".8"/>
      </g>

      <!-- tuft -->
      <path d="M57 31 C55 23 61 20 64 24 C62 24 60 27 61 31 Z" fill="#8eab8a" filter="url(#wren-wash)"/>

      <!-- wing -->
      <g class="wren__wing">
        <path d="M66 57 C81 54 92 66 89 81 C85 89 74 91 66 85 C61 76 61 63 66 57 Z" fill="#8dab88" filter="url(#wren-wash)"/>
        <path d="M66 57 C81 54 92 66 89 81 C85 89 74 91 66 85 C61 76 61 63 66 57 Z" fill="none" stroke="#5f805f" stroke-width="1.8" opacity=".4" filter="url(#wren-edge)"/>
        <g fill="none" stroke="#2b3a30" stroke-width=".8" stroke-linecap="round" opacity=".5" filter="url(#wren-ink)">
          <path d="M70 66 C76 66 82 70 85 75"/><path d="M69 73 C75 73 80 77 82 82"/><path d="M68 79 C72 80 75 83 76 86"/>
        </g>
      </g>

      <!-- ink line work -->
      <path d="M59.5 29.6 C79 30 92.4 45 92.4 63.5 C92.4 84 78 98.4 58 98.4 C39 98.4 27 86 26.6 67 C26.4 46 40 30 59.5 29.6" fill="none" stroke="#2b3a30" stroke-width="1" opacity=".55" filter="url(#wren-ink)"/>

      <!-- cheek, eye, beak -->
      <ellipse cx="40" cy="63" rx="6" ry="3.6" fill="#ec9c86" opacity=".6" filter="url(#wren-soft)"/>
      <g class="wren__eye">
        <ellipse cx="46" cy="54" rx="3" ry="3.4" fill="#2b3a30"/>
        <circle cx="44.9" cy="52.7" r="1.05" fill="#fff"/>
      </g>
      <path d="M33.5 55.5 L23.5 59 L33.5 62 Z" fill="#dca560" filter="url(#wren-wash)"/>
      <path d="M33.5 55.5 L23.5 59 L33.5 62" fill="none" stroke="#2b3a30" stroke-width=".8" stroke-linejoin="round" opacity=".65" filter="url(#wren-ink)"/>

      <!-- the letter Wren carries -->
      <g class="wren__letter" transform="rotate(-9 37 93)">
        <rect x="24" y="84" width="27" height="18" rx="1.2" fill="#f7efdf" filter="url(#wren-wash)"/>
        <g fill="none" stroke="#2b3a30" stroke-width=".85" stroke-linejoin="round" opacity=".75" filter="url(#wren-ink)">
          <rect x="24" y="84" width="27" height="18" rx="1.2"/><path d="M24.5 84.5 L37.5 94.5 L50.5 84.5"/>
        </g>
        <circle cx="37.5" cy="94" r="2.7" fill="#b5543e" filter="url(#wren-wash)"/>
      </g>
    </g>
  </svg>`;

  /* ------------------------------------------------------------------ Wren UI */
  const root = document.createElement('div');
  root.className = 'wren';
  root.innerHTML = `
    <div class="wren__bubble" hidden><p class="wren__bubble-text" role="status" aria-live="polite"></p><button type="button" class="wren__bubble-x" aria-label="Dismiss">&times;</button></div>
    <section class="wren__panel" role="dialog" aria-modal="false" aria-labelledby="wrenTitle" hidden>
      <header class="wren__head">
        <span class="wren__mini">${ART}</span>
        <div><h2 id="wrenTitle" class="wren__title">Wren</h2><p class="wren__sub">your little notice guide</p></div>
        <button type="button" class="wren__close" aria-label="Close Wren">&times;</button>
      </header>
      <div class="wren__log" aria-live="polite"></div>
      <div class="wren__chips"></div>
      <form class="wren__form" autocomplete="off">
        <label class="sr" for="wrenInput">Message Wren</label>
        <input id="wrenInput" type="text" dir="auto" placeholder="Ask Wren anything…">
        <button type="submit" class="wren__send" aria-label="Send"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </form>
    </section>
    <button type="button" class="wren__launch" aria-expanded="false" aria-label="Open Wren, your helper">${ART}</button>`;
  document.body.appendChild(root);
  // the mini copy re-uses the launcher's filters; strip its duplicate <defs> so ids stay unique
  const miniDefs = $('.wren__mini defs', root); if (miniDefs) miniDefs.remove();

  const panel = $('.wren__panel', root);
  const launch = $('.wren__launch', root);
  const bubble = $('.wren__bubble', root);
  const bubbleText = $('.wren__bubble-text', root);
  const log = $('.wren__log', root);
  const chipsBox = $('.wren__chips', root);
  const input = $('#wrenInput');

  const touring = () => document.body.classList.contains('touring');
  let bubbleTimer;
  function say(text, ms) {
    if (!panel.hidden || touring()) return;
    bubbleText.textContent = text;
    bubble.hidden = false;
    root.classList.add('is-talking');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hush, ms || 7000);
  }
  function hush() { bubble.hidden = true; root.classList.remove('is-talking'); }
  function hop() { root.classList.remove('is-hop'); void root.offsetWidth; root.classList.add('is-hop'); }

  function open() {
    hush();
    panel.hidden = false;
    launch.setAttribute('aria-expanded', 'true');
    root.classList.add('is-open');
    if (!log.childElementCount) greet();
    setTimeout(() => input.focus({ preventScroll: true }), 60);
  }
  function close() {
    panel.hidden = true;
    launch.setAttribute('aria-expanded', 'false');
    root.classList.remove('is-open');
    launch.focus({ preventScroll: true });
  }
  launch.addEventListener('click', () => (panel.hidden ? open() : close()));
  $('.wren__close', root).addEventListener('click', close);
  bubbleText.addEventListener('click', open);
  $('.wren__bubble-x', root).addEventListener('click', hush);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });

  /* messages */
  function msg(who, text, actions) {
    const m = document.createElement('div');
    m.className = 'wren__msg wren__msg--' + who;
    const p = document.createElement('p'); p.textContent = text; m.appendChild(p);
    if (actions && actions.length) {
      const row = document.createElement('div'); row.className = 'wren__acts';
      actions.forEach(([label, fn]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small'; b.textContent = label;
        b.addEventListener('click', () => { fn(); });
        row.appendChild(b);
      });
      m.appendChild(row);
    }
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    if (who === 'bot') hop();
  }
  const CHIPS = [
    ['Explain a notice', 'explain a notice'],
    ['Try a sample', 'try a sample'],
    ['Write a reply', 'reply to the school'],
    ['Change language', 'change language'],
    ['Watch the demo', 'show me the demo'],
  ];
  CHIPS.forEach(([label, q]) => {
    const c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.textContent = label;
    c.addEventListener('click', () => handle(q, label));
    chipsBox.appendChild(c);
  });

  function greet() {
    msg('bot', hasNotice()
      ? 'Hello again! I’m Wren. Ask me anything about your notice and I’ll find the exact sentence, or tell me what you’d like to do.'
      : 'Hello! I’m Wren. I help turn school notices into clear, simple steps. Paste a notice, snap a photo, or just tell me what you need.');
  }

  /* helpers that drive the real app */
  const goTab = (name, focus) => { closeSoon(); go(name); if (focus) setTimeout(() => { const f = $(focus); if (f) f.focus({ preventScroll: true }); }, 700); };
  let closeT; const closeSoon = () => { if (innerWidth < 700) { clearTimeout(closeT); closeT = setTimeout(close, 250); } };
  function hasNotice() {
    if ($('#result') && $('#result').childElementCount) return true;
    const saved = store.get('bl.notices', null);
    return Array.isArray(saved) && saved.length > 0;
  }
  function trySample() {
    go('analyze');
    const chip = $('#sampleChips .chip');
    if (chip) chip.click();
  }
  function explainNow() { const b = $('#analyzeBtn'); if (b) b.click(); }
  function askNotice(q) {
    go('ask');
    setTimeout(() => {
      const sel = $('#askNotice');
      if (sel && !sel.value && sel.options.length > 1) { sel.value = sel.options[1].value; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      const a = $('#askInput'); if (a) a.value = q;
      const b = $('#askBtn'); if (b) b.click();
    }, 120);
  }

  /* intents — checked in order */
  const INTENTS = [
    [/\b(hi|hello|hey|hiya|hola|bonjour|salaam|ciao)\b/i, () => msg('bot', 'Hi there! What would you like to do: understand a notice, write back to the school, or something else?')],
    [/\b(thank|thanks|gracias|merci|ty)\b/i, () => msg('bot', 'Anytime! I’ll be right here on the bridge if you need me.')],
    [/(who are you|your name|what are you|are you (a )?(bot|ai|real))/i, () => msg('bot', 'I’m Wren, a small helper bird that lives in Bridgeline. I show you where things are and can flip settings for you. I’m not a person, so please double-check important dates with the school.')],
    [/(sample|example|try it|test it|just try)/i, () => { trySample(); msg('bot', 'I’ve put a sample notice in the box for you. Ready when you are.', [['Explain it for me', explainNow]]); }],
    [/(demo|tour|walk ?through|show me (how|around))/i, () => { close(); go('demo'); }],
    [/(photo|picture|camera|pdf|scan|upload|image)/i, () => msg('bot', 'You can snap a photo of a paper notice or upload a PDF. Bridgeline reads the words for you.', [['Take a photo', () => { go('analyze'); setTimeout(() => $('#cameraInput') && $('#cameraInput').click(), 400); }], ['Upload a file', () => { go('analyze'); setTimeout(() => $('#fileInput') && $('#fileInput').click(), 400); }]])],
    [/(reply|respond|write back|answer the school|email (the|my)|message (the|my) teacher|tell the (school|teacher))/i, () => { goTab('reply', '#replyText'); msg('bot', 'Write what you want to say in any language. I’ll help turn it into a polite English message, and show you a translation back so you can check it.'); }],
    [/(language|translat|idioma|spanish|español|arabic|chinese|mandarin|vietnam|somali|french|portug|haitian|creole|russian|korean|tagalog|hindi|urdu|farsi|dari|pashto|swahili|ukrain|bengali|nepali|amharic)/i, () => { const l = $('#lang'); if (l) { $('#app').scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' }); setTimeout(() => l.focus({ preventScroll: true }), 500); } msg('bot', 'Pick your language from the menu at the top. Everything changes, including notices you’ve saved, and English is always one tap away.'); }],
    [/(easy|simple|simpler|big view|too much)/i, () => { const b = $('#easyBtn'); if (b) b.click(); msg('bot', b && b.getAttribute('aria-pressed') === 'true' ? 'Easy mode is on: just the summary, a Listen button and your to-do list.' : 'Easy mode is off. Tell me if you want it back.'); }],
    [/(dark|night|too bright|light mode)/i, () => { const b = $('#themeBtn'); if (b) b.click(); msg('bot', 'Done, I switched the lights for you.'); }],
    [/(bigger|larger|font|text size|tiny|small text|hard to read|dyslex)/i, () => { const b = $('#fontPlus'); if (b) b.click(); msg('bot', 'I made the text a little bigger. There’s also an easy-reading font.', [['Bigger still', () => $('#fontPlus').click()], ['Easy-reading font', () => $('#fontBtn').click()]]); }],
    [/(listen|read (it )?aloud|read (it )?to me|hear|audio|speak it)/i, () => msg('bot', 'After a notice is explained, press the ♪ Listen button and Bridgeline reads the summary out loud in your language. You can slow it down too.')],
    [/(calendar|remind me|agenda|my notices|saved notices|history)/i, () => { goTab('notices'); msg('bot', 'Here are your saved notices and everything coming up in the next two weeks. You can add it all to your phone’s calendar.'); }],
    [/(teacher|staff|for schools|school side|clarity|i work at)/i, () => { goTab('teacher', '#teacherText'); msg('bot', 'For schools: write a message, and Bridgeline scores how clear it is, simplifies it and translates it for families.'); }],
    [/(privacy|private|safe|my data|stored|delete|secure)/i, () => msg('bot', 'Your notices stay on this device; nothing is stored on a server. Emails and phone numbers are hidden before anything is translated online. You can delete everything from My notices any time.')],
    [/(api|key|ai mode|settings|claude|setup)/i, () => { go('settings'); msg('bot', 'I opened Settings. Bridgeline works for free without a key. Adding your own AI key gives smoother translations and photo reading.'); }],
    [/(explain|understand|paste|confus|what does (this|it) mean|help me read|new notice|letter|flyer|email from)/i, () => { goTab('analyze', '#noticeText'); msg('bot', 'Paste the notice in the big box (or add a photo), then press “Explain this notice.” You’ll get a simple summary, a to-do list and the dates.', [['Try a sample first', () => handle('try a sample', 'Try a sample')]]); }],
  ];
  const looksLikeQuestion = (q) => /\?\s*$/.test(q) || /^(what|when|where|who|why|how|do|does|did|is|are|can|should|will|must|which|qu[eé]|cu[aá]ndo|d[oó]nde)\b/i.test(q);

  function handle(q, shown) {
    q = String(q || '').trim();
    if (!q) return;
    msg('user', shown || q);
    setTimeout(() => {
      const aboutApp = /^(how (do|can|should) (i|we)|can you|could you|where (is|do|can)|show me|help me|i want|i need to|turn|switch|make)\b/i.test(q) || /\b(bridgeline|wren|app|button|mode|setting|tab)\b/i.test(q);
      const forward = hasNotice() && looksLikeQuestion(q) && !aboutApp;
      if (!forward) { for (const [re, fn] of INTENTS) { if (re.test(q)) { fn(); return; } } }
      if (hasNotice() && looksLikeQuestion(q)) {
        askNotice(q);
        msg('bot', 'Good question! I’ve asked your notice. The answer is in the Ask tab, with the exact sentence it came from so you can check it.');
        closeSoon();
        return;
      }
      msg('bot', hasNotice()
        ? 'Hmm, I’m not sure. Try asking me a question about your notice (like “When is it due?”), or pick one of these.'
        : 'I’m a small bird with a small brain! Paste a notice first, then I can answer questions about it. Or pick one of these.');
    }, reduce() ? 0 : 380);
  }
  $('.wren__form', root).addEventListener('submit', (e) => { e.preventDefault(); const q = input.value; input.value = ''; handle(q); });

  /* gentle, one-time nudges */
  if (!store.get('bl.wren.hello', false)) {
    setTimeout(() => { say('Hi, I’m Wren! Got a confusing school notice? Tap me and I’ll help you read it.', 9000); store.set('bl.wren.hello', true); }, 2600);
  }
  const TIPS = {
    analyze: 'Paste a notice or snap a photo, then press “Explain this notice.”',
    notices: 'Everything you’ve saved, plus what’s due in the next two weeks.',
    reply: 'Write in your own language; I’ll help make it polite English.',
    ask: 'Ask anything. Answers come only from the notice itself.',
    teacher: 'Write in English and watch the clarity score climb.',
  };
  const seenTips = new Set(['analyze']);
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[role=tab]');
    if (!t || !e.isTrusted) return;
    const name = t.dataset.tab;
    if (TIPS[name] && !seenTips.has(name)) { seenTips.add(name); say(TIPS[name], 6000); }
  });
  const result = $('#result');
  if (result && 'MutationObserver' in window) {
    let last = 0;
    new MutationObserver(() => {
      if (!result.childElementCount || touring() || Date.now() - last < 15000) return;
      last = Date.now();
      hop();
      say('All done! Your summary and to-do list are just below. Tap me if anything is unclear.', 7500);
    }).observe(result, { childList: true });
  }
  // keep out of the way of the live demo captions
  new MutationObserver(() => { if (touring()) { hush(); if (!panel.hidden) close(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
