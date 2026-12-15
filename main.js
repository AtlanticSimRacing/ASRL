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
  const door = $('#door'), cabin = $('#cabin');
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

  // ---- camera keyframes: width of view (w), centre (x,y) in the 1500 x 911 photo ----
  // The door sits around x 556-868, y 432-672. Keep the final zoom modest: the photo is a
  // raster, so zooming past ~2x makes it blurry. The cabin/display is vector and stays sharp.
  const frames = () => {
    const portrait = innerWidth / innerHeight < 0.9;
    const w0 = portrait ? 1350 : 1500;          // phones: start tighter so the car isn't tiny
    return [
      { t: 0.00, w: w0,  x: 750, y: portrait ? 455 : 385, e: smooth },
      { t: 0.34, w: portrait ? 640 : 600, x: 690, y: 520, e: smooth },
      { t: 0.62, w: portrait ? 470 : 440, x: 690, y: 548, e: smooth },
      { t: 0.80, w: portrait ? 420 : 380, x: 690, y: 552, e: t => t }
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

    // door swings open around its front hinge (right edge, x=866). Seen from the side a swinging
    // door foreshortens toward the hinge (cos of the angle) and grows slightly as it nears the camera.
    const d = smooth(seg(p, .34, .5));
    const ang = d * Math.PI * .43, sx = Math.cos(ang), sy = 1 + .07 * d;
    door.setAttribute('transform', `translate(866 552) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(-866 -552)`);
    cabin.setAttribute('opacity', smooth(seg(p, .34, .4)).toFixed(3));

    svg.style.opacity = shade.style.opacity = 1 - seg(p, .6, .76);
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
