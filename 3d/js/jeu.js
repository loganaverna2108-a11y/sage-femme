// Midwife Through Time : le déroulement du jeu, les déplacements et la caméra.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
import { RoomEnvironment } from '../lib/environments/RoomEnvironment.js';
import { EPOCHS, NOW, CONTRACTION, HELP, COMPLICATIONS_BEFORE, COMPLICATIONS_AFTER, CARE, BADGES } from './data.js';
import { ROOM, BED, MOTHER, buildEpoch, buildHub, buildTool } from './decor.js';
import { buildMother, buildCap } from './gens.js';
import { kit, glow } from './kit.js';
import { $, h, button, panel, hidePanel, panelOpen, watchPanel, question, shuffle, toast } from './ui.js';
import { startAudio, toggleSound, isMuted, sound } from './audio.js';
import { drawDiploma } from './diplome.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const damp = THREE.MathUtils.damp;

/* ---------- sauvegarde ---------- */
const SAVE_KEY = 'midwife-through-time-2';
let save = { name: '', scores: [], date: '' };
try {
  const old = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (old && Array.isArray(old.scores)) save = { name: String(old.name || ''), scores: old.scores.slice(0, 8).map(Number), date: String(old.date || '') };
} catch { /* sauvegarde illisible : nouvelle partie */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* navigation privée */ } };
const total = () => save.scores.reduce((a, b) => a + b, 0);
const starsOf = score => (score >= 110 ? 3 : score >= 80 ? 2 : 1);
const starRow = (n, big) => h('div', { class: `stars${big ? ' big' : ''}`, role: 'img', 'aria-label': `${n} étoiles sur 3` }, '★'.repeat(n), h('u', {}, '★'.repeat(3 - n)));

/* ---------- moteur ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  $('#menu').replaceChildren(h('p', {}, 'Ce navigateur n’arrive pas à afficher la 3D. Essayez avec Chrome ou Safari à jour.'));
  throw error;
}
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const env = new THREE.PMREMGenerator(renderer);
scene.environment = env.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.28;
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
const hemi = new THREE.HemisphereLight('#fff', '#caa', 1.4);
const sun = new THREE.DirectionalLight('#fff', 2);
sun.position.set(3.2, 8, 5.5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6, bottom: -6, near: 1, far: 20 });
const fire = new THREE.PointLight('#ff9a4a', 0, 7, 1.6);
scene.add(hemi, sun, fire);

/* ---------- modèles ---------- */
const loader = new GLTFLoader();
const sizes = { 'sage-femme': 1322280, bebe: 1127828, 'machine-temporelle': 1438292 };
const loaded = {};
function progress() {
  const all = Object.values(sizes).reduce((a, b) => a + b);
  const got = Object.entries(loaded).reduce((a, [k, v]) => a + Math.min(v, sizes[k]), 0);
  const bar = $('.bar i');
  if (bar) bar.style.width = `${Math.round(got / all * 100)}%`;
}
const model = name => loader.loadAsync(`assets/models/${name}.glb`, e => { loaded[name] = e.loaded; progress(); });
function fit(object, height) {
  const box = new THREE.Box3().setFromObject(object), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const s = height / size.y, holder = new THREE.Group();
  object.scale.multiplyScalar(s);
  object.position.set(object.position.x - mid.x * s, object.position.y - box.min.y * s, object.position.z - mid.z * s);
  object.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.metalness = 0; m.material.metalnessMap = null; m.material.roughnessMap = null; m.material.roughness = 0.7; m.frustumCulled = !m.isSkinnedMesh; } });
  holder.add(object);
  return holder;
}

/* ---------- état ---------- */
let room, mother, epochIndex = -1, points = 0, target = null, breath = null, babyHolder = null, clockTime = 0, focus = null, busy = false, visit = 0;
const hero = new THREE.Group();
let mixer, actions = {}, current, capAnchor, cap, heroModel, babyModel, machineModel;
const portraits = [], toolShots = [];
let path = [], stick = null, stickVector = new THREE.Vector2(), autoAct = false, idleShow = 0;
const keys = new Set();

const marker = kit().group;
{
  const k = kit(marker);
  const gem = k.add(new THREE.OctahedronGeometry(0.15), glow('#ffc23d', 0.55), 0, 0, 0);
  gem.scale.y = 1.35;
  gem.castShadow = false;
  marker.visible = false;
  scene.add(marker);
}
const ping = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 32), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false }));
ping.rotation.x = -Math.PI / 2;
ping.visible = false;
scene.add(ping, hero);

/* ---------- photos des mamans et du matériel ---------- */
function photo(object, look, distance, size = 256) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  s.environment = scene.environment; s.environmentIntensity = 0.35;
  s.add(object, new THREE.HemisphereLight('#fff', '#e8c8d4', 1.7));
  const d = new THREE.DirectionalLight('#fff4e6', 2); d.position.set(2, 3, 4); s.add(d);
  c.position.set(look.x + distance * 0.16, look.y + distance * (look.up ?? 0.06), look.z + distance); c.lookAt(look.x, look.y, look.z);
  renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.setClearColor('#000', 0); renderer.render(s, c);
  const out = document.createElement('canvas'); out.width = out.height = size; out.getContext('2d').drawImage(renderer.domElement, 0, 0, size, size);
  out.url = out.toDataURL();
  return out;
}

