// The two interactive demos: Time Impact Analysis, and the linked dashboard with a 4D model.
// All data here is invented. Labels come from data/translations.json.
let c, ready = false;
const $ = (id) => document.getElementById(id);
const t = (k) => c.t(k);

export function init(ctx) { c = ctx; bindTia(); bindDash(); ready = true; relabel(ctx); }
export function relabel(ctx) { c = ctx; if (!ready) return; drawTia(); drawCurve(); buildList(); update(); if (canvas) canvas.setAttribute('aria-label', t('lx.aria')); if (failed) $('m-note').textContent = t('lx.fail'); }

/* ---------- Time Impact Analysis ---------- */
const MAX = 200;
let target = 'B', days = 20;
function bindTia() {
  const set = (x) => { target = x; $('tgt-b').setAttribute('aria-pressed', x === 'B'); $('tgt-d').setAttribute('aria-pressed', x === 'D'); drawTia(); };
  $('tgt-b').addEventListener('click', () => set('B'));
  $('tgt-d').addEventListener('click', () => set('D'));
  $('tia-days').addEventListener('input', (e) => { days = +e.target.value; drawTia(); });
}
function drawTia() {
  const x = days, fb = target === 'B' ? x : 0, fd = target === 'D' ? x : 0, names = c.T.tia_activities[c.lang];
  const A = [0, 30], B = [30 + fb, 70 + fb], C = [70 + fb, 120 + fb], D = [30 + fd, 95 + fd];
  const comp = Math.max(C[1], D[1]), dFloat = comp - D[1], p = (v) => (v / MAX) * 100 + '%';
  const bar = (cls, a, w) => c.h('i', { cls, style: { left: p(a), width: p(w) } });
  const row = (id, name, ...bars) => c.h('div', { cls: 't-row' }, c.h('span', {}, `${id} ${name}`.trim()), c.h('span', { cls: 't-track' }, ...bars));
  const act = (id, name, r, crit, frag, fl) => row(id, name, frag ? bar('t-e', r[0] - x, x) : null, bar(crit ? 't-c' : 't-n', r[0], r[1] - r[0]), fl > 0 ? bar('t-f', r[1], fl) : null);
  // With the event on D beyond its float, D drives completion and B-C gain float.
  const bcCrit = C[1] >= comp;
  $('tia-chart').replaceChildren(
    act('A', names[0], A, true), act('B', names[1], B, bcCrit, fb > 0), act('C', names[2], C, bcCrit, false, comp - C[1]), act('D', names[3], D, D[1] >= comp, fd > 0, dFloat),
    row('', names[4], c.h('i', { cls: 't-ms was', style: { left: p(120) } }), c.h('i', { cls: 't-ms', style: { left: p(comp) } })),
    c.h('div', { cls: 't-row t-scale', 'aria-hidden': 'true' }, c.h('span'), c.h('span', { cls: 't-track' }, [0, 40, 80, 120, 160, 200].map((v) => c.h('b', { style: { left: p(v) } }, String(v))))));
  const d = t('tia.days');
  $('tia-out').textContent = `${x} ${d}`;
  $('o-comp').textContent = `${t('tia.day')} ${comp}`;
  $('o-float').textContent = `${target === 'D' ? Math.min(x, 25) : 0} ${d}`;
  $('o-eot').textContent = `${comp - 120} ${d}`;
  $('o-eot').className = comp > 120 ? 'bad' : '';
}

/* ---------- Linked dashboard ----------
   Time is in months from January 2026. Progress inside an activity is linear.
   Before the data date the forecast dates act as actuals. */
