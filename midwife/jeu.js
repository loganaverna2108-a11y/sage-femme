// Midwife Through Time, version peinte. Le déroulement du jeu ; les textes sont dans data.js.
import { EPOCHS, NOW, CONTRACTION, HELP, COMPLICATIONS_BEFORE, COMPLICATIONS_AFTER, CARE, BADGES } from './data.js';
import { $, h, button, panel, hidePanel, question, shuffle, toast } from '../commun/ui.js';
import { world, setRoom, placeHero, setGoal, lookAt, refresh, hearts, travel, start, leaveTitle, tip, wait } from '../commun/monde.js';
import { loadImages, person, portrait, dye } from '../commun/personnages.js';
import { art, artUrl } from '../commun/objets.js';
import { startAudio, sound } from '../commun/audio.js';
import { drawDiploma } from './diplome.js';

/* ---------- images de chaque époque ---------- */
const TOOLS = ['bassineLinge', 'lingeSavon', 'pinard', 'tensio', 'moniteur', 'doppler', 'moniteurNum', 'echographe'];
const MOTHERS = [
  { base: 'patient-old' },
  { base: 'patient-old', robe: [205, 0.28, 0.9], cheveux: 'roux' },
  { base: 'patient-mid' },
  { base: 'patient-mid', robe: [352, 0.62, 0.95], cheveux: 'noir', peau: 'mate' },
  { base: 'patient-now', robe: [32, 0.72, 0.98], cheveux: 'roux' },
  { base: 'patient-now', robe: [262, 0.36, 1.08], cheveux: 'noir' },
  { base: 'patient-mid', robe: [172, 0.36, 0.95], cheveux: 'blond', lunettes: true },
  { base: 'patient-now', robe: [44, 0.78, 1.12], cheveux: 'noir', peau: 'brune', fleur: '#ff9fb8' },
];
// la tenue de la sage-femme change avec le temps
const DRESS = [undefined, [350, 0.32, 0.8], [212, 0.42, 0.98], [205, 0.3, 1.1], [165, 0.32, 1.02], [262, 0.36, 1.04], [188, 0.42, 0.92], undefined].map(robe => ({ base: 'midwife', robe }));
const CANDLES = [[432, 150, 430, '#ffcf88a0'], [215, 330, 330, '#ffc27a90'], [772, 140, 320, '#ffc27a80']];
const PLACES = [
  { room: 'maison', light: { tint: '#e2cfdc', lamps: CANDLES } },
  { room: 'maison', rules: [dye([240, 330], 95, 0.9), dye([185, 239], 130, 0.8)], light: { tint: '#fff3de', lamps: [] } },
  { room: 'hopital' },
  { room: 'hopital', rules: [dye([170, 235], -48, 0.6, 1.03), dye([260, 330], -80, 0.9)] },
  { room: 'hopital', rules: [dye([170, 235], -162, 0.85, 1.05), dye([260, 330], -115, 0.9)] },
  { room: 'moderne', rules: [dye([70, 185], 118, 0.95, 1.03)] },
  { room: 'moderne', rules: [dye([70, 185], 62, 1.1, 1.02)] },
  { room: 'moderne' },
];
const LAYOUT = { maison: { mother: [432, 520], tool: [610, 930] }, hopital: { mother: [475, 480], tool: [600, 890] }, moderne: { mother: [410, 520], tool: [600, 930] } };

/* ---------- sauvegarde (la même que la version 3D) ---------- */
const KEY = 'midwife-through-time-2';
let save = { name: '', scores: [], date: '' };
try {
  const old = JSON.parse(localStorage.getItem(KEY));
  if (old && Array.isArray(old.scores)) save = { name: String(old.name || ''), scores: old.scores.slice(0, 8).map(Number), date: String(old.date || '') };
} catch { /* sauvegarde illisible : nouvelle partie */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* navigation privée */ } };
const total = () => save.scores.reduce((a, b) => a + b, 0);
const starsOf = score => (score >= 110 ? 3 : score >= 80 ? 2 : 1);
const starRow = (n, big) => h('div', { class: `stars${big ? ' big' : ''}`, role: 'img', 'aria-label': `${n} étoiles sur 3` }, '★'.repeat(n), h('u', {}, '★'.repeat(3 - n)));
const face = i => portrait(person(MOTHERS[i]));

