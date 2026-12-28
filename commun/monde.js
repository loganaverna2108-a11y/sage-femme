// Le monde peint : pièce, personnages, déplacements, caméra. Partagé par les deux jeux.
import { $, panelOpen, watchPanel, toast } from './ui.js';
import { ROOMS, roomImage } from './personnages.js';
import { art } from './objets.js';
import { sound, toggleSound, isMuted } from './audio.js';

const W = 864, H = 1536, REACH = 125;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const canvas = $('#scene'), ctx = canvas.getContext('2d');

export const world = {
  busy: false, started: false, time: 0,
  hero: { x: 432, y: 1100, h: 205, flip: false, walk: 0, moving: false, sheet: null, joy: 0 },
  actors: [],   // personnages { sheet, x, y, h } et objets { image, x, y, h }
  spots: [],    // endroits où agir { x, y, verb, run, goal, label, reach, top }
  onHud() {},   // le jeu écrit ici ses compteurs
};
const hero = world.hero;
let room = null, view = { w: 1, h: 1, dpr: 1 }, scale = 1, cam = { x: 432, y: 900 }, wide = false, snap = true, focus = null, panelSize = null;
let path = [], act = null, stick = null, keys = new Set(), near = null, ping = null, blurred = null, flying = [], motes = [];

/* ---------- pièce ---------- */
export function setRoom(name, { rules = [], light = null, solids = [] } = {}) {
  const base = ROOMS[name];
  room = { name, image: roomImage(name, rules), bounds: base.bounds, solids: [...base.solids, ...solids], light };
  world.actors = []; world.spots = []; path = []; act = null; focus = null; flying = []; snap = true;
  blurred = document.createElement('canvas'); blurred.width = 12; blurred.height = 21;
  blurred.getContext('2d').drawImage(room.image, 0, 0, 12, 21);
  motes = Array.from({ length: calm ? 0 : 16 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 0.5 + Math.random(), a: Math.random() * 7 }));
  hud();
}
export function placeHero(x, y, flip = false) { Object.assign(hero, { x, y, flip, walk: 0 }); path = []; glide = null; snap = true; }
export function setGoal(spot) {
  world.spots = world.spots.filter(s => !s.goal);
  if (spot) world.spots.push({ reach: REACH, top: 230, ...spot, goal: true });
  hud();
}
export const goal = () => world.spots.find(s => s.goal);
export function lookAt(x, y, zoom = 1.45) { focus = x === null || x === undefined ? null : { x, y, zoom }; }

function hud() {
  const g = goal();
  $('#hud').hidden = !world.started || world.busy;
  $('#goal').hidden = !g?.label || world.busy || panelOpen() || !world.started;
  if (g?.label) $('#goal span').textContent = g.label;
  world.onHud();
}
export const refresh = hud;