const DD = 9.45, TMAX = 16.5;
const O = [
  { id: 'EN-100', bl: [0, 2.5], fc: [0, 3], w: 6, g: 'ground' },
  { id: 'FN-190', bl: [1, 5], fc: [1, 5.5], w: 3, g: 'fence' },
  { id: 'CB-110', bl: [1.5, 7], fc: [2, 8], w: 8, g: 'box', p: [-14, -9], s: [8, 4, 5] },
  { id: 'CT-140', bl: [2, 7], fc: [2.5, 9], w: 8, g: 'box', p: [-1, 0], s: [30, 1, 1.6] },
  { id: 'G3-120', bl: [2, 11], fc: [2.5, 12.5], w: 14, g: 'box', p: [3, -9], s: [14, 7, 6] },
  { id: 'G1-130', bl: [3, 11], fc: [3, 11.5], w: 12, g: 'box', p: [-12, 5], s: [10, 6, 5] },
  { id: 'FW-160', bl: [5, 8], fc: [5.5, 9], w: 4, g: 'walls' },
  { id: 'GA-170', bl: [6, 10], fc: [7, 11.5], w: 6, g: 'gantry', p: [6, -2], h: 8 },
  { id: 'GA-180', bl: [6.5, 10], fc: [6.5, 10.5], w: 5, g: 'gantry', p: [-15, 12], h: 6 },
  { id: 'TF-150', bl: [7, 12], fc: [8, 13.5], w: 7, g: 'tx', p: [-2, 6.5] },
  { id: 'TF-151', bl: [7.5, 12.5], fc: [8.5, 14], w: 7, g: 'tx', p: [4, 6.5] },
  { id: 'TF-152', bl: [8, 13], fc: [9, 14.5], w: 7, g: 'tx', p: [10, 6.5] },
  { id: 'TC-200', bl: [13, 15], fc: [14.5, 16], w: 8, g: null },
];
const WT = O.reduce((a, o) => a + o.w, 0);
const prog = (r, m) => (m <= r[0] ? 0 : m >= r[1] ? 1 : (m - r[0]) / (r[1] - r[0]));
const curve = (key, m) => (O.reduce((s, o) => s + o.w * prog(o[key], m), 0) / WT) * 100;
function state(o, m) {
  const a = prog(o.fc, m), b = prog(o.bl, m);
  if (a <= 0 && b <= 0.1) return 'ns';
  if ((b - a) * 100 > 10) return 'late';
  return a >= 1 ? 'done' : a <= 0 ? 'ns' : 'wip';
}
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const col = (s) => css('--s-' + s);
const mdate = (m) => `${Math.min(28, 1 + Math.round((m - Math.floor(m)) * 30))} ${c.T.months[c.lang][Math.floor(m) % 12]} ${2026 + Math.floor(m / 12)}`;

let now = DD, sel = O[4], timer = null, cur, dots = [];
const X0 = 38, X1 = 410, Y0 = 184, Y1 = 12;
const sx = (m) => X0 + (m / TMAX) * (X1 - X0), sy = (p) => Y0 - (p / 100) * (Y0 - Y1);
function sv(tag, attrs, txt) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (txt != null) e.textContent = txt; return e; }