let index = -1, points = 0, breath = null, visit = 0;
world.onHud = () => {
  $('#home').hidden = index < 0 || !$('#panel').hidden;
  $('#place').textContent = index < 0 ? save.name : EPOCHS[index].years;
  $('#points').textContent = index < 0 ? `${total()} / 1000 points` : `${EPOCHS[index].name} · ${Math.min(125, points)} points`;
};
world.onFrame = dt => breath?.update(dt);
const mother = () => world.actors.find(a => a.who);

/* ---------- la place de la machine ---------- */
// les mamans déjà accompagnées viennent s'y promener avec leur bébé
const GUESTS = [[120, 520], [745, 520], [130, 760], [735, 760], [250, 1330], [614, 1330], [330, 400], [540, 400]];
function enterHub() {
  index = -1; visit++; breath = null;
  setRoom('hub');
  world.hero.sheet = person(DRESS[7]);
  placeHero(432, 1130);
  save.scores.forEach((_, i) => world.actors.push({ sheet: person(MOTHERS[i]), x: GUESTS[i][0], y: GUESTS[i][1], h: 172, solid: 34, baby: true, flip: GUESTS[i][0] > 432 }));
  world.actors.push({ image: art('lutrin'), x: 170, y: 1000, h: 135, solid: 40 }, { image: art('chevalet'), x: 694, y: 1000, h: 150, solid: 46 });
  world.spots.push({ x: 170, y: 1004, top: 140, verb: 'Lire le livre', run: showBook }, { x: 694, y: 1004, top: 150, verb: 'Voir le diplôme', run: showDiploma });
  hubGoal();
}
function hubGoal() {
  const machine = { x: 432, y: 745, top: 330, reach: 135, verb: 'Voyager', run: showTimeline };
  if (save.scores.length >= 8) {
    world.spots.push(machine);
    setGoal({ x: 694, y: 1004, top: 156, label: 'Recevoir mon diplôme', verb: 'Voir le diplôme', run: showDiploma });
  } else setGoal({ ...machine, label: save.scores.length ? 'Choisir l’époque suivante' : 'Rejoindre la machine temporelle' });
}

function showTimeline() {
  const n = save.scores.length;
  const cards = EPOCHS.map((e, i) => h('button', { class: `epoch ${i < n ? 'done' : i === n ? 'next' : ''}`, type: 'button', disabled: i > n, onclick: () => { hidePanel(); travel(+e.years.slice(0, 4), `${e.name}, ${e.years}`, () => enterEpoch(i)); } },
    h('img', { src: face(i).url, alt: '' }), e.years, h('small', {}, i <= n ? e.name : 'À venir'), i < n && starRow(starsOf(save.scores[i]))));
  const { body } = panel({ title: 'Frise temporelle', size: 'grand', close: hidePanel, content: [h('p', {}, 'Choisissez une destination.'), h('div', { class: 'epochs' }, cards)], actions: [button('Livre et badges', showBook)] });
  const next = body.querySelector('.next');
  if (next) body.scrollTop = Math.max(0, next.offsetTop - body.clientHeight * 0.5);
}
function showBook() {
  const n = save.scores.length;
  panel({
    title: 'Livre historique', size: 'grand', close: hidePanel,
    content: [h('ul', { class: 'badges' }, BADGES.map(b => h('li', { class: n >= b.need ? '' : 'no' }, n >= b.need ? b.name : `${b.name} (${n}/${b.need})`))),
      n ? EPOCHS.slice(0, n).map((e, i) => h('div', { class: 'page' }, h('img', { src: face(i).url, alt: '' }), h('div', {}, h('b', {}, e.years), h('p', {}, e.fact)))) : h('p', {}, 'Le livre se remplira après chaque naissance.')],
    actions: [button('Fermer', hidePanel, 'main')],
  });
}
let diplomaUrl;
async function showDiploma() {
  const n = save.scores.length;
  if (n < 8) { panel({ title: 'Diplôme', close: hidePanel, content: [h('p', {}, `Accompagnez les huit naissances pour le recevoir. Vous en êtes à ${n} sur 8.`)], actions: [button('Fermer', hidePanel, 'main')] }); return; }
  const blob = await drawDiploma({ name: save.name, total: total(), date: save.date, portraits: EPOCHS.map((_, i) => face(i)) });
  if (diplomaUrl) URL.revokeObjectURL(diplomaUrl);
  diplomaUrl = URL.createObjectURL(blob);
  const file = new File([blob], 'diplome-midwife-through-time.png', { type: 'image/png' }), url = diplomaUrl;
  const list = [button('Enregistrer l’image', () => { h('a', { href: url, download: file.name }).click(); toast('Image enregistrée'); }, 'main')];
  if (navigator.canShare?.({ files: [file] })) list.push(button('Partager', () => navigator.share({ files: [file] }).catch(() => {})));
  panel({ title: 'Votre diplôme', size: 'grand', close: hidePanel, content: [h('img', { class: 'diploma', src: url, alt: `Diplôme honorifique de ${save.name}, ${total()} points sur 1000` })], actions: list });
  hearts(world.hero.x, world.hero.y - 200, 30); world.hero.joy = 2; for (const a of world.actors) if (a.baby) a.joy = 1.5;
}

