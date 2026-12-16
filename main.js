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
  const hud = $('#hud'), hudHead = $('#hudHead'), tiles = $$('.tile'), bar = $('#bar'), cue = $('#cue');
  const caps = $$('.cap');
  const NS = 'http://www.w3.org/2000/svg';

  // LEDs: 4 green, 4 red, 4 blue
  const ledBox = $('#leds'); const leds = [];
  for (let i = 0; i < 12; i++) {
    const d = document.createElement('i');
    d.className = 'led ' + (i < 4 ? 'g' : i < 8 ? 'r' : 'b');
    ledBox.appendChild(d); leds.push(d);
  }

  // ---- reduced motion: static HUD, no scroll story ----
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    document.documentElement.classList.add('static');
    leds.forEach(l => l.classList.add('on'));
    return;
  }

  // ---- story: scroll scrubs the car in; at the door, the rest plays on its own; scroll up to rewind ----
  const FPS = 24, F_DOOR = 32, F_END = 92;   // frame 32 = a moment before the door cracks open
  const TRIG = .92;                               // hand over to the animation at 92% of the scroll-in
  const PV_DOOR = .34, PV_END = .76, PV_OPEN = .95;   // "story position" used by the HUD / caption timings
  const TAIL_MS = 900;                                 // HUD + LEDs settle after the video ends
  const REV_SPEED = 1.7;                               // rewind plays a bit faster than real time
  const pvOfFrame = f =>
    f <= F_DOOR ? PV_DOOR * f / F_DOOR :
    f <= 62 ? PV_DOOR + (f - F_DOOR) / (62 - F_DOOR) * .16 :
    .5 + (Math.min(f, F_END) - 62) / 30 * .26;

  let holdY = 0, swallow = false, lastWheel = 0;
  let state = 'scrub';        // scrub | forward | reverse | open
  let ready = false, justRev = false;
  let target = 0, cur = 0, raf = 0;
  const busy = () => state === 'forward' || state === 'reverse';
  const geom = () => {
    const top = stage.getBoundingClientRect().top + scrollY;
    const total = stage.offsetHeight - innerHeight;
    return { top, total, lockY: top + total };
  };
  const jump = y => scrollTo({ top: y, left: 0, behavior: 'instant' });
  const setFrame = f => { if (vid.readyState >= 1) { try { if (vid.fastSeek && !vid.seeking) vid.fastSeek(f / FPS); else vid.currentTime = f / FPS; } catch (e) {} } };

  function update(pv) {
    vid.style.opacity = shade.style.opacity = 1 - seg(pv, .6, .76);
    cue.style.opacity = 1 - seg(pv, 0, .03);
    bar.style.width = (clamp(pv / PV_OPEN) * 100).toFixed(2) + '%';

    caps.forEach(c => {
      const a = +c.dataset.a, b = +c.dataset.b;
      const vin = smooth(seg(pv, a, a + .04)), vout = smooth(seg(pv, b - .04, b));
      c.style.opacity = (vin * (1 - vout)).toFixed(3);
      c.style.transform = `translateY(${((1 - vin) * 22 - vout * 22).toFixed(1)}px)`;
    });

    const ho = smooth(seg(pv, .7, .82));
    hud.style.opacity = ho;
    hud.style.transform = `scale(${(1.3 - .3 * smooth(seg(pv, .7, .86))).toFixed(4)})`;
    hud.style.pointerEvents = ho > .9 ? 'auto' : 'none';
    if (ho > .5) hud.removeAttribute('inert'); else hud.setAttribute('inert', '');

    const hh = smooth(seg(pv, .8, .87));
    hudHead.style.opacity = hh; hudHead.style.transform = `translateY(${((1 - hh) * 14).toFixed(1)}px)`;
    tiles.forEach((t, i) => {
      const v = smooth(seg(pv, .83 + i * .025, .91 + i * .025));
      t.style.opacity = v; t.style.transform = `translateY(${((1 - v) * 28).toFixed(1)}px)`;
    });
    const n = Math.floor(12 * seg(pv, .78, .95) + .001);
    leds.forEach((l, i) => l.classList.toggle('on', i < n));
  }

  // some mobile browsers only decode video after a play() call: kick it once, then hold it paused
  const prime = () => { if (state !== 'scrub') return; const pr = vid.play(); if (pr && pr.then) pr.then(() => { if (state === 'scrub') vid.pause(); }).catch(() => {}); vid.pause(); };
  vid.addEventListener('loadeddata', () => { prime(); drawScrub(); }, { once: true });
  addEventListener('touchstart', prime, { once: true, passive: true });

  // ---- scrub phase (scroll position -> frame 0..38) ----
  let lastF = -1;
  function drawScrub() {
    const f = F_DOOR * cur;
    if (Math.abs(f - lastF) >= .5) { lastF = f; setFrame(f); }
    update(PV_DOOR * cur);
  }
  function loop() {
    raf = 0;
    if (state !== 'scrub') return;
    cur += (target - cur) * .3;
    if (Math.abs(target - cur) < .0005) cur = target;
    drawScrub();
    if (cur !== target && state === 'scrub') raf = requestAnimationFrame(loop);
  }

  // ---- automatic phases ----
  function lock(on) {
    const h = document.documentElement;
    h.style.touchAction = on ? 'none' : '';
    h.style.overflow = on ? 'hidden' : '';        // also stops any wheel-scroll that is still gliding
    swallow = !on;                                 // after the animation, ignore the tail of the wheel spin
  }
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t * t * (3 - 2 * t);

  function startForward() {
    if (busy()) return;
    state = 'forward'; lock(true);
    const g = geom(); holdY = g.lockY; jump(g.lockY);
    // carry on from the frame already on screen: no seek, so there is no hitch at hand-over
    const f0 = vid.readyState >= 2 ? clamp(vid.currentTime * FPS, 0, F_DOOR + 3) : F_DOOR * cur;
    const t0 = performance.now();
    let manual = false, tailAt = 0, startT = f0 / FPS;
    const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {});
    const tick = now => {
      if (state !== 'forward') return;
      const el = (now - t0) / 1000;
      let f;
      if (!tailAt) {
        const playing = !manual && !vid.paused && vid.currentTime > startT + .03;
        if (playing) f = vid.currentTime * FPS;
        else {
          f = f0 + Math.max(0, el - .6) * FPS;      // hold still until playback really starts
          if (el > .6) {                     // video isn't actually playing: drive it by seeking
            if (!manual) { manual = true; vid.pause(); }
            if (!vid.seeking) setFrame(Math.min(f, F_END));
          }
        }
        if (f >= F_END - .3 || vid.ended || el > 8) { tailAt = now; vid.pause(); setFrame(F_END); f = F_END; }
        update(pvOfFrame(f));
      }
      if (tailAt) {
        const k = easeOut(clamp((now - tailAt) / TAIL_MS));
        update(PV_END + (PV_OPEN - PV_END) * k);
        if (k >= 1) { state = 'open'; lock(false); update(PV_OPEN); return; }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function startReverse() {
    if (busy()) return;
    state = 'reverse'; lock(true);
    holdY = geom().lockY; jump(holdY);
    vid.pause();
    let out0 = 0;                                     // phase 3: glide back to the top of the page
    const t0 = performance.now();
    const T1 = 600;                                   // HUD fades out first, then the car rewinds
    const dur = (F_END - F_DOOR) / FPS / REV_SPEED * 1000;
    const tick = now => {
      if (state !== 'reverse') return;
      const el = now - t0;
      if (el < T1) update(PV_OPEN - (PV_OPEN - PV_END) * easeOut(el / T1));
      else if (!out0) {
        const k = clamp((el - T1) / dur);
        const f = F_END - (F_END - F_DOOR) * k;
        if (!vid.seeking) setFrame(f);
        update(pvOfFrame(f));
        if (k >= 1) { out0 = now; setFrame(F_DOOR); }
      }
      if (out0) {
        const g = geom(), OUT_MS = 1100;
        const q = 1 - easeInOut(clamp((now - out0) / OUT_MS));   // 1 -> 0
        cur = target = q; holdY = g.top + g.total * q; jump(holdY); lastF = -1; drawScrub();
        if (q <= 0) { state = 'scrub'; lock(false); justRev = false; cur = target = 0; jump(0); drawScrub(); return; }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function setOpenInstant() {
    state = 'open'; lock(false); setFrame(F_END); update(PV_OPEN);
  }
  function toTop() {
    state = 'scrub'; justRev = false; lock(false);
    jump(0); cur = target = 0; lastF = -1; setFrame(0); update(0);
  }

  // ---- scroll handling ----
  const nearEnd = () => { const g = geom(); return scrollY >= g.lockY - g.total * (1 - TRIG); };
  function onScroll() {
    const g = geom();
    if (busy()) { if (Math.abs(scrollY - holdY) > 1) jump(holdY); return; }
    if (state === 'open') {
      if (scrollY < g.lockY - 2 && ready) { jump(g.lockY); startReverse(); }
      return;
    }
    target = clamp((scrollY - g.top) / g.total);
    if (!ready) { if (scrollY > g.lockY + 2) setOpenInstant(); }
    else if (scrollY > g.lockY + 2 || (target >= TRIG && !justRev)) { startForward(); return; }
    if (target < .9) justRev = false;
    if (!raf) raf = requestAnimationFrame(loop);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  // while the animation plays, hold the page still; at the door, a scroll-down starts it
  addEventListener('wheel', e => {
    const now = performance.now(), gap = now - lastWheel; lastWheel = now;
    if (busy()) { e.preventDefault(); return; }
    if (swallow) { if (gap < 140) { e.preventDefault(); return; } swallow = false; }
    if (state === 'scrub' && ready && e.deltaY > 0 && nearEnd()) { e.preventDefault(); startForward(); }
  }, { passive: false });
  let ty = 0;
  addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => {
    if (busy()) { if (e.cancelable) e.preventDefault(); return; }
    if (state === 'scrub' && ready && ty - e.touches[0].clientY > 12 && nearEnd() && e.cancelable) { e.preventDefault(); startForward(); }
  }, { passive: false });
  addEventListener('keydown', e => {
    const k = e.key, keys = [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(k) || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (busy()) { e.preventDefault(); return; }
    if (state === 'scrub' && ready && [' ', 'PageDown', 'ArrowDown', 'End'].includes(k) && nearEnd()) { e.preventDefault(); startForward(); }
  });

  // menu links jump past the intro without playing it; the logo goes back to the start
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (busy()) { e.preventDefault(); return; }
    if (id === '#top' || id === '#') { e.preventDefault(); toTop(); return; }
    const t = document.querySelector(id);
    if (!t) return;
    if (state === 'scrub' || scrollY < geom().lockY - 2) {
      e.preventDefault(); setOpenInstant(); t.scrollIntoView({ behavior: 'instant' });
    }
  });

  onScroll();
  const go = () => setTimeout(() => { ready = true; onScroll(); }, 300);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
})();
