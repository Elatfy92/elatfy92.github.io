// Renders the page from the files in /data. You should not need to edit this file:
// text -> data/translations.json, services -> data/services.json, videos -> data/videos.json, key and links -> data/config.json
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
let lang = root.lang === 'ar' ? 'ar' : 'en';
let T, SERVICES, VIDEOS, CFG, demos = null, openSeason = null;

const t = (k) => T.ui[k]?.[lang] ?? k;
const isSet = (v) => !!v && !/^PLACEHOLDER/i.test(v);

// Small element builder. Text is always set as text, never as HTML.
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null) continue;
    if (k === 'on') for (const [e, f] of Object.entries(v)) el.addEventListener(e, f);
    else if (k === 'style') Object.assign(el.style, v);
    else el.setAttribute(k === 'cls' ? 'class' : k, v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== ''));
  return el;
}
const fill = (id, ...kids) => document.getElementById(id).replaceChildren(...kids.flat());
const list = (items) => h('ul', { cls: 'dots' }, items.map((x) => h('li', {}, x)));

/* ---------- dates ---------- */
const now = new Date();
const START = 2014;
const idx = (s) => { const [y, m] = s.split('-').map(Number); return (y - START) * 12 + m - 1; };
const NOW = (now.getFullYear() - START) * 12 + now.getMonth() + now.getDate() / 31;
const SPAN = Math.ceil((NOW + 5) / 12) * 12;
const pct = (m) => (m / SPAN) * 100 + '%';
const monthYear = (s) => { if (!s) return t('cv.present'); const [y, m] = s.split('-').map(Number); return `${T.months[lang][m - 1]} ${y}`; };

/* ---------- static text ---------- */
function text() {
  root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('meta.title');
  $('meta[name=description]').content = t('meta.description');
  document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-label]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.i18nLabel)));
  document.querySelectorAll('[data-i18n-alt]').forEach((e) => { e.alt = t(e.dataset.i18nAlt); });
  document.querySelectorAll('[data-link]').forEach((e) => { e.href = CFG[e.dataset.link]; e.append(h('span', { cls: 'sr' }, ' ' + t('newtab'))); });
  const b = $('#lang'); b.textContent = lang === 'ar' ? 'English' : 'العربية'; b.lang = lang === 'ar' ? 'en' : 'ar';
  $('#cv-dl').href = CFG.cv_pdf;
  $('#year').textContent = now.getFullYear();
}

