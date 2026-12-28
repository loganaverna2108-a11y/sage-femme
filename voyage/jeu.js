// Sage-femme : Voyage à travers le temps. Le déroulement du jeu.
// Les textes (questions, réponses, fiches) sont dans data.js, inchangés.
import { ERAS, SOURCES } from './data.js';
import { $, h, button, panel, hidePanel, shuffle, toast } from '../commun/ui.js';
import { world, setRoom, placeHero, setGoal, lookAt, refresh, hearts, travel, start, leaveTitle, tip } from '../commun/monde.js';
import { loadImages, person, portrait, dye } from '../commun/personnages.js';
import { art, artUrl, door } from '../commun/objets.js';
import { startAudio, sound } from '../commun/audio.js';

/* ---------- images de chaque époque ---------- */
const EMOJI = { '🧺': 'linge', '🥣': 'bassine', '📖': 'cahier', '📱': 'telephone', '🖥': 'ecran', '🧼': 'savon', '💧': 'eau', '🎩': 'chapeau', '🕰': 'horloge', '🔐': 'cadenas', '💬': 'bulle', '👁': 'camera', '🤖': 'robot' };
const ICONS = ['livre', 'ecole', 'programme', 'maison', 'hopital', 'mains', 'stetho', 'etoile'];
const PRIZES = ['panier', 'diplome', 'programme', 'sacoche', 'trophee', 'medaille', 'badge', 'etoile'];
const PEOPLE = [
  { base: 'patient-old' },
  { base: 'patient-old', robe: [345, 0.36, 0.98], cheveux: 'roux' },
  { base: 'midwife', robe: [215, 0.4, 0.9], cheveux: 'blond' }, // Louise est élève : elle porte la tenue de l'école
  { base: 'patient-old', robe: [205, 0.3, 0.92], cheveux: 'noir' },
  { base: 'patient-mid' },
  { base: 'patient-mid', robe: [38, 0.7, 0.92], cheveux: 'roux' },
  { base: 'patient-now', robe: [318, 0.34, 0.98], cheveux: 'noir', peau: 'brune' },
  { base: 'patient-now', robe: [258, 0.45, 1.12], cheveux: 'chatain', fleur: '#ffd9e6' },
];
const CANDLES = [[432, 150, 420, '#ffd08a90'], [215, 330, 300, '#ffc27a80'], [772, 140, 300, '#ffc27a70']];
const PLACES = [
  { room: 'dortoir', light: { tint: '#e9d9ec', lamps: CANDLES } },
  { room: 'dortoir', rules: [dye([240, 330], 60, 1.1), dye([185, 239], 130, 0.8)] },
  { room: 'dortoir', rules: [dye([185, 239], 45, 0.9), dye([335, 360], -110, 0.7)], light: { tint: '#f3e6f2', lamps: CANDLES.slice(0, 1) } },
  { room: 'maison', rules: [dye([240, 330], -60, 1), dye([185, 239], 120, 0.7)], light: { tint: '#fff0dc', lamps: CANDLES.slice(1, 2) } },
  { room: 'hopital' },
  { room: 'hopital', rules: [dye([170, 235], -48, 0.62, 1.03), dye([260, 330], -235, 1.2)] },
  { room: 'moderne' },
  { room: 'moderne', rules: [dye([46, 70], 118, 0.8, 1.02), dye([70, 185], 108, 0.95, 1.03), dye([8, 62], -120, 0.35, 1.02, [0.06, 1])], light: { lamps: [[432, 880, 380, '#c9b2ff40']] } },
];
// où se tiennent la patiente et les deux défis, dans chaque pièce
const LAYOUT = {
  dortoir: [[432, 480], [345, 800], [530, 1090]], maison: [[432, 480], [250, 830], [600, 1080]],
  hopital: [[475, 420], [340, 760], [600, 1040]], moderne: [[410, 470], [270, 850], [600, 1080]],
};
const DRESSES = [
  { name: 'Rose tendre', price: 0 }, { name: 'Bleu ciel', price: 20, robe: [208, 0.5, 1] }, { name: 'Menthe', price: 30, robe: [160, 0.36, 0.98] },
  { name: 'Lavande', price: 30, robe: [265, 0.42, 1.03] }, { name: 'Soleil', price: 40, robe: [42, 0.75, 0.98] }, { name: 'Pêche', price: 40, robe: [18, 0.8, 1.05] }, { name: 'Bordeaux', price: 80, robe: [340, 0.45, 0.62] },
];