function drawCurve() {
  const line = (key, a, b) => { let d = ''; for (let m = a; m <= b + 1e-9; m += 0.1) d += `${d ? 'L' : 'M'}${sx(m).toFixed(1)} ${sy(curve(key, m)).toFixed(1)}`; return d; };
  const els = [];
  for (const p of [0, 25, 50, 75, 100]) els.push(sv('line', { x1: X0, x2: X1, y1: sy(p), y2: sy(p), stroke: '#E3E8ED' }), sv('text', { x: X0 - 6, y: sy(p) + 4, 'text-anchor': 'end' }, p + '%'));
  for (let m = 0; m <= 15; m += 3) els.push(sv('text', { x: sx(m), y: Y0 + 18, 'text-anchor': m ? 'middle' : 'start' }, `${c.T.months[c.lang][m % 12]} ${String(2026 + Math.floor(m / 12)).slice(2)}`));
  els.push(sv('path', { d: line('bl', 0, TMAX), fill: 'none', stroke: '#7C8B9A', 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }),
    sv('path', { d: line('fc', 0, DD), fill: 'none', stroke: col('done'), 'stroke-width': 2.8 }),
    sv('path', { d: line('fc', DD, TMAX), fill: 'none', stroke: col('done'), 'stroke-width': 2.4, 'stroke-dasharray': '2 4' }));
  cur = { l: sv('line', { y1: Y1, y2: Y0, stroke: css('--navy'), 'stroke-width': 1.2 }), b: sv('circle', { r: 3.5, fill: '#fff', stroke: '#7C8B9A', 'stroke-width': 1.5 }), a: sv('circle', { r: 4.5, fill: css('--navy') }) };
  $('sc').replaceChildren(...els, cur.l, cur.b, cur.a);
}
const name = (o) => c.T.demo_objects[o.id][c.lang];
function buildList() {
  dots = [];
  $('olist').replaceChildren(...O.map((o) => { const i = c.h('i'); dots.push(i); return c.h('button', { type: 'button', on: { click: () => { sel = o; update(); } } }, i, name(o)); }));
}
function setNow(m) { now = m; $('lx-t').value = m; update(); }
function stop() { clearInterval(timer); timer = null; $('lx-play').textContent = t('lx.play'); }
function bindDash() {
  $('lx-play').addEventListener('click', () => {
    if (timer) return stop();
    if (now >= TMAX - 0.05) now = 0;
    timer = setInterval(() => { setNow(Math.min(TMAX, now + 0.08)); if (now >= TMAX) stop(); }, 60);
    $('lx-play').textContent = t('lx.pause');
  });
  $('lx-dd').addEventListener('click', () => { stop(); setNow(DD); });
  $('lx-t').addEventListener('input', (e) => { stop(); now = +e.target.value; update(); });
  $('m-load').addEventListener('click', load3d);
}
function update() {
  const pl = curve('bl', now), ac = curve('fc', now), va = ac - pl, spi = pl > 0 ? ac / pl : 1;
  $('k-pl').textContent = pl.toFixed(1) + '%'; $('k-ac').textContent = ac.toFixed(1) + '%';
  $('k-aclab').textContent = t(now <= DD + 1e-6 ? 'lx.actual' : 'lx.forecast');
  $('k-va').textContent = (va >= 0 ? '+' : '−') + Math.abs(va).toFixed(1); $('k-va').className = va < -2 ? 'bad' : '';
  $('k-spi').textContent = spi.toFixed(2); $('k-spi').className = spi < 0.95 ? 'bad' : '';
  $('lx-out').textContent = mdate(now); $('lx-t').setAttribute('aria-valuetext', mdate(now));
  $('lx-play').textContent = t(timer ? 'lx.pause' : 'lx.play');
  const x = sx(now);
  cur.l.setAttribute('x1', x); cur.l.setAttribute('x2', x);
  cur.b.setAttribute('cx', x); cur.b.setAttribute('cy', sy(pl)); cur.a.setAttribute('cx', x); cur.a.setAttribute('cy', sy(ac));
  O.forEach((o, i) => { dots[i].style.background = col(state(o, now)); dots[i].parentNode.setAttribute('aria-pressed', o === sel); });

  const o = sel, a = prog(o.fc, now) * 100, b = prog(o.bl, now) * 100, fv = Math.round((o.fc[1] - o.bl[1]) * 30.4);
  const row = (k, v) => [c.h('dt', {}, t(k)), c.h('dd', {}, v)];
  const range = (r) => `${mdate(r[0])} ${t('cv.to')} ${mdate(r[1])}`;
  $('obj').replaceChildren(c.h('h4', {}, name(o)),
    c.h('div', { cls: 'pbar' }, c.h('i', { style: { width: a + '%', background: col(state(o, now)) } }), c.h('u', { style: { left: b + '%' } })),
    c.h('dl', {}, row('lx.state', `${t('lx.' + state(o, now))}, ${a.toFixed(0)}% (${t('lx.plan')} ${b.toFixed(0)}%)`), row('lx.baseline', range(o.bl)), row('lx.forecast', range(o.fc)),
      row('lx.finvar', `${fv} ${t('tia.days')}`), row('lx.weight', `${o.w} / ${WT}`)));
  if (scene) paint();
}

