// Feature cards: each plays a small demo while on screen. Without JavaScript,
// or with Reduce Motion, they stay as static pictures (clicks still work).
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s) => document.querySelector(s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const visible = new WeakMap();
  const io = new IntersectionObserver((es) => es.forEach((e) => visible.set(e.target, e.isIntersecting)), { threshold: 0.3 });

  // Runs `step` every `ms` while `el` is on screen and nobody has just clicked it.
  function loop(el, ms, step) {
    let quietUntil = 0;
    io.observe(el);
    el.addEventListener('click', () => { quietUntil = Date.now() + 6000; });
    (async () => {
      for (;;) {
        await sleep(ms);
        if (!still.matches && !document.hidden && visible.get(el) && Date.now() > quietUntil) await step();
      }
    })();
  }

  // Today: tick the open tasks one by one, then start over.
  const boxes = [...document.querySelectorAll('.lv-box')];
  const press = (b, on) => b.setAttribute('aria-pressed', on);
  boxes.forEach((b) => b.addEventListener('click', () => press(b, b.getAttribute('aria-pressed') !== 'true')));
  loop($('#lv-today'), 1700, () => {
    const next = boxes.find((b) => b.getAttribute('aria-pressed') !== 'true');
    if (next) press(next, true);
    else boxes.forEach((b) => press(b, false));
  });

  // Focus: a real 25-minute countdown; click to pause.
  const timer = $('#lv-timer');
  let left = 17 * 60 + 42, paused = false;
  const drawTimer = () => {
    $('#lv-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    $('#lv-arc').setAttribute('stroke-dasharray', `${(left / 1500) * 352} 352`);
  };
  timer.addEventListener('click', () => {
    paused = !paused;
    timer.setAttribute('aria-pressed', paused);
    timer.setAttribute('aria-label', paused ? 'Resume the demo timer' : 'Pause the demo timer');
  });
  io.observe(timer);
  setInterval(() => {
    if (paused || still.matches || !visible.get(timer)) return;
    left = left > 0 ? left - 1 : 1500;
    drawTimer();
  }, 1000);

  // Habits: fill the second week square by square.
  const days = [...document.querySelectorAll('.lv-day')];
  const setDay = (d, level) => {
    d.dataset.l = level;
    d.setAttribute('aria-pressed', level > 0);
    d.classList.remove('lv-new');
    if (level) { void d.offsetWidth; d.classList.add('lv-new'); }
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (+days[i].dataset.l) streak++;
      else if (streak) break;
    }
    $('#lv-streak b').textContent = streak;
  };
  days.forEach((d) => d.addEventListener('click', () => setDay(d, +d.dataset.l ? 0 : 2)));
  loop($('#lv-habits'), 750, () => {
    const empty = days.slice(7).find((d) => !+d.dataset.l);
    if (empty) setDay(empty, 2);
    else days.slice(7).forEach((d) => setDay(d, 0));
  });
  // Start with a week to fill in, once it is clear the demo can play.
  if (!still.matches) days.slice(9).forEach((d) => setDay(d, 0));

  // Countdowns: rotate through dates, counting up to each.
  const events = [[12, 'until the trip to Lisbon'], [24, 'until Mum’s birthday'], [7, 'until launch day'], [45, 'until the half marathon']];
  let at = 0;
  const count = $('#lv-count'), num = $('#lv-num'), label = $('#lv-event');
  loop(count, 3800, async () => {
    count.classList.add('lv-out'); label.classList.add('lv-out');
    await sleep(300);
    const [n, text] = events[(at = (at + 1) % events.length)];
    label.textContent = text;
    num.textContent = 0;
    count.classList.remove('lv-out'); label.classList.remove('lv-out');
    for (let i = 1; i <= 20; i++) { await sleep(30); num.textContent = Math.round((n * i) / 20); }
  });

  // Quick Entry: press the shortcut, type a to-do, show where it went.
  const line = $('#lv-type'), added = $('#lv-added');
  const keys = [...document.querySelectorAll('.lv-key')];
  const date = '#1590C2', tag = '#C2255C', flag = '#C25E00';
  const phrases = [
    [['Pay rent '], ['on fri', date], [' '], ['#money', tag], 'Upcoming'],
    [['Book flights '], ['tomorrow', date], [' '], ['!!', flag], 'Upcoming'],
    [['Call Mum '], ['tomorrow 6pm', date], [' '], ['#home', tag], 'Upcoming'],
  ];
  let p = 0;
  loop($('#lv-quick'), 2600, async () => {
    const parts = phrases[p++ % phrases.length];
    added.classList.remove('lv-on');
    line.textContent = '';
    keys.forEach((k) => k.classList.add('lv-down'));
    await sleep(260);
    keys.forEach((k) => k.classList.remove('lv-down'));
    const caret = Object.assign(document.createElement('span'), { className: 'lv-caret' });
    line.append(caret);
    for (const [text, colour] of parts.slice(0, -1)) {
      const span = document.createElement('span');
      caret.before(span);
      for (const ch of text) { span.textContent += ch; await sleep(65); }
      if (colour) { span.style.color = colour; span.style.fontWeight = '600'; }
    }
    await sleep(450);
    caret.remove();
    added.textContent = `✓ ${parts.at(-1)}`;
    added.classList.add('lv-on');
  });
})();