/* ---------- déplacements ---------- */
const R = 0.3;
function blocked(x, z) {
  if (Math.abs(x) > ROOM.w / 2 - R || z < -ROOM.d / 2 + R || z > ROOM.d / 2 - 0.25) return true;
  if (room.solids.some(s => Math.abs(x - s.x) < s.w + R * 0.8 && Math.abs(z - s.z) < s.d + R * 0.8)) return true;
  return !!mother && !mother.resting && Math.hypot(x - MOTHER.x, z - MOTHER.z) < 0.62;
}
function clear(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
  for (let i = 1; i <= n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
  return true;
}
const CELL = 0.2, NX = Math.floor(ROOM.w / CELL), NZ = Math.floor(ROOM.d / CELL);
const spot = i => ({ x: -ROOM.w / 2 + (i % NX + 0.5) * CELL, z: -ROOM.d / 2 + (Math.floor(i / NX) + 0.5) * CELL });
// Chemin le plus court jusqu'à « reach » mètres du but (ou jusqu'au point le plus proche possible).
function findPath(goal, reach) {
  const from = { x: hero.position.x, z: hero.position.z };
  let start = -1, near = Infinity;
  for (let i = 0; i < NX * NZ; i++) { const p = spot(i), d = Math.hypot(p.x - from.x, p.z - from.z); if (d < near && !blocked(p.x, p.z)) { near = d; start = i; } }
  if (start < 0) return [];
  const prev = new Int32Array(NX * NZ).fill(-1), queue = [start];
  prev[start] = start;
  let best = start, bestD = Infinity;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], p = spot(i), d = Math.hypot(p.x - goal.x, p.z - goal.z);
    if (d < bestD - 0.001) { bestD = d; best = i; if (d < reach) break; }
    const cx = i % NX, cz = Math.floor(i / NX);
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + ax, nz = cz + az, j = nz * NX + nx;
      if (nx < 0 || nz < 0 || nx >= NX || nz >= NZ || prev[j] >= 0) continue;
      const s = spot(j);
      if (blocked(s.x, s.z)) continue;
      prev[j] = i; queue.push(j);
    }
  }
  const line = [];
  for (let i = best; i !== start; i = prev[i]) line.unshift(spot(i));
  if (reach < 0.2 && line.length && !blocked(goal.x, goal.z)) line.push({ x: goal.x, z: goal.z });
  const out = []; // on coupe les virages inutiles
  let at = from;
  for (let i = 0; i < line.length;) { let j = line.length - 1; while (j > i && !clear(at, line[j])) j--; out.push(line[j]); at = line[j]; i = j + 1; }
  return out;
}
const distanceTo = t => Math.hypot(hero.position.x - t.x, hero.position.z - t.z);
const isNear = () => !!target && distanceTo(target) < target.reach;
function goTo(goal, reach, act) { path = findPath(goal, reach); autoAct = act; if (act && isNear()) { path = []; interact(); } }

function interact() {
  if (busy || panelOpen() || !target || !isNear()) return;
  path = []; autoAct = false; stop();
  const run = target.run;
  sound('tap');
  run();
}
function stop() { stick = null; $('#stick').hidden = true; stickVector.set(0, 0); }

function setTarget(t) {
  target = { reach: 1.45, y: 1.9, ...t };
  marker.visible = true;
  $('#goal span').textContent = target.label;
  refreshHud();
}
function clearTarget() { target = null; marker.visible = false; refreshHud(); }
function refreshHud() {
  const free = !panelOpen() && !busy && room;
  $('#hud').hidden = !room || busy;
  $('#goal').hidden = !(free && target);
  $('#home').hidden = epochIndex < 0 || panelOpen();
  $('#place').textContent = epochIndex < 0 ? save.name : EPOCHS[epochIndex].years;
  $('#points').textContent = epochIndex < 0 ? `${total()} / 1000 points` : `${EPOCHS[epochIndex].name} · ${Math.min(125, points)} points`;
}

/* ---------- commandes ---------- */
const area = $('#scene'), ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
area.addEventListener('pointerdown', e => {
  if (panelOpen() || busy || !room || stick || e.button > 0) return;
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, time: performance.now(), moved: false };
  area.setPointerCapture(e.pointerId);
});
area.addEventListener('pointermove', e => {
  if (!stick || e.pointerId !== stick.id) return;
  const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy);
  if (!stick.moved && d < 12) return;
  if (!stick.moved) { stick.moved = true; path = []; autoAct = false; const s = $('#stick'); s.hidden = false; s.style.left = `${stick.x}px`; s.style.top = `${stick.y}px`; }
  const k = Math.min(1, 46 / d);
  stickVector.set(dx, dy).multiplyScalar(k / 46);
  $('#stick i').style.transform = `translate(${dx * k}px, ${dy * k}px)`;
});
const release = e => {
  if (!stick || e.pointerId !== stick.id) return;
  const tap = !stick.moved && e.type === 'pointerup' && performance.now() - stick.time < 500;
  stop();
  if (!tap || panelOpen() || busy) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  // appui sur le repère doré, sur la maman ou près du but : on y va et on agit
  if (target) {
    const p = new THREE.Vector3(target.x, 1, target.z), a = ray.ray.distanceToPoint(p);
    if (a < 0.75 || ray.ray.distanceToPoint(marker.position) < 0.4) { goTo(target, target.reach - 0.15, true); return; }
  }
  const hit = ray.ray.intersectPlane(floor, new THREE.Vector3());
  if (!hit) return;
  hit.x = THREE.MathUtils.clamp(hit.x, -ROOM.w / 2, ROOM.w / 2); hit.z = THREE.MathUtils.clamp(hit.z, -ROOM.d / 2, ROOM.d / 2);
  goTo(hit, 0.12, false);
  ping.position.set(hit.x, 0.05, hit.z); ping.visible = true; ping.userData.t = 0;
};
area.addEventListener('pointerup', release);
area.addEventListener('pointercancel', release);
addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'IMG') e.preventDefault(); });
addEventListener('blur', () => { keys.clear(); stop(); });
const MOVES = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (MOVES[e.code] && !panelOpen()) { keys.add(e.code); path = []; autoAct = false; if (e.code.startsWith('Arrow')) e.preventDefault(); }
  if (e.repeat || panelOpen() || e.target.tagName === 'BUTTON' && e.code !== 'KeyE') return;
  if (['KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); interact(); }
});
addEventListener('keyup', e => keys.delete(e.code));
$('#act').onclick = interact;
$('#goal').onclick = () => target && goTo(target, target.reach - 0.15, true);
$('#mute').classList.toggle('muted', isMuted());
$('#mute').onclick = () => { const m = toggleSound(); $('#mute').classList.toggle('muted', m); $('#mute').setAttribute('aria-label', m ? 'Remettre le son' : 'Couper le son'); };
$('#home').onclick = () => panel({
  title: 'Revenir à la machine ?', content: [h('p', {}, 'Cette naissance recommencera depuis le début la prochaine fois.')],
  actions: [button('Rester ici', () => hidePanel(), 'main'), button('Revenir', () => { hidePanel(); travelTo(2026, 'Salle de la machine', enterHub); })],
});

