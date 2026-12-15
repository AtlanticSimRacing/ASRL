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

  // ---- Atlantic clock ----
  const clock = $('#clock');
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Halifax', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 1000);

  // ---- elements ----
  const stage = $('#stage'), svg = $('#scene'), shade = $('#shade');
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

  // ---- camera keyframes: width of view (w), centre (x,y) ----
  const frames = () => {
    const aspect = innerWidth / innerHeight;
    const w0 = 1500;
    return [
      { t: 0.00, w: w0,  x: 750, y: 455, e: smooth },
      { t: 0.30, w: 520, x: 690, y: 485, e: smooth },
      { t: 0.50, w: 300, x: 685, y: 468, e: cubicIn },
      { t: 0.78, w: 16,  x: 662, y: 474, e: t => t }
    ];
  };
  let F = frames(); addEventListener('resize', () => { F = frames(); });

  function camera(p) {
    let i = 0;
    while (i < F.length - 2 && p > F[i + 1].t) i++;
    const a = F[i], b = F[i + 1];
    const t = a.e(seg(p, a.t, b.t));
    const w = lerpLog(a.w, b.w, t), x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t);
    const h = w * innerHeight / innerWidth;
    return `${(x - w / 2).toFixed(3)} ${(y - h / 2).toFixed(3)} ${w.toFixed(3)} ${h.toFixed(3)}`;
  }

  function update(p) {
    svg.setAttribute('viewBox', camera(p));

    svg.style.opacity = shade.style.opacity = 1 - seg(p, .66, .78);
    cue.style.opacity = 1 - seg(p, 0, .05);
    bar.style.width = (p * 100).toFixed(2) + '%';

    // captions
    caps.forEach(c => {
      const a = +c.dataset.a, b = +c.dataset.b;
      const vin = smooth(seg(p, a, a + .04)), vout = smooth(seg(p, b - .04, b));
      c.style.opacity = (vin * (1 - vout)).toFixed(3);
      c.style.transform = `translateY(${((1 - vin) * 22 - vout * 22).toFixed(1)}px)`;
    });

    // HUD
    const ho = smooth(seg(p, .7, .82));
    hud.style.opacity = ho;
    hud.style.transform = `scale(${(1.3 - .3 * smooth(seg(p, .7, .86))).toFixed(4)})`;
    hud.style.pointerEvents = ho > .9 ? 'auto' : 'none';
    if (ho > .5) hud.removeAttribute('inert'); else hud.setAttribute('inert', '');

    const hh = smooth(seg(p, .8, .87));
    hudHead.style.opacity = hh; hudHead.style.transform = `translateY(${((1 - hh) * 14).toFixed(1)}px)`;
    tiles.forEach((t, i) => {
      const v = smooth(seg(p, .83 + i * .025, .91 + i * .025));
      t.style.opacity = v; t.style.transform = `translateY(${((1 - v) * 28).toFixed(1)}px)`;
    });
    const n = Math.floor(12 * seg(p, .78, .95) + .001);
    leds.forEach((l, i) => l.classList.toggle('on', i < n));
  }

  // ---- smoothed scroll loop ----
  let target = 0, cur = -1, raf = 0;
  const read = () => {
    const total = stage.offsetHeight - innerHeight;
    target = clamp(-stage.getBoundingClientRect().top / total);
    if (!raf) raf = requestAnimationFrame(loop);
  };
  function loop() {
    raf = 0;
    cur = cur < 0 ? target : cur + (target - cur) * .14;
    if (Math.abs(target - cur) < .0002) cur = target;
    update(cur);
    if (cur !== target) raf = requestAnimationFrame(loop);
  }
  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', read);
  read();
})();
