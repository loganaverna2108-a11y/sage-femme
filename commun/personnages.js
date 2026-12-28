// Personnages et pièces : les images peintes d'origine, avec d'autres couleurs selon l'époque.
const BASE = new URL('images/', import.meta.url);
const files = {};
export async function loadImages(names, onStep = () => {}) {
  await Promise.all(names.map(async name => {
    const image = new Image();
    image.src = new URL(`${name}.webp`, BASE);
    await image.decode();
    files[name] = image;
    onStep();
  }));
}
export const picture = name => files[name];

// Change certaines couleurs d'une image. Une règle = quels pixels (teinte, vivacité, clarté, endroit) → nouvelle couleur.
export function recolor(image, rules, retouch) {
  const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0);
  retouch?.(g, w, h);
  if (!rules.length) return canvas;
  const data = g.getImageData(0, 0, w, h), d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    const r = d[i] / 255, v = d[i + 1] / 255, b = d[i + 2] / 255, max = Math.max(r, v, b), min = Math.min(r, v, b), k = max - min;
    let l = (max + min) / 2, s = k ? Math.min(1, k / (1 - Math.abs(2 * l - 1))) : 0;
    let hue = k ? 60 * (max === r ? ((v - b) / k + 6) % 6 : max === v ? (b - r) / k + 2 : (r - v) / k + 4) : 0;
    const px = (i / 4 % w) / w, py = Math.floor(i / 4 / w) / h;
    for (const q of rules) {
      const inHue = q.h[0] <= q.h[1] ? hue >= q.h[0] && hue <= q.h[1] : hue >= q.h[0] || hue <= q.h[1];
      if (!inHue || s < q.s[0] || s > q.s[1] || l < q.l[0] || l > q.l[1] || (q.where && !q.where(px, py))) continue;
      hue = q.shift !== undefined ? (hue + q.shift + 360) % 360 : q.to[0];
      s = Math.min(1, q.shift !== undefined ? s * q.to[1] : q.to[1]);
      l = Math.min(1, l * q.to[2]);
      const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(hue / 60 % 2 - 1)), m = l - c / 2, z = hue / 60 | 0;
      d[i] = ((z === 0 || z === 5 ? c : z === 1 || z === 4 ? x : 0) + m) * 255;
      d[i + 1] = ((z === 1 || z === 2 ? c : z === 0 || z === 3 ? x : 0) + m) * 255;
      d[i + 2] = ((z === 3 || z === 4 ? c : z === 2 || z === 5 ? x : 0) + m) * 255;
      break;
    }
  }
  g.putImageData(data, 0, 0);
  return canvas;
}

// Repères de chaque dessin, en fraction de l'image : yeux, bas de la robe, visage, cheveux.
const face = (x, y, rx, ry) => (px, py) => ((px - x) / rx) ** 2 + ((py - y) / ry) ** 2 < 1;
const SHAPES = {
  midwife: { eyes: [[0.374, 0.243], [0.637, 0.243]], hem: 0.915, belly: [0.5, 0.52], face: face(0.505, 0.255, 0.37, 0.075), hair: 0.3, dress: { h: [335, 12], s: [0.15, 1], l: [0.2, 0.95], where: (x, y) => y > 0.33 } },
  'patient-old': { eyes: [[0.437, 0.212], [0.74, 0.2]], hem: 0.945, belly: [0.62, 0.52], face: face(0.6, 0.215, 0.32, 0.062), hair: 0.27, dress: { h: [30, 62], s: [0, 0.55], l: [0.32, 0.9] } },
  'patient-mid': { eyes: [[0.364, 0.208], [0.636, 0.208]], hem: 0.85, belly: [0.5, 0.53], face: face(0.5, 0.215, 0.33, 0.062), hair: 0.32, dress: { h: [180, 240], s: [0.1, 1], l: [0.15, 0.97] } },
  'patient-now': { eyes: [[0.348, 0.201], [0.625, 0.201]], hem: 0.85, belly: [0.36, 0.52], face: face(0.485, 0.215, 0.33, 0.07), hair: 0.46, dress: { h: [48, 180], s: [0.03, 1], l: [0.15, 0.95] } },
};
const SKINS = { mate: [24, 0.52, 0.84], brune: [22, 0.42, 0.62] };
const HAIRS = { noir: [18, 0.22, 0.5], roux: [16, 0.62, 1.12], blond: [40, 0.62, 1.55], chatain: [24, 0.4, 0.75], gris: [25, 0.08, 1.4] };