/* ---------- personnages ---------- */
function play(name, once) {
  const next = actions[name];
  if (!next || current === next) return;
  next.reset().setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat).fadeIn(0.18).play();
  next.clampWhenFinished = true;
  current?.fadeOut(0.18);
  current = next;
}
function gesture(name, seconds) { play(name, true); idleShow = seconds; }
function wearCap(i) {
  cap?.removeFromParent();
  cap = i < 0 ? null : buildCap(i);
  if (cap) capAnchor.add(cap);
}
function clearRoom() {
  visit++;
  machineModel?.removeFromParent(); babyHolder?.removeFromParent(); // réutilisés : ne pas les libérer
  room?.dispose(); mother?.root.removeFromParent(); mother?.dispose();
  mother = null; babyHolder = null; breath = null; focus = null; path = []; marker.visible = false; target = null;
  for (const p of puffs) p.removeFromParent();
  puffs.length = 0;
}
function applyStyle(s) {
  scene.background = new THREE.Color(s.bg);
  document.body.style.background = s.bg;
  sun.color.set(s.sun[0]); sun.intensity = s.sun[1];
  hemi.color.set(s.sky[0]); hemi.groundColor.set(s.sky[1]); hemi.intensity = s.sky[2];
  if (s.fire) { fire.position.set(s.fire[0], s.fire[1], s.fire[2]); fire.color.set(s.fire[3]); fire.userData.base = s.fire[4]; } else { fire.userData.base = 0; fire.intensity = 0; }
}
function place(x, z, ry) { hero.position.set(x, 0, z); hero.rotation.y = ry; snap = true; play('Idle'); }

/* ---------- petits cœurs et confettis ---------- */
const puffs = [];
const heartShape = new THREE.Shape();
heartShape.moveTo(0, -0.5); heartShape.bezierCurveTo(-1, 0.1, -0.55, 0.85, 0, 0.4); heartShape.bezierCurveTo(0.55, 0.85, 1, 0.1, 0, -0.5);
const heartGeometry = new THREE.ShapeGeometry(heartShape);
const heartMats = ['#ff8fb5', '#ffd56b', '#ffb3cc', '#9fdcf0', '#c9a5f0'].map(color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false }));
function hearts(x, y, z, n) {
  for (let i = 0; i < (calm ? 6 : n); i++) {
    const m = new THREE.Mesh(heartGeometry, heartMats[i % 5]);
    m.position.set(x, y, z);
    const a = Math.random() * 7, s = 0.5 + Math.random() * 1.1;
    m.userData = { v: new THREE.Vector3(Math.cos(a) * s, 1.4 + Math.random() * 1.8, Math.sin(a) * s * 0.7 + 0.4), life: 2.2 + Math.random() * 1.2, size: 0.06 + Math.random() * 0.09, spin: Math.random() * 4 - 2 };
    m.scale.setScalar(0.001);
    scene.add(m); puffs.push(m);
  }
}

