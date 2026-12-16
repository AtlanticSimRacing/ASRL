(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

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

  // ---- page progress bar ----
  const bar = $('#bar');
  let barTick = 0;
  const drawBar = () => {
    barTick = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? Math.min(100, Math.max(0, scrollY / max * 100)) : 0).toFixed(2) + '%';
  };
  addEventListener('scroll', () => { if (!barTick) barTick = requestAnimationFrame(drawBar); }, { passive: true });
  addEventListener('resize', drawBar);
  drawBar();

  // ---- dashboard lights: 4 green, 4 red, 4 blue ----
  const ledBox = $('#leds'), leds = [];
  for (let i = 0; i < 12; i++) {
    const d = document.createElement('i');
    d.className = 'led ' + (i < 4 ? 'g' : i < 8 ? 'r' : 'b');
    ledBox.appendChild(d); leds.push(d);
  }
  const lightUp = instant => leds.forEach((l, i) => instant ? l.classList.add('on') : setTimeout(() => l.classList.add('on'), 700 + i * 70));

  // ---- the door ----
  const stage = $('#stage'), vid = $('#scene'), openBtn = $('#openBtn'), doorHit = $('.door-hit');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'asr_door_open';
  let state = 'idle', startedAt = 0, loaded = false;

  const slowLink = (() => {
    const c = navigator.connection;
    return !!c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''));
  })();

  // small screens and data-saver get the lighter video
  const videoSrc = () => (innerWidth <= 900 || slowLink) ? 'intro-sd.mp4?v=1' : 'intro-hd.mp4?v=1';
  const loadVideo = () => {
    if (loaded) return;
    loaded = true;
    vid.src = videoSrc();
    vid.preload = 'auto';
    vid.load();
  };
  // quietly fetch the video once the page is done loading, so the click starts instantly
  if (!slowLink && !reduced) {
    addEventListener('load', () => {
      if (window.requestIdleCallback) requestIdleCallback(loadVideo, { timeout: 2500 });
      else setTimeout(loadVideo, 1200);
    });
  }

  const showMenu = instant => {
    if (state === 'open') return;
    state = 'open';
    stage.classList.remove('opening');
    stage.classList.add('open');
    try { vid.pause(); } catch (e) {}
    lightUp(instant);
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  };

  const openDoor = () => {
    if (state !== 'idle') return;
    if (reduced) { showMenu(); return; }
    state = 'opening';
    startedAt = performance.now();
    stage.classList.add('opening');
    loadVideo();

    let playing = false, watchdog = 0;
    const finish = () => { clearTimeout(watchdog); showMenu(); };
    vid.addEventListener('ended', finish, { once: true });
    vid.addEventListener('error', finish, { once: true });
    vid.addEventListener('playing', () => {
      playing = true;
      stage.classList.add('playing');
      clearTimeout(watchdog);
      // safety net: never leave the visitor stuck if the video stalls part-way
      watchdog = setTimeout(finish, ((vid.duration || 4) + 3) * 1000);
    }, { once: true });
    // if the video can't start within a few seconds, go straight to the menu
    watchdog = setTimeout(() => { if (!playing) finish(); }, 4500);

    const p = vid.play();
    if (p && p.catch) p.catch(finish);
  };

  openBtn.addEventListener('click', openDoor);
  doorHit.addEventListener('click', openDoor);
  // tap / click / Esc while it plays = skip to the menu
  stage.addEventListener('click', () => { if (state === 'opening' && performance.now() - startedAt > 700) showMenu(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && state === 'opening') showMenu(); });

  // coming back (e.g. from the Contact page) goes straight to the menu, no replay
  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
  if (seen) showMenu(true);
})();