/* ---------- sauvegarde ---------- */
const KEY = 'sage-femme-voyage';
const EMPTY = () => ({ done: [], stars: {}, coins: 0, owned: [0], dress: 0 });
let save = EMPTY();
try {
  const old = JSON.parse(localStorage.getItem(KEY));
  if (old && Array.isArray(old.done)) save = { ...save, ...old, done: old.done.filter(i => Number.isInteger(i) && i >= 0 && i < 8), owned: Array.isArray(old.owned) ? old.owned : [0], dress: DRESSES[old.dress] ? old.dress : 0, coins: Number(old.coins) || 0 };
} catch { /* sauvegarde illisible : nouvelle partie */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* navigation privée */ } };
const dressed = i => person({ base: 'midwife', robe: DRESSES[i].robe });
const face = i => portrait(person(PEOPLE[i])).url;
const words = text => text.replace(/^[^\p{L}\d«]+/u, ''); // retire le petit dessin en tête de texte
const artOf = text => { const k = Object.keys(EMOJI).find(k => text.startsWith(k)); return k && EMOJI[k]; };
const starRow = (n, big) => h('div', { class: `stars${big ? ' big' : ''}`, role: 'img', 'aria-label': `${n} étoiles sur 3` }, '★'.repeat(n), h('u', {}, '★'.repeat(3 - n)));
const coins = n => h('span', { class: 'coins' }, h('img', { src: artUrl('piece'), alt: 'pièces' }), String(n));
const open = i => i <= save.done.length;
const yearsOf = i => ERAS[i].years.replace('–', ' à ');

let era = -1, step = 0, faults = 0, replay = false;
world.onHud = () => {
  $('#home').hidden = era < 0;
  $('#place').textContent = era < 0 ? 'Place du temps' : ERAS[era].years;
  $('#points').replaceChildren(coins(save.coins), era < 0 ? ` · ${save.done.length}/8 époques` : ` · défi ${Math.min(3, step + 1)}/3`);
};

/* ---------- la place du temps ---------- */
const DOORS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i % 2 ? 700 : 164, [480, 710, 940, 1170][i >> 1]]);
function enterHub() {
  era = -1;
  setRoom('hub', { solids: DOORS.map(([x, y]) => [x - 52, y - 34, 104, 24]) });
  world.hero.sheet = dressed(save.dress);
  placeHero(432, 1010);
  ERAS.forEach((item, i) => {
    const [x, y] = DOORS[i], done = save.done.includes(i);
    world.actors.push({ image: door(item.color, ICONS[i], open(i)), x, y, w: 146, h: 178, text: item.years, dim: !open(i), shadow: false });
    if (done) world.actors.push({ image: art(PRIZES[i]), x: x + (i % 2 ? -112 : 112), y: y + 4, h: 62, float: true });
    world.spots.push({ x, y: y + 6, top: 180, reach: 100, verb: open(i) ? (done ? 'Revoir cette époque' : 'Entrer') : 'Porte fermée', run: () => openDoor(i) });
  });
  const next = save.done.length;
  if (next < 8) setGoal({ x: DOORS[next][0], y: DOORS[next][1] + 6, top: 182, reach: 100, label: `Ouvrir la porte ${ERAS[next].years}`, verb: 'Entrer', run: () => openDoor(next) });
  else setGoal(null);
  refresh();
}
function openDoor(i) {
  if (!open(i)) { toast('Terminez l’époque précédente pour ouvrir cette porte'); return; }
  const item = ERAS[i];
  lookAt(432, DOORS[i][1] - 80, 1.15);
  panel({
    kicker: item.years, title: item.title, close: hidePanel,
    content: [item.fiction && h('p', { class: 'fiction' }, 'Projection fictive : un scénario imaginé pour le jeu.'), h('div', { class: 'speech' }, h('img', { src: face(i), alt: '' }), h('p', {}, item.intro))],
    actions: [button('Franchir la porte', () => { hidePanel(); travel(+item.years.slice(0, 4), item.title, () => enterEra(i)); }, 'main')],
  });
}