/* ---------- déplacements ---------- */
const RX = 26, RY = 12;
function blocked(x, y) {
  const b = room.bounds;
  if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return true;
  if (room.solids.some(s => x > s[0] - RX && x < s[0] + s[2] + RX && y > s[1] - RY && y < s[1] + s[3] + RY)) return true;
  return world.actors.some(a => a.solid && Math.abs(x - a.x) < a.solid + RX * 0.6 && Math.abs(y - a.y) < 26);
}
function clear(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 9);
  for (let i = 1; i <= n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
  return true;
}
const CELL = 24, NX = W / CELL, NY = H / CELL, cell = i => ({ x: (i % NX + 0.5) * CELL, y: (Math.floor(i / NX) + 0.5) * CELL });
// Plus court chemin jusqu'à « reach » du but, ou jusqu'au point le plus proche.
export function findPath(to, reach) {
  let start = -1, best = Infinity;
  for (let i = 0; i < NX * NY; i++) { const p = cell(i), d = Math.hypot(p.x - hero.x, p.y - hero.y); if (d < best && !blocked(p.x, p.y)) { best = d; start = i; } }
  if (start < 0) return [];
  const prev = new Int32Array(NX * NY).fill(-1), queue = [start];
  prev[start] = start;
  let end = start, endD = Infinity;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], p = cell(i), d = Math.hypot(p.x - to.x, p.y - to.y);
    if (d < endD - 0.01) { endD = d; end = i; if (d < reach) break; }
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cx = i % NX + ax, cy = Math.floor(i / NX) + ay, j = cy * NX + cx;
      if (cx < 0 || cy < 0 || cx >= NX || cy >= NY || prev[j] >= 0) continue;
      const c = cell(j);
      if (blocked(c.x, c.y)) continue;
      prev[j] = i; queue.push(j);
    }
  }
  const line = [];
  for (let i = end; i !== start; i = prev[i]) line.unshift(cell(i));
  if (reach < 20 && !blocked(to.x, to.y)) line.push({ x: to.x, y: to.y });
  const out = [];
  let at = { x: hero.x, y: hero.y };
  for (let i = 0; i < line.length;) { let j = line.length - 1; while (j > i && !clear(at, line[j])) j--; out.push(line[j]); at = line[j]; i = j + 1; }
  return out;
}
const reachOf = s => s.reach ?? REACH;
// stand : la sage-femme se place à côté de la personne, pas devant
const standOf = s => {
  if (!s.stand) return s;
  const side = hero.x > s.x ? 1 : -1, at = k => ({ x: s.x + s.stand * k, y: s.y + 14 });
  return blocked(at(side).x, at(side).y) ? at(-side) : at(side);
};
let glide = null;
const distance = s => Math.hypot(hero.x - s.x, (hero.y - s.y) * 1.15);
export function goTo(spot) {
  if (distance(spot) < reachOf(spot)) { use(spot); return; }
  path = findPath(standOf(spot), spot.stand ? 14 : reachOf(spot) * 0.72); act = spot;
}
function use(spot) {
  if (!free()) return;
  path = []; act = null; stop();
  if (spot.stand) glide = standOf(spot);
  if (Math.abs(spot.x - hero.x) > 20) hero.flip = spot.x < hero.x;
  sound('tap'); spot.run();
}
const free = () => world.started && !world.busy && !panelOpen() && !!room;
function stop() { stick = null; $('#stick').hidden = true; }

const toWorld = e => ({ x: (e.clientX - view.ox) / scale, y: (e.clientY - view.oy) / scale });
canvas.addEventListener('pointerdown', e => {
  if (!free() || stick || e.button > 0) return;
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, dx: 0, dy: 0 };
  try { canvas.setPointerCapture(e.pointerId); } catch { /* pointeur déjà parti */ }
});
canvas.addEventListener('pointermove', e => {
  if (stick?.id !== e.pointerId) return;
  const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy);
  if (!stick.moved && d < 12) return;
  if (!stick.moved) { stick.moved = true; path = []; act = null; const el = $('#stick'); el.hidden = false; el.style.left = `${stick.x}px`; el.style.top = `${stick.y}px`; }
  const k = Math.min(1, 46 / d);
  stick.dx = dx * k / 46; stick.dy = dy * k / 46;
  $('#stick i').style.transform = `translate(${dx * k}px, ${dy * k}px)`;
});
const release = e => {
  if (stick?.id !== e.pointerId) return;
  const tap = !stick.moved && e.type === 'pointerup' && performance.now() - stick.t < 500;
  stop();
  if (!tap || !free()) return;
  const p = toWorld(e), hit = world.spots.filter(s => Math.abs(p.x - s.x) < 78 && p.y < s.y + 40 && p.y > s.y - (s.top || 200) - 30).sort((a, b) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(p.x - b.x, p.y - b.y))[0];
  if (hit) { goTo(hit); return; }
  path = findPath(p, 14); act = null;
  if (path.length) ping = { ...path[path.length - 1], t: 0 };
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
addEventListener('contextmenu', e => { if (!['INPUT', 'IMG'].includes(e.target.tagName)) e.preventDefault(); });
addEventListener('blur', () => { keys.clear(); stop(); });
const MOVES = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || !free()) return;
  if (MOVES[e.code]) { keys.add(e.code); path = []; act = null; if (e.code.startsWith('Arrow')) e.preventDefault(); }
  if (e.repeat || (e.target.tagName === 'BUTTON' && e.code !== 'KeyE')) return;
  if (['KeyE', 'Enter', 'Space'].includes(e.code) && near) { e.preventDefault(); use(near); }
});
addEventListener('keyup', e => keys.delete(e.code));
$('#act').onclick = () => near && use(near);
$('#goal').onclick = () => goal() && goTo(goal());
$('#mute').classList.toggle('muted', isMuted());
$('#mute').onclick = () => { const m = toggleSound(); $('#mute').classList.toggle('muted', m); $('#mute').setAttribute('aria-label', m ? 'Remettre le son' : 'Couper le son'); };
watchPanel(size => { panelSize = size; if (size) { stop(); keys.clear(); path = []; act = null; } else focus = null; hud(); });

