(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t);
  const cubicIn = t => t * t * t;
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpLog = (a, b, t) => Math.exp(lerp(Math.log(a), Math.log(b), t));

  // ---- links from config.js ----
  const LINKS = window.ASR_LINKS || {};
  $$('[data-link]').forEach(a => {
    const url = LINKS[a.dataset.link];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
  });
  $('#year').textContent = new Date().getFullYear();

  // ---- reveal on scroll ----
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .15 });
  $$('.reveal').forEach(el => io.observe(el));

  // ---- elements ----
  const stage = $('#stage'), vid = $('#scene'), shade = $('#shade');
  const hud = $('#hud'), dash = $('#dash'), hudHead = $('#hudHead'), dzs = $$('.dz'), counters = $$('[data-count]'), gArc = $('#gArc'), cue = $('#cue');
  const caps = $$('.cap');
  const NS = 'http://www.w3.org/2000/svg';

  // LEDs: 4 green, 4 red, 4 blue
  const ledBox = $('#leds'); const leds = [];
  for (let i = 0; i < 12; i++) {
    const d = document.createElement('i');
    d.className = 'led ' + (i < 4 ? 'g' : i < 8 ? 'r' : 'b');
    ledBox.appendChild(d); leds.push(d);
  }

  // live Discord member count (falls back to the last known number if Discord can't be reached)
  const mCount = $('#mCount'), GOAL = 500;
  let lastE = 0;
  try { const c = JSON.parse(localStorage.getItem('asr_members') || 'null'); if (c && c.n > 0) { mCount.dataset.count = c.n; mCount.dataset.suffix = ''; mCount.textContent = fmt0(c.n); } } catch (e) {}
  function fmt0(n) { return n.toLocaleString('en-US'); }
  function fetchMembers() {
    const m = (LINKS.discord || '').match(/(?:invite|discord\.gg)\/([\w-]+)/);
    if (!m || !window.fetch) return;
    const ctl = window.AbortController ? new AbortController() : null;
    const to = setTimeout(() => ctl && ctl.abort(), 7000);
    fetch('https://discord.com/api/v9/invites/' + m[1] + '?with_counts=true', ctl ? { signal: ctl.signal } : {})
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(j => {
        const n = +j.approximate_member_count;
        if (!(n > 0)) return;
        mCount.dataset.count = n; mCount.dataset.suffix = '';
        try { localStorage.setItem('asr_members', JSON.stringify({ n, t: Date.now() })); } catch (e) {}
        setStats(lastE || (state === 'open' ? 1 : 0));
      })
      .catch(() => {}).finally(() => clearTimeout(to));
  }

  // dash read-outs count up with the story (e = 0..1)
  const fmt = n => n.toLocaleString('en-US');
  function setStats(e) {
    counters.forEach(el => {
      const t = Math.round(+el.dataset.count * e);
      const s = (el.dataset.prefix || '') + fmt(t) + (t >= +el.dataset.count ? (el.dataset.suffix || '') : '');
      if (el.textContent !== s) el.textContent = s;
    });
    gArc.setAttribute('stroke-dasharray', (75 * clamp(+mCount.dataset.count / GOAL) * e).toFixed(2) + ' 100');
    lastE = e;
  }

  addEventListener('load', () => setTimeout(fetchMembers, 200), { once: true });
  if (document.readyState === 'complete') setTimeout(fetchMembers, 200);

  // ---- reduced motion: static HUD, no scroll story ----
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    document.documentElement.classList.add('static');
    leds.forEach(l => l.classList.add('on'));
    setStats(1);
    return;
  }

  // ---- story: scroll zooms in for 12 frames, then the animation takes over; scroll up to rewind ----
  const FPS = 24, F_DOOR = 12, F_END = 92;          // hand over after 12 frames of scrolling
  const PV_DOOR = .34, PV_END = .76, PV_OPEN = .95;  // "story position" used by the HUD / caption timings
  const HOLD_MS = 1100;                              // sit in the driver's seat looking at the dash before it zooms out
  const TAIL_MS = 1400;                               // HUD + LEDs settle after the video ends
  const REV_SPEED = 1.7;                             // rewind plays a bit faster than real time
  const SCRUB_FR = 60 / 160;                         // share of the pinned scroll used by the 12-frame zoom (rest is run-off)
  const pvOfFrame = f =>
    f <= F_DOOR ? PV_DOOR * f / F_DOOR :
    f <= 62 ? PV_DOOR + (f - F_DOOR) / (62 - F_DOOR) * .16 :
    .5 + (Math.min(f, F_END) - 62) / 30 * .26;

  // pick a video that suits the screen (smaller on phones / data saver)
  const conn = navigator.connection || {};
  const small = innerWidth <= 900 || conn.saveData || /2g/.test(conn.effectiveType || '');
  vid.poster = small ? 'poster-sd.jpg?v=2' : 'poster-hd.jpg?v=2';
  vid.src = small ? 'intro-sd.mp4?v=2' : 'intro-hd.mp4?v=2';
  vid.load();

  let state = 'scrub';        // scrub | forward | reverse | open
  let ready = false, swallow = false, lastWheel = 0;
  let target = 0, cur = 0, raf = 0;
  const busy = () => state === 'forward' || state === 'reverse';
  const geom = () => {
    const top = stage.getBoundingClientRect().top + scrollY;
    const total = stage.offsetHeight - innerHeight;      // whole pinned distance
    const scrub = total * SCRUB_FR;                      // distance that scrubs frames 0..12
    return { top, total, scrub, endY: top + total };     // endY: end of the pinned area
  };
  const jump = y => scrollTo({ top: y, left: 0, behavior: 'instant' });
  const setFrame = f => { if (vid.readyState >= 1) { try { vid.currentTime = f / FPS; } catch (e) {} } };

  function update(pv) {
    vid.style.opacity = shade.style.opacity = 1 - seg(pv, .82, .93);   // the car stays visible while the dash zooms out of it
    cue.style.opacity = 1 - seg(pv, .29, .335);   // title, body and scroll cue stay until the hand-over

    caps.forEach(c => {
      const a = +c.dataset.a, b = +c.dataset.b;
      const vin = smooth(seg(pv, a, a + .04)), vout = smooth(seg(pv, b - .04, b));
      c.style.opacity = (vin * (1 - vout)).toFixed(3);
      c.style.transform = `translateY(${((1 - vin) * 22 - vout * 22).toFixed(1)}px)`;
    });

    // the dash grows out of the real display in the final frame of the video
    const zp = 1 - Math.pow(1 - seg(pv, .76, .93), 3), g = hudGeom();
    hud.style.visibility = pv > .74 ? 'visible' : 'hidden';
    hud.style.setProperty('--hb', smooth(seg(pv, .82, .93)).toFixed(3));
    dash.style.opacity = smooth(seg(pv, .755, .8));
    if (g) dash.style.transform = `translate(${(g.dx * (1 - zp)).toFixed(1)}px,${(g.dy * (1 - zp)).toFixed(1)}px) scale(${(g.k + (1 - g.k) * zp).toFixed(4)})`;
    hud.style.pointerEvents = pv > .93 ? 'auto' : 'none';
    if (pv > .9) hud.removeAttribute('inert'); else hud.setAttribute('inert', '');

    const hh = smooth(seg(pv, .83, .89));
    hudHead.style.opacity = hh; hudHead.style.transform = `translateY(${((1 - hh) * 14).toFixed(1)}px)`;
    dzs.forEach((t, i) => {
      const v = smooth(seg(pv, .85 + i * .02, .92 + i * .02));
      t.style.opacity = v; t.style.transform = `translateY(${((1 - v) * 18).toFixed(1)}px)`;
    });
    setStats(1 - Math.pow(1 - seg(pv, .84, .95), 3));
    const n = Math.floor(12 * seg(pv, .78, .95) + .001);
    leds.forEach((l, i) => l.classList.toggle('on', i < n));
  }

  // where the car's own dash display sits in the last video frame -> transform that maps our dash onto it
  let hg = null;
  function hudGeom() {
    if (hg) return hg;
    const W = hud.clientWidth, H = hud.clientHeight;
    if (!W || !dash.offsetWidth) return null;
    const portrait = matchMedia('(max-aspect-ratio: 9/10)').matches, vw = 1872, vh = 1104;
    const s = portrait ? Math.min(W / vw, H / vh) : Math.max(W / vw, H / vh);
    const ox = (W - vw * s) * .5, oy = (H - vh * s) * (portrait ? .5 : .55);
    const cx = ox + 935 * s, cy = oy + 692 * s, tw = 275 * s;
    const dw = dash.offsetWidth, dh = dash.offsetHeight;
    hg = { dx: cx - (dash.offsetLeft + dw / 2), dy: cy - (dash.offsetTop + dh / 2), k: tw / dw };
    return hg;
  }
  addEventListener('resize', () => { hg = null; });

  // some mobile browsers only decode video after a play() call: kick it once, then hold it paused
  const prime = () => { if (state !== 'scrub') return; const pr = vid.play(); if (pr && pr.then) pr.then(() => { if (state === 'scrub') vid.pause(); }).catch(() => {}); vid.pause(); };
  vid.addEventListener('loadeddata', () => { prime(); drawScrub(); }, { once: true });
  addEventListener('touchstart', prime, { once: true, passive: true });

  // ---- scrub phase (scroll position -> frames 0..12) ----
  let lastF = -1;
  function drawScrub() {
    const f = F_DOOR * cur;
    if (Math.abs(f - lastF) >= .4) { lastF = f; setFrame(f); }
    update(PV_DOOR * cur);
  }
  function loop() {
    raf = 0;
    if (state !== 'scrub') return;
    cur += (target - cur) * .35;
    if (Math.abs(target - cur) < .002) cur = target;
    drawScrub();
    if (cur !== target) raf = requestAnimationFrame(loop);
  }

  // ---- automatic phases ----
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t * t * (3 - 2 * t);
  function lock(on) {
    document.documentElement.style.touchAction = on ? 'none' : '';
    swallow = !on;                                    // after the animation, ignore the tail of the wheel spin
  }

  function startForward() {
    if (busy()) return;
    state = 'forward'; lock(true);
    // carry on from the frame already on screen; the page is NOT touched while it plays (nothing to fight with)
    const f0 = vid.readyState >= 2 ? clamp(vid.currentTime * FPS, 0, F_DOOR + 2) : F_DOOR * cur;
    const t0 = performance.now();
    let manual = false, tailAt = 0, startT = f0 / FPS;
    const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {});
    const tick = now => {
      if (state !== 'forward') return;
      const el = (now - t0) / 1000;
      if (!tailAt) {
        const playing = !manual && !vid.paused && vid.currentTime > startT + .02;
        let f;
        if (playing) f = vid.currentTime * FPS;
        else {
          f = f0 + Math.max(0, el - 2.5) * FPS;      // give a slow connection time to buffer before falling back
          if (el > 2.5) {
            if (!manual) { manual = true; vid.pause(); }
            if (!vid.seeking) setFrame(Math.min(f, F_END));
          }
        }
        if (f >= F_END - .3 || vid.ended || el > 14) { tailAt = now; vid.pause(); setFrame(F_END); f = F_END; }
        update(pvOfFrame(f));
      }
      if (tailAt) {
        const k = easeOut(clamp((now - tailAt - HOLD_MS) / TAIL_MS));
        update(PV_END + (PV_OPEN - PV_END) * k);
        if (now - tailAt >= HOLD_MS + TAIL_MS) {
          state = 'open'; lock(false); update(PV_OPEN);
          jump(geom().endY);                          // one invisible jump to the end of the pinned area
          return;
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function startReverse() {
    if (busy()) return;
    state = 'reverse'; lock(true);
    vid.pause();
    const t0 = performance.now();
    let out0 = 0, lastSeek = -9;
    const T1 = 1000;                                   // HUD fades out first, then the car rewinds
    const dur = (F_END - F_DOOR) / FPS / REV_SPEED * 1000;
    const tick = now => {
      if (state !== 'reverse') return;
      const el = now - t0;
      if (el < T1) update(PV_OPEN - (PV_OPEN - PV_END) * easeOut(el / T1));
      else if (!out0) {
        const k = clamp((el - T1) / dur);
        const f = F_END - (F_END - F_DOOR) * k;
        if (!vid.seeking && Math.abs(f - lastSeek) >= 1) { lastSeek = f; setFrame(f); }
        update(pvOfFrame(f));
        if (k >= 1) { out0 = now; setFrame(F_DOOR); }
      }
      if (out0) {                                      // glide back to the top of the page
        const g = geom(), OUT_MS = 900;
        const q = 1 - easeInOut(clamp((now - out0) / OUT_MS));
        cur = target = q; jump(g.top + g.scrub * q); lastF = -1; drawScrub();
        if (q <= 0) { state = 'scrub'; lock(false); cur = target = 0; jump(0); drawScrub(); return; }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function setOpenInstant() {
    state = 'open'; lock(false); setFrame(F_END); update(PV_OPEN);
  }
  function toTop() {
    state = 'scrub'; lock(false);
    jump(0); cur = target = 0; lastF = -1; setFrame(0); update(0);
  }

  // ---- scroll handling ----
  const atTrigger = () => { const g = geom(); return scrollY >= g.top + g.scrub * .97; };
  function onScroll() {
    if (busy()) return;                                // never fight the page while an animation runs
    const g = geom();
    if (state === 'open') {
      if (scrollY < g.endY - 2 && ready) startReverse();
      return;
    }
    target = clamp((scrollY - g.top) / g.scrub);
    if (!ready) { if (scrollY > g.endY + 2) { setOpenInstant(); return; } }
    else if (target >= .97) { startForward(); return; }
    if (!raf) raf = requestAnimationFrame(loop);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  // hold the page still while the animation plays; wheel spin left over afterwards is ignored
  addEventListener('wheel', e => {
    const now = performance.now(), gap = now - lastWheel; lastWheel = now;
    if (busy()) { e.preventDefault(); return; }
    if (swallow) { if (gap < 140) { e.preventDefault(); return; } swallow = false; }
    if (state === 'scrub' && ready && e.deltaY > 0 && atTrigger()) { e.preventDefault(); startForward(); }
  }, { passive: false });
  let ty = 0;
  addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => {
    if (busy()) { if (e.cancelable) e.preventDefault(); return; }
    if (state === 'scrub' && ready && ty - e.touches[0].clientY > 12 && atTrigger() && e.cancelable) { e.preventDefault(); startForward(); }
  }, { passive: false });
  addEventListener('keydown', e => {
    const k = e.key, keys = [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(k) || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (busy()) { e.preventDefault(); return; }
    if (state === 'scrub' && ready && [' ', 'PageDown', 'ArrowDown', 'End'].includes(k) && atTrigger()) { e.preventDefault(); startForward(); }
  });

  // click / tap / Enter on the car or the SCROLL text plays the animation from wherever it is
  const playIntro = () => { if (state === 'scrub') startForward(); };
  cue.addEventListener('click', playIntro);
  cue.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); playIntro(); } });

  // menu links jump past the intro without playing it; the logo goes back to the start
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (busy()) { e.preventDefault(); return; }
    if (id === '#top' || id === '#') { e.preventDefault(); toTop(); return; }
    const t = document.querySelector(id);
    if (!t) return;
    if (state === 'scrub' || scrollY < geom().endY - 2) {
      e.preventDefault(); setOpenInstant(); t.scrollIntoView({ behavior: 'instant' });
    }
  });

  onScroll();
  const go = () => setTimeout(() => { ready = true; onScroll(); }, 300);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
})();
