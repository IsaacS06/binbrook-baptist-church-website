// Scroll effects. Each effect is tied to the scroll position, so it runs forwards and
// backwards with the page. Nothing here runs when the device asks for reduced motion,
// and every page reads normally without it.
(() => {
  const faith = document.querySelector('.faith');
  const root = document.documentElement;
  const clamp = n => Math.min(1, Math.max(0, n));
  const ease = n => 1 - Math.pow(1 - n, 3);

  // ---- Statement of Faith: a Bible in 17 layers, one for each article
  const book = faith && (() => {
    const N = 17, THICK = 8;
    let GAP = 24, SPREAD = 46, slide = 76;
    const scene = faith.querySelector('.faith-scene');
    const el = scene.querySelector('.book');
    const slabs = [...el.querySelectorAll('.slab')];            // cover, 17 layers, back cover
    const links = [...faith.querySelectorAll('.faith-nav a')];
    const rows = links.map(a => a.parentElement);
    const list = faith.querySelector('.faith-nav ol');
    const pointer = scene.querySelector('.pointer');
    const sections = links.map(a => document.querySelector(a.getAttribute('href')));
    const base = slabs.map((_, j) => j === 0 ? N * THICK + 10 : j > N ? 0 : 10 + (N - j) * THICK);
    const smooth = n => n * n * (3 - 2 * n);
    let k = 1, follow = false, centres = [], start = 0;
    const tag = scene.querySelector('.tag');
    let named = -1;
    const toggle = faith.querySelector('.faith-toggle');
    faith.classList.add('ready');
    const openList = on => toggle.setAttribute('aria-expanded', on);
    toggle.addEventListener('click', () => openList(toggle.getAttribute('aria-expanded') !== 'true'));
    list.addEventListener('click', e => {                        // phones: close the list, then go to the article
      const link = e.target.closest('a');
      if (!link || innerWidth > 760) return;
      e.preventDefault();
      openList(false);
      history.replaceState(null, '', link.hash);
      requestAnimationFrame(() => document.querySelector(link.hash).scrollIntoView());
    });

    function measure(top, vh) {
      const w = scene.clientWidth, h = scene.clientHeight;
      follow = innerWidth <= 760;                               // phones: stay close to the current layer
      [GAP, SPREAD, slide] = follow ? [46, 74, 78] : [24, 46, 76];
      k = follow ? Math.min(.8, h / 490, (w - 40) / 612) : Math.min(1.05, h / 830, w / 452);
      faith.style.setProperty('--k', k.toFixed(3));
      start = top(faith);
      if (follow) {
        start = top(faith.querySelector('.faith-articles')) - h;  // where the panel starts to stick
        centres = sections.map(s => top(s) - h - Math.min(vh, 800) * .16);       // change over as each heading arrives
      } else {
        centres = sections.map(s => top(s) + s.offsetHeight / 2 - 76 - (vh - 76) / 2);
      }
    }

    // at: which layer is out (0 to 16, in between while changing over), open: 0 closed to 1 open, out: how far it slides
    function pose(at, open, out) {
      const total = base[0] + 10;
      const z = slabs.map((_, j) => {
        const away = Math.min(1, Math.max(-1, (at + 1 - j)));   // layers above the current one lift, those below drop
        return base[j] + open * ((N + 1 - j) * GAP + away * SPREAD * out);
      });
      const i = Math.floor(at), f = at - i;
      const here = z[i + 1] + (z[Math.min(N, i + 2)] - z[i + 1]) * f;
      const middle = (total + open * (N + 1) * GAP) / 2;
      const aim = follow ? middle + (here + 10 - middle) * (open > .02 ? smooth(open) : 0) : middle;
      const tiltX = 30 + open * 30, tiltZ = -16 - open * 22;
      el.style.transform = `rotateX(${tiltX}deg) rotateZ(${tiltZ}deg) translateZ(${-aim * k}px)`;
      el.style.scale = follow ? 1 + open * .36 : 1;
      slabs.forEach((s, j) => {
        const near = j >= 1 && j <= N ? smooth(Math.max(0, 1 - Math.abs(at + 1 - j) * 1.25)) * out * open : 0;
        s.style.transform = `translate3d(${near * slide * k}px,${near * slide * .79 * k}px,${z[j] * k}px)`;
      });
      // names on the left, pointer on the right
      const box = scene.getBoundingClientRect();
      if (innerWidth > 1240) {
        const lb = list.getBoundingClientRect();
        const pins = rows.map((_, j) => slabs[j + 1].querySelector('.pin-l').getBoundingClientRect());
        rows.forEach((r, j) => {
          r.style.setProperty('--ly', (pins[j].top - lb.top).toFixed(1));
          r.style.setProperty('--lw', Math.max(0, pins[j].left - lb.right - 14).toFixed(1));
          r.style.setProperty('--lo', clamp((open - .6 - j * .012) / .2).toFixed(2));
        });
      }
      if (innerWidth <= 1240) {                                  // name tag on the layer that is out
        const n = Math.round(at), face = slabs[n + 1].querySelector('.top').getBoundingClientRect();
        if (n !== named) { tag.innerHTML = `<b>${n + 1}</b>`; tag.append(links[n].textContent); named = n; }
        const left = (face.left + face.right) / 2 - box.left - tag.offsetWidth / 2, edge = follow ? 20 : 0;
        tag.style.setProperty('--tx', Math.max(edge, Math.min(box.width - edge - tag.offsetWidth, left)).toFixed(1));
        tag.style.setProperty('--ty', Math.min(box.height - (follow ? 24 : 0) - tag.offsetHeight, face.bottom - box.top - tag.offsetHeight * .7).toFixed(1));
        tag.style.setProperty('--to', (clamp(1.6 - Math.abs(at - n) * 3.2) * out * open).toFixed(3));
      }
      const n = Math.round(at), pin = slabs[n + 1].querySelector('.pin').getBoundingClientRect();
      const settle = clamp(1 - Math.abs(at - n) * 4) * out * open;
      pointer.style.setProperty('--px', (pin.left - box.left + 8).toFixed(1));
      pointer.style.setProperty('--py', (pin.top - box.top - 1).toFixed(1));
      pointer.style.setProperty('--pw', Math.max(0, (box.right - pin.left - 4) * settle).toFixed(1));
      pointer.style.setProperty('--po', follow ? 0 : settle.toFixed(2));
    }

    function mark(n) {
      links.forEach((a, j) => j === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    }

    function draw(y, vh) {
      if (follow) vh = Math.min(vh, 800);
      if (y < start - vh || y > start + faith.offsetHeight) return;
      const open = smooth(clamp(follow ? (y - start + 40) / (vh * .3) : (y - (start - vh * .25)) / (vh * .7)));
      let at = 0;
      for (let i = 0; i < N - 1; i++) {
        const t = follow ? clamp((y - centres[i + 1]) / (vh * .22) + 1) : (y - centres[i]) / (centres[i + 1] - centres[i]);
        if (t <= 0) break;
        at = i + smooth(follow ? t : clamp((t - .3) / .4));                  // rest on each layer, then move to the next
      }
      const out = smooth(clamp(follow ? (y - centres[0]) / (vh * .18) + 1 : (y - (centres[0] - vh * .5)) / (vh * .36)));
      if (follow) { scene.style.setProperty('--co', out.toFixed(2)); }
      pose(at, open, out);
      mark(out > .3 ? Math.round(at) : -1);
      sections.forEach((s, i) => s.style.setProperty('--f', smooth(clamp(1.5 - Math.abs(at - i) * 2) * (i ? 1 : Math.max(out, .0))).toFixed(3)));
    }
    return { measure, draw, pose };
  })();

  const top = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };

  if (!root.classList.contains('fx')) {          // reduced motion: show it already open and still
    const still = () => { if (book) { book.measure(top, innerHeight); book.pose(0, innerWidth <= 760 ? 0 : 1, 0); } };
    still(); addEventListener('resize', still); addEventListener('load', still);
    return;
  }

  // ---- Choose an effect for each element
  const items = [];
  const add = (selector, fx, { span = .38, late = 0 } = {}) =>
    document.querySelectorAll(selector).forEach(el => {
      if (el.dataset.fx || el.closest('.faith, .hero, .page-head')) return;
      el.dataset.fx = fx;
      let order = 0;
      for (let e = el.previousElementSibling; e; e = e.previousElementSibling) order++;
      items.push({ el, span, late: late * order });
    });

  document.querySelectorAll('.gallery img').forEach((img, i) => {
    const from = [[-70, 40, -3], [80, -30, 3], [70, 50, 2], [-60, 70, -2], [0, 90, 2], [70, 70, 3]][i % 6];
    img.style.setProperty('--dx', from[0] + 'px');
    img.style.setProperty('--dy', from[1] + 'px');
    img.style.setProperty('--dr', from[2] + 'deg');
  });
  add('.gallery img', 'pane', { span: .5 });
  add('.photo, .gable, .banner, .window img, .video, .map', 'open', { span: .5 });
  add('.value h2, .program h3', 'left');
  add('.times li, .window h2, .window p, .window a', 'rise', { late: .03 });
  add('.section h2, .section h3, .value p, .program p, .facts dt, .facts dd, .listen', 'rise');
  add('.section .prose > *, .next li, .form > *', 'rise', { span: .3 });

  // Words that light up as they are read
  const texts = [...document.querySelectorAll('.verse')].map(el => {
    const words = [];
    [...el.childNodes].filter(n => n.nodeType === 3).forEach(node => {
      const parts = node.textContent.trim().split(/\s+/).filter(Boolean);
      const bit = document.createDocumentFragment();
      parts.forEach(w => {
        const s = document.createElement('span');
        s.className = 'word'; s.textContent = w;
        words.push(s); bit.append(s, ' ');
      });
      node.replaceWith(bit);
    });
    words.forEach((w, i) => w.style.setProperty('--w', i));
    el.style.setProperty('--n', words.length + 1);
    return { el };
  });

  const bar = document.body.appendChild(document.createElement('div'));
  bar.className = 'progress';
  const head = document.querySelector('.hero, .page-head');
  const headArt = head && (head.querySelectorAll('picture').length ? head.querySelectorAll('picture') : head.querySelectorAll('.glass'));
  const band = document.querySelector('.glass-band');

  // ---- Measure once, ignoring the effects' own movement
  let vh, max;
  function measure() {
    vh = innerHeight;
    max = Math.max(1, root.scrollHeight - vh);
    for (const it of items) {
      const y = top(it.el);
      const small = innerWidth <= 760;                                                    // phones: settle sooner
      it.start = y - vh * (small ? 1 : .96 - it.late);
      it.end = it.start + vh * it.span * (small ? .55 : 1);
      if (it.end > max) { it.end = max; it.start = Math.min(it.start, max - vh * .12); }  // foot of the page
      it.done = y < vh * .95;                                                             // already on screen at the top
    }
    for (const t of texts) { const y = top(t.el); t.start = y - vh * .82; t.end = Math.min(max, y + t.el.offsetHeight - vh * .45); }
    if (book) book.measure(top, vh);
    if (band) band._top = top(band);
    draw(true);
  }

  let shown = -1, goal = 0;
  function draw(force) {
    goal = scrollY;
    shown = shown < 0 || force ? goal : shown + (goal - shown) * .2;   // a little glide
    if (Math.abs(goal - shown) < .4) shown = goal;
    const y = shown;

    bar.style.setProperty('--p', (y / max).toFixed(4));
    for (const it of items) {
      const p = it.done ? 1 : ease(clamp((y - it.start) / (it.end - it.start)));
      if (p !== it.p) it.el.style.setProperty('--p', (it.p = p).toFixed(3));
    }
    for (const t of texts) t.el.style.setProperty('--p', clamp((y - t.start) / (t.end - t.start)).toFixed(3));
    if (head && y < head.offsetHeight + 200) {
      const out = clamp(y / head.offsetHeight);
      headArt.forEach(a => { a.style.setProperty('--y', (out * 14).toFixed(2)); a.style.setProperty('--s', (1 + out * .14).toFixed(4)); });
      head.style.setProperty('--out', out.toFixed(3));
    }
    if (band) {
      const t = clamp((y + vh - band._top) / (vh + band.offsetHeight));
      band.firstElementChild.style.setProperty('--y', ((t - .5) * 16).toFixed(2));
      band.firstElementChild.style.setProperty('--s', 1.2);
    }
    if (book) book.draw(y, vh);
    return shown !== goal;
  }

  // Phones: tuck the header away while reading down, bring it back on the way up
  let last = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - last) < 8) return;
    const menuOpen = document.querySelector('.nav.open');
    root.classList.toggle('head-away', y > last && y > 240 && !menuOpen);
    last = y;
  }, { passive: true });

  let running = false;
  const loop = () => { running = draw(); if (running) requestAnimationFrame(loop); };
  addEventListener('scroll', () => { if (!running) { running = true; requestAnimationFrame(loop); } }, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  document.fonts && document.fonts.ready.then(measure);
  new ResizeObserver(measure).observe(document.querySelector('main'));
  measure();
})();