/* ---------- une époque ---------- */
function enterEpoch(i) {
  index = i; points = 0; visit++; breath = null;
  const place = PLACES[i], at = LAYOUT[place.room];
  setRoom(place.room, { rules: place.rules, light: place.light });
  world.hero.sheet = person(DRESS[i]);
  placeHero(432, 1330);
  world.actors.push(
    { sheet: person(MOTHERS[i]), x: at.mother[0], y: at.mother[1], h: 212, solid: 40, who: true },
    { image: art('table'), x: at.tool[0], y: at.tool[1], h: 128, solid: 46 },
    { image: art(TOOLS[i]), x: at.tool[0], y: at.tool[1], z: at.tool[1] + 1, h: 100, up: 80, shadow: false });
  setGoal({ x: at.mother[0], y: at.mother[1], stand: 118, label: `Parler à ${EPOCHS[i].name}`, verb: 'Parler', run: meet });
}
const spotOf = name => LAYOUT[PLACES[index].room][name];
const lookMother = zoom => lookAt(spotOf('mother')[0], spotOf('mother')[1] - 100, zoom);
const step = (n, name) => `Étape ${n} sur 5 · ${name}`;
const earn = (right, max) => { points += right ? max : 5; refresh(); if (right) world.hero.joy = 0.6; };

function meet() {
  const e = EPOCHS[index];
  lookMother(1.7);
  panel({
    kicker: `${e.name}, ${e.years}`,
    content: [h('div', { class: 'speech' }, h('img', { src: face(index).url, alt: '' }), h('p', {}, `« ${e.story} »`)), h('p', { class: 'fact', style: 'margin-top:14px' }, h('b', {}, 'À cette époque'), e.fact)],
    actions: [button('Je vous accompagne', () => {
      hidePanel();
      const [x, y] = spotOf('tool');
      setGoal({ x, y, stand: 100, top: 200, label: 'Préparer le matériel', verb: 'Choisir', run: chooseTool });
    }, 'main')],
  });
}
function chooseTool() {
  const e = EPOCHS[index], [x, y] = spotOf('tool');
  lookAt(x, y - 95, 1.5);
  question({
    kicker: step(1, 'le matériel'), title: `Quel matériel correspond à ${e.years} ?`, good: e.tool, explain: `Matériel de l’époque : ${e.tool}.`,
    options: shuffle([index, ...e.others]).map(i => ({ label: EPOCHS[i].tool, image: artUrl(TOOLS[i]) })),
    stars: right => { earn(right, 25); if (right) hearts(x, y - 170, 10); },
    next: () => question({
      kicker: step(2, 'l’histoire'), title: e.quiz.question, good: e.quiz.good, options: shuffle([e.quiz.good, e.quiz.bad]).map(label => ({ label })), explain: `La bonne réponse : ${e.quiz.good}.`,
      stars: right => earn(right, 25),
      next: () => { hidePanel(); const [mx, my] = spotOf('mother'); setGoal({ x: mx, y: my, stand: 118, label: `Aider ${e.name}, le travail commence`, verb: 'Accompagner', run: labour }); },
    }),
  });
}
function labour() {
  lookMother(1.7);
  question({
    kicker: step(3, 'le travail'), title: CONTRACTION.question, good: CONTRACTION.good, options: shuffle([CONTRACTION.good, CONTRACTION.bad]).map(label => ({ label })),
    stars: right => earn(right, 25),
    next: () => (Math.random() < 0.4 ? complication(COMPLICATIONS_BEFORE, breathing) : breathing()),
  });
}
function complication(list, next) {
  question({ kicker: 'Imprévu', title: shuffle(list)[0], good: HELP.good, options: shuffle([HELP.good, HELP.bad]).map(label => ({ label })), stars: right => { if (right) { points += 5; refresh(); } }, next });
}