/* ---------- voyage dans le temps ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
let shownYear = 2026;
async function travelTo(year, label, build) {
  if (busy) return;
  busy = true; stop(); keys.clear(); path = []; refreshHud(); $('#act').hidden = true;
  const w = $('#warp'), b = w.querySelector('b'), from = shownYear;
  w.classList.remove('out'); w.hidden = false; b.textContent = from; w.querySelector('span').textContent = label;
  sound('travel');
  await wait(320);
  build();
  const t0 = performance.now(), length = calm ? 500 : 1500;
  for (let t = 0; t < 1;) { await wait(30); t = Math.min(1, (performance.now() - t0) / length); b.textContent = Math.round(from + (year - from) * (1 - (1 - t) ** 3)); }
  shownYear = year;
  await wait(450);
  w.classList.add('out'); busy = false; refreshHud();
  await wait(500);
  if (!busy) w.hidden = true;
}

/* ---------- salle de la machine ---------- */
function enterHub() {
  clearRoom();
  epochIndex = -1;
  room = buildHub(machineModel, portraits, save.scores);
  scene.add(room.group);
  applyStyle(room.style);
  wearCap(7);
  place(0, 1.6, 0);
  hubGoal();
}
function hubGoal() {
  if (save.scores.length >= 8) setTarget({ x: 3.2, z: 0.1, y: 2.15, label: 'Recevoir mon diplôme', verb: 'Voir le diplôme', run: showDiploma });
  else setTarget({ x: 0, z: -1.1, y: 3.05, label: save.scores.length ? 'Choisir l’époque suivante' : 'Entrer dans la machine temporelle', verb: 'Voyager', run: showTimeline });
}
// objets de la salle, en plus de l'objectif
const EXTRAS = [
  { x: -3.2, z: 0.1, reach: 1.25, verb: 'Lire le livre', run: () => showBook() },
  { x: 3.2, z: 0.1, reach: 1.25, verb: 'Voir le diplôme', run: () => showDiploma() },
  { x: 0, z: -1.1, reach: 1.2, verb: 'Voyager', run: () => showTimeline() },
];
const closeHub = () => { hidePanel(); hubGoal(); };

function showTimeline() {
  const n = save.scores.length;
  const cards = EPOCHS.map((e, i) => h('button', { class: `epoch ${i < n ? 'done' : i === n ? 'next' : ''}`, type: 'button', disabled: i > n, onclick: () => { hidePanel(); travelTo(+e.years.slice(0, 4), `${e.name}, ${e.years}`, () => enterEpoch(i)); } },
    h('img', { src: portraits[i].url, alt: '' }), e.years, h('small', {}, i <= n ? e.name : 'À venir'), i < n && starRow(starsOf(save.scores[i]))));
  const { body } = panel({ title: 'Frise temporelle', size: 'grand', close: closeHub, content: [h('p', {}, 'Choisissez une destination.'), h('div', { class: 'epochs' }, cards)], actions: [button('Livre et badges', showBook)] });
  const next = body.querySelector('.next');
  if (next) body.scrollTop = Math.max(0, next.offsetTop - body.clientHeight * 0.5);
}
function showBook() {
  const n = save.scores.length;
  panel({
    title: 'Livre historique', size: 'grand', close: closeHub,
    content: [h('ul', { class: 'badges' }, BADGES.map(b => h('li', { class: n >= b.need ? '' : 'no' }, n >= b.need ? b.name : `${b.name} (${n}/${b.need})`))),
      n ? EPOCHS.slice(0, n).map((e, i) => h('div', { class: 'page' }, h('img', { src: portraits[i].url, alt: '' }), h('div', {}, h('b', {}, e.years), h('p', {}, e.fact)))) : h('p', {}, 'Le livre se remplira après chaque naissance.')],
    actions: [button('Fermer', closeHub, 'main')],
  });
}
async function showDiploma() {
  const n = save.scores.length;
  if (n < 8) { panel({ title: 'Diplôme', close: closeHub, content: [h('p', {}, `Accompagnez les huit naissances pour le recevoir. Vous en êtes à ${n} sur 8.`)], actions: [button('Fermer', closeHub, 'main')] }); return; }
  const blob = await drawDiploma({ name: save.name, total: total(), date: save.date, portraits });
  const url = URL.createObjectURL(blob), file = new File([blob], 'diplome-midwife-through-time.png', { type: 'image/png' });
  const list = [button('Enregistrer l’image', () => { h('a', { href: url, download: file.name }).click(); toast('Image enregistrée'); }, 'main')];
  if (navigator.canShare?.({ files: [file] })) list.push(button('Partager', () => navigator.share({ files: [file] }).catch(() => {})));
  panel({ title: 'Votre diplôme', size: 'grand', close: closeHub, content: [h('img', { class: 'diploma', src: url, alt: `Diplôme honorifique de ${save.name}, ${total()} points sur 1000` })], actions: list });
  hearts(hero.position.x, 1.5, hero.position.z, 30); gesture('Dance_Loop', 3);
}

/* ---------- une époque ---------- */
function enterEpoch(i) {
  clearRoom();
  epochIndex = i; points = 0;
  room = buildEpoch(i);
  scene.add(room.group);
  applyStyle(room.style);
  mother = buildMother(i);
  mother.root.position.set(MOTHER.x, 0, MOTHER.z);
  scene.add(mother.root);
  wearCap(i);
  place(i === 7 ? 0.8 : -0.8, 2.3, Math.PI);
  setTarget({ ...MOTHER, label: `Parler à ${EPOCHS[i].name}`, verb: 'Parler', run: meet });
}
const step = (n, name) => `Étape ${n} sur 5 · ${name}`;
const earn = (right, max) => { points += right ? max : 5; refreshHud(); };