/* ---------- petits effets ---------- */
const COLORS = ['#f58fb0', '#ffd069', '#c3a5ee', '#8fd3e8', '#ffb7cb'];
export function hearts(x, y, n = 16) {
  for (let i = 0; i < (calm ? 5 : n); i++) flying.push({ x, y, vx: (Math.random() - 0.5) * 340, vy: -120 - Math.random() * 300, life: 1.4 + Math.random() * 0.9, s: 9 + Math.random() * 12, r: Math.random() - 0.5, c: COLORS[i % 5] });
}
function heartPath(s) { ctx.beginPath(); ctx.moveTo(0, s); ctx.bezierCurveTo(-1.8 * s, -0.1 * s, -0.9 * s, -1.4 * s, 0, -0.4 * s); ctx.bezierCurveTo(0.9 * s, -1.4 * s, 1.8 * s, -0.1 * s, 0, s); }

/* ---------- voyage dans le temps ---------- */
export const wait = ms => new Promise(r => setTimeout(r, ms));
let shownYear = 2026;
export async function travel(year, label, build) {
  if (world.busy) return;
  world.busy = true; stop(); keys.clear(); path = []; act = null; hud();
  const w = $('#warp'), b = w.querySelector('b'), from = shownYear;
  w.classList.remove('out'); w.hidden = false; b.textContent = from; w.querySelector('span').textContent = label;
  sound('travel');
  await wait(340);
  build();
  const t0 = performance.now(), length = calm ? 400 : 1300;
  for (let t = 0; t < 1;) { await wait(30); t = Math.min(1, (performance.now() - t0) / length); b.textContent = Math.round(from + (year - from) * (1 - (1 - t) ** 3)); }
  shownYear = year;
  await wait(350);
  w.classList.add('out'); world.busy = false; hud();
  await wait(500);
  if (!world.busy) w.hidden = true;
}

