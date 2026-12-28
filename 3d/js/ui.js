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