function meet() {
  const e = EPOCHS[epochIndex];
  focus = { x: MOTHER.x, z: MOTHER.z, y: 0.85, d: 4.4 };
  panel({
    kicker: `${e.name}, ${e.years}`,
    content: [h('div', { class: 'speech' }, h('img', { src: portraits[epochIndex].url, alt: '' }), h('p', {}, `« ${e.story} »`)), h('p', { class: 'fact', style: 'margin-top:14px' }, h('b', {}, 'À cette époque'), e.fact)],
    actions: [button('Je vous accompagne', () => {
      hidePanel(); focus = null;
      setTarget({ x: room.tool.x, z: room.tool.z, y: room.tool.y + 0.25, label: 'Préparer le matériel', verb: 'Choisir', run: chooseTool });
    }, 'main')],
  });
}
function chooseTool() {
  const e = EPOCHS[epochIndex];
  focus = { x: room.tool.x * 0.8, z: room.tool.z, y: 0.85, d: 5.2 };
  question({
    kicker: step(1, 'le matériel'), title: `Quel matériel correspond à ${e.years} ?`, good: e.tool, explain: `Matériel de l’époque : ${e.tool}.`,
    options: shuffle([epochIndex, ...e.others]).map(i => ({ label: EPOCHS[i].tool, image: toolShots[i].url })),
    stars: right => { earn(right, 25); gesture('PickUp_Table', 1.2); if (right) hearts(room.tool.x, room.tool.y, room.tool.z, 8); },
    next: () => question({
      kicker: step(2, 'l’histoire'), title: e.quiz.question, good: e.quiz.good, options: shuffle([e.quiz.good, e.quiz.bad]).map(label => ({ label })), explain: `La bonne réponse : ${e.quiz.good}.`,
      stars: right => earn(right, 25),
      next: () => { hidePanel(); focus = null; setTarget({ ...MOTHER, label: `Aider ${e.name}, le travail commence`, verb: 'Accompagner', run: labour }); },
    }),
  });
}
function labour() {
  focus = { x: MOTHER.x, z: MOTHER.z, y: 0.85, d: 4.2 };
  question({
    kicker: step(3, 'le travail'), title: CONTRACTION.question, good: CONTRACTION.good, options: shuffle([CONTRACTION.good, CONTRACTION.bad]).map(label => ({ label })),
    stars: right => { earn(right, 25); gesture('Interact', 1.4); },
    next: () => (Math.random() < 0.4 ? complication(COMPLICATIONS_BEFORE, breathing) : breathing()),
  });
}
function complication(list, next) {
  question({ kicker: 'Imprévu', title: shuffle(list)[0], good: HELP.good, options: shuffle([HELP.good, HELP.bad]).map(label => ({ label })), stars: right => { if (right) { points += 5; refreshHud(); } }, next });
}