/* ---------- une époque ---------- */
function enterEra(i) {
  era = i; step = 0; faults = 0; replay = save.done.includes(i);
  const place = PLACES[i], spots = LAYOUT[place.room];
  setRoom(place.room, { rules: place.rules, light: place.light });
  world.hero.sheet = dressed(save.dress);
  placeHero(432, 1330);
  world.actors.push({ sheet: person(PEOPLE[i]), x: spots[0][0], y: spots[0][1], h: 212, solid: 40, who: true });
  spots.slice(1).forEach(([x, y], k) => {
    world.actors.push({ image: art('table'), x, y, h: 128, w: 128, solid: 46 });
    world.actors.push({ image: art(tableArt(i, k + 1)), x, y, z: y + 1, h: 92, up: 82, shadow: false });
  });
  nextStep();
}
function tableArt(i, k) {
  const q = ERAS[i].games[k];
  if (q.type === 'select') return artOf(q.good[0]);
  return k === 1 ? 'livre' : ICONS[i] === 'livre' ? 'programme' : ICONS[i];
}
function nextStep() {
  const [x, y] = LAYOUT[PLACES[era].room][step], who = ERAS[era].patient.split(',')[0];
  setGoal({ x, y, stand: step ? 100 : 118, top: step ? 190 : 222, label: step ? `Défi ${step + 1} sur 3` : `Parler à ${who}`, verb: step ? 'Relever le défi' : 'Parler', run: challenge });
}
const patient = () => world.actors.find(a => a.who);