const sheets = {};
// look = { base, robe: [teinte, vivacité, clarté], cheveux, peau, lunettes, fleur }
export function person(look) {
  const key = JSON.stringify(look);
  if (sheets[key]) return sheets[key];
  const shape = SHAPES[look.base], rules = [];
  if (look.robe) rules.push({ ...shape.dress, to: look.robe });
  if (look.robe && look.base === 'patient-old') rules.push({ h: [33, 65], s: [0, 0.85], l: [0.3, 0.93], where: (x, y) => y > 0.34, to: look.robe });
  if (look.cheveux) rules.push({ h: [5, 45], s: [0.1, 0.8], l: [0.08, 0.62], where: (x, y) => y < shape.hair && !shape.face(x, y), to: HAIRS[look.cheveux] });
  if (look.robe && look.base === 'patient-now') rules.push({ h: [0, 360], s: [0, 0.14], l: [0.3, 0.86], where: (x, y) => y > 0.35 && y < 0.84, to: look.robe });
  const inEye = (x, y) => shape.eyes.some(([a, b]) => ((x - a) / 0.1) ** 2 + ((y - b) / 0.038) ** 2 < 1);
  if (look.peau) rules.push({ h: [350, 48], s: [0.22, 1], l: [0.55, 0.985], where: (x, y) => y < 0.62 && !inEye(x, y), to: SKINS[look.peau] }, { h: [10, 40], s: [0.62, 1], l: [0.62, 0.97], where: inEye, to: SKINS[look.peau] }, { h: [2, 40], s: [0.5, 1], l: [0.6, 0.97], where: (x, y) => y >= 0.62, to: SKINS[look.peau] });
  const canvas = recolor(files[look.base], rules);
  const w = canvas.width, h = canvas.height, g = canvas.getContext('2d');
  const [a, b] = shape.eyes, mid = g.getImageData(Math.round((a[0] + b[0]) / 2 * w), Math.round((a[1] + 0.02) * h), 1, 1).data;
  const lid = `rgb(${mid[0]},${mid[1]},${mid[2]})`;
  if (look.lunettes) {
    g.lineWidth = w * 0.018; g.strokeStyle = '#7a4a6a'; g.fillStyle = '#ffffff30';
    for (const [x, y] of shape.eyes) { g.beginPath(); g.ellipse(x * w, y * h, w * 0.115, w * 0.115, 0, 0, 7); g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo((a[0] + 0.115) * w, a[1] * h); g.lineTo((b[0] - 0.115) * w, b[1] * h); g.stroke();
  }
  if (look.fleur) {
    const x = (b[0] + 0.2) * w, y = (b[1] - 0.075) * h, r = w * 0.04;
    g.lineWidth = w * 0.008; g.strokeStyle = '#9a5b50';
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.257) * r, y + Math.sin(i * 1.257) * r, r * 0.8, 0, 7); g.fillStyle = look.fleur; g.fill(); g.stroke(); }
    g.beginPath(); g.arc(x, y, r * 0.65, 0, 7); g.fillStyle = '#ffd97a'; g.fill();
  }
  return (sheets[key] = { canvas, w, h, lid, ...shape });
}

// Portrait rond pour les fenêtres
export function portrait(sheet) {
  if (sheet.portrait) return sheet.portrait;
  const out = document.createElement('canvas');
  out.width = out.height = 240;
  const [a, b] = sheet.eyes, side = sheet.w * 1.12, cx = (a[0] + b[0]) / 2 * sheet.w, cy = a[1] * sheet.h;
  out.getContext('2d').drawImage(sheet.canvas, cx - side / 2, cy - side * 0.56, side, side, 0, 0, 240, 240);
  out.url = out.toDataURL();
  return (sheet.portrait = out);
}