// The MacBook opens as it scrolls into view. Without JavaScript, or with
// Reduce Motion, it is simply open.
(() => {
  const mac = document.querySelector('.lp-mac');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let queued = false;
  function draw() {
    queued = false;
    const { top } = mac.getBoundingClientRect();
    // The laptop alone, without the view buttons under it.
    const height = mac.querySelector('.lp-base').offsetTop + mac.querySelector('.lp-base').offsetHeight;
    // `seen` is how far the area has come up from the bottom edge.
    const seen = innerHeight - top;
    const from = Math.min(height * 0.2, innerHeight * 0.2);
    const to = Math.min(height, innerHeight * 0.9);
    const p = (seen - from) / (to - from);
    const t = Math.min(1, Math.max(0, p));
    mac.style.setProperty('--open', still.matches ? 1 : (t * t * (3 - 2 * t)).toFixed(3));
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  still.addEventListener('change', queue);
  draw();
})();

// The MacBook screen steps through the app's views; the buttons pick one.
(() => {
  const mac = document.querySelector('.lp-mac');
  const shots = [...mac.querySelectorAll('.lp-views img')];
  const tabs = [...mac.querySelectorAll('.lp-tabs button')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0, since = Date.now(), inView = false, hold = 0;
  function show(n) {
    at = n;
    since = Date.now();
    shots.forEach((img, i) => {
      img.classList.toggle('lv-on', i === n);
      img.setAttribute('aria-hidden', i !== n);
    });
    tabs.forEach((t, i) => t.setAttribute('aria-pressed', i === n));
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => { show(i); hold = Date.now() + 12000; }));
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.6 }).observe(mac);
  setInterval(() => {
    const open = +mac.style.getPropertyValue('--open') > 0.9;
    if (!inView || !open || still.matches || document.hidden) { since = Date.now(); return; }
    if (Date.now() > hold && Date.now() - since >= 3500) show((at + 1) % shots.length);
  }, 250);
})();

// The hero iPhone steps through a few screens once it has appeared.
(() => {
  const shots = [...document.querySelectorAll('.lp-shot')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  setTimeout(() => setInterval(() => {
    if (still.matches || document.hidden) return;
    at = (at + 1) % shots.length;
    shots.forEach((img, i) => img.classList.toggle('lv-on', i === at));
  }, 3200), 3600);
})();

// The hero iPhone turns slightly towards the pointer.
(() => {
  const hero = document.querySelector('.lp-hero');
  const phone = hero.querySelector('.lp-phone');
  if (!matchMedia('(hover: hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / innerWidth * 2));
    const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / innerHeight * 2));
    phone.style.setProperty('--py', x.toFixed(2));
    phone.style.setProperty('--px', y.toFixed(2));
  }, { passive: true });
})();
