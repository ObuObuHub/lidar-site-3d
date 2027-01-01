/* The page around the site: choosing a place, the panel, the files. A place is opened by its address too: ?e=…&n=… (Stereo 70), &size=250|500|1000|2000, &name=…, &lang=en|ro. */
(function () {
'use strict';
const KEPT = 'lidar-site-3d', CELLS = {250: .5, 500: .5, 1000: 1, 2000: 2}, START = {e: 368255, n: 459468, name: 'Sarmizegetusa Regia', side: 500};
const address = new URLSearchParams(location.search), store = (k, v) => { try { return v === undefined ? localStorage.getItem(`${KEPT}-${k}`) : localStorage.setItem(`${KEPT}-${k}`, v); } catch (e) { return null; /* this browser keeps nothing */ } };
let lang = [address.get('lang'), store('language'), navigator.language.slice(0, 2)].find(l => Object.hasOwn(WORDS, l)) || 'en';
const TEXT = {...WORDS[lang]}, labels = [], label = write => { labels.push(write); write(); };        // a label: what is written once, and again in another language
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]), num = (v, d = 0) => v.toLocaleString(TEXT.locale, {minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: Math.abs(v) >= 1e4});
const $ = id => document.getElementById(id), app = $('app'), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const k in attrs || {}) k === 'on' ? Object.keys(attrs.on).forEach(n => e.addEventListener(n, attrs.on[n])) : e.setAttribute(k, attrs[k]);
  e.append(...kids.filter(k => k != null && k !== false)); return e;
}
const called = (e, name) => { e.title = name; e.setAttribute('aria-label', name); return e; };
const svg = (inside, size = 20, box = 24, wide = 2.2) => { const s = el('span', {style: 'display:contents'}); s.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 ${box} ${box}" fill="none" stroke="currentColor" stroke-width="${wide}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${inside}</svg>`; return s; };
const button = (act, attrs, ...kids) => el('button', Object.assign({type: 'button', on: {click: act}}, attrs), ...kids), CROSS = '<path d="M6 6l12 12M18 6L6 18"/>';
const SIGNS = {line: '<path d="M3 18c4 0 5-11 9-11s5 11 9 11"/><path d="M3 21.500h18" stroke-width="1.500"/>', area: '<path d="M5 8l8-4 7 6-3 9-10 1z"/><g fill="currentColor" stroke="none"><circle cx="5" cy="8" r="2"/><circle cx="13" cy="4" r="2"/><circle cx="20" cy="10" r="2"/><circle cx="17" cy="19" r="2"/><circle cx="7" cy="20" r="2"/></g>', point: '<path d="M12 21.500c4-5 6.500-8.300 6.500-11.500a6.500 6.500 0 0 0-13 0c0 3.200 2.500 6.500 6.500 11.500z"/><circle cx="12" cy="10" r="2.200"/>'};
const thousands = v => String(Math.round(v)).replace(/(\d)(?=(\d{3})+$)/g, '$1\u202f'), reading = at => `${TEXT.north} ${thousands(at[1])}  ${TEXT.east} ${thousands(at[0])}`;

// ── the worker that reads and works out the ground ──
let worker = null, asked = 0; const open = new Map();
function ask(what, about, hear = () => {}) {
  if (!worker) { worker = new Worker('terrain.js'); worker.onmessage = ({data}) => { const q = open.get(data.id); if (!q) return; if (data.last) open.delete(data.id); data.error ? q.no(new Error(data.error)) : (q.hear(data), data.last && q.yes(data)); }; worker.onerror = e => { e.preventDefault(); open.forEach(q => q.no(new Error(e.message || 'worker'))); open.clear(); worker = null; }; }
  return new Promise((yes, no) => { const id = ++asked; open.set(id, {yes, no, hear}); worker.postMessage({id, ask: what, ...about}); });
}

// ── what is said over the scene ──
function note(text, {wait = false, alarm = false, act = null} = {}) { const n = $('note'); n.hidden = !text; n.classList.toggle('alarm', alarm); if (text) n.replaceChildren(...[wait && el('i'), el('span', {}, text), act && button(act[1], {}, act[0])].filter(Boolean)); }
const trouble = e => e.message === 'altered' ? TEXT.altered : TEXT.failed;

// ── a view whose title draws out what else it can show (as in the scanner) ──
function drawer({name, open, all, at, pick, words, rest, worn = () => true, end = () => '', told}) {
  const known = new Map(), row = el('span', {role: 'radiogroup', on: {keydown: e => { const by = {ArrowLeft: -1, ArrowRight: 1}[e.key], next = by && all()[all().indexOf(at()) + by]; if (by) { e.preventDefault(); e.stopPropagation(); } if (next) { pick(next); known.get(next).focus(); } }}}), more = button(() => { open.wide = !open.wide; told(); }, {class: 'more'}), box = el('div', {class: 'tab'}, row, more);
  function refresh() {
    const here = all(), on = at(), {wide} = open;
    known.forEach((b, k) => { if (!here.includes(k)) { b.remove(); known.delete(k); } });
    here.forEach((k, i) => { if (!known.has(k)) known.set(k, button(e => { pick(k); e.currentTarget.focus(); }, {role: 'radio'})); const b = known.get(k), [short, whole] = words(k); if (row.children[i] !== b) row.insertBefore(b, row.children[i] || null); b.textContent = short; called(b, whole).setAttribute('aria-checked', k === on); b.classList.toggle('late', k === on && !worn(k)); });
    row.hidden = !wide; row.dataset.end = end(); box.classList.toggle('wide', wide);
    more.replaceChildren(...!wide && on && rest(on) || [], svg(wide ? '<path d="M5 12h14"/>' : '<path d="M12 5v14M5 12h14"/>', 15)); more.classList.toggle('late', !wide && !!on && !worn(on)); called(more, wide ? TEXT.back : name()).setAttribute('aria-expanded', wide);
  }
  refresh(); return {box, refresh};
}

// ── the site ──
let stage = null, room = '', here = null, side = START.side, source = '', approximate = false, level = 0, smoothing = 0;
const years = satelliteYears({TEXT, el, drawer, tiles: SATELLITE, told: () => { if (stage && stage.view === 'satellite') stage.wear('satellite'); credit(); }});
const tiles = {satellite: {side: SATELLITE.side, get address() { return (years.at || SATELLITE).address; }, get deepest() { return years.at ? years.at.z : SATELLITE.deepest; }}};
const chart = profileChart({TEXT, fill, num, el, seen: {at: p => stage && stage.mark(p)}});
try {
  stage = siteView({TEXT, fill, num, el, still: calm, tiles, seen: {
    laid: ok => { note(ok ? '' : TEXT.noPicture, {alarm: true}); years.tabs && years.tabs(); }, turned: () => bearings(), gone: () => { note(TEXT.old, {alarm: true}); },
    cursor: at => { const g = stage.ground, h = at && g ? shapes.height(g, ...at) : NaN; $('spot').hidden = !at; if (at) $('spot').textContent = `${reading(at)}    ${approximate ? '≈ ' : ''}${num(h + g.low, approximate ? 0 : 2)} m`; },
    tool: name => { [...$('tools').querySelectorAll('[data-tool]')].forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === name)); list(); }, drawing: () => {}, changed: moving => { if (!moving) store('shapes', JSON.stringify(stage.shapes)); moving ? measure() : list(); }
  }});
  $('scene').prepend(stage.canvas, stage.notes);
} catch (e) { console.error(e); note(TEXT.old, {alarm: true}); }

function enter(name) {
  room = name; const map = name === 'map'; app.classList.toggle('charting', map); $('map').hidden = !map; $('tools').hidden = map; $('shut').hidden = !map || !here; ['ground', 'drawn', 'files', 'key'].forEach(id => { $(id).hidden = map || !here; });
  head(); dress(); if (map) chartMap();
}
async function visit({e, n, name = '', side: wanted = side}) {
  const again = here && here.e === e && here.n === n && here.alt !== undefined; here = {e, n, name}; side = CELLS[wanted] ? wanted : 500; $('found').hidden = true; if (!again) { years.close(); $('scene').classList.add('waiting'); if (stage) { stage.take(null); stage.choose(null); } }
  enter('site'); note(TEXT.loading, {wait: true}); head(); const own = here, at = side; let first = true;
  const q = new URLSearchParams({e, n, size: side, ...name ? {name} : {}, ...address.get('lang') ? {lang} : {}}); history.replaceState(null, '', '?' + q);
  try {
    await ask('ground', {e, n, side, cell: CELLS[side]}, g => {
      if (own !== here || at !== side || g.left) return; $('scene').classList.remove('waiting');
      if (g.none) { here = null; enter('map'); note(TEXT.nothing, {alarm: true}); return; }
      source = g.source; approximate = g.source === 'RO-LiDAR'; note(''); here.alt = g.low + g.z[(g.size >> 1) * g.size + (g.size >> 1)]; here.from = g.from; stage.load(g, !first); if (smoothing) smooth(smoothing);
      if (first) { first = false; if (!again) { rise(); years.open({x: g.map[0], y: g.map[1]}); } controls(); }
      head(); list(); credit(); dress();
    });
  } catch (err) { console.error(err); if (own === here) note(trouble(err), {alarm: true, act: err.message === 'altered' ? null : [TEXT.again, () => visit({...own, side: at})]}); }
}
// a new place stands up from the map
function rise() { stage.fly({turn: 0, tilt: 90, zoom: 1, aim: [0, 0]}, 1); setTimeout(() => stage.fly({turn: -24, tilt: 42}, 1100), 60); }

// ── over the scene ──
const view = () => room === 'map' ? mapView : stage ? stage.view : 'lidar'; let mapView = 'lidar';
function dress() {
  const now = view(), names = ['lidar', 'satellite'];
  $('views').replaceChildren(...names.map(k => button(() => wear(k), {role: 'radio', 'aria-checked': k === now}, TEXT.views[k === 'lidar' && (approximate || room === 'map') ? 'relief' : k])));
  const beside = document.querySelector('.beside'); beside.hidden = now !== 'satellite' || room === 'map'; if (!beside.firstChild) beside.append(years.tab(day => stage.view === 'satellite' && stage.laid()));
  $('hues').hidden = room === 'map'; if (stage) $('hues').setAttribute('aria-pressed', stage.heat); $('hues').replaceChildren(el('i'), TEXT.hues);
  const c = $('curtain'); c.hidden = room === 'map' || now !== 'satellite'; if (!c.hidden) { c.style.left = 100 * stage.share + '%'; c.classList.toggle('shut', stage.share > .985); c.setAttribute('aria-valuenow', Math.round(100 * stage.share)); } key();
}
function wear(name) { if (room === 'map') { mapView = name; dress(); chartMap(); return; } note(''); stage.wear(name); dress(); credit(); }
$('hues').addEventListener('click', () => { stage.heat = !stage.heat; dress(); });
label(() => called($('curtain'), TEXT.curtain)); $('curtain').firstChild.append(svg('<path d="M7 5v14M12 5v14M17 5v14"/>', 20));
$('curtain').addEventListener('pointerdown', e => { e.preventDefault(); $('curtain').focus({preventScroll: true}); $('curtain').setPointerCapture(e.pointerId); });
$('curtain').addEventListener('pointermove', e => { if (!$('curtain').hasPointerCapture(e.pointerId)) return; const r = $('scene').getBoundingClientRect(); stage.share = (e.clientX - r.left) / r.width; dress(); });
$('curtain').addEventListener('keydown', e => { const by = {ArrowLeft: -.03, ArrowRight: .03}[e.key]; if (by) { e.preventDefault(); stage.share += by; dress(); } });
label(() => {
  $('flags').replaceChildren(...Object.entries(WORDS).map(([k, w]) => called(el('button', {type: 'button', role: 'radio', 'aria-checked': k === lang, lang: k, on: {click: () => speak(k)}}), w.language)));
  [...$('flags').children].forEach((b, i) => { b.innerHTML = `<svg viewBox="0 0 45 30" aria-hidden="true">${Object.values(WORDS)[i].flag}</svg>`; });
});
label(() => {
  $('tools').replaceChildren(el('div', {class: 'float'}, ...Object.keys(SIGNS).map(k => button(() => stage.take(stage.tool === k ? null : k), {'data-tool': k, 'aria-pressed': !!stage && stage.tool === k}, svg(SIGNS[k], 24), TEXT.tools[k]))),
    el('div', {class: 'float'}, button(() => { stage.fly(stage.flat ? {turn: -24, tilt: 42} : {turn: 0, tilt: 90}); setTimeout(flatness, 0); }, {id: 'flat'})));
  flatness();
});
function flatness() { const b = $('flat'); if (!b) return; const flat = stage && stage.flat; called(b, flat ? TEXT.solid : TEXT.flat); b.replaceChildren(svg(flat ? '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9"/>' : '<path d="M4 4h16v16H4z"/><path d="M4 12h16M12 4v16" stroke-width="1.300"/>', 24), flat ? '3D' : '2D'); }
if (stage) stage.canvas.addEventListener('pointerup', () => setTimeout(flatness, 0));
// the scale, where the site is seen from above, and the way to the north, where its mark is out of sight
const compass = el('i'), bar = el('b'); compass.innerHTML = '<svg width="26" height="36" viewBox="-13 -20 26 36"><path d="M0-7L7 14 0 9.500-7 14z" fill="currentColor" stroke="#fff" stroke-width="3" paint-order="stroke" stroke-linejoin="round"/><text y="-9" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor" stroke="#fff" stroke-width="3" paint-order="stroke">N</text></svg>'; $('rule').append(compass, bar);
function bearings() { const r = stage.rule, lost = !stage.north; compass.hidden = !lost; compass.style.transform = `rotate(${-stage.turn}deg)`; bar.hidden = !r; if (r) { bar.textContent = r.text; bar.style.width = r.wide + 'px'; } $('rule').hidden = !r && !lost; }
// the colours of the local relief, in metres
const SCALES = [.05, .1, .25, .5, 1, 2];
function key() {
  const k = $('key'); k.hidden = room === 'map' || !here || !stage || !stage.ground || !stage.heat; if (k.hidden) return;
  const s = stage.scale, i = SCALES.indexOf(s), c = el('canvas', {width: 236, height: 1}), pen = c.getContext('2d'); for (let x = 0; x < 236; x++) { const t = x / 117.5 - 1, a = Math.abs(t), p = t > 0 ? [235, 105, 65] : [69, 112, 219]; pen.fillStyle = `rgb(${p.map(v => 212 + (v - 212) * a)})`; pen.fillRect(x, 0, 1, 1); }
  const mark = (v, t) => el('b', {style: `left:${50 + 50 * t}%`}, (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), v && Math.abs(v) < 1 ? Math.abs(v) < .1 || Math.abs(v) === .25 ? 2 : 1 : 0) + (t > .79 ? '\u00a0m' : ''));
  const turn = by => { const b = button(() => { stage.scale = SCALES[i + by]; key(); }, {}, svg(by < 0 ? '<path d="M12 5v14M5 12h14"/>' : '<path d="M5 12h14"/>', 13)); b.disabled = !SCALES[i + by]; return b; };
  k.replaceChildren(turn(1), el('div', {}, c, el('span', {}, mark(-4 * s, -.8), mark(-s, -.5), mark(0, 0), mark(s, .5), mark(4 * s, .8))), turn(-1)); called(k, fill(TEXT.within, {d: stage.ground.wide}));
}
const credit = () => { $('credit').textContent = [source && TEXT.credit[source], stage && stage.view === 'satellite' && SATELLITE.credit + (years.at && years.at.early ? ', ' + SATELLITE.earlier : '')].filter(Boolean).join(' · '); };

// ── the panel ──
const altitude = v => (approximate ? '≈ ' : '') + num(v, approximate ? 0 : 1) + ' m';
const copier = text => { const b = called(button(() => navigator.clipboard.writeText(text).then(() => { called(b, TEXT.copied); b.replaceChildren(svg('<path d="M5 13l4.500 4.500L19 7"/>', 15)); setTimeout(head, 1400); }, e => console.error(e)), {}, svg('<path d="M9 9h11v11H9zM15 9V4H4v11h5"/>', 15)), TEXT.copy); return b; };
function head() {
  const sizes = called(el('div', {id: 'sizes', role: 'radiogroup'}, ...Object.keys(CELLS).map(k => button(() => { if (room !== 'map') return visit({...here, side: +k}); side = +k; head(); if (here) { const [lon, lat] = stereo.wgs(here.e, here.n); footprint(L.latLng(lat, lon)); } }, {role: 'radio', 'aria-checked': +k === side}, TEXT.sizes[k]))), TEXT.size);
  if (room === 'map') return $('place').replaceChildren(el('p', {}, TEXT.choose), sizes);
  if (!here) return; const {e, n} = here, [lon, lat] = stereo.wgs(e, n);
  $('place').replaceChildren(el('div', {class: 'headline'}, el('h1', {}, here.name || near([e, n]) || TEXT.title), button(() => enter('map'), {id: 'chart'}, svg('<path d="M3 6l6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500zM9 3.500V18M15 6v14.500"/>', 18, 24, 1.8), TEXT.map)),
    here.alt === undefined ? el('p', {}, '\u00a0') : el('p', {title: TEXT.about[source]}, [altitude(here.alt), TEXT.source[here.from || source]].join(', ')),
    el('dl', {}, el('dt', {}, TEXT.values.position), el('dd', {}, reading([e, n]), copier(`${e} ${n}`)), el('dt', {}, 'WGS 84'), el('dd', {}, `${num(lat, 5)}°  ${num(lon, 5)}°`, copier(`${lat.toFixed(6)}, ${lon.toFixed(6)}`))),
    sizes);
}
const BOOSTS = [1, 1.5, 2, 3, 4, 6, 8, 12];
function controls() {
  if (!stage || !stage.ground) return;
  const slide = (id, name, min, max, value, step, said, act) => { const out = el('output', {for: id}, said(value)), input = el('input', {id, type: 'range', min, max, step, value, on: {input: () => { out.textContent = said(+input.value); act(+input.value); }}}); return [el('label', {for: id}, name), input, out]; };
  const by = v => fill(TEXT.by, {x: num(v, v % 1 ? 1 : 0)}), lines = button(() => { stage.contours = !stage.contours; controls(); }, {role: 'switch', 'aria-pressed': stage.contours, 'aria-label': TEXT.contours});
  const held = $('ground').contains(document.activeElement) && document.activeElement.getAttribute('role') === 'radio', lights = called(el('div', {id: 'lights', role: 'radiogroup'}, ...[TEXT.standard, TEXT.hillshade, TEXT.many].map((name, k) => button(() => { stage.shade = k; controls(); }, {role: 'radio', 'aria-checked': k === stage.shade}, name))), TEXT.hillshade);
  $('ground').replaceChildren(lights, ...stage.shade === 1 ? slide('azimuth', TEXT.azimuth, 0, 360, stage.azimuth, 5, v => `${wind(v)} ${angle(v)}`, v => { stage.azimuth = v; }) : [], ...stage.shade ? slide('high', TEXT.high, 5, 90, stage.high, 1, angle, v => { stage.high = v; }) : [], ...slide('times', TEXT.times, 1, stage.steepest(), stage.times, 1, by, v => { stage.times = v; }), ...slide('boost', TEXT.boost, 0, BOOSTS.length - 1, BOOSTS.indexOf(stage.boost), 1, v => by(BOOSTS[v]), v => { stage.boost = BOOSTS[v]; }),
    ...slide('smooth', TEXT.smooth, 0, 4, smoothing, 1, v => TEXT.smooths[v], v => smooth(v)), el('label', {}, TEXT.contours), lines, el('output', {}, stage.contours ? fill(TEXT.every, {d: num(stage.step, stage.step < 1 ? 1 : 0)}) : ''));
  if (held) lights.querySelector('[aria-checked=true]').focus();
}
function smooth(v) { smoothing = v; const own = ++level; if (!v) return stage.smooth(null); setTimeout(() => { if (own === level) ask('soften', {level: v}).then(r => { if (own === level && stage.ground && r.z.length === stage.ground.z.length) stage.smooth(r.z); }, e => console.error(e)); }, 90); }

// what is said of a shape, for the page and the files: [name, text, number, unit]
const roughly = () => approximate ? '≈ ' : '', wind = a => TEXT.winds.split(' ')[Math.round(a / 22.5) % 16], metres = (v, d = 1) => v < 1000 ? fill(TEXT.metres, {d: num(v, d)}) : fill(TEXT.kilometres, {d: num(v / 1000, 3)}), ground = v => v < 1e4 ? fill(TEXT.squares, {d: num(v, v < 100 ? 1 : 0)}) : fill(TEXT.hectares, {d: num(v / 1e4, 2)}), fine = () => approximate ? 1 : 2, signed = v => { const h = +Math.abs(v).toFixed(fine()); return (h ? v < 0 ? '−' : '+' : '') + num(h, fine()) + ' m'; }, angle = a => fill(TEXT.degrees, {d: num(a, 0)});
function facts(s) {
  const g = stage.ground, V = TEXT.values, q = roughly(); if (!g || !near0(s)) return [];
  if (s.kind === 'point') { const h = shapes.height(g, ...s.at[0]) + g.low; return [[V.position, reading(s.at[0])], [V.altitude, q + num(h, approximate ? 0 : 2) + ' m', h, 'm']]; }
  if (s.kind === 'line') { const m = shapes.line(g, s.at); return [[V.length, metres(m.length), m.length, 'm'], [V.rise, q + signed(m.rise), m.rise, 'm'], [V.slope, `${q}${num(Math.abs(m.degrees), 1)}° (${fill(TEXT.percent, {d: num(Math.abs(m.slope), 1)})})`, Math.abs(m.degrees), '°'], [V.slant, metres(m.slant), m.slant, 'm'], [V.bearing, `${angle(m.bearing)} ${wind(m.bearing)}`, m.bearing, '°'], m.most && Math.abs(m.most.h) >= .05 && [m.most.h > 0 ? V.most : V.least, `${q}${num(Math.abs(m.most.h), fine())} m`, Math.abs(m.most.h), 'm']].filter(Boolean); }
  const m = shapes.area(g, s.at), out = [[V.area, ground(m.area), m.area, 'm²'], [V.round, metres(m.round), m.round, 'm'], [V.box, `${num(m.long, 1)} × ${num(m.wide, 1)} m`], m.long > 1.15 * m.wide && [V.axis, `${angle(m.bearing)} ${wind(m.bearing)}–${wind(m.bearing + 180)}`, m.bearing, '°']];
  if (m.cells && m.whole) { const up = m.above >= .03 * m.below, down = m.below >= .03 * m.above; out.push([V.altitude, `${q}${num(m.low, approximate ? 0 : 1)}–${num(m.high, approximate ? 0 : 1)} m`], up && [V.top, `${q}${num(m.top, fine())} m`, m.top, 'm'], down && [V.deep, `${q}${num(m.deep, fine())} m`, m.deep, 'm'], up && [V.above, q + fill(TEXT.cubes, {d: num(m.above, 0)}), m.above, 'm³'], down && [V.below, q + fill(TEXT.cubes, {d: num(m.below, 0)}), m.below, 'm³']); }
  return out.filter(Boolean);
}
const near0 = s => { const g = stage.ground, h = g.size * g.cell / 2; return s.at.every(([e, n]) => Math.abs(e - g.e) <= h && Math.abs(n - g.n) <= h); }, table = s => el('dl', {}, ...facts(s).flatMap(([k, v]) => [el('dt', [TEXT.values.top, TEXT.values.deep, TEXT.values.above, TEXT.values.below].includes(k) ? {title: TEXT.base} : {}, k), el('dd', {}, v)]));
function list() {
  if (!stage) return; const on = stage.chosen;
  $('drawn').replaceChildren(...stage.shapes.map(s => {
    const far = !stage.ground || !near0(s), mine = on === s, remove = called(button(() => stage.remove(s.id), {class: 'off'}, svg(CROSS, 15)), TEXT.remove);
    const name = mine ? el('input', {value: s.name, 'aria-label': TEXT.rename, on: {change: e => stage.rename(s.id, e.target.value), keydown: e => { if (e.key === 'Enter') e.target.blur(); }}}) : button(() => { if (far) { const p = s.at.reduce((t, q) => [t[0] + q[0] / s.at.length, t[1] + q[1] / s.at.length], [0, 0]); visit({e: Math.round(p[0]), n: Math.round(p[1]), side}).then(() => stage.choose(s.id)); } else stage.choose(s.id); }, {class: 'pick'}, svg(SIGNS[s.kind], 19), el('span', {}, s.name));
    return el('div', {class: [mine && 'on', far && 'far'].filter(Boolean).join(' ')}, el('div', {class: 'row'}, name, remove), mine && s.kind !== 'line' ? table(s) : null);
  }), button(() => pick.click(), {id: 'open'}, svg('<path d="M3 19V5h6l2 3h10v11z"/>', 18, 24, 1.8), TEXT.open));
  measure();
}
function measure() {                                          // the values of the chosen shape, as it is now
  const s = stage.chosen, line = !!s && s.kind === 'line' && s.at.length === 2 && !!stage.ground && near0(s); $('dock').hidden = !line || room === 'map';
  if (line) {
    const m = {...shapes.line(stage.ground, s.at), rough: approximate}; if (!$('dock').firstChild) $('dock').append(el('dl'), el('div', {class: 'chart'}, chart.sheet, el('small')), called(button(() => stage.choose(null), {}, svg(CROSS, 18)), TEXT.back));
    $('dock').firstChild.replaceChildren(...facts(s).map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v)))); chart.show(m); $('dock').querySelector('small').textContent = fill(TEXT.steep, {x: chart.steep});
  } else if (s) { const d = $('drawn').querySelector('.on dl'); if (d) d.replaceWith(table(s)); }
  files();
}

// ── files ──  where the heights are approximate, every file says so in its name, and there is no terrain model to take for a measured one
const title = () => here && (here.name || near([here.e, here.n])) || TEXT.title, stem = () => (here.name ? here.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() : `${TEXT.file}-e${here.e}-n${here.n}`) + (approximate ? '-' + TEXT.rough : '');
function give(data, type, end) { const a = el('a', {href: URL.createObjectURL(data instanceof Blob ? data : new Blob([data], {type})), download: `${stem()}.${end}`}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
const MAKE = {
  png() {
    const s = stage.chosen, line = s && s.kind === 'line' && !$('dock').hidden, more = line && {h: 1340 * chart.shape, draw: (c, w) => chart.paint(c, w)};
    const words = [title(), [`${TEXT.values.position}: ${reading([here.e, here.n])}`, altitude(here.alt), TEXT.source[here.from || source]].join(' · '), [fill(TEXT.times + ' ' + TEXT.by, {x: stage.times}), stage.boost > 1 && `${TEXT.boost} ${fill(TEXT.by, {x: num(stage.boost, stage.boost % 1 ? 1 : 0)})}`, stage.shade && fill(stage.shade === 1 ? TEXT.lit : TEXT.manifold, {a: angle(stage.azimuth), h: angle(stage.high)}), stage.contours && stage.view === 'lidar' && `${TEXT.contours} ${fill(TEXT.every, {d: num(stage.step, stage.step < 1 ? 1 : 0)})}`].filter(Boolean).join(' · ')];
    if (s) words.push(`${s.name}: ${facts(s).map(([k, v]) => `${k} ${v}`).join(' · ')}`); words.push($('credit').textContent);
    stage.picture(words, more).toBlob(b => give(b, 'image/png', 'png'), 'image/png');
  },
  geojson: () => give(shapes.geojson(stage.shapes, s => facts(s).map(([k, text, v, unit]) => [k, text, v, unit && text.startsWith('≈') ? '≈ ' + unit : unit])), 'application/geo+json', 'geojson'), kml: () => give(shapes.kml(stage.shapes, facts, title()), 'application/vnd.google-earth.kml+xml', 'kml'),
  dxf: () => give(shapes.dxf(stage.shapes, stage.ground, TEXT.tools), 'application/dxf', 'dxf'), csv: () => give(shapes.csv(stage.shapes, stage.ground, TEXT.columns.map((c, i) => approximate && i === 4 ? '≈ ' + c : c), (1.5).toLocaleString(TEXT.locale).includes(',')), 'text/csv', 'csv'),
  tif: () => give(shapes.tif(stage.ground), 'image/tiff', 'tif'), stl: () => give(shapes.stl(stage.ground, stage.up), 'model/stl', 'stl')
}, NEEDS = ['geojson', 'kml', 'dxf', 'csv'];
function files() {
  const box = $('files'), some = stage && stage.shapes.length; box.firstElementChild.textContent = TEXT.download;
  box.lastElementChild.replaceChildren(...Object.keys(MAKE).filter(k => k !== 'tif' || !approximate).map(k => { const b = button(() => { box.open = false; MAKE[k](); }, {}, TEXT.files[k]); b.disabled = NEEDS.includes(k) && !some; return b; }));
}
document.addEventListener('pointerdown', e => { if (!e.target.closest('#files')) $('files').open = false; });
$('files').addEventListener('keydown', e => { if (e.key === 'Escape' && $('files').open) { e.stopPropagation(); $('files').open = false; $('files').firstElementChild.focus(); } });
const pick = el('input', {type: 'file', accept: '.geojson,.json,.kml', multiple: '', on: {change: () => { bring([...pick.files]); pick.value = ''; }}});
async function bring(list) {
  for (const f of list) try {
    const got = shapes.opened(await f.text()); if (!got.length) throw new Error('empty'); const ids = got.map(s => stage.add({...s, name: s.name || f.name.replace(/\.\w+$/, '')}));
    const all = got.flatMap(s => s.at), [e, n] = [0, 1].map(k => Math.round((Math.min(...all.map(p => p[k])) + Math.max(...all.map(p => p[k]))) / 2)), wide = Math.max(...[0, 1].map(k => Math.max(...all.map(p => p[k])) - Math.min(...all.map(p => p[k]))));
    await visit({e, n, side: [250, 500, 1000, 2000].find(s => s >= wide * 1.15) || 2000, name: got.length === 1 ? got[0].name : ''}); stage.choose(ids[0]);
  } catch (e) { console.error(e); note(fill(TEXT.unread, {file: f.name}), {alarm: true}); }
}
app.addEventListener('dragover', e => e.preventDefault()); app.addEventListener('drop', e => { e.preventDefault(); if (stage && e.dataTransfer.files.length) bring([...e.dataTransfer.files]); });

// ── the map on which a place is chosen ──
let map = null, layers = null, frame = null, towns = null; const names = fetch('names.json').then(r => r.json()).then(d => { towns = d.places.split(';').map(p => { const [name, lat, lon] = p.split(','); return [name, 43 + lat / 1e3, 20 + lon / 1e3]; }); if (here && !here.name) head(); return d; }).catch(e => console.error(e));
function near([e, n]) {                                        // how far from the nearest village, and which way
  if (!towns) return ''; const [lon, lat] = stereo.wgs(e, n); let best = null, least = 1e9; for (const t of towns) { const d = Math.hypot((t[1] - lat) * 111.2, (t[2] - lon) * 78); if (d < least) { least = d; best = t; } }
  const at = stereo.grid(best[2], best[1]), km = shapes.gone(at, [e, n]) / 1000; return km < .5 ? best[0] : km < 25 ? fill(TEXT.from, {d: num(km, 1), way: wind(shapes.bearing(at, [e, n])), name: best[0]}) : '';
}
function chartMap() {
  if (!map) {
    map = L.map('map', {zoomControl: false, attributionControl: false, doubleClickZoom: false, maxZoom: 19, zoomSnap: .5}).fitBounds([[43.6, 20.2], [48.3, 29.8]]);
    L.control.attribution({prefix: false, position: 'bottomright'}).addTo(map); L.control.scale({imperial: false, position: 'bottomleft'}).addTo(map); map.createPane('names').style.zIndex = 410;
    const Ground = L.GridLayer.extend({createTile(at, done) { const c = L.DomUtil.create('canvas', 'leaflet-tile'); c.width = c.height = 256; ask('square', {z: at.z, x: at.x, y: at.y}).then(r => { c.getContext('2d').putImageData(new ImageData(r.picture, 256, 256), 0, 0); done(null, c); }, e => { console.error(e); done(e, c); }); return c; }});
    layers = {lidar: new Ground({minZoom: 5, maxZoom: 19, maxNativeZoom: 17, updateWhenIdle: true, attribution: TEXT['base map']}), satellite: L.tileLayer('', {maxZoom: 19, maxNativeZoom: SATELLITE.deepest, attribution: SATELLITE.linked})}; layers.satellite.getTileUrl = c => SATELLITE.address(c.z, c.x, c.y);
    names.then(d => d && labelled(map, d, 'names'));
    map.on('mousemove', e => footprint(e.latlng)).on('mouseout', () => { if (frame) { frame.remove(); frame = null; } }).on('click', e => { const [a, b] = stereo.grid(e.latlng.lng, e.latlng.lat).map(Math.round); visit({e: a, n: b}); });
  }
  map.invalidateSize({animate: false}); Object.entries(layers).forEach(([k, l]) => { k === mapView ? l.addTo(map) : l.remove(); });
  if (here) { const [lon, lat] = stereo.wgs(here.e, here.n); map.setView([lat, lon], Math.max(map.getZoom(), 14), {animate: false}); footprint(L.latLng(lat, lon)); }
}
function footprint(at) { const [e, n] = stereo.grid(at.lng, at.lat), h = side / 2, ring = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => stereo.wgs(e + a, n + b).reverse()); if (frame) frame.setLatLngs(ring); else frame = L.polygon(ring, {color: '#1f282d', weight: 2, fillColor: '#ffe100', fillOpacity: .07, interactive: false}).addTo(map); }
function labelled(map, {counts, places}, pane) {              // the names of towns and villages, as many as there is room for (as in the scanner)
  const up = new Map(), all = places.split(';').map(p => { const [name, lat, lon] = p.split(','); return [name, 43 + lat / 1e3, 20 + lon / 1e3]; });
  function lay() {
    const zoom = map.getZoom(), most = zoom < 7.75 ? counts[0] : zoom < 9.75 ? counts[1] : all.length, sight = map.getBounds().pad(.05), taken = [], want = new Map();
    for (let i = 0; i < most && taken.length < 80; i++) { const [name, lat, lon] = all[i]; if (!sight.contains([lat, lon])) continue; const {x, y} = map.latLngToLayerPoint([lat, lon]), w = 14 + 4 * name.length; if (taken.some(([a, b, v]) => Math.abs(a - x) < v + w && Math.abs(b - y) < 30)) continue; taken.push([x, y, w]); want.set(i, name); }
    up.forEach((m, i) => { if (!want.has(i)) { m.remove(); up.delete(i); } });
    want.forEach((name, i) => { if (up.has(i)) return; const text = document.createElement('span'); text.textContent = name; up.set(i, L.marker(all[i].slice(1), {pane, interactive: false, keyboard: false, icon: L.divIcon({className: 'name ' + (i < counts[0] ? 'seat' : i < counts[1] ? 'town' : 'village'), iconSize: [0, 0], html: text})}).addTo(map)); });
  }
  map.on('moveend', lay); lay();
}
$('shut').append(svg(CROSS, 20)); label(() => called($('shut'), TEXT.back)); $('shut').addEventListener('click', () => { note(''); enter('site'); stage.draw(); list(); });

// ── finding a place ──
// 44.0512, 23.5220; 44°03'04.3"N 23°31'19.2"E; Stereo 70 in either order, or with its letters. Gives the places that the numbers may stand for.
function coordinates(q) {
  if (!/^[\d\s.,;:°'"′″’”NnEeXxYy=-]+$/.test(q)) return null;
  const n = (q.includes('.') ? q.match(/\d+(\.\d+)?/g) : q.match(/\d+(,\d+)?/g) || []).map(v => parseFloat(v.replace(',', '.'))), [a, b] = n.length === 6 ? [n[0] + n[1] / 60 + n[2] / 3600, n[3] + n[4] / 60 + n[5] / 3600] : n.length === 4 ? [n[0] + n[1] / 60, n[2] + n[3] / 60] : n.length === 2 ? n : [];
  const inside = ([e, m]) => { const [lon, lat] = stereo.wgs(e, m); return lon > 20.2 && lon < 29.8 && lat > 43.6 && lat < 48.3 && e > 1.2e5 && e < 8.9e5 && m > 2.3e5 && m < 7.6e5; };
  if (a > 1e5 && b > 1e5) { const ways = /^[^\d]*[xXnN]/.test(q) ? [[b, a]] : /^[^\d]*[yYeE]/.test(q) ? [[a, b]] : [[a, b], [b, a]], good = ways.filter(inside); return good.length ? good : 'outside'; }
  return a > 43 && a < 49 && b > 20 && b < 30 ? [stereo.grid(b, a)] : b > 43 && b < 49 && a > 20 && a < 30 ? [stereo.grid(a, b)] : n.length >= 2 ? 'outside' : null;
}
label(() => { $('name').placeholder = TEXT.place; $('name').setAttribute('aria-label', TEXT.place); $('find').lastElementChild.textContent = TEXT.find; });
let searches = 0;
$('find').addEventListener('submit', async e => {
  e.preventDefault(); const q = $('name').value.trim(), own = ++searches, found = $('found'); if (!q) return; found.hidden = true; note(''); const at = coordinates(q); $('name').blur();
  if (at === 'outside') return note(TEXT.outside, {alarm: true}); if (at) { const all = at.map(([e, n]) => ({e: Math.round(e), n: Math.round(n)})); if (all.length === 1) return visit(all[0]); found.replaceChildren(...all.map(p => button(() => visit(p), {}, near([p.e, p.n]), el('span', {}, reading([p.e, p.n]))))); found.hidden = false; return; }
  let places; try { places = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=15&addressdetails=1&countrycodes=ro&q=' + encodeURIComponent(q), {referrerPolicy: 'strict-origin-when-cross-origin'})).json(); } catch (err) { console.error(err); if (own === searches) { enter('map'); note(TEXT.searchDown, {alarm: true}); } return; }
  if (own !== searches) return; const land = places.filter(r => ['place', 'boundary', 'natural', 'historic'].includes(r.class) && r.addresstype !== 'county'), once = new Map();
  (land.length ? land : places).forEach(r => { const a = r.address || {}, name = r.name || r.display_name.split(',')[0], where = [...new Set([a.municipality || a.town || a.city || a.village, a.county])].filter(v => v && v !== name).join(', '); if (!once.has(name + where)) once.set(name + where, {name, where, at: [+r.lat, +r.lon]}); });
  const all = [...once.values()]; if (!all.length) return note(fill(TEXT.notFound, {q}), {alarm: true});
  const go = p => { found.hidden = true; enter('map'); map.setView(p.at, 14.5, {animate: false}); footprint(L.latLng(p.at)); };      // the village is not the site: the place is shown on the map, to be chosen there
  if (all.length === 1) return go(all[0]); found.replaceChildren(...all.slice(0, 8).map(p => button(() => go(p), {}, p.name, el('span', {}, p.where)))); found.hidden = false;
});

// ── languages ──  a name that the page gave, and nobody changed, follows the language
const named = s => { for (const w of Object.values(WORDS)) { const [a, b] = w.names[s.kind].split('{n}'), n = s.name.slice(a.length, s.name.length - b.length); if (/^\d+$/.test(n) && s.name === a + n + b) return fill(TEXT.names[s.kind], {n}); } return s.name; };
function speak(k) { lang = k; store('language', k); Object.assign(TEXT, WORDS[k]); document.documentElement.lang = k; document.title = TEXT.title; if (stage && stage.shapes.length) { stage.shapes.forEach(s => { s.name = named(s); }); store('shapes', JSON.stringify(stage.shapes)); } labels.forEach(write => write()); years.refresh(); dress(); head(); controls(); list(); credit(); if (stage) { stage.canvas.setAttribute('aria-label', TEXT.scene); stage.redraw(); } if (layers) { layers.lidar.options.attribution = TEXT['base map']; } }
speak(lang);

if (stage) {
  try { const kept = JSON.parse(store('shapes') || '[]'); if (kept.length) stage.shapes = kept.map(s => ({...s, name: named(s)})); } catch (e) { console.error(e); }
  const e = +address.get('e'), n = +address.get('n'), start = e > 1e5 && n > 1e5 ? {e, n, name: address.get('name') || '', side: +address.get('size') || START.side} : START; visit({...start});
}
window.site3d = {get stage() { return stage; }, visit, ask};    // for the page that will hold it
})();
