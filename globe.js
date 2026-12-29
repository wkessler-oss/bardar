// bardar, bar globe: 24 real Madison bars on a spinning globe, plus grid, scroll and wave layouts.
(() => {
  // [photo file, name, street]. The order puts Mondays, Kollege Klub and Brats at the front of the globe on load.
  const BARS = [
    ['red-rock', 'Red Rock Saloon', 'W Gorham St'],
    ['hawks', "Hawk's", 'State St'],
    ['old-fashioned', 'The Old Fashioned', 'N Pinckney St'],
    ['church-key', 'Church Key', 'University Ave'],
    ['nitty-gritty', 'The Nitty Gritty', 'N Frances St'],
    ['woofs', "Woof's", 'King St'],
    ['coopers', 'Coopers Tavern', 'W Mifflin St'],
    ['jordans', "Jordan's Big Ten Pub", 'Regent St'],
    ['tornado', 'Tornado Room', 'S Hamilton St'],
    ['high-noon', 'High Noon Saloon', 'E Washington Ave'],
    ['mondays', 'Mondays', 'State St'],
    ['wilsons', "Wilson's Bar", 'Atwood Ave'],
    ['come-back', 'Come Back Inn', 'E Wilson St'],
    ['tempest', 'Tempest', 'E Wilson St'],
    ['laurel', 'Laurel Tavern', 'Monroe St'],
    ['great-dane', 'Great Dane Pub', 'E Doty St'],
    ['caribou', 'Caribou Tavern', 'E Johnson St'],
    ['cardinal', 'The Cardinal Bar', 'E Wilson St'],
    ['kollege-klub', 'Kollege Klub', 'N Lake St'],
    ['crystal-corner', 'Crystal Corner Bar', 'Williamson St'],
    ['tip-top', 'Tip Top Tavern', 'North St'],
    ['state-street-brats', 'State Street Brats', 'State St'],
    ['mickeys', "Mickey's Tavern", 'Williamson St'],
    ['mackeseys', "Mackesey's Irish Pub", 'State St']
  ];
  const N = BARS.length, G = N * 3, TAU = Math.PI * 2;   // each bar appears three times on the globe
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const stage = document.getElementById('stage');
  const feature = document.getElementById('feature');
  const tip = document.getElementById('tip');
  const credits = document.getElementById('credits');
  const canvas = document.getElementById('voxel');
  const ctx = canvas.getContext('2d');
  const modeButtons = document.querySelectorAll('.modes button');

  /* ---------- cards ----------
     Cards use small photos. The full ones load when a bar opens, or for the large cards in the scroll layout. */
  let live = false, idle = false, visible = true;
  const src = (i) => `/img/bars/${BARS[i][0]}.webp`;
  const makeCard = (i, repeat) => {
    const [slug, name, street] = BARS[i];
    const el = document.createElement('div');
    el.className = 'card';
    el.dataset.i = i;
    el.innerHTML = `<div class="face"><img src="/img/bars/${slug}-thumb.webp" width="320" height="427" alt="${repeat ? '' : `${name}, ${street}`}" decoding="async" draggable="false"></div>`
      + `<div class="face back${i % 2 ? ' back--mint' : ''}" aria-hidden="true">bardar</div>`;
    el.addEventListener('pointerenter', () => { tip.textContent = `${name} · ${street}`; tip.classList.add('on'); });
    el.addEventListener('pointerleave', () => tip.classList.remove('on'));
    stage.appendChild(el);
    return el;
  };
  const cards = BARS.map((_, i) => makeCard(i, false));
  const ghosts = Array.from({ length: G - N }, (_, k) => makeCard(k % N, true));   // extra tiles for globe and wave

  /* ---------- opened bar ---------- */
  let featured = 0, swapTimer = 0;
  const fillFeature = () => {
    const [, name, street] = BARS[featured];
    feature.innerHTML = `<img src="${src(featured)}" width="600" height="800" alt="${name}, ${street}" draggable="false" style="background: url(/img/bars/${BARS[featured][0]}-thumb.webp) center / cover"><div class="cap"><b>${name}</b><span>${street}</span></div>`;
  };
  const isOpen = () => !feature.classList.contains('hidden');
  const close = () => feature.classList.add('hidden');
  function show(i) {
    featured = (i + N) % N;
    clearTimeout(swapTimer);
    if (!isOpen()) { fillFeature(); feature.classList.remove('hidden', 'swap'); return; }
    feature.classList.add('swap');
    swapTimer = setTimeout(() => { fillFeature(); feature.classList.remove('swap'); }, 280);
  }

  /* ---------- layouts: each returns [x, y, z, rotateY, size, opacity, rotateX] ---------- */
  let W, H, F, F2, Fw, cw, portrait = false, clock = 0;
  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    portrait = W < 720 && H > W;
    F = (portrait ? W * 0.62 : Math.min(W * 0.42, H * 0.75, 620)) * 3.4;
    F2 = portrait ? W * 0.8 : Math.max(W * 0.6, H * 0.7);   // wide lens for the scroll tunnel
    Fw = portrait ? W * 1.6 : Math.max(W * 0.75, 800);      // lens for the wave
    cw = Math.max(72, Math.min(W * 0.1, H * 0.17, 150));
    document.documentElement.style.setProperty('--cw', cw + 'px');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const mod = (a, n) => ((a % n) + n) % n;
  // two crossing swells: each tile rides the water under it and tilts with the slope
  function waveAt(g) {
    const cols = portrait ? 6 : 12, rows = G / cols, col = g % cols, row = Math.floor(g / cols);
    const size = portrait ? 0.85 : 0.72, w = cw * size;
    const sx = w * 1.12, sv = w * 1.33 * 1.08;
    const u = (col - (cols - 1) / 2) * sx, v = (row - (rows - 1) / 2) * sv;
    const t = clock * 0.001 + scroll * 0.004;
    const k1 = TAU / (sx * 5.5), k2 = TAU / (sv * 3.4), A = w * 0.42;
    const p1 = u * k1 + v * k1 * 0.4 - t * 1.5;
    const p2 = v * k2 - u * k2 * 0.3 - t * 1.05;
    const h = A * (Math.sin(p1) + 0.55 * Math.sin(p2));
    const dhdu = A * (k1 * Math.cos(p1) - 0.55 * k2 * 0.3 * Math.cos(p2));
    const dhdv = A * (k1 * 0.4 * Math.cos(p1) + 0.55 * k2 * Math.cos(p2));
    const th = portrait ? 0.8 : 1.02, ct = Math.cos(th), st = Math.sin(th);
    return [u, v * ct - h * st - H * (portrait ? 0.02 : 0.07), v * st + h * ct - w * 1.4, -Math.atan(dhdu * ct), size, 1, th + Math.atan(dhdv)];
  }
  // tiles spread evenly over a sphere (fibonacci), each lying flat on the surface
  function globeAt(g, spin) {
    const lat = Math.asin(1 - 2 * (g + 0.5) / G), az = g * 2.399963 + spin;
    const r = Math.min(W, H) * (portrait ? 0.4 : 0.34);
    return [Math.cos(lat) * Math.sin(az) * r, -Math.sin(lat) * r, Math.cos(lat) * Math.cos(az) * r, az, (r * 0.3) / cw, 1, lat];
  }
  function layout(m, i, spin) {
    const cols = 8, row = Math.floor(i / cols), col = i % cols;
    if (m === 'grid') {
      const sx = Math.max(cw * 1.45, W / 7), sy = Math.max(cw * 1.33 + 34, portrait ? H * 0.21 : 0), span = cols * sx;
      return [mod(col * sx + scroll + (row % 2) * sx * 0.5, span) - span / 2, (row - 1) * sy - 16, 0, 0, 1, 1, 0];
    }
    if (m === 'wave') return waveAt(i);
    if (m === 'globe') return globeAt(i, spin);
    // scroll: the camera sits inside an endless cylinder of cards
    const sy = H * 0.6, span = 3 * sy, rc = F2 * 0.62;
    const a = col * TAU / cols + (row % 2) * TAU / 16 + yaw;
    const z = -Math.cos(a) * rc;
    const op = Math.max(0, Math.min(1, (0.3 * F2 - z) / (0.06 * F2)));   // drop cards swinging past the camera
    return [Math.sin(a) * rc, mod(row * sy + scroll, span) - span / 2, z, -0.7 * Math.atan2(Math.sin(a), Math.cos(a)), 1.9, op, 0];
  }

  /* ---------- wireframe ring behind the globe ---------- */
  const vox = new Set();
  for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) {
    const d = Math.hypot(x, y);
    if (d > 2.6 && d < 5.3) for (let z = 0; z < 2; z++) vox.add(`${x},${y},${z}`);
  }
  const FACES = [
    [[1,0,0], [[1,0,0],[1,1,0],[1,1,1],[1,0,1]]], [[-1,0,0], [[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],
    [[0,1,0], [[0,1,0],[0,1,1],[1,1,1],[1,1,0]]], [[0,-1,0], [[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],
    [[0,0,1], [[0,0,1],[1,0,1],[1,1,1],[0,1,1]]], [[0,0,-1], [[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]
  ];
  const quads = [];
  vox.forEach((key) => {
    const [x, y, z] = key.split(',').map(Number);
    FACES.forEach(([n, pts]) => {
      if (!vox.has(`${x + n[0]},${y + n[1]},${z + n[2]}`)) quads.push(pts.map((p) => [x + p[0] - 0.5, y + p[1] - 0.5, z + p[2] - 1]));
    });
  });
  function drawRing(turn, pitch, alpha, f, size) {
    ctx.clearRect(0, 0, W, H);
    if (alpha < 0.01) return;
    const u = Math.min(W, H) * 0.034 * size * (portrait ? 0.75 : 1);
    const cy = Math.cos(turn), sy = Math.sin(turn), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const faces = quads.map((q) => {
      let depth = 0;
      const pts = q.map(([x, y, z]) => {
        x *= u; y *= u; z *= u;
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        depth += z2;
        const s = f / (f - z2);
        return [W / 2 + x1 * s, H / 2 + y1 * s];
      });
      return [depth, pts];
    }).sort((a, b) => a[0] - b[0]);
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(11,107,49,0.32)';
    ctx.fillStyle = 'rgba(11,107,49,0.04)';
    for (const [, pts] of faces) {
      ctx.beginPath();
      pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- state + input ---------- */
  let mode = 'globe', prevMode = 'globe', blend = 1, blendStart = 0;
  let rot = 0, vel = 0, scroll = 0, scrollVel = 0, yaw = 0, yawVel = 0;
  let px = 0, py = 0, tx = 0, ty = 0, down = null;
  let fromCards = null, fromGhosts = null, fromMix = null;
  const lastCards = [], lastGhosts = [], lastMix = {};

  let full = false;
  function loadFull() {
    if (full) return;
    full = true;
    cards.forEach((el, i) => {
      const img = el.querySelector('img'), big = new Image();
      big.src = src(i);
      big.decode().then(() => { img.src = big.src; }).catch(() => {});   // keep the small photo if the full one fails
    });
  }

  // Start each transition from where every tile is right now, so quick repeated clicks never snap.
  function switchMode(m) {
    if (m === mode) return;
    fromCards = lastCards.map((a) => a.slice());
    fromGhosts = lastGhosts.map((a) => a.slice());
    fromMix = { ...lastMix };
    prevMode = mode; mode = m;
    blend = reduce ? 1 : 0; blendStart = performance.now();
    modeButtons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
    close();
    if (m === 'scroll') loadFull();
  }
  modeButtons.forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));

  stage.addEventListener('pointerdown', (e) => { down = { lx: e.clientX, ly: e.clientY, moved: 0 }; });
  addEventListener('pointermove', (e) => {
    tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px';
    tx = e.clientX / W - 0.5; ty = e.clientY / H - 0.5;
    if (!down) return;
    const dx = e.clientX - down.lx, dy = e.clientY - down.ly;
    down.lx = e.clientX; down.ly = e.clientY;
    down.moved += Math.abs(dx) + Math.abs(dy);
    if (down.moved > 5) stage.classList.add('dragging');
    if (mode === 'scroll') { scrollVel = dy * 1.2; yawVel = dx * 0.003; } else if (mode === 'globe') vel = dx * 0.004; else scrollVel = dx;
  });
  const release = () => { down = null; stage.classList.remove('dragging'); };
  addEventListener('pointerup', (e) => {
    if (down && down.moved < 6) {
      const card = e.target.closest('.card');
      if (isOpen()) { if (!e.target.closest('.feature')) close(); }
      else if (card) show(+card.dataset.i);
    }
    release();
  });
  addEventListener('pointercancel', release);
  // Arrow keys open and step through the bars, so the page works without a mouse.
  addEventListener('keydown', (e) => {
    // only while the globe fills most of the screen, and never while typing an email
    if (credits.open || e.target.closest?.('input') || stage.getBoundingClientRect().bottom < innerHeight / 2) return;
    if (e.key === 'ArrowRight') show(isOpen() ? featured + 1 : featured);
    if (e.key === 'ArrowLeft') show(isOpen() ? featured - 1 : featured);
    if (e.key === 'Escape') close();
  });
  featured = BARS.findIndex((b) => b[0] === 'mondays');

  document.getElementById('credits-open').addEventListener('click', () => credits.showModal());
  credits.addEventListener('click', (e) => { if (e.target === credits) credits.close(); });

  /* ---------- frame loop ---------- */
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  const between = (a, b, e) => a.map((v, k) => (k === 3 ? wrap(v) * (1 - e) + wrap(b[k]) * e : v + (b[k] - v) * e));
  function place(el, [x, y, z, ang, size, op, rx], f) {
    const s = f / (f - Math.min(z, f * 0.85));
    el.style.transform = `translate(${W / 2 + x * s - cw / 2}px, ${H / 2 + y * s - cw * 2 / 3}px) scale(${s * size}) perspective(${f / s}px) rotateY(${ang}rad) rotateX(${rx}rad)`;
    el.style.opacity = op.toFixed(3);
    el.style.visibility = op < 0.02 ? 'hidden' : 'visible';
    el.style.zIndex = 1000 + Math.round(z);
  }

  function frame(now) {
    // Reduced motion: nothing drifts by itself, but dragging and scrolling still work.
    rot += (reduce ? 0 : 0.004) + vel; vel *= 0.94;
    scroll += (reduce ? 0 : 0.6) + scrollVel; scrollVel *= 0.93;
    yaw += (reduce ? 0 : 0.0006) + yawVel; yawVel *= 0.93;
    if (!reduce) { px += (tx - px) * 0.05; py += (ty - py) * 0.05; clock = now; }
    if (blend < 1) blend = Math.min(1, Math.max(0, (now - blendStart) / 1300));
    const e = ease(blend);

    const mix = (key, on) => {
      const to = on.includes(mode) ? 1 : 0;
      const from = fromMix ? fromMix[key] : (on.includes(prevMode) ? 1 : 0);
      return (lastMix[key] = from + (to - from) * e);
    };
    const tunnel = mix('tunnel', ['scroll']);
    const ring = mix('ring', ['scroll', 'globe']);
    const wave = mix('wave', ['wave']);
    const extra = mix('extra', ['globe', 'wave']);
    const f = F + (F2 - F) * tunnel + (Fw - F) * wave;   // each layout has its own lens
    const spin = rot + px * 0.35;

    for (let i = 0; i < N; i++) {
      const to = layout(mode, i, spin);
      lastCards[i] = blend < 1 ? between(fromCards[i], to, e) : to;
      place(cards[i], lastCards[i], f);
    }
    for (let k = 0; k < G - N; k++) {
      const to = mode === 'globe' ? globeAt(N + k, spin) : mode === 'wave' ? waveAt(N + k) : null;
      if (to) lastGhosts[k] = blend < 1 ? between(fromGhosts[k], to, e) : to;
      const pose = lastGhosts[k].slice();
      pose[5] = extra;   // grid and scroll only use the first 24 tiles; the rest fade out in place
      place(ghosts[k], pose, f);
    }
    drawRing(rot * 1.6 + px * 0.8 + scroll * 0.004 * tunnel, (-0.25 + py * 0.5) * (1 - tunnel) + (-0.08 + py * 0.3) * tunnel, ring, f, 0.55 * (1 - tunnel) + 1.35 * tunnel);
    if (live && visible) requestAnimationFrame(frame); else idle = true;
  }

  /* ---------- start ----------
     The first frame draws at once; motion waits for the first input, which keeps the page light to load. */
  const INPUTS = ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown'];
  const wake = () => { if (idle) { idle = false; requestAnimationFrame(frame); } };
  function start() {
    if (live) return;
    live = true;
    INPUTS.forEach((n) => removeEventListener(n, start, true));
    wake();
  }
  INPUTS.forEach((n) => addEventListener(n, start, { capture: true, passive: true }));
  addEventListener('resize', () => { resize(); wake(); });
  // stop drawing once the visitor scrolls past the globe
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(stage);
  resize();
  requestAnimationFrame(frame);
})();