/* ---------- 3D model: three.js is fetched only when the visitor asks for it ---------- */
let scene, renderer, camera, controls, canvas, ground, failed = false;
const script = (src, integrity) => new Promise((ok, no) => { const s = document.createElement('script'); Object.assign(s, { src, integrity, crossOrigin: 'anonymous', onload: ok, onerror: no }); document.head.append(s); });
async function load3d() {
  const btn = $('m-load'); btn.disabled = true;
  try {
    await script('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu');
    await script('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js', 'sha384-wagZhIFgY4hD+7awjQjR4e2E294y6J2HSnd8eTNc15ZubTeQeVRZwhQJ+W6hnBsf');
    build();
    $('m-start').remove(); $('m-zoom').hidden = false; paint();
  } catch (e) { console.error(e); scene = null; canvas?.remove(); canvas = null; failed = true; btn.hidden = true; $('m-note').textContent = t('lx.fail'); }
}
function build() {
  const THREE = window.THREE, host = $('m3d');
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  canvas = renderer.domElement; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', t('lx.aria')); host.append(canvas);
  scene = new THREE.Scene(); scene.background = new THREE.Color(css('--tint'));
  camera = new THREE.PerspectiveCamera(38, 1, 0.5, 400); camera.position.set(39, 35, 46);
  controls = new THREE.OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: false, enableZoom: false, enablePan: false, maxPolarAngle: Math.PI * 0.47 });
  canvas.style.touchAction = 'pan-y'; // the page must still scroll when a finger lands on the model
  controls.addEventListener('change', draw);
  const zoom = (f) => { const d = camera.position.length() * f; if (d > 25 && d < 110) { camera.position.multiplyScalar(f); controls.update(); draw(); } };
  $('z-in').addEventListener('click', () => zoom(0.85)); $('z-out').addEventListener('click', () => zoom(1.18));
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.85));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6); sun.position.set(20, 40, 15); scene.add(sun);

  const box = (w, hh, d, x, z, y = 0) => {
    const g = new THREE.BoxGeometry(w, hh, d); g.translate(0, hh / 2, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.85 })); m.position.set(x, y, z);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x0f2238, transparent: true, opacity: 0.35 })));
    return m;
  };
  const ghost = (w, hh, d, x, z) => {
    const g = new THREE.BoxGeometry(w, hh, d); g.translate(0, hh / 2, 0);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineDashedMaterial({ color: 0x0f2238, dashSize: 0.5, gapSize: 0.4, transparent: true, opacity: 0.3 }));
    e.computeLineDistances(); e.position.set(x, 0, z); return e;
  };
  ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 34), new THREE.MeshStandardMaterial({ roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const grid = new THREE.GridHelper(46, 23, 0x0f2238, 0x0f2238); grid.material.transparent = true; grid.material.opacity = 0.08; grid.position.y = 0.02; scene.add(grid);

  const pickable = [];
  O.forEach((o) => {
    o.parts = []; o.ghosts = [];
    if (o.g === 'box') { o.parts.push(box(...o.s, ...o.p)); o.ghosts.push(ghost(...o.s, ...o.p)); }
    if (o.g === 'fence') [[0, -16, 44, 0.3], [0, 16, 44, 0.3], [-22, 0, 0.3, 32], [22, 0, 0.3, 32]].forEach(([x, z, w, d]) => o.parts.push(box(w, 2.2, d, x, z)));
    if (o.g === 'walls') [1, 7, 13].forEach((x) => { o.parts.push(box(0.5, 4.5, 3.6, x, 6.5)); o.ghosts.push(ghost(0.5, 4.5, 3.6, x, 6.5)); });
    if (o.g === 'gantry') for (let i = 0; i < 3; i++) { const x = o.p[0] + i * 5, beam = box(0.35, 0.35, 4.4, x, o.p[1], o.h - 0.35); beam.userData.beam = true; o.parts.push(box(0.35, o.h, 0.35, x, o.p[1] - 2), box(0.35, o.h, 0.35, x, o.p[1] + 2), beam); }
    if (o.g === 'tx') { o.parts.push(box(3, 3.2, 2.4, ...o.p), box(3.2, 2.4, 0.5, o.p[0], o.p[1] + 1.6)); o.ghosts.push(ghost(3.2, 3.2, 2.9, o.p[0], o.p[1] + 0.25)); }
    o.parts.forEach((m) => { m.userData.o = o; pickable.push(m); scene.add(m); });
    o.ghosts.forEach((g) => scene.add(g));
  });
  ground.userData.o = O[0]; pickable.push(ground);

  const ray = new THREE.Raycaster(), v = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) > 5) return;
    const r = canvas.getBoundingClientRect(); v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, camera);
    const hit = ray.intersectObjects(pickable.filter((m) => m.visible), false)[0];
    if (hit) { sel = hit.object.userData.o; update(); }
  });
  const size = () => { const w = host.clientWidth, hh = host.clientHeight; if (!w || !hh) return; renderer.setSize(w, hh); camera.aspect = w / hh; camera.updateProjectionMatrix(); draw(); };
  new ResizeObserver(size).observe(host); size();
}
function draw() { renderer.render(scene, camera); }
function paint() {
  const { Color } = window.THREE;
  O.forEach((o) => {
    const p = prog(o.fc, now), k = new Color(col(state(o, now))), on = o === sel;
    if (o.g === 'ground') { ground.material.color = new Color('#ffffff').lerp(k, on ? 0.3 : 0.12); return; }
    o.parts.forEach((m) => {
      if (m.userData.beam) m.visible = p >= 0.85; else { m.scale.y = Math.max(0.0001, p); m.visible = p > 0; }
      m.material.color = k; m.children[0].material.opacity = on ? 1 : 0.35;
      m.material.emissive = on ? new Color(css('--navy')).multiplyScalar(0.5) : new Color(0);
    });
    o.ghosts.forEach((g) => { g.visible = p < 1; g.material.opacity = on ? 0.8 : 0.3; });
  });
  draw();
}