/* ---------- pièces ---------- */
// Chaque pièce fait 864 × 1536. bounds = où l'on marche, solids = meubles [x, y, largeur, hauteur].
const HOME_SOLIDS = [[0, 280, 180, 395], [175, 330, 85, 100], [685, 280, 180, 400], [0, 1285, 165, 140], [680, 1285, 184, 160]];
export const ROOMS = {
  hub: { image: 'hub', bounds: [60, 350, 804, 1405], solids: [[285, 450, 295, 295], [0, 0, 205, 345], [660, 0, 204, 345], [0, 1130, 200, 406], [668, 1130, 200, 406]] },
  // salle avec quatre lits
  dortoir: { image: 'room-old', bounds: [50, 292, 815, 1405], solids: [...HOME_SOLIDS, [0, 880, 180, 425], [680, 885, 184, 425]] },
  // chez la famille : les deux lits du bas sont remplacés par du plancher
  maison: { image: 'room-old', bounds: [60, 292, 805, 1405], solids: HOME_SOLIDS.slice(0, 4).concat([[685, 1350, 135, 95]]), retouch: removeBeds },
  hopital: { image: 'room-hospital', bounds: [250, 205, 700, 1385], solids: [] },
  moderne: { image: 'room-now', bounds: [60, 195, 800, 1405], solids: [[140, 165, 190, 185], [0, 150, 128, 290], [505, 60, 360, 450], [0, 465, 210, 260], [0, 720, 138, 450], [0, 1185, 145, 220], [70, 1345, 140, 100], [735, 450, 130, 1000], [655, 1370, 100, 80]] },
};
function removeBeds(g, w, h) {
  const layer = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const copy = layer(); copy.getContext('2d').drawImage(g.canvas, 0, 0);
  // Recopie le plancher voisin en miroir (axe = colonne où finit le lit), avec des bords fondus.
  const fill = (axis, x0, x1, y0, y1, { up = 0, top = 0, bottom = 0 } = {}) => {
    const c = layer(), q = c.getContext('2d');
    q.save(); q.beginPath(); q.rect(x0, y0, x1 - x0, y1 - y0); q.clip();
    q.translate(axis * 2, 0); q.scale(-1, 1); q.drawImage(copy, 0, up); q.restore();
    q.globalCompositeOperation = 'destination-out';
    const fade = (from, to) => { const k = q.createLinearGradient(0, from, 0, to); k.addColorStop(0, '#000'); k.addColorStop(1, '#0000'); q.fillStyle = k; q.fillRect(x0, Math.min(from, to), x1 - x0, Math.abs(to - from)); };
    if (top) fade(y0, y0 + top);
    if (bottom) fade(y1, y1 - bottom);
    g.drawImage(c, 0, 0);
  };
  g.drawImage(copy, 0, 872, 31, 5, 0, 876, 31, 412);
  g.drawImage(copy, 831, 872, 33, 5, 831, 876, 33, 520);
  fill(248, 31, 78, 790, 1280, { top: 80 });
  fill(248, 78, 160, 790, 1298, { top: 80 });
  fill(248, 160, 248, 790, 1345, { top: 80, bottom: 40 });
  fill(614, 614, 700, 790, 1345, { top: 80, bottom: 40 });
  fill(614, 700, 772, 790, 1385, { top: 80, bottom: 60 });
  fill(614, 772, 831, 790, 1346, { top: 80 });
  fill(614, 770, 831, 1344, 1390, { up: 50, bottom: 12 });
}
const roomCache = new Map();
export function roomImage(name, rules = []) {
  const key = name + JSON.stringify(rules);
  if (!roomCache.has(key)) {
    if (roomCache.size > 2) roomCache.delete([...roomCache.keys()].find(k => !k.startsWith('hub')) ?? roomCache.keys().next().value);
    roomCache.set(key, recolor(files[ROOMS[name].image], rules, ROOMS[name].retouch));
  }
  return roomCache.get(key);
}
// Règle courte : décaler une famille de couleurs. dye([teinte min, max], décalage, vivacité, clarté)
export const dye = (h, shift, s = 1, l = 1, sat = [0.08, 1]) => ({ h, s: sat, l: [0.05, 0.99], shift, to: [0, s, l] });
