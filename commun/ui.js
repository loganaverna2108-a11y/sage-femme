// Fenêtres et boutons. Tout texte passe par textContent : un pseudonyme ne peut pas casser la page.
import { sound } from './audio.js';

export const $ = selector => document.querySelector(selector);

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'style') el.style.cssText = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return el;
}

document.body.insertAdjacentHTML('afterbegin', `
  <canvas id="scene" aria-hidden="true"></canvas>
  <header id="hud" hidden>
    <div id="where"><b id="place"></b><span id="points"></span></div>
    <button class="round" id="home" type="button" aria-label="Revenir à la place" hidden><svg viewBox="0 0 24 24"><path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9"/></svg></button>
    <button class="round" id="mute" type="button" aria-label="Son"><svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5V5.5L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 10 4.5 4.5m0-4.5L16 14.5"/></svg></button>
    <button class="round" id="menuBtn" type="button" aria-label="Menu"><svg viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button>
  </header>
  <button id="goal" type="button" hidden><i aria-hidden="true"></i><span></span><em>Y aller</em></button>
  <button id="act" type="button" hidden></button>
  <div id="stick" hidden aria-hidden="true"><i></i></div>
  <section id="panel" tabindex="-1" hidden></section>
  <div id="toast" role="status" hidden></div>
  <div id="warp" hidden aria-hidden="true"><div class="dial"><i></i><i></i><i></i></div><b></b><span></span></div>`);
const panelEl = $('#panel');
let onChange = () => {};
export const watchPanel = fn => { onChange = fn; };
export const panelOpen = () => !panelEl.hidden;

export function button(label, run, kind = '') {
  return h('button', { class: `btn ${kind}`, type: 'button', onclick: () => { sound('tap'); run(); } }, label);
}

// size : 'dialogue' (la scène reste visible) ou 'grand' (livre, frise, comparaison)
export function panel({ title, kicker, content = [], actions = [], size = 'dialogue', close }) {
  const foot = h('div', { class: 'actions' }, actions);
  const body = h('div', { class: 'body' },
    kicker && h('p', { class: 'kicker' }, kicker),
    title && h('h2', {}, title),
    content);
  panelEl.replaceChildren(body, foot);
  if (close) panelEl.append(h('button', { class: 'close', type: 'button', 'aria-label': 'Fermer', onclick: () => { sound('tap'); close(); } }, '×'));
  panelEl.className = size;
  panelEl.hidden = false;
  panelEl.style.animation = 'none';
  void panelEl.offsetWidth;
  panelEl.style.animation = '';
  body.scrollTop = 0;
  panelEl.focus({ preventScroll: true });
  onChange(size);
  return { body, foot };
}

export function hidePanel() {
  panelEl.hidden = true;
  panelEl.replaceChildren();
  onChange(null);
}

// Question à choix : la réponse s'explique dans la même fenêtre.
export function question({ kicker, title, options, good, explain, next, stars }) {
  const list = h('div', { class: options.some(o => o.image) ? 'choices pictures' : 'choices' });
  const { body, foot } = panel({ kicker, title, content: [list] });
  options.forEach(o => {
    const b = h('button', { class: 'choice', type: 'button' }, o.image && h('img', { src: o.image, alt: '' }), h('span', {}, o.label));
    b.onclick = () => {
      const right = o.label === good;
      sound(right ? 'good' : 'soft');
      [...list.children].forEach((c, i) => {
        c.disabled = true;
        c.classList.add(options[i].label === good ? 'right' : c === b ? 'wrong' : 'off');
      });
      stars?.(right);
      const note = h('p', { class: `note ${right ? 'yes' : 'no'}`, role: 'status' }, h('b', {}, right ? 'Bien vu ! ' : 'À retenir. '), explain || `La bonne décision : ${good}.`);
      body.append(note);
      const go = button('Continuer', () => next(right), 'main');
      foot.replaceChildren(go);
      go.focus({ preventScroll: true });
      onChange('dialogue');
      note.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    list.append(b);
  });
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

let toastTimer;
export function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}