/* ---------- career timeline ---------- */
let selected = null;
function gantt() {
  const RH = 42, rows = T.timeline, path = [];
  selected ??= (rows.find((r) => r.selected) || rows.find((r) => r.id)).id;
  const scale = h('div', { cls: 'g-track' });
  const layer = h('div', { cls: 'g-layer', 'aria-hidden': 'true' });
  for (let y = 0; y < SPAN / 12; y++) {
    const x = pct(y * 12);
    layer.append(h('i', { style: { left: x } }));
    scale.append(h('b', { style: { left: x, visibility: Math.abs(y * 12 + 4 - NOW) > 9 ? 'visible' : 'hidden' } }, String(START + y)));
  }
  scale.append(h('span', { cls: 'now-tag', style: { left: pct(NOW) } }, t('cv.today')));
  layer.append(h('i', { cls: 'now', style: { left: pct(NOW) } }));

  const body = h('div', { cls: 'g-body' }, layer);
  rows.forEach((r, i) => {
    const track = h('span', { cls: 'g-track', 'aria-hidden': 'true' });
    const a = r.start && idx(r.start), b = r.start && (r.end ? idx(r.end) + 1 : NOW);
    const box = r.start && { left: pct(a), width: pct(b - a) };
    if (r.group) {
      if (box) track.append(h('span', { cls: 'bar sum', style: box }));
      body.append(h('div', { cls: 'g-row grp' }, h('span', { cls: 'g-lab' }, r.group[lang]), track));
      return;
    }
    if (r.kind === 'ms') {
      const x = idx(r.date) + 0.5, late = x / SPAN > 0.75;
      track.append(h('span', { cls: 'ms', style: { left: pct(x) } }),
        h('span', { cls: 'ms-tag', dir: root.dir, style: late ? { right: `calc(${100 - (x / SPAN) * 100}% + 14px)` } : { left: `calc(${pct(x)} + 14px)` } }, monthYear(r.date)));
    } else {
      track.append(h('span', { cls: `bar k-${r.kind}${r.end ? '' : ' open'}`, style: box }));
      if (r.kind !== 'study') path.push({ i, a, b });
    }
    body.append(h('button', { type: 'button', cls: 'g-row', 'data-id': r.id, 'aria-pressed': r.id === selected, on: { click: () => pick(r.id) } },
      h('span', { cls: 'g-lab' }, r[lang].role), track));
  });

  // dashed links between consecutive roles, drawn like finish-to-start relationships
  const H = rows.length * RH;
  let d = '';
  for (let j = 0; j < path.length - 1; j++) {
    const p = path[j], q = path[j + 1], x = (Math.max(p.b, q.a) / SPAN) * 100;
    d += `M${x} ${p.i * RH + 29}V${q.i * RH + 13}`;
  }
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), pa = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', `0 0 100 ${H}`); svg.setAttribute('preserveAspectRatio', 'none');
  for (const [k, v] of Object.entries({ d, fill: 'none', stroke: 'var(--teal)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3', 'vector-effect': 'non-scaling-stroke' })) pa.setAttribute(k, v);
  svg.append(pa); layer.append(svg);
  fill('gantt', h('div', { cls: 'g-axis', 'aria-hidden': 'true' }, scale), body);
  record();
}
function pick(id) {
  selected = id;
  document.querySelectorAll('button.g-row').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
  record();
}
function record() {
  const r = T.timeline.find((x) => x.id === selected), c = r[lang];
  const dates = r.date ? monthYear(r.date) : `${monthYear(r.start)} ${t('cv.to')} ${monthYear(r.end)}`;
  const row = (k, v) => [h('dt', {}, t(k)), h('dd', {}, v)];
  fill('record',
    h('div', {}, h('h3', {}, c.role), h('dl', {}, row('cv.r.org', c.org), row('cv.r.project', c.project), row('cv.r.place', c.place), row('cv.r.dates', dates))),
    h('ul', {}, c.points.map((p) => h('li', {}, p))));
}

/* ---------- CV lists ---------- */
function lists() {
  fill('project-list', T.projects.map((p) => {
    const c = p[lang];
    return h('article', { cls: 'project' },
      h('div', {}, h('p', { cls: 'meta' }, c.sector), h('h4', {}, c.name), c.value && h('p', { cls: 'val' }, c.value), h('p', { cls: 'meta' }, c.role)),
      h('div', {}, h('p', { cls: 'q' }, c.q), h('p', {}, c.did), h('ul', { cls: 'tags' }, c.tags.map((x) => h('li', {}, x)))));
  }));
  fill('skill-list', T.skills.map((s) => h('div', {}, h('h4', {}, s[lang].title), list(s[lang].items))));
  fill('cert-list', T.certs.map((c) => h('li', {}, h('span', { cls: 'when' }, c.when[lang]), h('div', {}, h('strong', {}, c[lang].name), h('span', { cls: 'by' }, c[lang].by)))));
  fill('method-list', T.methods.map((m) => h('li', {}, h('div', {}, h('strong', {}, m[lang].name), h('span', {}, m.ref)), h('p', {}, m[lang].text))));
  fill('pipe', T.pipeline.map((p) => h('li', {}, h('strong', {}, p[lang].name), h('span', {}, p[lang].text))));
  fill('built-list', T.toolkit[lang].map((x) => h('li', {}, x)));
}

/* ---------- services ---------- */
function services() {
  fill('service-list', SERVICES.map((s) => {
    const c = s[lang];
    return h('article', { cls: 'service' },
      h('h3', {}, c.title), h('p', {}, c.what),
      h('h4', {}, t('services.who')), h('p', { cls: 'who' }, c.who),
      h('h4', {}, t('services.del')), list(c.deliverables),
      h('button', { type: 'button', cls: 'btn line', 'aria-label': `${t('services.btn')}: ${c.title}`, on: { click: () => request(s.id) } }, t('services.btn')));
  }));
  const sel = $('#f-service'), keep = sel.value;
  sel.replaceChildren(h('option', { value: '' }, t('form.general')), ...SERVICES.map((s) => h('option', { value: s.id }, s[lang].title)));
  sel.value = keep;
}
function request(id) {
  $('#f-service').value = id;
  $('#form').scrollIntoView();
  $('#f-name').focus({ preventScroll: true });
}