/* respirer ensemble : on maintient pendant que le cercle grandit, on relâche quand il rétrécit */
const IN = 3.4, OUT = 3.6, TURNS = 3;
function breathing() {
  const e = EPOCHS[index], circle = h('i'), word = h('b', {}, 'Prête ?'), box = h('div', { class: 'breath' }, circle, word), beats = Array.from({ length: TURNS }, () => h('i'));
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
    if (!state.on) { circle.style.transform = `scale(${0.56 + Math.sin(world.time * 2) * 0.025})`; return; }
    state.t += dt;
    const turn = Math.floor(state.t / (IN + OUT)), t = state.t % (IN + OUT), inhale = t < IN;
    if (turn >= TURNS) { breath = null; mother().puff = 0; endBreathing(state.good / state.sum); return; }
    const u = inhale ? t / IN : 1 - (t - IN) / OUT;
    state.value = u * u * (3 - 2 * u);
    mother().puff = state.value;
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
  points += ratio > 0.9 ? 25 : Math.max(5, Math.round(ratio * 25)); refresh();
  sound(ratio > 0.6 ? 'good' : 'soft');
  panel({
    kicker: step(4, 'la respiration'), title: ratio > 0.85 ? 'Un souffle parfait !' : ratio > 0.55 ? 'Très joli rythme.' : 'Vous avez soufflé ensemble.',
    content: [h('p', {}, `${EPOCHS[index].name} se sent soutenue. Le bébé arrive…`)], actions: [button('Accueillir le bébé', birth, 'main')],
  });
}
async function birth() {
  hidePanel(); setGoal(null);
  const mine = visit, w = document.createElement('div');
  world.busy = true; refresh(); lookMother(1.55);
  w.style.cssText = 'position:fixed;inset:0;z-index:9;background:radial-gradient(#fff,#ffe9d9);opacity:0;transition:opacity .7s';
  document.body.append(w); await wait(30); w.style.opacity = 1; await wait(850);
  const [x, y] = spotOf('mother');
  if (mine === visit) { Object.assign(mother(), { baby: true, joy: 1.2 }); placeHero(x + 135, y + 34, true); world.hero.joy = 1.2; }
  w.style.opacity = 0; sound('chime'); hearts(x, y - 140, 34);
  await wait(1900); w.remove();
  world.busy = false; refresh();
  if (mine === visit) care();
}
function care() {
  lookMother(1.6);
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
    points += [5, 5, 15, 25][right]; refresh(); sound(right === 3 ? 'good' : 'soft');
    for (const b of list.children) { b.disabled = true; b.classList.remove('picked'); b.classList.add(CARE.good.includes(b.textContent) ? 'right' : picked.has(b.textContent) ? 'wrong' : 'off'); }
    const note = h('p', { class: `note ${right === 3 ? 'yes' : 'no'}`, role: 'status' }, h('b', {}, right === 3 ? 'Bien vu ! ' : 'À retenir. '), `${CARE.answer}.`);
    body.append(note); note.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    foot.replaceChildren(button('Continuer', () => (Math.random() < 0.25 ? complication(COMPLICATIONS_AFTER, finish) : finish()), 'main'));
  }
}
function finish() {
  const e = EPOCHS[index], score = Math.min(125, points), before = save.scores.length, [x, y] = spotOf('mother');
  save.scores[index] = Math.max(save.scores[index] || 0, score);
  if (save.scores.length === 8 && !save.date) save.date = new Date().toLocaleDateString('fr-BE');
  store(); sound('star'); hearts(x, y - 150, 24);
  const badge = save.scores.length > before && BADGES.find(b => b.need === save.scores.length);
  panel({
    size: 'grand', title: 'Maman et bébé vont bien !',
    content: [starRow(starsOf(score), true), h('p', {}, `${score} points sur 125.`), badge && h('p', { class: 'fact' }, h('b', {}, 'Nouveau badge'), badge.name),
      h('table', { class: 'compare' }, h('thead', {}, h('tr', {}, h('th', {}), h('th', {}, e.years), h('th', {}, 'Aujourd’hui'))), h('tbody', {}, Object.keys(NOW).map(k => h('tr', {}, h('th', { scope: 'row' }, k), h('td', {}, e.compare[k]), h('td', {}, NOW[k])))))],
    actions: [button(save.scores.length === 8 ? 'Vers mon diplôme' : 'Continuer le voyage', () => { hidePanel(); travel(2026, 'Place de la machine', enterHub); }, 'main')],
  });
}