/* respirer ensemble : on maintient pendant que le cercle grandit, on relâche quand il rétrécit */
const IN = 3.4, OUT = 3.6, TURNS = 3;
function breathing() {
  const e = EPOCHS[epochIndex], circle = h('i'), word = h('b', {}, 'Prête ?'), box = h('div', { class: 'breath' }, circle, word), beats = Array.from({ length: TURNS }, () => h('i'));
  const hold = h('button', { class: 'btn main hold', type: 'button' }, 'Maintenir pour inspirer');
  panel({ kicker: step(4, 'la respiration'), title: `Respirez avec ${e.name}`, content: [h('p', {}, 'Maintenez le bouton quand le cercle grandit. Relâchez quand il rétrécit.'), box, h('div', { class: 'beats' }, beats)], actions: [hold] });
  const state = { t: 0, on: false, down: false, good: 0, sum: 0, turnGood: 0, value: 0 };
  const down = ev => { ev.preventDefault(); state.on = true; state.down = true; hold.classList.add('down'); try { hold.setPointerCapture(ev.pointerId); } catch { /* clavier */ } };
  const up = () => { state.down = false; hold.classList.remove('down'); };
  hold.addEventListener('pointerdown', down);
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(n => hold.addEventListener(n, up));
  hold.addEventListener('keydown', ev => { if (['Space', 'Enter'].includes(ev.code)) { ev.preventDefault(); if (!ev.repeat) down(ev); } });
  hold.addEventListener('keyup', ev => { if (['Space', 'Enter'].includes(ev.code)) { ev.preventDefault(); up(); } });
  hold.focus({ preventScroll: true });
  state.update = dt => {
    if (!state.on) { state.value = 0.12 + Math.sin(clockTime * 2) * 0.05; circle.style.transform = `scale(${0.5 + state.value * 0.5})`; word.textContent = 'Prête ?'; return; }
    state.t += dt;
    const turn = Math.floor(state.t / (IN + OUT)), t = state.t % (IN + OUT), inhale = t < IN;
    if (turn >= TURNS) { breath = null; endBreathing(state.good / state.sum); return; }
    const u = inhale ? t / IN : 1 - (t - IN) / OUT;
    state.value = u * u * (3 - 2 * u);
    circle.style.transform = `scale(${0.5 + state.value * 0.55})`;
    word.textContent = inhale ? 'Inspirez…' : 'Soufflez…';
    hold.textContent = inhale ? 'Maintenir' : 'Relâcher';
    const ok = state.down === inhale, near = Math.min(t, Math.abs(t - IN), IN + OUT - t) < 0.45; // tolérance au changement
    if (turn !== state.turn) { state.turn = turn; state.turnGood = 0; state.turnSum = 0; }
    if (!near) { state.sum += dt; state.turnSum += dt; if (ok) { state.good += dt; state.turnGood += dt; } }
    box.classList.toggle('on', ok || near);
    if (state.turnSum) beats[turn].style.setProperty('--v', (state.turnGood / (IN + OUT - 1.8)).toFixed(2));
  };
  breath = state;
}
function endBreathing(ratio) {
  const won = Math.max(5, Math.round(ratio * 25)), n = EPOCHS[epochIndex].name;
  points += ratio > 0.9 ? 25 : won; refreshHud();
  sound(ratio > 0.6 ? 'good' : 'soft');
  panel({
    kicker: step(4, 'la respiration'), title: ratio > 0.85 ? 'Un souffle parfait !' : ratio > 0.55 ? 'Très joli rythme.' : 'Vous avez soufflé ensemble.',
    content: [h('p', {}, `${n} se sent soutenue. Le bébé arrive…`)], actions: [button('Accueillir le bébé', birth, 'main')],
  });
}
async function birth() {
  hidePanel(); clearTarget();
  const mine = visit;
  busy = true; refreshHud();
  focus = { x: BED.x, z: BED.z + 0.4, y: 0.95, d: 4.3 };
  const w = document.createElement('div');
  w.style.cssText = 'position:fixed;inset:0;z-index:9;background:radial-gradient(#fff,#ffe3ed);opacity:0;transition:opacity .7s';
  document.body.append(w); await wait(30); w.style.opacity = 1; await wait(850);
  if (mine === visit) {
    mother.resting = true;
    mother.lieDown(BED.x, BED.y, BED.z - 0.42);
    babyHolder = new THREE.Group();
    const color = new THREE.Color().setHSL(epochIndex / 8, 0.65, 0.68), k = kit();
    const swaddle = babyModel.clone(true);
    const ribbon = k.ring(0.15, 0.016, 0, 0.165, 0.005, new THREE.MeshStandardMaterial({ color, roughness: 0.6 })); ribbon.rotation.x = Math.PI / 2; ribbon.scale.set(1, 0.93, 1);
    babyHolder.add(swaddle, k.group);
    babyHolder.rotation.set(-0.35, 0, 0.75);
    babyHolder.position.set(0.16, -0.08, 0.09);
    babyHolder.scale.setScalar(0.01);
    mother.cradle.add(babyHolder);
    hero.position.set(1.35, 0, -1.2); hero.rotation.y = -1.9; path = [];
    gesture('Yes', 2);
  }
  w.style.opacity = 0; sound('chime'); hearts(BED.x, 1.3, BED.z + 0.2, 34);
  await wait(1700); w.remove();
  busy = false; refreshHud();
  if (mine === visit) care();
}
function care() {
  const picked = new Set(), list = h('div', { class: 'choices tight' });
  const ok = button('Valider', check, 'main'); ok.disabled = true; ok.style.opacity = 0.5;
  const { body, foot } = panel({ kicker: step(5, 'les premiers soins'), title: CARE.question, content: [h('p', {}, 'Choisissez trois gestes.'), list], actions: [ok] });
  for (const label of shuffle([...CARE.good, ...CARE.bad])) {
    const b = h('button', { class: 'choice', type: 'button', 'aria-pressed': 'false' }, label);
    b.onclick = () => {
      if (picked.has(label)) picked.delete(label); else if (picked.size < 3) picked.add(label); else return;
      sound('tap'); b.classList.toggle('picked', picked.has(label)); b.setAttribute('aria-pressed', picked.has(label));
      ok.disabled = picked.size < 3; ok.style.opacity = ok.disabled ? 0.5 : 1;
    };
    list.append(b);
  }
  function check() {
    const right = CARE.good.filter(g => picked.has(g)).length;
    points += [5, 5, 15, 25][right]; refreshHud(); sound(right === 3 ? 'good' : 'soft'); gesture('Fixing_Kneeling', 1.6);
    for (const b of list.children) { b.disabled = true; b.classList.remove('picked'); b.classList.add(CARE.good.includes(b.textContent) ? 'right' : picked.has(b.textContent) ? 'wrong' : 'off'); }
    const note = h('p', { class: `note ${right === 3 ? 'yes' : 'no'}`, role: 'status' }, h('b', {}, right === 3 ? 'Bien vu ! ' : 'À retenir. '), `${CARE.answer}.`);
    body.append(note); note.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    foot.replaceChildren(button('Continuer', () => (Math.random() < 0.25 ? complication(COMPLICATIONS_AFTER, finish) : finish()), 'main'));
  }
}
function finish() {
  const e = EPOCHS[epochIndex], score = Math.min(125, points), before = save.scores.length;
  save.scores[epochIndex] = Math.max(save.scores[epochIndex] || 0, score);
  if (save.scores.length === 8 && !save.date) save.date = new Date().toLocaleDateString('fr-BE');
  persist(); sound('star'); gesture('Dance_Loop', 4); hearts(BED.x, 1.4, BED.z + 0.4, 24);
  const badge = save.scores.length > before && BADGES.find(b => b.need === save.scores.length);
  panel({
    size: 'grand', title: 'Maman et bébé vont bien !',
    content: [starRow(starsOf(score), true), h('p', {}, `${score} points sur 125.`), badge && h('p', { class: 'fact' }, h('b', {}, 'Nouveau badge'), badge.name),
      h('table', { class: 'compare' }, h('thead', {}, h('tr', {}, h('th', {}), h('th', {}, e.years), h('th', {}, 'Aujourd’hui'))), h('tbody', {}, Object.keys(NOW).map(k => h('tr', {}, h('th', { scope: 'row' }, k), h('td', {}, e.compare[k]), h('td', {}, NOW[k])))))],
    actions: [button(save.scores.length === 8 ? 'Vers mon diplôme' : 'Continuer le voyage', () => { hidePanel(); travelTo(2026, 'Salle de la machine', enterHub); }, 'main')],
  });
}