/* ---------- dessin ---------- */
function drawPerson(p, t) {
  const s = p.sheet, h = p.h, w = h * s.w / s.h, step = p.walk || 0, moving = !!p.moving || (p === hero && !!glide);
  const lift = moving ? Math.abs(Math.sin(step)) * h * 0.022 : 0, joy = p.joy > 0 ? Math.abs(Math.sin(p.joy * 8)) * h * 0.07 : 0;
  const breath = Math.sin(t * 2.1 + p.x) * 0.007 * (p.puff ? 1 + p.puff * 3 : 1), cut = Math.round(s.h * s.hem), foot = h * (1 - s.hem);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = '#5b466338';
  ctx.beginPath(); ctx.ellipse(0, -3, w * 0.46 * (1 - joy / h), h * 0.045, 0, 0, 7); ctx.fill();
  ctx.scale(p.flip ? -1 : 1, 1);
  // les pieds, l'un après l'autre
  for (const side of [0, 1]) {
    const up = moving ? Math.max(0, Math.sin(step + side * Math.PI)) * h * 0.03 : 0;
    ctx.drawImage(s.canvas, side * s.w / 2, cut - s.h * 0.02, s.w / 2, s.h - cut + s.h * 0.02, (side - 1) * w / 2, -foot - h * 0.02 - up - joy, w / 2, foot + h * 0.02);
  }
  ctx.translate(0, -foot - lift - joy);
  ctx.rotate(moving ? Math.sin(step) * 0.028 : Math.sin(t * 1.1 + p.x) * 0.004);
  ctx.scale(1 - breath * 0.4, 1 + breath);
  const top = -h * s.hem;
  ctx.drawImage(s.canvas, 0, 0, s.w, cut, -w / 2, top, w, h * s.hem);
  if ((t + p.x * 0.013) % 3.9 < 0.14) for (const [x, y] of s.eyes) {
    const ex = (x - 0.5) * w, ey = top + y * h, r = w * 0.092;
    ctx.fillStyle = s.lid; ctx.beginPath(); ctx.ellipse(ex, ey, r, r * 1.16, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b4433'; ctx.lineWidth = w * 0.02; ctx.beginPath(); ctx.arc(ex, ey - r * 0.1, r * 0.8, 0.35, Math.PI - 0.35); ctx.stroke();
  }
  if (p.baby) {
    const b = h * 0.34, bx = (s.belly[0] - 0.5) * w, by = top + s.belly[1] * h;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.42 + Math.sin(t * 1.3) * 0.05); ctx.drawImage(art('bebe'), -b / 2, -b / 2, b, b); ctx.restore();
  }
  ctx.restore();
}
function drawActor(a, t) {
  if (a.sheet) { drawPerson(a, t); return; }
  const w = a.w || a.h, up = a.float ? Math.sin(t * 2 + a.x) * 5 : 0;
  if (!a.image.complete || !a.image.naturalWidth) return;
  if (a.shadow !== false) { ctx.fillStyle = '#5b466330'; ctx.beginPath(); ctx.ellipse(a.x, a.y - 3, w * 0.42, w * 0.1, 0, 0, 7); ctx.fill(); }
  ctx.drawImage(a.image, a.x - w / 2, a.y - a.h - (a.up || 0) - up, w, a.h);
  if (a.text) {
    ctx.font = '700 27px Baloo'; ctx.textAlign = 'center';
    const tw = ctx.measureText(a.text).width + 22;
    ctx.fillStyle = '#fffaf5'; ctx.strokeStyle = '#d9a5b8'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(a.x - tw / 2, a.y - 14, tw, 34, 17); ctx.fill(); ctx.stroke();
    ctx.fillStyle = a.dim ? '#7d6685' : '#8d3862'; ctx.fillText(a.text, a.x, a.y + 12);
  }
}
function drawGoal(s, t) {
  const y = s.y - s.top - 26 + Math.sin(t * 3) * 7;
  ctx.save();
  ctx.strokeStyle = '#ffd069'; ctx.lineWidth = 5; ctx.globalAlpha = 0.55 + Math.sin(t * 3) * 0.25;
  ctx.beginPath(); ctx.ellipse(s.x, s.y - 2, 56 + Math.sin(t * 3) * 5, 18, 0, 0, 7); ctx.stroke();
  ctx.globalAlpha = 1; ctx.translate(s.x, y);
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#7a5238'; ctx.lineWidth = 4; ctx.fillStyle = '#ffd069';
  ctx.beginPath(); ctx.moveTo(-18, -20); ctx.quadraticCurveTo(0, -28, 18, -20); ctx.lineTo(3, 10); ctx.quadraticCurveTo(0, 14, -3, 10); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.restore();
}
function resize() {
  view.w = innerWidth; view.h = innerHeight; view.dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = view.w * view.dpr; canvas.height = view.h * view.dpr;
  wide = view.w >= view.h; snap = true;
}
addEventListener('resize', resize);