/* ---------- menus et accueil ---------- */
$('#menuBtn').onclick = () => {
  if (world.busy || !$('#panel').hidden) return;
  panel({ title: 'Menu', close: hidePanel, content: [h('div', { class: 'menuList' }, button('Livre et badges', showBook), button('Version 3D de ce jeu', () => { location.href = '../3d/'; }), button('Changer de jeu', () => { location.href = '../'; }))] });
};
$('#home').onclick = () => panel({
  title: 'Revenir à la machine ?', content: [h('p', {}, 'Cette naissance recommencera depuis le début la prochaine fois.')],
  actions: [button('Rester ici', hidePanel, 'main'), button('Revenir', () => { hidePanel(); travel(2026, 'Place de la machine', enterHub); })],
});
function begin(name, fresh) {
  if (fresh) save = { name: name || 'Rose', scores: [], date: '' };
  store(); startAudio('berceuse');
  leaveTitle(() => { enterHub(); if (fresh) tip(); });
}
function mainMenu() {
  const input = h('input', { maxlength: 20, placeholder: 'Rose', autocomplete: 'nickname', enterkeyhint: 'go' });
  const fresh = () => begin(input.value.trim(), true), other = h('a', { class: 'other', href: '../' }, 'Choisir l’autre jeu');
  const list = save.name
    ? [button(`Continuer, ${save.name}`, () => begin('', false), 'main'), h('p', { style: 'margin:0' }, `${save.scores.length} époque${save.scores.length > 1 ? 's' : ''} sur 8, ${total()} points`), button('Nouvelle partie', () => {
      $('#menu').replaceChildren(h('p', { style: 'margin:0' }, 'La partie en cours sera effacée.'), h('label', {}, h('span', {}, 'Votre pseudonyme'), input), button('Commencer', fresh, 'main'), button('Retour', mainMenu)); input.focus();
    }), other]
    : [h('label', {}, h('span', {}, 'Votre pseudonyme'), input), button('Nouvelle partie', fresh, 'main'), other];
  input.addEventListener('keydown', e => { if (e.key === 'Enter') fresh(); });
  $('#menu').replaceChildren(...list);
}
async function main() {
  let n = 0;
  await Promise.all([loadImages(['midwife', 'patient-old', 'patient-mid', 'patient-now', 'hub', 'room-old', 'room-hospital', 'room-now'], () => { const b = $('.bar i'); if (b) b.style.width = `${++n * 12.5}%`; }), document.fonts.load('700 27px Baloo').catch(() => {})]);
  enterHub(); setGoal(null); placeHero(432, 930); start(); mainMenu();
  if (new URLSearchParams(location.search).has('test')) window.jeu = { enterEpoch, enterHub, birth, breathing, showDiploma, save, begin, state: () => ({ index, points, scores: save.scores }) };
}
main().catch(error => {
  console.error(error);
  $('#menu').replaceChildren(h('p', {}, 'Le jeu n’a pas pu se charger. Vérifiez la connexion, puis réessayez.'), button('Réessayer', () => location.reload(), 'main'));
});