/* ---------- caméra ---------- */
let snap = true, W = 1, H = 1, ratio = Math.min(devicePixelRatio || 1, 2), panelSize = null;
const eye = new THREE.Vector3(), aim = new THREE.Vector3(), shift = new THREE.Vector2(), wantEye = new THREE.Vector3(), wantAim = new THREE.Vector3();
watchPanel(size => { panelSize = size; if (size) { stop(); keys.clear(); path = []; } refreshHud(); });
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
  camera.aspect = W / H; snap = true;
}
addEventListener('resize', resize);
function moveCamera(dt) {
  const tall = W < H, titleOn = !$('#title').hidden;
  let dist, height, sx = 0, sy = 0;
  if (titleOn) { wantAim.set(0, 0.95, 0.4); dist = tall ? 9.6 : 6.4; height = 0.24; if (!tall) sx = -W * 0.17; else sy = -H * 0.04; }
  else if (focus) {
    wantAim.set(focus.x, focus.y, focus.z); dist = focus.d * (tall ? 1.12 : 1); height = 0.3;
    if (panelSize === 'dialogue') { const box = $('#panel').getBoundingClientRect(); if (tall) { sy = box.height / 2 - 20; dist *= Math.max(1, 0.62 * H / Math.max(120, H - box.height)); } else sx = (W - box.left) / 2; }
  } else {
    // on suit l'héroïne sans montrer l'extérieur de la pièce
    const half = tall ? 2.6 : 1.1;
    wantAim.set(THREE.MathUtils.clamp(hero.position.x, -half, half) * (tall ? 1 : 0.7), 0.95, THREE.MathUtils.clamp(hero.position.z * 0.45 - 0.7, -1.6, 0.5));
    dist = tall ? 9.6 : 8.2; height = tall ? 0.5 : 0.52;
  }
  wantEye.set(wantAim.x, wantAim.y + dist * Math.sin(height), wantAim.z + dist * Math.cos(height));
  const l = snap ? 1e4 : 4;
  for (const a of ['x', 'y', 'z']) { eye[a] = damp(eye[a], wantEye[a], l, dt); aim[a] = damp(aim[a], wantAim[a], l, dt); }
  shift.x = damp(shift.x, sx, l, dt); shift.y = damp(shift.y, sy, l, dt);
  snap = false;
  camera.position.copy(eye); camera.lookAt(aim);
  camera.setViewOffset(W, H, shift.x, shift.y, W, H);
}

/* ---------- boucle ---------- */
let last = 0, slow = 0, extra = null;
function frame(now) {
  const raw = Math.min(0.25, (now - last) / 1000 || 0.016), dt = Math.min(0.1, raw);
  last = now; clockTime += dt;
  // téléphone à la peine : on baisse un peu la finesse de l'image
  slow = raw > 0.028 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 90 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; resize(); }
  advance(dt);
  renderer.render(scene, camera);
}
const dir = new THREE.Vector2();
function advance(dt) {
  if (room) room.update(clockTime);
  if (fire.userData.base) fire.intensity = fire.userData.base * (0.9 + Math.sin(clockTime * 11) * 0.06 + Math.sin(clockTime * 23) * 0.05);
  breath?.update(dt);
  mother?.update(clockTime, breath ? breath.value : undefined);
  if (babyHolder) babyHolder.scale.setScalar(damp(babyHolder.scale.x, 1, 3.5, dt));

  // déplacement
  dir.set(0, 0);
  const free = !panelOpen() && !busy && $('#title').hidden;
  if (free) {
    for (const k of keys) { dir.x += MOVES[k][0]; dir.y += MOVES[k][1]; }
    if (stickVector.lengthSq() > 0.02) dir.copy(stickVector);
    if (!dir.lengthSq() && path.length) {
      const p = path[0], d = Math.hypot(p.x - hero.position.x, p.z - hero.position.z);
      if (d < 0.08) path.shift(); else dir.set(p.x - hero.position.x, p.z - hero.position.z).normalize();
      if (!path.length && autoAct) { autoAct = false; if (isNear()) interact(); }
    }
  }
  const force = Math.min(1, dir.length());
  if (force > 0.12) {
    dir.normalize();
    const v = (force > 0.75 ? 3 : 1.7) * dt, x = hero.position.x, z = hero.position.z, stuck = blocked(x, z);
    const nx = x + dir.x * v, nz = z + dir.y * v;
    if (stuck || !blocked(nx, z)) hero.position.x = nx;
    if (stuck || !blocked(hero.position.x, nz)) hero.position.z = nz;
    hero.position.x = THREE.MathUtils.clamp(hero.position.x, -ROOM.w / 2 + R, ROOM.w / 2 - R); hero.position.z = THREE.MathUtils.clamp(hero.position.z, -ROOM.d / 2 + R, ROOM.d / 2 - 0.25);
    if (path.length && Math.hypot(hero.position.x - x, hero.position.z - z) < v * 0.15) path = [];
    turn(Math.atan2(dir.x, dir.y), dt);
    idleShow = 0; play(force > 0.75 ? 'Run' : 'Walk');
  } else if (idleShow > 0) { idleShow -= dt; } else if (hero.children.length) {
    play('Idle');
    if (focus && target) turn(Math.atan2(target.x - hero.position.x, target.z - hero.position.z), dt);
  }
  mixer?.update(dt);

  // repère, bouton d'action
  extra = null;
  if (free && target && isNear()) extra = target;
  else if (free && epochIndex < 0) extra = EXTRAS.find(o => distanceTo(o) < o.reach) || null;
  const act = $('#act');
  if (!extra !== act.hidden) act.hidden = !extra;
  if (extra && act.textContent !== extra.verb) act.textContent = extra.verb;
  act.onclick = extra === target ? interact : extra ? () => { sound('tap'); stop(); path = []; extra?.run(); } : null;
  if (target) { marker.position.set(target.x, target.y + Math.sin(clockTime * 2.6) * 0.07, target.z); marker.rotation.y = clockTime * 1.6; marker.visible = free; }
  if (ping.visible) { ping.userData.t += dt * 2; ping.scale.setScalar(1 + ping.userData.t); ping.material.opacity = 1 - ping.userData.t; if (ping.userData.t > 1) ping.visible = false; }
  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i], u = p.userData; u.life -= dt; u.v.y -= dt * 1.5; u.v.multiplyScalar(1 - dt * 0.9);
    p.position.addScaledVector(u.v, dt); p.rotation.z += u.spin * dt; p.scale.setScalar(damp(p.scale.x, u.life < 0.5 ? 0 : u.size, 7, dt));
    if (u.life < 0) { p.removeFromParent(); puffs.splice(i, 1); }
  }
  moveCamera(dt);
}
function turn(angle, dt) { const d = Math.atan2(Math.sin(angle - hero.rotation.y), Math.cos(angle - hero.rotation.y)); hero.rotation.y += d * (1 - Math.exp(-12 * dt)); }