function moveCamera(dt) {
  // rectangle laissé libre par la fenêtre ouverte
  const box = panelSize === 'dialogue' ? $('#panel').getBoundingClientRect() : null;
  let L = 0, R = view.w, T = 0, B = view.h, want, zoom = 1;
  if (box) { if (wide) R = Math.max(view.w * 0.35, box.left - 12); else B = Math.max(view.h * 0.3, box.top + 20); }
  if (!world.started && wide) L = view.w * 0.34;
  const f = panelSize === 'grand' ? null : focus;
  want = wide ? Math.max(view.h / clamp(view.h * 1.25, 760, 1050), 0.4) : Math.max(view.w / W, view.h / H);
  if (wide && view.w * 0.62 > W * want) want = Math.min(view.w * 0.62 / W, view.h / 760);
  if (f) zoom = f.zoom * (wide ? 0.85 : 1);
  const l = snap ? 1e4 : 4.5;
  scale = damp(scale, want * zoom, l, dt);
  const aim = f || { x: hero.x, y: hero.y - 90 }, fw = (R - L) / scale, fh = (B - T) / scale;
  const cx = fw >= W ? W / 2 : clamp(aim.x, fw / 2, W - fw / 2), cy = fh >= H ? H / 2 : clamp(aim.y, fh / 2, H - fh / 2);
  view.mx = damp(view.mx ?? 0, (L + R) / 2, l, dt); view.my = damp(view.my ?? 0, (T + B) / 2, l, dt);
  cam.x = damp(cam.x, cx, l, dt); cam.y = damp(cam.y, cy, l, dt);
  view.ox = view.mx - cam.x * scale; view.oy = view.my - cam.y * scale;
  snap = false;
}
function draw(t) {
  const d = view.dpr;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.fillStyle = '#eadff5'; ctx.fillRect(0, 0, view.w, view.h);
  if (!room) return;
  if (view.ox > 0 || view.oy > 0 || view.ox + W * scale < view.w || view.oy + H * scale < view.h) { // bords : la même pièce, floue
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(blurred, -view.w * 0.1, -view.h * 0.6, view.w * 1.2, view.h * 2.2);
    ctx.fillStyle = '#fdeaf159'; ctx.fillRect(0, 0, view.w, view.h);
    ctx.fillStyle = '#5b46632e'; ctx.fillRect(view.ox - 7, view.oy - 7, W * scale + 14, H * scale + 14);
  }
  ctx.setTransform(d * scale, 0, 0, d * scale, d * view.ox, d * view.oy);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  ctx.drawImage(room.image, 0, 0, W, H);
  if (room.name === 'hub') { // la machine respire
    const a = 0.2 + Math.sin(t * 1.7) * 0.12, g = ctx.createRadialGradient(432, 558, 6, 432, 558, 120);
    g.addColorStop(0, `rgba(255,250,215,${a * 2})`); g.addColorStop(1, 'rgba(200,170,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(432, 558, 120, 0, 7); ctx.fill();
  }
  const g = goal();
  if (ping) { ctx.globalAlpha = Math.max(0, 1 - ping.t); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(ping.x, ping.y, 14 + ping.t * 34, 6 + ping.t * 14, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  const list = [...world.actors, ...(hero.sheet && !hero.hidden ? [hero] : [])].sort((a, b) => (a.z ?? a.y) - (b.z ?? b.y));
  for (const a of list) drawActor(a, t);
  if (room.light) {
    const { tint, lamps = [] } = room.light;
    if (tint) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
    ctx.globalCompositeOperation = 'screen';
    for (const [x, y, r, color] of lamps) {
      const k = r * (1 + Math.sin(t * 9 + x) * 0.012 + Math.sin(t * 5.3) * 0.015), q = ctx.createRadialGradient(x, y, 4, x, y, k);
      q.addColorStop(0, color); q.addColorStop(1, '#0000'); ctx.fillStyle = q; ctx.fillRect(x - k, y - k, k * 2, k * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  for (const m of motes) { // pétales sur la place, poussière dorée dans les pièces
    ctx.save(); ctx.translate(m.x, m.y);
    if (room.name === 'hub') { ctx.rotate(m.a); ctx.globalAlpha = 0.8; ctx.fillStyle = '#f7b3c9'; ctx.beginPath(); ctx.ellipse(0, 0, 9 * m.s, 5 * m.s, 0, 0, 7); }
    else { ctx.globalAlpha = 0.28 + Math.sin(m.a * 2) * 0.2; ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(0, 0, 3.4 * m.s, 0, 7); }
    ctx.fill(); ctx.restore();
  }
  if (g && free()) drawGoal(g, t);
  for (const f of flying) { ctx.save(); ctx.globalAlpha = Math.min(1, f.life * 2); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.fillStyle = f.c; heartPath(f.s); ctx.fill(); ctx.restore(); }
  ctx.restore();
}

export function advance(dt) {
  if (!room) return;
  world.time += dt;
  let dx = 0, dy = 0, left = Infinity; // left : ne jamais dépasser le point visé, même à 10 images par seconde
  if (free()) {
    for (const k of keys) { dx += MOVES[k][0]; dy += MOVES[k][1]; }
    if (stick?.moved) { dx = stick.dx; dy = stick.dy; }
    if (!dx && !dy && path.length) {
      const p = path[0], d = Math.hypot(p.x - hero.x, p.y - hero.y);
      if (d < 7) path.shift(); else { dx = (p.x - hero.x) / d; dy = (p.y - hero.y) / d; left = d; }
    }
  }
  const force = Math.min(1, Math.hypot(dx, dy));
  hero.moving = force > 0.12;
  if (hero.moving) glide = null;
  if (glide) {
    const gx = glide.x - hero.x, gy = glide.y - hero.y, gd = Math.hypot(gx, gy), v = Math.min(gd, 300 * dt);
    if (gd < 3) { glide = null; const g = goal(); if (g) hero.flip = g.x < hero.x; } else { hero.x += gx / gd * v; hero.y += gy / gd * v; hero.walk += dt * 10; }
  }
  if (hero.moving) {
    const n = Math.hypot(dx, dy), v = Math.min(left, 345 * Math.max(0.5, force) * dt), ox = hero.x, oy = hero.y, stuck = blocked(ox, oy);
    const nx = ox + dx / n * v, ny = oy + dy / n * v;
    if (stuck || !blocked(nx, oy)) hero.x = nx;
    if (stuck || !blocked(hero.x, ny)) hero.y = ny;
    hero.x = clamp(hero.x, room.bounds[0], room.bounds[2]); hero.y = clamp(hero.y, room.bounds[1], room.bounds[3]);
    if (path.length && Math.hypot(hero.x - ox, hero.y - oy) < v * 0.12) path = [];
    if (Math.abs(dx) > 0.15) hero.flip = dx < 0;
    hero.walk += dt * 11 * Math.max(0.6, force);
  }
  if (act && !path.length && free()) { const s = act; act = null; if (distance(s) < reachOf(s) + 12) use(s); }
  for (const p of [hero, ...world.actors]) if (p.joy > 0) p.joy = Math.max(0, p.joy - dt);
  near = free() ? world.spots.filter(s => distance(s) < reachOf(s)).sort((a, b) => (b.goal ? 1 : 0) - (a.goal ? 1 : 0) || distance(a) - distance(b))[0] || null : null;
  const button = $('#act');
  if (button.hidden !== !near) button.hidden = !near;
  if (near && button.textContent !== near.verb) button.textContent = near.verb;
  if (ping && (ping.t += dt * 2) > 1) ping = null;
  for (const f of flying) { f.life -= dt; f.vy += 260 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - dt * 0.8; }
  flying = flying.filter(f => f.life > 0);
  for (const m of motes) { m.a += dt * 0.6; m.x += (Math.sin(m.a) * 14 + (room.name === 'hub' ? 16 : 2)) * dt; m.y += (room.name === 'hub' ? 34 : -7) * m.s * dt; if (m.y > H) m.y = 0; if (m.y < 0) m.y = H; if (m.x > W) m.x = 0; }
  world.onFrame?.(dt);
  moveCamera(dt);
}
let last = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
  last = now;
  advance(dt); draw(world.time);
  requestAnimationFrame(frame);
}
export function start() { resize(); requestAnimationFrame(frame); }

// Écran d'accueil → jeu
export function leaveTitle(then) {
  const t = $('#title');
  t.style.opacity = 0; t.style.pointerEvents = 'none';
  setTimeout(() => { t.hidden = true; world.started = true; then(); hud(); }, 420);
}
export const tip = () => toast('Touchez le sol pour marcher, ou glissez le doigt');

if (new URLSearchParams(location.search).has('test')) window.monde = { world, advance, draw: () => draw(world.time), goTo, goal, findPath, blocked, room: () => room, hero };