/* ---------- channel ---------- */
const ytId = (v) => (/^[\w-]{11}$/.test(v.youtube || '') ? v.youtube : null);
function channel() {
  fill('season-list', VIDEOS.seasons.map((s) => {
    const vids = VIDEOS.videos.filter((v) => v.season === s.n), p = vids.filter(ytId).length;
    const count = t(p ? 'channel.published' : 'channel.none').replace('{p}', p).replace('{n}', vids.length);
    return h('button', { type: 'button', cls: 'season', 'data-n': s.n, 'aria-expanded': 'false', on: { click: () => toggle(s.n) } },
      h('span', { cls: 'n' }, `${t('channel.season')} ${s.n}`), h('strong', {}, s[lang]), h('em', {}, s['question_' + lang]), h('span', { cls: 'c' }, count));
  }));
  if (openSeason) { const n = openSeason; openSeason = null; toggle(n); }
}
function toggle(n) {
  $('#vids')?.remove();
  document.querySelectorAll('.season').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  if (openSeason === n) { openSeason = null; return; }
  openSeason = n;
  const btn = $(`.season[data-n="${n}"]`), s = VIDEOS.seasons.find((x) => x.n === n);
  btn.setAttribute('aria-expanded', 'true');
  btn.after(h('div', { cls: 'vids', id: 'vids' }, h('h3', {}, s[lang]),
    h('ol', {}, VIDEOS.videos.filter((v) => v.season === n).map(video))));
}
function video(v, i) {
  const title = v['title_' + lang] || v.title_en || v.title_ar, id = ytId(v);
  if (!id) return h('li', {}, h('span', { cls: 'i' }, String(i + 1)), h('span', {}, title), h('span', { cls: 'soon' }, t('channel.soon')));
  let date = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v.date || '')) { const [y, m, d] = v.date.split('-').map(Number); date = h('time', { datetime: v.date }, `${d} ${T.months[lang][m - 1]} ${y}`); }
  // The YouTube player loads only after a click, so the page stays fast and private.
  const play = () => {
    const f = h('iframe', { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`, title, allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: '', referrerpolicy: 'strict-origin-when-cross-origin' });
    thumb.replaceWith(f); f.focus();
  };
  const thumb = h('button', { type: 'button', cls: 'thumb', 'aria-label': `${t('channel.play')}: ${title}`, on: { click: play } },
    h('img', { src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, alt: '', loading: 'lazy', width: 480, height: 360 }));
  return h('li', { cls: 'out' }, h('div', {}, thumb), h('div', {}, h('strong', {}, title), date));
}

/* ---------- contact ---------- */
function reach() {
  const row = (label, ...v) => h('div', {}, h('dt', {}, label), h('dd', {}, ...v));
  const ph = () => h('span', { cls: 'ph' }, t('placeholder'));
  const ext = (href, label) => h('a', { href, target: '_blank', rel: 'noopener', dir: 'ltr' }, label, h('span', { cls: 'sr' }, ' ' + t('newtab')));
  const copy = h('button', { type: 'button', on: { click: async () => {
    try { await navigator.clipboard.writeText(CFG.email); copy.textContent = t('contact.copied'); } catch { /* the address is visible and can be selected */ }
  } } }, t('contact.copy'));
  const wa = isSet(CFG.whatsapp) && CFG.whatsapp.replace(/\D/g, '');
  fill('reach',
    isSet(CFG.email) ? row(t('contact.email'), h('a', { href: 'mailto:' + CFG.email, dir: 'ltr' }, CFG.email), copy) : row(t('contact.email'), ph()),
    row('LinkedIn', isSet(CFG.linkedin) ? ext(CFG.linkedin, CFG.linkedin.replace(/^https?:\/\/(www\.)?|\/$/g, '')) : ph()),
    row('WhatsApp', wa ? ext('https://wa.me/' + wa, '+' + wa) : ph()));
}

let statusKey = null, statusOk = false;
const errors = new Set();
function status(key, ok = false) {
  statusKey = key; statusOk = ok;
  const s = $('#f-status'); s.className = 'status ' + (statusOk ? 'ok' : 'bad'); s.textContent = key ? t(key) : '';
}
const val = (k) => $('#f-' + k).value.trim();
function check() {
  const ok = { name: !!val('name'), email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email')), message: !!val('message') };
  errors.clear();
  for (const [k, good] of Object.entries(ok)) {
    $('#f-' + k).setAttribute('aria-invalid', !good);
    if (!good) errors.add(k);
  }
  showErrors();
  const [first] = errors;
  if (first) $('#f-' + first).focus();
  return !first;
}
function showErrors() { for (const k of ['name', 'email', 'message']) $('#e-' + k).textContent = errors.has(k) ? t('form.e.' + k) : ''; }

async function send(e) {
  e.preventDefault();
  const btn = $('#f-send');
  status(null);
  if (!check()) return;
  if ($('#f-botcheck').checked) { status('form.ok', true); return; } // spam bot: drop it quietly
  if (!isSet(CFG.web3forms_access_key)) { status('form.nokey'); return; }
  const s = SERVICES.find((x) => x.id === val('service')), service = s ? s.en.title : 'General enquiry';
  btn.disabled = true; btn.textContent = t('form.sending');
  try {
    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        access_key: CFG.web3forms_access_key, subject: `Website enquiry: ${service}`, from_name: 'Ehssan Elatfy website',
        name: val('name'), email: val('email'), company: val('company'), service, message: val('message'), language: lang,
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.success) throw new Error(j.message || r.status);
    $('#form').reset(); status('form.ok', true);
  } catch (err) { console.error('Contact form:', err); status('form.err'); }
  btn.disabled = false; btn.textContent = t('form.send');
}

/* ---------- start ---------- */
const ctx = () => ({ t, lang, T, h });
function render() {
  text(); gantt(); lists(); services(); channel(); reach();
  status(statusKey, statusOk); showErrors();
  demos?.relabel(ctx());
}

function behaviour() {
  $('#lang').addEventListener('click', () => {
    lang = lang === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem('lang', lang); } catch { /* private mode */ }
    const u = new URL(location); if (u.searchParams.has('lang')) { u.searchParams.set('lang', lang); history.replaceState(null, '', u); }
    render();
  });
  const menu = $('#menu'), burger = $('#burger');
  const setMenu = (o) => { menu.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
  $('#form').addEventListener('submit', send);

  // highlight the current section in the nav
  const map = { top: '', about: 'about', cv: 'cv', methods: 'cv', data: 'cv', services: 'services', channel: 'channel', contact: 'contact' };
  const spy = new IntersectionObserver((es) => es.forEach((x) => {
    if (x.isIntersecting) menu.querySelectorAll('a').forEach((a) => (a.hash === '#' + map[x.target.id] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }), { rootMargin: '-45% 0px -50%' });
  Object.keys(map).forEach((id) => spy.observe(document.getElementById(id)));

  // the interactive demos load only when the visitor gets near them
  const lazy = new IntersectionObserver(async (es) => {
    if (!es.some((x) => x.isIntersecting)) return;
    lazy.disconnect();
    const m = await import('./demos.js'); m.init(ctx()); demos = m;
  }, { rootMargin: '900px' });
  lazy.observe($('#tia')); lazy.observe($('#lx'));
}

try {
  const get = async (f) => {
    const r = await fetch(`data/${f}.json`);
    if (!r.ok) throw new Error(`${f}.json: ${r.status}`);
    try { return await r.json(); } catch (e) { throw new Error(`${f}.json is not valid JSON: ${e.message}`); }
  };
  [T, SERVICES, VIDEOS, CFG] = await Promise.all(['translations', 'services', 'videos', 'config'].map(get));
  render(); behaviour();
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
} catch (e) {
  console.error(e);
  $('#main').prepend(h('p', { cls: 'fatal', role: 'alert' }, `${T?.ui?.loaderr?.[lang] || 'The page content could not load. Refresh the page, or see the README if you are running it locally.'} (${e.message})`));
}