/* ---------- accueil ---------- */
function begin(name, fresh) {
  if (fresh) save = { name: name || 'Rose', scores: [], date: '' };
  persist(); startAudio();
  const t = $('#title');
  t.style.opacity = 0; t.style.pointerEvents = 'none';
  setTimeout(() => { t.hidden = true; enterHub(); snap = false; if (fresh) toast('Touchez le sol pour marcher, ou glissez le doigt'); }, 450);
}
function mainMenu() {
  const input = h('input', { maxlength: 20, placeholder: 'Rose', autocomplete: 'nickname', enterkeyhint: 'go' });
  const list = [];
  const fresh = () => begin(input.value.trim(), true);
  if (save.name) {
    list.push(button(`Continuer, ${save.name}`, () => begin('', false), 'main'), h('p', { style: 'margin:0' }, `${save.scores.length} époque${save.scores.length > 1 ? 's' : ''} sur 8, ${total()} points`), button('Nouvelle partie', () => {
      $('#menu').replaceChildren(h('p', { style: 'margin:0' }, 'La partie en cours sera effacée.'), h('label', {}, h('span', {}, 'Votre pseudonyme'), input), button('Commencer', fresh, 'main'), button('Retour', mainMenu)); input.focus();
    }));
  } else list.push(h('label', {}, h('span', {}, 'Votre pseudonyme'), input), button('Nouvelle partie', fresh, 'main'));
  input.addEventListener('keydown', e => { if (e.key === 'Enter') fresh(); });
  $('#menu').replaceChildren(...list);
}

async function main() {
  $('#title').classList.add('loading');
  const [sage, bebe, machine] = await Promise.all(['sage-femme', 'bebe', 'machine-temporelle'].map(model));
  heroModel = fit(sage.scene, 1.5); hero.add(heroModel);
  mixer = new THREE.AnimationMixer(sage.scene);
  for (const clip of sage.animations) actions[clip.name] = mixer.clipAction(clip);
  play('Idle'); mixer.update(0.3); hero.updateMatrixWorld(true);
  const head = sage.scene.getObjectByName('mixamorigHead');
  capAnchor = new THREE.Group(); capAnchor.position.set(0, 1.315, 0.02); hero.add(capAnchor); hero.updateMatrixWorld(true); head.attach(capAnchor);
  babyModel = fit(bebe.scene, 0.46); machineModel = fit(machine.scene, 2.75);
  await document.fonts.load('700 31px Fredoka').catch(() => {});
  EPOCHS.forEach((_, i) => {
    const m = buildMother(i); m.update(0); portraits[i] = photo(m.root, { x: 0, y: 1.1, z: 0 }, 2.5);
    const t = buildTool(i); toolShots[i] = photo(t, i < 4 ? { x: 0, y: 0.13, z: 0, up: 0.45 } : { x: 0, y: 0.75, z: 0, up: 0.12 }, i < 4 ? 2.05 : 4.1);
  });
  renderer.setClearColor('#000', 1);
  $('#scene').append(renderer.domElement);
  epochIndex = -1; room = buildHub(machineModel, portraits, save.scores); scene.add(room.group); applyStyle(room.style); wearCap(7); place(0.0, 0.9, 0.12);
  resize();
  $('#title').classList.remove('loading');
  mainMenu();
  renderer.setAnimationLoop(frame);
  if (new URLSearchParams(location.search).has('test')) window.jeu = { advance, enterEpoch, enterHub, travelTo, hero, camera, scene, renderer, mother: () => mother, state: () => ({ epochIndex, points, target, busy, save, path, panel: panelSize, near: isNear() }), run: () => target.run(), birth, care, finish, breathing, save, portraits, toolShots, frame, blocked, findPath, solids: () => room.solids, begin, ratio: () => ratio };
}
main().catch(error => {
  console.error(error);
  $('#menu').replaceChildren(h('p', {}, 'Le jeu n’a pas pu se charger. Vérifiez la connexion, puis réessayez.'), button('Réessayer', () => location.reload(), 'main'));
});
