(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t);
  const cubicIn = t => t * t * t;
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpLog = (a, b, t) => Math.exp(lerp(Math.log(a), Math.log(b), t));
  const MOB = () => innerWidth <= 700;     // phone layout: the changes below apply to this only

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
  const dip = $('#dip'), nav = $('.nav'), world = $('#world'), cockpit = $('#cockpit'), sticky = $('.sticky'), scrs = $$('.scr'), counters = $$('[data-count]'), gArc = $('#gArc'), cue = $('#cue');
  const caps = $$('.cap');
  const NS = 'http://www.w3.org/2000/svg';

  // shift lights on the MoTeC: 4 green, 3 red, 3 purple
  const ledBox = $('#leds'); const leds = [];
  for (let i = 0; i < 10; i++) {
    const d = document.createElement('i');
    d.className = 'led ' + (i < 4 ? 'g' : i < 7 ? 'r' : 'b');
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
        const pr = +j.approximate_presence_count;
        if (pr >= 0 && isFinite(pr)) { $('#mLiveN').textContent = fmt0(pr); $('#mLive').hidden = false; }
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
  setInterval(() => { if (!document.hidden) fetchMembers(); }, 60000);  // keep the online count live
  if (document.readyState === 'complete') setTimeout(fetchMembers, 200);

  // ---- reduced motion: static HUD, no scroll story ----
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    document.documentElement.classList.add('static');
    leds.forEach(l => l.classList.add('on', 'show'));
    setStats(1);
    return;
  }

  // ---- story: scroll zooms in for 12 frames, then the animation takes over; scroll up to rewind ----
  const FPS = 24, F_DOOR = 12, F_END = 92;          // hand over after 12 frames of scrolling
  const PV_DOOR = .34, PV_END = .76, PV_OPEN = .95;  // "story position" used by the HUD / caption timings
  const TAIL_D = (900 + 2800) * .75;               // arrival -> fully zoomed: 25% quicker than before
  const HOLD_MS = 900;                              // sit in the driver's seat looking at the dash before the screens switch on
  const TAIL_MS = 2800;                               // screens switch on one by one after the hold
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
  const vidR = $('#sceneR'); let rLoaded = false;
  const loadR = () => { if (rLoaded) return; rLoaded = true; vidR.src = small ? 'intro-rev-sd.mp4?v=1' : 'intro-rev-hd.mp4?v=1'; vidR.load(); };

  let state = 'scrub';        // scrub | forward | reverse | open | exit | exitrev | ext
  let ready = false, swallow = false, lastWheel = 0;
  let target = 0, cur = 0, raf = 0;
  const busy = () => state === 'forward' || state === 'reverse' || state === 'exit' || state === 'exitrev';
  const geom = () => {
    const top = stage.getBoundingClientRect().top + scrollY;
    const total = stage.offsetHeight - innerHeight;      // whole pinned distance
    const scrub = total * (MOB() ? 60 / 320 : SCRUB_FR);                      // distance that scrubs frames 0..12
    return { top, total, scrub, endY: top + total };     // endY: end of the pinned area
  };
  const holdY = () => { const g = geom(); return MOB() ? g.endY - innerHeight * 1.5 : g.endY; };   // phones: rest the cockpit pinned for a while before the page moves on
  const jump = y => scrollTo({ top: y, left: 0, behavior: 'instant' });
  let pendF = null;     // a frame asked for before the video had loaded (e.g. refresh deep in the page): applied as soon as it can seek
  const setFrame = f => { if (vid.readyState >= 1) { pendF = null; try { vid.currentTime = f / FPS; } catch (e) {} } else pendF = f; };
  vid.addEventListener('loadedmetadata', () => { if (pendF !== null) setFrame(pendF); });

  const learnBtn = $('#learn');
  function update(pv) {
    vid.style.opacity = 1; shade.style.opacity = 1 - seg(pv, .5, .74);   // the car stays visible; the shade lifts as we land
    cue.style.opacity = 1 - seg(pv, .29, .335); cue.classList.toggle('gone', pv >= .33);   // title, body and scroll cue stay until the hand-over

    caps.forEach(c => {
      const a = +c.dataset.a, b = +c.dataset.b;
      const vin = smooth(seg(pv, a, a + .04)), vout = smooth(seg(pv, b - .04, b));
      c.style.opacity = (vin * (1 - vout)).toFixed(3);
      c.style.transform = `translateY(${((1 - vin) * 22 - vout * 22).toFixed(1)}px)`;
    });

    // screens switch on like old CRTs once we have landed (left, centre, right)
    [.8, .81, .82].forEach((t, i) => { const on = pv >= t, s = scrs[i]; if (on !== s.classList.contains('on')) { s.classList.toggle('on', on); s.classList.toggle('boot', on); } });
    setStats(seg(pv, .83, .95));
    const n = Math.floor(10 * seg(pv, .82, .95) + .001);
    leds.forEach((l, i) => { l.classList.toggle('show', pv >= .8); l.classList.toggle('on', i < n); });
    shake = (state !== 'forward' && state !== 'open') ? 0 : seg(pv, .755, .775) * (1 - seg(pv, .835, .885));   // engine start rumble
    { const t = clamp((pv - .76) / (.91 - .76)); focus = (state !== 'forward' && state !== 'open') ? 0 : t * t * (3 - 2 * t); }   // one continuous push-in that begins while the car is still arriving
    landed = pv >= PV_END - .005 && (state === 'forward' || state === 'open');
    cockpit.classList.toggle('live', landed && pv >= .8);
    learnBtn.classList.toggle('show', landed && pv >= .8);
    if (!landed) { zoomI = -1; }
    lastPv = pv;
    if (MOB()) {                       // phones: screens fly out of the dash once the drive-in has finished
      const f = landed && pv >= .8;
      if (f && !flyT && !cockpit.classList.contains('fly')) flyT = setTimeout(() => { flyT = 0; if (landed) { cockpit.classList.add('fly'); flyStart = performance.now(); if (!camRaf) camRaf = requestAnimationFrame(camLoop); } }, 2400);
      if (!f) { clearTimeout(flyT); flyT = 0; flyStart = 0; flyP = 0; cockpit.classList.remove('fly'); }
    } else cockpit.classList.remove('fly');
    if (!camRaf) camRaf = requestAnimationFrame(camLoop);
  }

  // ---- cockpit layout: put the screen layer exactly over the displayed video frame (1872x1104) ----
  const VW = 1872, VH = 1104;
  let fr = { s: 1, ox: 0, oy: 0 };
  let lastPv = 0, flyT = 0, flyStart = 0, flyP = 0;
  const FLY_MS = 2600;
  const ax = 1090 / VW;              // phones: the layout rests on screens 1 + 2; the intro pan toward them is done by the camera
  const mobPan = () => { const W = sticky.clientWidth, a = lerp(.47, ax, smooth(seg(lastPv, .3, .76))); return clamp(W / 2 - a * VW * fr.s, Math.min(W - VW * fr.s, 0), 0) - fr.ox; };
  const vidR0 = $('#sceneR');
  function layout() {
    const W = sticky.clientWidth, H = sticky.clientHeight, mob = MOB();
    const portrait = !mob && matchMedia('(max-aspect-ratio: 9/10)').matches;
    const s = portrait ? Math.min(W / VW, H / VH) : Math.max(W / VW, H / VH);
    let ox = (W - VW * s) * .5; const oy = (H - VH * s) * (portrait ? .5 : .55);
    if (mob) {                        // zoomed in: the video fills the screen, no black edges
      ox = clamp(W / 2 - ax * VW * s, Math.min(W - VW * s, 0), 0);
      [vid, vidR0].forEach(v => {     // the video element IS the full zoomed frame (wider than the screen), so zooming out never shows its sides
        const st = v.style; st.right = 'auto'; st.left = ox.toFixed(1) + 'px'; st.top = oy.toFixed(1) + 'px'; st.width = (VW * s).toFixed(1) + 'px'; st.height = (VH * s).toFixed(1) + 'px'; st.objectFit = 'fill';
        v.dataset.mob = '1';
      });
    } else if (vid.dataset.mob) {
      [vid, vidR0].forEach(v => { ['right', 'left', 'top', 'width', 'height', 'object-fit'].forEach(k => v.style.removeProperty(k)); delete v.dataset.mob; });
    }
    fr = { s, ox, oy };
    cockpit.style.cssText = `left:${ox}px;top:${oy}px;width:${VW * s}px;height:${VH * s}px;--cu:${s}px`;
  }
  layout();

  // ---- camera: follows the mouse a little once landed; hovering a screen zooms in on it ----
  let settled = false, mw = 0, mwT = 0, lastT = 0, shake = 0, focus = 0, zs = 1, landed = false, zoomI = -1, camRaf = 0, mx = 0, my = 0;
  let cx = 0, cy = 0, cs = 1, exitTween = null, calmT = 0, bxv = 0, byv = 0, snap = false;
  const camLoop = () => {
    camRaf = 0;
    const W = sticky.clientWidth, H = sticky.clientHeight;
    const fcs = state === 'open' ? focus * zs : focus;   // in the cockpit, scrolling up eases the zoom out before the exit plays
    let tx = MOB() ? mobPan() : 0, ty = 0, ts = 1, bsv = 1;
    const zi = settled ? zoomI : -1;                 // no hover-zoom or mouse-follow until the zoom-in has fully finished
    if (landed || fcs > 0) {
      // base view: once the screens are on, ease in slightly so they become the focal point
      let bs = 1, bx = 0, by = 0;
      if (fcs > 0 && MOB()) {
        // phones: rest on screens 1 and 2 only. Before they fly out the dash view; after, the stacked pair fills the phone
        const frame = fly => {
          const gx = fr.ox + (fly ? 1090 : (832 + 1348) / 2) * fr.s - W / 2, gy = fr.oy + (fly ? (410 + 756) / 2 : (593 + 767) / 2) * fr.s - H / 2;
          const full = fly ? clamp(Math.min(W * .88 / (229 * fr.s), H * .8 / ((756 - 410) * fr.s)), .85, 3.6)
                           : clamp(Math.min(W * .95 / ((1348 - 832) * fr.s), H * .72 / ((790 - 593) * fr.s)), .85, 3.6);
          const b = 1 + (full - 1) * fcs, ly = Math.max(0, (b - 1) * H / 2);
          return [b, -gx * b, clamp(-gy * b, -ly, ly)];
        };
        // the push-in toward the flown-out screens is timed to the screens' own flight (same length, same ease), so nothing is cut off
        flyP = flyStart ? smooth(clamp((performance.now() - flyStart) / FLY_MS)) : 0;
        const A = frame(false), B = frame(true);
        bs = lerp(A[0], B[0], flyP); bx = lerp(A[1], B[1], flyP); by = lerp(A[2], B[2], flyP);
      } else if (fcs > 0) {
        const gx = fr.ox + (625 + 1348) / 2 * fr.s - W / 2, gy = fr.oy + (593 + 767) / 2 * fr.s - H / 2;
        // as close as the window allows while all three screens (plus a little margin) stay in view
        const full = clamp(Math.min(W * .82 / ((1348 - 625) * fr.s), H * .72 / ((830 - 593) * fr.s)), 1.2, 3.6);
        bs = 1 + (full - 1) * fcs;
        const lx = (bs - 1) * W / 2, ly = (bs - 1) * H / 2;
        bx = clamp(-gx * bs, -lx, lx); by = clamp(-gy * bs, -ly, ly);
      }
      bsv = bs; bxv = bx; byv = by;
      if (zi >= 0) {
        const r = scrs[zi], w = r.offsetWidth, h = r.offsetHeight;
        const px = fr.ox + r.offsetLeft + w / 2 - W / 2, py = fr.oy + r.offsetTop + h / 2 - H / 2;
        ts = W < 700 ? clamp(.35 * W / w, 1.4, 2.0) : 1.05;
        if (fcs > 0) ts = Math.max(ts, bs * (W < 700 ? 1.15 : 1.05));
        tx = -px * ts; ty = -py * ts;
        const lx = (ts - 1) * W / 2, ly = (ts - 1) * H / 2;
        tx = clamp(tx, -lx, lx); ty = clamp(ty, -ly, ly);
      } else {
        ts = bs;
        tx = bx - mx * W * .008 * mw; ty = by - my * H * .008 * mw;        // mouse-follow fades in only after the zoom-in has completely finished
      }
    }
    if (exitTween) {                                  // leaving the cockpit: ease the camera back to neutral over time (no sudden start)
      const p = smooth(clamp((performance.now() - exitTween.t0) / exitTween.dur));
      cx = exitTween.cx * (1 - p); cy = exitTween.cy * (1 - p); cs = exitTween.cs + (1 - exitTween.cs) * p;
      if (p >= 1) exitTween = null;
      world.style.setProperty('--cx', cx.toFixed(2) + 'px'); world.style.setProperty('--cy', cy.toFixed(2) + 'px'); world.style.setProperty('--cs', cs.toFixed(4));
      nav.style.transform = '';
      camRaf = requestAnimationFrame(camLoop);
      return;
    }
    const flying = MOB() && flyStart && flyP < 1;
    const k = snap ? 1 : flying ? .4 : zi >= 0 ? .1 : state === 'exit' ? .12 : (fcs > 0 && (fcs < 1 || !settled) && landed ? (state === 'open' ? .14 : .2) : .06);
    cx += (tx - cx) * k; cy += (ty - cy) * k; cs += (ts - cs) * k;
    const idle = Math.abs(tx - cx) < .15 && Math.abs(ty - cy) < .15 && Math.abs(ts - cs) < .0004;
    if (idle) { cx = tx; cy = ty; cs = ts; }
    const was = settled;
    const nowT = performance.now(), dtT = Math.min(60, nowT - (lastT || nowT)); lastT = nowT;
    // the view only starts following the mouse once the zoom has fully stopped: scale AND position at rest, and held there for a moment
    const calm = landed && state === 'open' && lastPv >= PV_END - .005 && fcs >= .999 && Math.abs(cs - bsv) < .003 && (settled || (Math.abs(cx - bxv) < .5 && Math.abs(cy - byv) < .5));
    if (calm) { if (!calmT) calmT = nowT; } else calmT = 0;
    settled = calm && nowT - calmT >= 900;
    mwT = settled ? Math.min(1, mwT + dtT / 2200) : 0;   // mouse-follow only starts after the zoom has completely stopped, then eases in slowly
    mw = mwT * mwT * (3 - 2 * mwT);
    let jx = 0, jy = 0;
    if (state !== 'forward' && state !== 'open') shake = 0;
    if (shake > .01) { jx = (Math.random() - .5) * 2 * shake * .45; jy = (Math.random() - .5) * 2 * shake * .45; }
    world.style.setProperty('--cx', (cx + jx).toFixed(2) + 'px');
    world.style.setProperty('--cy', (cy + jy).toFixed(2) + 'px');
    nav.style.transform = shake > .01 ? `translate(${(-jx * .8).toFixed(1)}px,${(-jy * .8 + (Math.random() - .5) * shake * .3).toFixed(1)}px)` : '';
    world.style.setProperty('--cs', cs.toFixed(4));
    if (MOB()) world.style.setProperty('--vf', (Math.max(0, 1 - cs) * 130).toFixed(2) + '%');   // soft top/bottom edge when the final view is a touch zoomed out
    if (flying || !idle || shake > .01 || settled !== was || (settled && mwT < 1) || (calmT && !settled)) camRaf = requestAnimationFrame(camLoop);
  };
  addEventListener('resize', () => { layout(); if (!camRaf) camRaf = requestAnimationFrame(camLoop); });
  addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const r = sticky.getBoundingClientRect();
    mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); my = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
    if (landed && !camRaf) camRaf = requestAnimationFrame(camLoop);
  }, { passive: true });
  const setZoom = () => {};
  // ---- full-screen view: click a lit display to bring just its digital face up over the page ----
  const fs = $('#fs'), fsStage = $('#fsStage'); let fsOpen = false;
  let fsT = 0;
  const fsDone = () => { fsT = 0; fs.hidden = true; fs.classList.remove('closing'); fsStage.innerHTML = ''; if (spotWait) showSpot(); };
  function closeFs() {                // fade and shrink the face back instead of cutting it out
    if (!fsOpen) return; fsOpen = false;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { fsDone(); return; }
    fs.classList.add('closing'); clearTimeout(fsT); fsT = setTimeout(fsDone, 340);
  }
  function openFs(i) {
    const r = scrs[i]; if (i === 0 || fsOpen || !cockpit.classList.contains('live') || (MOB() && !cockpit.classList.contains('fly')) || r.classList.contains('sw-off')) return;
    const uw = r.offsetWidth / fr.s, uh = r.offsetHeight / fr.s;
    const W = innerWidth, H = innerHeight, cu = Math.min(W * .94 / uw, H * .8 / uh);
    const c = r.cloneNode(true);
    c.classList.add('on'); c.classList.remove('sw-off', 'boot'); c.removeAttribute('tabindex'); c.removeAttribute('data-i');
    c.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    clearTimeout(fsT); fsT = 0; fs.classList.remove('closing');
    fsStage.innerHTML = ''; fsStage.style.setProperty('--cu', cu + 'px'); fsStage.appendChild(c);
    fs.hidden = false; fsOpen = true;
  }
  fs.addEventListener('click', e => { if (e.target === fs || e.target.closest('.fs-x')) closeFs(); });
  ['wheel', 'touchmove'].forEach(t => fs.addEventListener(t, e => { e.preventDefault(); e.stopPropagation(); }, { passive: false }));
  addEventListener('keydown', e => { if (!fsOpen) return; e.stopPropagation(); if (e.key === 'Escape') closeFs(); else if ([' ', 'PageDown', 'ArrowDown', 'End', 'PageUp', 'ArrowUp', 'Home'].includes(e.key)) e.preventDefault(); }, true);
  scrs.forEach((s, i) => {
    s.addEventListener('click', e => { if (e.target.closest('a,button')) return; openFs(i); });
    s.addEventListener('keydown', e => { if (e.target === s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openFs(i); } });
  });
  scrs.forEach(s => s.addEventListener('animationend', e => { if (e.target === s && e.animationName === 'crt') s.classList.remove('boot'); }));
  // hovering the speedometer keeps the blue line revving until the mouse leaves
  const revs = new Map();
  const revStep = now => {
    revs.forEach((r, g) => {
      if (!g.isConnected) { revs.delete(g); return; }
      r.a += ((r.on ? 1 : 0) - r.a) * (r.on ? .06 : .07);
      const t = (now - r.t0) / 1000, w = .5 + .5 * Math.sin(t * 3.2) * .8 + .5 * Math.sin(t * 7.3 + 1) * .2;
      r.arc.setAttribute('stroke-dasharray', Math.min(75, r.base + 6 * r.a * clamp(w)).toFixed(2) + ' 100');
      if (!r.on && r.a < .01) { r.arc.setAttribute('stroke-dasharray', r.base.toFixed(2) + ' 100'); revs.delete(g); }
    });
    if (revs.size) requestAnimationFrame(revStep);
  };
  const revOn = (g, on) => {
    let r = revs.get(g);
    if (!r) { if (!on) return; const arc = g.querySelector('.g-arc'); r = { arc, base: parseFloat(arc.getAttribute('stroke-dasharray')) || 0, a: 0, on: true, t0: performance.now() }; revs.set(g, r); if (revs.size === 1) requestAnimationFrame(revStep); }
    r.on = on;
  };
  document.addEventListener('mouseover', e => { const g = e.target.closest && e.target.closest('.gauge'); if (g && !g.contains(e.relatedTarget)) revOn(g, true); });
  document.addEventListener('mouseout', e => { const g = e.target.closest && e.target.closest('.gauge'); if (g && !g.contains(e.relatedTarget)) revOn(g, false); });
  // spotter-style message when both screens are switched off
  const SPOT = ["They say you turned off your screens. You're gonna have to serve a penalty.", 'Black flag for turning off the screens.', "Bold strategy. Let's see how driving blind works out."];
  const spot = $('#spot'), spotT = $('#spotT'); let spotTimer = 0, spotWait = false, spotLast = -1;
  let spotDelay = 0;
  function hideSpot() { clearTimeout(spotTimer); clearTimeout(spotDelay); spot.classList.remove('show'); spotWait = false; }
  function showSpot() {
    if (fsOpen) { spotWait = true; return; }
    spotWait = false; clearTimeout(spotTimer); clearTimeout(spotDelay);
    spotDelay = setTimeout(() => {                     // half a second after the screens go dark, then it stays for 6 seconds
      let k; do { k = Math.floor(Math.random() * SPOT.length); } while (k === spotLast && SPOT.length > 1);
      spotLast = k; spotT.textContent = SPOT[k];
      spot.classList.add('show'); spotTimer = setTimeout(() => spot.classList.remove('show'), 6000);
    }, 500);
  }
  // screen switches (screens 1 and 2 = the centre and right displays); the shift lights stay lit
  function setSwitch(i, off) {
    scrs[i].classList.toggle('sw-off', off); if (!off) scrs[i].classList.add('boot');
    if (scrs[1].classList.contains('sw-off') && scrs[2].classList.contains('sw-off')) { if (off) showSpot(); }
    $$('[data-act="sw' + i + '"]').forEach(b => { b.classList.toggle('off', off); const t = b.querySelector('.t'); if (t) t.textContent = (off ? 'Turn on' : 'Turn off') + ' Screen ' + i; });
  }
  const resetSwitches = () => { hideSpot(); [1, 2].forEach(i => { if (scrs[i].classList.contains('sw-off')) setSwitch(i, false); }); };
  // slow, eased page glide (the browser's own smooth scroll is too quick over a long distance)
  let glideRaf = 0;
  const glideTo = y => {
    cancelAnimationFrame(glideRaf);
    const y0 = scrollY, d = y - y0, dur = Math.min(2200, Math.max(1100, Math.abs(d) * .9)), t0 = performance.now();
    const root = document.documentElement; root.style.scrollBehavior = 'auto';
    const stop = () => { cancelAnimationFrame(glideRaf); root.style.scrollBehavior = ''; removeEventListener('wheel', stop); removeEventListener('touchstart', stop); removeEventListener('keydown', stop); };
    addEventListener('wheel', stop, { passive: true, once: true }); addEventListener('touchstart', stop, { passive: true, once: true }); addEventListener('keydown', stop, { once: true });
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;   // ease in-out
      scrollTo(0, y0 + d * e);
      if (p < 1) glideRaf = requestAnimationFrame(step); else stop();
    };
    glideRaf = requestAnimationFrame(step);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act]'); if (!b) return;
    e.stopPropagation();
    const a = b.dataset.act;
    if (a === 'more') { e.preventDefault(); const w = $('#about'); if (w) glideTo(w.getBoundingClientRect().top + scrollY - 40); return; }
    if (a === 'exit') { if (state === 'open') { closeFs(); startReverse(); } }
    else if (a === 'sw1' || a === 'sw2') { const i = +a.slice(2); if (state === 'open' && cockpit.classList.contains('live')) setSwitch(i, !scrs[i].classList.contains('sw-off')); }
  });
  // some mobile browsers only decode video after a play() call: kick it once, then hold it paused
  const prime = () => { if (state !== 'scrub') return; const pr = vid.play(); if (pr && pr.then) pr.then(() => { if (state === 'scrub') vid.pause(); }).catch(() => {}); vid.pause(); };
  vid.addEventListener('loadeddata', () => { prime(); if (state === 'scrub') drawScrub(); }, { once: true });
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
  let lockY = null;
  function lock(on) {
    document.documentElement.style.touchAction = on ? 'none' : '';
    if (MOB() && !on) lockY = null;   // (no overflow:hidden: it breaks the sticky stage and blacks out half the screen)
    swallow = !on;                                    // after the animation, ignore the tail of the wheel spin
  }

  function startForward() {
    if (busy()) return;
    state = 'forward'; lock(true); loadR(); zs = 1;
    if (MOB()) { const g = geom(); lockY = Math.min(scrollY, g.top + g.scrub); jump(lockY); }   // phones: pin the page where the animation starts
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
        const u = clamp((now - tailAt) / TAIL_D);
        // one constant-speed glide from the arrival pose to the fully zoomed cockpit (the camera's own easing smooths the ends)
        update(PV_END + (PV_OPEN - PV_END) * u);
        if (u >= 1) {
          state = 'open'; lock(false); update(PV_OPEN);
          jump(holdY());                              // one invisible jump to the end of the pinned area (phones: start of the hold)
          return;
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function startReverse() {
    if (busy()) return;
    state = 'reverse'; lock(true); zs = 1;
    if (MOB()) { const g0 = geom(); lockY = g0.top + g0.scrub; jump(lockY); }   // phones: momentum scrolling must not carry the page to the top before the rewind has played
    vid.pause();
    const t0 = performance.now();
    let out0 = 0, lastSeek = -9;
    const T1 = 600;                                    // screens + lights shut off first (no rumble), then the car rewinds
    let cut = false, rStarted = false;
    const useR = rLoaded && vidR.readyState >= 3;
    closeFs(); resetSwitches(); cockpit.classList.add('off'); cockpit.classList.remove('live'); landed = false; settled = false; mwT = 0; zoomI = -1; shake = 0; focus = 0; nav.style.transform = '';
    if (!camRaf) camRaf = requestAnimationFrame(camLoop);
    const dur = (F_END - F_DOOR) / FPS / REV_SPEED * 1000;
    const tick = now => {
      if (state !== 'reverse') return;
      const el = now - t0;
      if (el < T1) { /* screens powering down */ }
      else if (!cut) { cut = true; update(PV_END); cockpit.classList.remove('off'); }
      else if (!out0) {
        lockY = null;
        const g = geom();
        if (useR && !rStarted) {                       // smooth rewind: play the reversed copy of the clip forwards
          rStarted = true;
          const show = () => { if (state === 'reverse') { vidR.style.opacity = 1; setFrame(0); } };   // only once its first frame is on screen, so nothing blinks
          vidR.currentTime = 0; vidR.playbackRate = REV_SPEED;
          if (vidR.requestVideoFrameCallback) vidR.requestVideoFrameCallback(show); else vidR.addEventListener('playing', show, { once: true });
          const pr = vidR.play(); if (pr && pr.catch) pr.catch(() => {});
          jump(g.top + g.scrub);
        }
        if (useR) {
          const f = clamp(F_END - vidR.currentTime * FPS, 0, F_END);
          update(pvOfFrame(f));
          if (f <= F_DOOR) jump(g.top + g.scrub * f / F_DOOR);
          if (vidR.ended || f <= .2) {
            vidR.pause(); vid.style.opacity = 1; vidR.style.opacity = 0;
            state = 'scrub'; lock(false); cur = target = 0; jump(0); lastF = -1; update(0); return;
          }
        } else {
          const k = clamp((el - T1) / dur);
          const f = F_END - (F_END - F_DOOR) * k;
          if (!vid.seeking && Math.abs(f - lastSeek) >= 1) { lastSeek = f; setFrame(f); }
          update(pvOfFrame(f));
          if (k >= 1) { out0 = now; setFrame(F_DOOR); }
        }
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

  // menu jump past the intro: show the cockpit with the screens on, no animation
  function setOpenInstant() { loadR(); state = 'open'; lock(false); setFrame(F_END); cockpit.classList.remove('off'); update(PV_OPEN); scrs.forEach(r => r.classList.remove('boot')); }
  // jump the camera straight to where it belongs (no ease-in): used when the page is reloaded inside the cockpit
  function snapCam() { snap = true; if (camRaf) { cancelAnimationFrame(camRaf); camRaf = 0; } camLoop(); snap = false; }
  // reload inside the cockpit: keep the still of the cockpit up until the video has really seeked, then swap with no visible change
  const rootEl = document.documentElement;
  function endResume() { requestAnimationFrame(() => requestAnimationFrame(() => rootEl.classList.remove('resume'))); }
  function whenSeeked() {
    if (!rootEl.classList.contains('resume')) return;
    const ok = () => vid.readyState >= 2 && !vid.seeking && Math.abs(vid.currentTime * FPS - F_END) < 1.5;
    if (ok()) { endResume(); return; }
    const h = () => { if (ok()) { vid.removeEventListener('seeked', h); vid.removeEventListener('loadeddata', h); endResume(); } };
    vid.addEventListener('seeked', h); vid.addEventListener('loadeddata', h);
  }
  // remember the camera so the next load can paint the same view straight away
  const saveRes = () => { try { sessionStorage.setItem('asrlRes', state === 'open' ? JSON.stringify([+cs.toFixed(4), +cx.toFixed(2), +cy.toFixed(2)]) : ''); } catch (e) {} };
  addEventListener('pagehide', saveRes); addEventListener('beforeunload', saveRes);

  function toTop() {
    state = 'scrub'; lock(false);
    jump(0); cur = target = 0; lastF = -1; setFrame(0); update(0);
  }

  // ---- scroll handling ----
  const atTrigger = () => { const g = geom(); return scrollY >= g.top + g.scrub * .97; };
  function onScroll() {
    if (busy()) { if ((state === 'forward' || state === 'reverse') && lockY !== null && Math.abs(scrollY - lockY) > 1) jump(lockY); return; }   // never fight the page while an animation runs (phones: hold it in place)
    const g = geom();
    if (state === 'open') {
      const Z = Math.min(innerHeight * .55, g.total * .4), z = clamp((scrollY - (holdY() - Z)) / Z);
      zs = z * z * (3 - 2 * z); if (!camRaf) camRaf = requestAnimationFrame(camLoop);
      if (z <= 0 && ready) startReverse();                // scrolled all the way out: now the car is exited
      return;
    }
    target = clamp((scrollY - g.top) / g.scrub);
    if (!ready) { if (scrollY >= g.top + g.scrub * .97) { setOpenInstant(); onScroll(); snapCam(); whenSeeked(); return; } }   // refreshed inside or past the cockpit: hold it exactly where it was instead of replaying the drive-in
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
  const driveBtn = $('#driveBtn');
  driveBtn.addEventListener('click', playIntro);
  driveBtn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); playIntro(); } });


  // phones: the Join Us button opens a drop-down holding every menu item
  const joinBtn = $('#joinBtn'), jm = $('#jm');
  if (joinBtn && jm) {
    const setJm = on => { jm.classList.toggle('open', on); joinBtn.setAttribute('aria-expanded', on ? 'true' : 'false'); };
    joinBtn.addEventListener('click', e => { if (!MOB()) return; e.preventDefault(); e.stopPropagation(); setJm(!jm.classList.contains('open')); });
    jm.addEventListener('click', e => { if (e.target.closest('a')) setJm(false); });
    document.addEventListener('click', e => { if (!e.target.closest('#jm,#joinBtn')) setJm(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') setJm(false); });
    addEventListener('resize', () => { if (!MOB()) setJm(false); });
  }

  // menu links jump past the intro without playing it; the logo goes back to the start
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (busy()) { e.preventDefault(); return; }
    if (id === '#top' || id === '#') { e.preventDefault(); toTop(); return; }
    const t = document.querySelector(id);
    if (!t) return;
    if (state === 'scrub' || state === 'open' || scrollY < geom().endY - 2) {
      e.preventDefault(); setOpenInstant(); t.scrollIntoView({ behavior: 'instant' });
    }
  });

  onScroll();
  const go = () => setTimeout(() => { ready = true; onScroll(); if (state === 'scrub') rootEl.classList.remove('resume'); }, 300);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });

  // testimonials carousel: endless loop, smooth arrow push, drag with momentum
  const qt = $('#qtrack');
  if (qt) {
    const orig = [...qt.children];
    for (let k = 0; k < 2; k++) orig.forEach(c => { const n = c.cloneNode(true); n.setAttribute('aria-hidden', 'true'); qt.appendChild(n); });
    let pos = 0, setW = 0, cardW = 0, vel = 0, raf = 0, last = 0, mode = '', anim = null, dragging = false;
    const measure = () => { const r = orig.length, c1 = qt.children[0], c2 = qt.children[1]; cardW = c2.offsetLeft - c1.offsetLeft; setW = cardW * r; };
    const put = () => { while (pos < setW * .5) pos += setW; while (pos >= setW * 1.5) pos -= setW; qt.scrollLeft = pos; };
    const init = () => { measure(); pos = innerWidth <= 700 ? setW - (qt.clientWidth - qt.children[0].offsetWidth) / 2 : setW - (.4 * qt.children[0].offsetWidth + (cardW - qt.children[0].offsetWidth)); put(); };       // start with cards faded in on both sides
    init(); addEventListener('resize', () => { const f = pos / (setW || 1); measure(); pos = f * setW; put(); });
    addEventListener('load', init);
    const tick = t => {
      const dt = Math.min(48, t - (last || t)); last = t;
      if (mode === 'anim') {
        const k = Math.min(1, (t - anim.t0) / anim.dur), e = 1 - Math.pow(1 - k, 3);
        pos = anim.from + (anim.to - anim.from) * e; if (k >= 1) mode = '';
      } else if (mode === 'fling') {
        pos += vel * dt; vel *= Math.pow(.94, dt / 16.7);                   // friction
        if (Math.abs(vel) < .02) mode = '';
      }
      put();
      if (mode) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; }
    };
    const run = m => { mode = m; last = 0; if (!raf) raf = requestAnimationFrame(tick); };
    const push = dir => { measure(); anim = { from: pos, to: pos + dir * cardW * 2, t0: performance.now(), dur: 700 }; run('anim'); };
    $('#qprev').addEventListener('click', () => push(-1));
    $('#qnext').addEventListener('click', () => push(1));
    let sx = 0, sp = 0, hist = [];
    qt.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; mode = ''; vel = 0; sx = e.clientX; sp = pos; hist = [[performance.now(), e.clientX]];
      qt.classList.add('drag'); try { qt.setPointerCapture(e.pointerId); } catch (_) {}
    });
    qt.addEventListener('pointermove', e => {
      if (!dragging) return;
      pos = sp - (e.clientX - sx); put();
      const n = performance.now(); hist.push([n, e.clientX]); while (hist.length > 2 && n - hist[0][0] > 90) hist.shift();
    });
    const end = () => {
      if (!dragging) return; dragging = false; qt.classList.remove('drag');
      const n = performance.now(), h = hist.filter(p => n - p[0] < 120);
      if (h.length > 1) { const a = h[0], b = h[h.length - 1]; vel = -(b[1] - a[1]) / Math.max(1, b[0] - a[0]); }
      if (Math.abs(vel) > .05) run('fling');
    };
    qt.addEventListener('pointerup', end); qt.addEventListener('pointercancel', end);
    qt.addEventListener('keydown', e => { if (e.key === 'ArrowRight') push(1); else if (e.key === 'ArrowLeft') push(-1); });
  }

  // gallery (cars + tracks share one implementation)
  const initGallery = (root, stageSel, tabSel, prevSel, nextSel, onGo) => {
    const gar = $(root);
    if (!gar) return;
    const slides = $$(stageSel + ' .slide'), tabs = $$(tabSel + ' .g-tab'); let cur = 0;
    let showT = 0;
    const go = i => {
      cur = (i + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle('active', k === cur); s.classList.remove('show'); s.setAttribute('aria-hidden', k === cur ? 'false' : 'true'); });
      tabs.forEach((t, k) => t.classList.toggle('on', k === cur));
      if (onGo) onGo(cur, tabs);
      clearTimeout(showT); showT = setTimeout(() => slides[cur].classList.add('show'), 100);     // the stat titles animate in 0.1 s after the change
    };
    $(prevSel)?.addEventListener('click', () => go(cur - 1));
    $(nextSel)?.addEventListener('click', () => go(cur + 1));
    tabs.forEach((t, k) => t.addEventListener('click', () => go(k)));
    slides.forEach(sl => {                                  // a stat's line draws out only while its text is hovered
      const ls = $$('.lines line', sl), ds = $$('.dot', sl), hot = (a, n, v) => a[n] && a[n].classList.toggle('hot', v);
      $$('.co', sl).forEach((c, n) => {
        const on = v => { hot(ls, n, v); hot(ds, n, v); };
        c.addEventListener('mouseenter', () => on(true)); c.addEventListener('mouseleave', () => on(false));
        c.addEventListener('focusin', () => on(true)); c.addEventListener('focusout', () => on(false));
      });
    });
    gar.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(cur - 1); else if (e.key === 'ArrowRight') go(cur + 1); });
    let sx = null; const st = $(stageSel);
    st.addEventListener('pointerdown', e => { sx = e.clientX; });
    st.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) go(cur + (e.clientX < sx ? 1 : -1)); sx = null; });
    gar._api = { go, cur: () => cur };
    if ('IntersectionObserver' in window) { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { gar.classList.add('seen'); setTimeout(() => slides[cur].classList.add('show'), 100); o.disconnect(); } }, { threshold: .45 }); o.observe(gar); } else { gar.classList.add('seen'); slides[cur].classList.add('show'); }
  };
  initGallery('#gar', '#garStage', '#gTabs', '#gPrev', '#gNext');
  $('#tTabs').parentNode.addEventListener('scroll', e => { if (!MOB()) e.target.scrollLeft = 0; });   // the browser must not scroll the strip itself when a half-hidden round is clicked
  const centerRound = () => {   // glide the round strip so the current round sits in the middle (whole bubble visible)
    const strip = $('#tTabs'), view = strip.parentNode, t = $('.g-tab.on', strip) || strip.firstElementChild;
    if (MOB()) {                                       // phones: the strip is a normal swipe-scroll row; ease the current round to the middle
      strip.style.transform = '';
      const left = t.getBoundingClientRect().left - view.getBoundingClientRect().left + view.scrollLeft;
      view.scrollTo({ left: Math.max(0, left + t.offsetWidth / 2 - view.clientWidth / 2), behavior: 'smooth' });
      return;
    }
    strip.style.transform = 'translateX(' + Math.round(view.clientWidth / 2 - (t.offsetLeft + t.offsetWidth / 2)) + 'px)';
  };
  initGallery('#trk', '#trkStage', '#tTabs', '#tPrev', '#tNext', centerRound);
  const trk = $('#trk'), back = $('#tBack');
  let rewinding = false;
  if (back) back.addEventListener('click', () => {            // one long smooth slide back to round 1: the card and the round buttons travel together
    const api = trk._api, slides = $$('#trkStage .slide'), strip = $('#tTabs'), tabs = $$('.g-tab', strip);
    if (!api || rewinding || api.cur() === 0) return;
    rewinding = true;
    const from = slides[api.cur()], to = slides[0], D = 1200, ease = 'cubic-bezier(.65,0,.35,1)';
    to.style.transition = 'none'; to.style.opacity = '1'; to.style.visibility = 'visible'; to.style.transform = 'translateX(-100%)';
    from.style.transition = 'none'; from.style.transform = 'none';
    void to.offsetWidth;
    to.style.transition = from.style.transition = 'transform ' + D + 'ms ' + ease;
    to.style.transform = 'none'; from.style.transform = 'translateX(100%)';
    tabs.forEach((t, k) => t.classList.toggle('on', k === 0));
    strip.style.transition = 'transform ' + D + 'ms ' + ease; centerRound();
    setTimeout(() => {
      from.style.transition = 'none'; from.style.opacity = '0'; from.style.visibility = 'hidden';
      api.go(0);
      setTimeout(() => { to.removeAttribute('style'); from.removeAttribute('style'); strip.style.transition = ''; rewinding = false; }, 80);
    }, D + 30);
  });
  // track name sits in the middle of each round bubble (phones show it; the desktop CSS keeps it hidden)
  { const sl = $$('#trkStage .slide');   // phones: the bubble shows "Round N" over the GP name; the picture box is titled with the track
    $$('#tTabs .g-tab').forEach((t, k) => { const s = sl[k]; if (!s || t.querySelector('.tn')) return; const r = t.textContent.trim();
      t.innerHTML = '<span class="rn">' + r + '</span><span class="tn">' + (s.dataset.name || '') + '</span>';
      const ti = s.querySelector('.g-title b'), tr = s.querySelector('.t-name strong'); if (MOB() && ti && tr) ti.textContent = tr.textContent.trim(); }); }
  const sizeBack = () => { const r = $$('#tTabs .g-tab').pop(); if (r && back && !MOB()) back.style.width = r.offsetWidth + 'px'; };
  sizeBack(); addEventListener('load', sizeBack);
  centerRound(); addEventListener('resize', centerRound); addEventListener('load', centerRound);
})();