function challenge() {
  const item = ERAS[era], q = item.games[step], [x, y] = LAYOUT[PLACES[era].room][step];
  lookAt(x, y - 95, step ? 1.5 : 1.7);
  if (!step) patient().flip = false;
  const intro = step ? null : h('div', { class: 'speech', style: 'margin-bottom:14px' }, h('img', { src: face(era), alt: '' }), h('div', {}, h('b', {}, item.patient), h('div', {}, h('span', { class: 'mood' }, words(item.mood)))));
  const note = h('p', { class: 'note no', role: 'status', hidden: true });
  const list = h('div', { class: 'choices' }), area = h('div', {});
  panel({ kicker: step ? `Défi ${step + 1} sur 3` : null, title: q.question, content: [intro, area, list, note] });
  if (!step) $('#panel h2').before(intro);
  let found = 0;
  const wrong = b => {
    faults++; sound('soft');
    b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
    note.hidden = false; note.replaceChildren(h('b', {}, 'Pas tout à fait. '), `${q.why} Réessayez !`);
    note.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const right = (b, total) => {
    b.disabled = true; b.classList.remove('nope'); b.classList.add('right'); note.hidden = true; found++;
    sound(found === total ? 'good' : 'star');
    if (found === total) { for (const c of list.children) c.disabled = true; setTimeout(() => succeed(q), 550); }
  };
  const add = (text, run, image) => {
    const b = h('button', { class: 'choice', type: 'button' }, image && h('img', { src: artUrl(image), alt: '' }), h('span', {}, words(text)));
    b.onclick = () => run(b);
    list.append(b);
  };
  if (q.type === 'quiz') shuffle(q.answers).forEach(text => add(text, b => (text === q.answers[0] ? right(b, 1) : wrong(b))));
  else if (q.type === 'select') {
    list.className = 'choices pictures five';
    shuffle([...q.good, ...q.bad]).forEach(text => add(text, b => (q.good.includes(text) ? right(b, q.good.length) : wrong(b)), artOf(text)));
  } else { // remettre dans l'ordre, ou associer
    const pairs = q.type === 'match', slots = (pairs ? q.pairs.map(p => p[0]) : q.list.map(() => '…')).map(text => h('li', {}, text));
    const mark = () => slots.forEach((s, i) => s.classList.toggle('now', i === found));
    area.append(h('ol', { class: 'steps' }, slots)); mark();
    const answers = pairs ? q.pairs.map(p => p[1]) : q.list;
    list.classList.add('tight');
    shuffle(answers).forEach(text => add(text, b => {
      if (text !== answers[found]) { wrong(b); return; }
      slots[found].classList.add('full'); slots[found].textContent = pairs ? `${q.pairs[found][0]} : ${text}` : text;
      b.hidden = true; right(b, answers.length); mark();
    }));
  }
}
function succeed(q) {
  const [x, y] = LAYOUT[PLACES[era].room][step];
  step++;
  if (!replay) { save.coins += 10; store(); }
  hearts(x, y - 150, 18); world.hero.joy = 0.8; patient().joy = 0.8;
  refresh();
  panel({ title: 'Bravo !', content: [h('p', {}, q.why), !replay && h('p', {}, 'Vous gagnez ', coins(10))], actions: [button('Continuer', () => { if (step === 3) finish(); else { hidePanel(); nextStep(); } }, 'main')] });
}
function finish() {
  const item = ERAS[era], i = era, stars = faults === 0 ? 3 : faults < 3 ? 2 : 1, first = !save.done.includes(i);
  if (first) save.done.push(i);
  save.stars[i] = Math.max(save.stars[i] || 0, stars);
  store(); sound('chime'); setGoal(null); hearts(432, 700, 30); world.hero.joy = 1.6; patient().joy = 1.6;
  panel({
    size: 'grand', title: `Époque ${yearsOf(i)} accomplie`,
    content: [h('div', { class: 'center' }, h('img', { class: 'prize', src: artUrl(PRIZES[i]), alt: '' }), h('h2', { style: 'padding:0;margin:0' }, words(item.reward)), starRow(stars, true)), h('p', { class: 'fact' }, h('b', {}, item.fiction ? 'Projection fictive' : 'Fiche historique'), item.sheet)],
    actions: [button(save.done.length === 8 && first ? 'Voyage accompli !' : 'Revenir à la place', () => { hidePanel(); travel(2026, 'Place du temps', () => { enterHub(); if (save.done.length === 8 && first) setTimeout(ending, 1500); }); }, 'main')],
  });
}
function ending() {
  world.hero.joy = 3; hearts(world.hero.x, world.hero.y - 200, 40); sound('chime');
  const n = Object.values(save.stars).reduce((a, b) => a + b, 0);
  panel({
    size: 'grand', title: 'Voyage accompli !', close: hidePanel,
    content: [h('p', {}, `Huit époques, ${n} étoiles sur 24. La vitrine est complète.`), h('div', { class: 'shelf' }, ERAS.map((e, i) => h('div', {}, h('img', { src: artUrl(PRIZES[i]), alt: '' }), words(e.reward))))],
    actions: [button('Revoir mes fiches', collection), button('Continuer', hidePanel, 'main')],
  });
}

/* ---------- menus ---------- */
const back = () => (world.started ? menu() : hidePanel());
function menu() {
  panel({
    title: 'Menu', close: hidePanel,
    content: [h('div', { class: 'menuList' },
      era >= 0 && button('Recommencer cette époque', () => { const i = era; hidePanel(); enterEra(i); }),
      button('Vitrine et fiches', collection), button('Garde-robe', wardrobe), button('Sources historiques', sources), button('Effacer la progression', erase),
      button('Changer de jeu', () => { location.href = '../'; }))],
  });
}
function collection() {
  panel({
    title: 'Vitrine', size: 'grand', close: back,
    content: [h('div', { class: 'shelf' }, ERAS.map((e, i) => h('div', { class: save.done.includes(i) ? '' : 'no' }, h('img', { src: artUrl(PRIZES[i]), alt: '' }), save.done.includes(i) ? words(e.reward) : e.years, save.done.includes(i) && starRow(save.stars[i] || 1)))),
      h('div', { style: 'margin-top:16px' }, save.done.length ? [...save.done].sort((a, b) => a - b).map(i => h('div', { class: 'page' }, h('img', { src: face(i), alt: '' }), h('div', {}, h('b', {}, ERAS[i].years), h('p', {}, ERAS[i].fiction ? h('i', {}, 'Projection fictive. ') : null, ERAS[i].sheet)))) : h('p', {}, 'Terminez une époque pour gagner son objet et sa fiche.'))],
    actions: [button('Fermer', hidePanel, 'main')],
  });
}
function wardrobe() {
  panel({
    title: 'Garde-robe', size: 'grand', close: back,
    content: [h('p', {}, 'Vos pièces : ', coins(save.coins)), h('div', { class: 'shelf' }, DRESSES.map((d, i) => {
      const owned = save.owned.includes(i), worn = save.dress === i;
      return h('button', { class: `dress ${worn ? 'worn' : ''}`, type: 'button', 'aria-pressed': worn, onclick: () => {
        if (!owned) { if (save.coins < d.price) { sound('soft'); toast(`Il manque ${d.price - save.coins} pièces`); return; } save.coins -= d.price; save.owned.push(i); }
        save.dress = i; world.hero.sheet = dressed(i); store(); sound('star'); refresh(); wardrobe();
      } }, h('img', { src: dressed(i).url ||= dressed(i).canvas.toDataURL(), alt: '' }), d.name, h('div', {}, worn ? 'Portée' : owned ? 'Mettre' : coins(d.price)));
    }))],
    actions: [button('Fermer', hidePanel, 'main')],
  });
}
function sources() {
  panel({ title: 'Sources historiques', size: 'grand', close: back, content: SOURCES.split('<br><br>').map(t => h('p', {}, t)), actions: [button('Fermer', hidePanel, 'main')] });
}
function erase() {
  panel({
    title: 'Tout effacer ?', close: back, content: [h('p', {}, 'Les époques, les pièces et les tenues de ce jeu seront perdues.')],
    actions: [button('Garder ma partie', back, 'main'), button('Effacer', () => { save = EMPTY(); store(); hidePanel(); enterHub(); toast('Nouvelle partie'); })],
  });
}
$('#menuBtn').onclick = () => { if (!world.busy) menu(); };
$('#home').onclick = () => panel({
  title: 'Revenir à la place ?', content: [h('p', {}, 'Cette époque recommencera au premier défi.')],
  actions: [button('Rester ici', hidePanel, 'main'), button('Revenir', () => { hidePanel(); travel(2026, 'Place du temps', enterHub); })],
});

/* ---------- accueil ---------- */
async function main() {
  let n = 0;
  await Promise.all([loadImages(['midwife', 'patient-old', 'patient-mid', 'patient-now', 'hub', 'room-old', 'room-hospital', 'room-now'], () => { const b = $('.bar i'); if (b) b.style.width = `${++n * 12.5}%`; }), document.fonts.load('700 27px Baloo').catch(() => {})]);
  enterHub(); setGoal(null); start();
  $('#menu').replaceChildren(
    button(save.done.length ? 'Continuer' : 'Jouer', () => { startAudio('theme'); leaveTitle(() => { enterHub(); if (!save.done.length) tip(); }); }, 'main'),
    h('a', { class: 'other', href: '../' }, 'Choisir l’autre jeu'));
  if (new URLSearchParams(location.search).has('test')) window.jeu = { enterEra, enterHub, challenge, save, wardrobe, collection, ending, menu, state: () => ({ era, step, faults, coins: save.coins, done: save.done }) };
}
main().catch(error => {
  console.error(error);
  $('#menu').replaceChildren(h('p', {}, 'Le jeu n’a pas pu se charger. Vérifiez la connexion, puis réessayez.'), button('Réessayer', () => location.reload(), 'main'));
});
