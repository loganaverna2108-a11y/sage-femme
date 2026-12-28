// Les pièces : la salle de la machine temporelle et les huit époques.
import * as THREE from 'three';
import { kit, bake, mat, glow, paint, screen } from './kit.js';
import { EPOCHS } from './data.js';

export const ROOM = { w: 9, d: 7, h: 3.1 };
const X = ROOM.w / 2, Z = ROOM.d / 2;
export const BED = { x: 0, z: -2.2, y: 0.66 };
export const MOTHER = { x: 0, z: -0.35 };

const floorCache = {};
// Le parquet d'origine est très orange : on le voile d'une couleur propre à l'époque.
function floorMat(name, tint, veil) {
  const key = name + tint + veil;
  if (!floorCache[key]) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const g = canvas.getContext('2d');
    g.fillStyle = veil || tint;
    g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    const image = new Image();
    image.onload = () => {
      g.drawImage(image, 0, 0, 512, 512);
      if (veil) { g.globalAlpha = 0.6; g.fillStyle = veil; g.fillRect(0, 0, 512, 512); }
      t.needsUpdate = true;
    };
    image.src = `assets/${name}.webp`;
    floorCache[key] = new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: 0.75 });
  }
  return floorCache[key];
}
/* ---------- petits objets ---------- */
const O = {
  bed(k, c, blanket, iron) {
    if (iron) {
      for (const z of [-1.12, 1.12]) {
        const h = z < 0 ? 1.15 : 0.8;
        for (const x of [-0.7, 0.7]) { k.cyl(0.035, 0.035, h, x, h / 2, z, c); k.ball(0.055, x, h, z, c); }
        k.limb([-0.7, h - 0.05, z], [0.7, h - 0.05, z], 0.028, c);
        for (let x = -0.46; x < 0.5; x += 0.23) k.cyl(0.015, 0.015, h - 0.4, x, h / 2 + 0.15, z, c, 8);
      }
      k.box(1.45, 0.1, 2.25, 0, 0.36, 0, c);
    } else {
      k.box(1.6, 1.25, 0.12, 0, 0.625, -1.14, c, 0.06);
      k.box(1.3, 0.12, 0.05, 0, 1.05, -1.06, c, 0.02);
      k.box(1.6, 0.68, 0.1, 0, 0.34, 1.14, c, 0.05);
      k.box(1.56, 0.26, 2.2, 0, 0.3, 0, c, 0.04);
    }
    k.box(1.42, 0.24, 2.14, 0, 0.5, 0, '#fffaf5', 0.09);
    k.box(1.1, 0.2, 0.42, 0, 0.7, -0.84, '#ffffff', 0.09).rotation.x = 0.35;
    k.box(1.5, 0.2, 1.42, 0, 0.56, 0.38, blanket, 0.09);
    k.box(1.52, 0.09, 0.26, 0, 0.645, -0.36, '#fffaf5', 0.04);
  },
  table(k, c, w = 1.3, d = 0.75) {
    k.box(w, 0.08, d, 0, 0.78, 0, c);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl(0.045, 0.032, 0.76, x * (w / 2 - 0.1), 0.38, z * (d / 2 - 0.1), c, 12);
  },
  chair(k, c, cushion = '#f6d9c0') {
    k.box(0.5, 0.07, 0.5, 0, 0.44, 0, c);
    k.box(0.44, 0.07, 0.44, 0, 0.49, 0, cushion, 0.03);
    for (const x of [-0.2, 0.2]) { k.cyl(0.028, 0.022, 0.44, x, 0.22, 0.2, c, 10); k.cyl(0.028, 0.022, 0.95, x, 0.47, -0.21, c, 10); }
    k.box(0.44, 0.14, 0.04, 0, 0.86, -0.21, c); k.box(0.44, 0.08, 0.04, 0, 0.66, -0.21, c);
  },
  armchair(k, c, leg = '#8a5a3a') {
    k.box(0.85, 0.3, 0.75, 0, 0.36, 0, c, 0.1);
    k.box(0.85, 0.75, 0.2, 0, 0.7, -0.33, c, 0.1);
    for (const x of [-0.4, 0.4]) { k.box(0.16, 0.45, 0.72, x, 0.48, 0, c, 0.08); k.cyl(0.03, 0.02, 0.2, x * 0.8, 0.1, 0.25, leg, 10); k.cyl(0.03, 0.02, 0.2, x * 0.8, 0.1, -0.25, leg, 10); }
  },
  cabinet(k, c, glass, items = '#e8c9a8') {
    k.box(1.2, 1.95, 0.5, 0, 0.98, 0, c, 0.04);
    k.box(1.3, 0.1, 0.58, 0, 1.98, 0, c, 0.03);
    k.box(1.02, 0.86, 0.04, 0, 1.44, 0.24, glass ? '#dff1f5' : '#5b3a2a', 0.02);
    for (let i = 0; i < 4; i++) {
      k.cyl(0.055, 0.06, 0.17, -0.36 + i * 0.24, 1.66 - (i % 2) * 0.01, 0.28, [items, '#ffffff', '#9fc7c0', '#f0b6b0'][i], 14);
      k.cyl(0.055, 0.06, 0.17, -0.36 + i * 0.24, 1.24, 0.28, ['#ffffff', items, '#f0d59a', '#b9c9e8'][i], 14);
    }
    k.box(1.02, 0.03, 0.12, 0, 1.56, 0.28, c); k.box(1.02, 0.03, 0.12, 0, 1.13, 0.28, c);
    for (const x of [-0.27, 0.27]) { k.box(0.5, 0.8, 0.04, x, 0.55, 0.25, c, 0.02); k.ball(0.028, x * 0.35, 0.6, 0.29, '#e2b04a'); }
  },
  hearth(k) {
    k.box(1.9, 1.35, 0.6, 0, 0.67, 0, '#a89488', 0.05);
    k.box(2.1, 0.13, 0.75, 0, 1.4, 0.03, '#6f452c');
    k.box(1.3, 1.65, 0.45, 0, 2.25, -0.05, '#b3a094', 0.05);
    k.box(1.05, 0.85, 0.1, 0, 0.48, 0.27, '#3a2622', 0.05);
    for (let i = 0; i < 7; i++) { const a = Math.PI * i / 6; k.box(0.2, 0.2, 0.1, Math.cos(a) * 0.62, 0.66 + Math.sin(a) * 0.42, 0.31, i % 2 ? '#c4b1a4' : '#968074', 0.04); }
    k.limb([-0.3, 0.12, 0.3], [0.28, 0.16, 0.36], 0.06, '#6b4028'); k.limb([0.28, 0.12, 0.28], [-0.2, 0.2, 0.38], 0.055, '#7d4e32');
    [[0, 0.33, 0.15, '#ff8a2b'], [-0.16, 0.26, 0.1, '#ffb03a'], [0.16, 0.27, 0.11, '#ffb03a'], [0, 0.26, 0.08, '#ffe58a']].forEach(([x, y, r, c], i) => {
      const f = k.ball(r, x, y, 0.35 + i * 0.012, glow(c, 1.1), 0.8, 1.5, 0.5);
      f.userData.live = true; f.userData.flame = i; f.castShadow = false;
    });
    k.cyl(0.05, 0.06, 0.2, -0.7, 1.56, 0.1, '#d8c7a4'); k.ball(0.11, 0.65, 1.55, 0.1, '#8c5a4a', 1, 0.9, 1);
  },
  candle(k) {
    k.cyl(0.13, 0.1, 0.03, 0, 0.02, 0, '#d2a34a'); k.cyl(0.035, 0.04, 0.2, 0, 0.13, 0, '#fff4d8');
    const f = k.ball(0.03, 0, 0.275, 0, glow('#ffcf5a', 1.6), 0.8, 1.6, 0.8);
    f.userData.live = true; f.userData.flame = 3; f.castShadow = false;
  },
  oilLamp(k) {
    k.cyl(0.05, 0.12, 0.1, 0, 0.05, 0, '#c99b3b'); k.ball(0.1, 0, 0.16, 0, '#c99b3b', 1, 0.7, 1);
    k.turn([[0.05, 0.2], [0.1, 0.3], [0.06, 0.42], [0.05, 0.5]], 0, 0, 0, glow('#ffe2a0', 0.7), 20);
  },
  lamp(k, shade) { k.cyl(0.1, 0.12, 0.03, 0, 0.015, 0, '#d9b25a'); k.cyl(0.015, 0.015, 0.3, 0, 0.16, 0, '#d9b25a'); k.cyl(0.1, 0.18, 0.2, 0, 0.38, 0, glow(shade, 0.35)); },
  curtain(k, c) {
    k.cyl(0.02, 0.02, 2.1, 0, 2.15, 0, '#d8dde0', 10).rotation.x = Math.PI / 2;
    for (let i = 0; i < 9; i++) k.cyl(0.09, 0.11, 1.95, (i % 2) * 0.06 - 0.03, 1.13, -0.92 + i * 0.23, c, 10);
  },
  folding(k, c, frame) {
    [-0.62, 0, 0.62].forEach((x, i) => {
      const p = k.sub(x, 0, i % 2 ? 0.1 : -0.02, i % 2 ? 0 : (x < 0 ? 0.4 : -0.4));
      p.box(0.62, 1.5, 0.03, 0, 0.92, 0, c, 0.01);
      for (const s of [-0.31, 0.31]) p.cyl(0.02, 0.02, 1.75, s, 0.87, 0, frame, 8);
      p.limb([-0.31, 1.7, 0], [0.31, 1.7, 0], 0.02, frame);
    });
  },
  plant(k, pot = '#e9a27c', leaf = '#6dae73') {
    k.cyl(0.2, 0.15, 0.32, 0, 0.16, 0, pot); k.cyl(0.215, 0.215, 0.06, 0, 0.31, 0, pot);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.1 + (i % 3) * 0.07, h = 0.55 + (i % 4) * 0.13;
      k.limb([0, 0.3, 0], [Math.cos(a) * r, h, Math.sin(a) * r], 0.012, '#4f8a56');
      const l = k.ball(0.13, Math.cos(a) * (r + 0.07), h + 0.06, Math.sin(a) * (r + 0.07), i % 2 ? leaf : '#87c489', 0.55, 1.25, 0.25);
      l.rotation.set(Math.sin(a) * 0.6, -a + Math.PI / 2, -Math.cos(a) * 0.5);
    }
  },
  crib(k, c, cloth) {
    k.box(0.62, 0.07, 0.95, 0, 0.72, 0, c); k.box(0.55, 0.14, 0.88, 0, 0.8, 0, cloth, 0.06);
    for (const x of [-0.31, 0.31]) k.box(0.03, 0.26, 0.98, x, 0.87, 0, mat('#e6f6fb', { transparent: true, opacity: 0.55 }), 0.01);
    for (const z of [-0.48, 0.48]) k.box(0.62, 0.26, 0.03, 0, 0.87, z, mat('#e6f6fb', { transparent: true, opacity: 0.55 }), 0.01);
    for (const x of [-0.24, 0.24]) for (const z of [-0.38, 0.38]) { k.cyl(0.02, 0.02, 0.62, x, 0.4, z, '#c5ced4', 8); k.ball(0.05, x, 0.05, z, '#6f7a82'); }
    k.box(0.5, 0.03, 0.8, 0, 0.3, 0, '#dfe6ea');
  },
  ball(k, c) { k.ball(0.42, 0, 0.4, 0, c, 1, 0.95, 1); for (const y of [0.25, 0.4, 0.55]) k.ring(Math.sqrt(Math.max(0, 0.176 - ((y - 0.4) / 0.95) ** 2)), 0.012, 0, y, 0, '#ffffff').rotation.x = Math.PI / 2; },
  pool(k) {
    k.cyl(1.0, 0.95, 0.5, 0, 0.27, 0, '#fff3f7', 40);
    k.ring(0.98, 0.1, 0, 0.55, 0, '#ffc3d7').rotation.x = Math.PI / 2; k.ring(1.0, 0.1, 0, 0.36, 0, '#ffffff').rotation.x = Math.PI / 2; k.ring(0.99, 0.1, 0, 0.16, 0, '#ffc3d7').rotation.x = Math.PI / 2;
    k.cyl(0.92, 0.92, 0.02, 0, 0.535, 0, mat('#8fdcf2', { roughness: 0.15 }), 40);
  },
  hen(k) {
    k.ball(0.17, 0, 0.24, 0, '#fff4e4', 1, 0.92, 1.2); k.ball(0.1, 0, 0.42, 0.13, '#fff4e4');
    k.cyl(0, 0.03, 0.08, 0, 0.41, 0.25, '#f2a33a', 8).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) k.ball(0.03, 0, 0.53 - i * 0.012, 0.17 - i * 0.045, '#d8443e');
    for (const s of [-1, 1]) { k.ball(0.014, s * 0.07, 0.44, 0.2, '#33222a'); k.ball(0.1, s * 0.14, 0.25, -0.02, '#f2dfc4', 0.4, 0.8, 1.1); k.cyl(0.012, 0.012, 0.12, s * 0.06, 0.05, 0.02, '#f2a33a', 6); }
    k.ball(0.09, 0, 0.34, -0.2, '#f2dfc4', 0.6, 1.2, 0.7).rotation.x = -0.5;
  },
  bucket(k) { k.cyl(0.2, 0.15, 0.32, 0, 0.16, 0, '#a8b3b8'); k.cyl(0.185, 0.185, 0.02, 0, 0.3, 0, mat('#9fdcec', { roughness: 0.2 })); k.ring(0.2, 0.012, 0, 0.32, 0, '#87949a', Math.PI); },
  radio(k) { k.box(0.5, 0.3, 0.2, 0, 0.16, 0, '#b5683c', 0.06); k.cyl(0.09, 0.09, 0.02, -0.12, 0.17, 0.1, '#f3dfb8').rotation.x = Math.PI / 2; for (const y of [0.1, 0.24]) k.cyl(0.025, 0.025, 0.03, 0.14, y, 0.105, '#f3dfb8').rotation.x = Math.PI / 2; },
  globeLamp(k, c) { k.cyl(0.16, 0.18, 0.04, 0, 0.02, 0, '#d9d2c4'); k.cyl(0.018, 0.018, 1.5, 0, 0.77, 0, '#d9d2c4', 10); k.ball(0.2, 0, 1.65, 0, glow(c, 0.55)); },
  monitor(k, body, line, kind) {
    const s = screen(256, 160, (g, w, h) => {
      g.fillStyle = kind === 'echo' ? '#15182b' : '#0f2f33'; g.fillRect(0, 0, w, h);
      if (kind === 'echo') { // échographie stylisée : un petit cœur au chaud
        g.fillStyle = '#39406a'; g.beginPath(); g.moveTo(128, 8); g.arc(128, 8, 145, 0.6, Math.PI - 0.6); g.fill();
        g.fillStyle = '#aab6e8'; g.beginPath(); g.ellipse(112, 88, 25, 23, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(148, 104, 30, 19, 0.5, 0, 7); g.fill();
        g.fillStyle = '#ff8fb5'; g.beginPath(); g.arc(138, 98, 6, 0, 7); g.arc(148, 98, 6, 0, 7); g.moveTo(133, 101); g.lineTo(143, 114); g.lineTo(153, 101); g.fill();
        return;
      }
      g.strokeStyle = '#ffffff18'; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = line; g.lineWidth = 4; g.beginPath();
      for (let x = 0; x <= w; x += 2) { const p = x % 64; g.lineTo(x, 58 + (p > 24 && p < 30 ? -34 : p >= 30 && p < 37 ? 22 : 0)); } g.stroke();
      g.strokeStyle = '#ffd56b'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, 128 - Math.max(0, Math.sin(x / 26)) * 26); g.stroke();
    });
    k.box(0.55, 0.1, 0.5, 0, 0.1, 0, body); for (const x of [-0.22, 0.22]) for (const z of [-0.18, 0.18]) k.ball(0.045, x, 0.045, z, '#6f7a82');
    if (kind === 'old') { k.box(0.6, 0.75, 0.45, 0, 0.5, 0, body, 0.05); k.box(0.5, 0.14, 0.02, 0, 0.68, 0.23, '#fff8e8', 0.01); for (let i = 0; i < 4; i++) k.cyl(0.03, 0.03, 0.03, -0.18 + i * 0.12, 0.5, 0.235, ['#d9722e', '#6b4a3a', '#6b4a3a', '#7a9a4a'][i]).rotation.x = Math.PI / 2; }
    else { k.cyl(0.035, 0.035, 0.85, 0, 0.5, -0.05, '#c5ced4'); k.box(0.5, 0.05, 0.36, 0, 0.8, 0.08, body); k.box(0.44, 0.03, 0.26, 0, 0.84, 0.1, '#d5dde4', 0.01); }
    const thick = kind === 'old' || kind === 'crt' ? 0.38 : 0.07;
    k.box(0.72, 0.54, thick, 0, 1.17, -thick / 2 + 0.06, body, 0.05);
    k.plane(0.6, 0.4, 0, 1.17, 0.065, s);
    if (kind !== 'old') k.limb([0.3, 0.82, 0.1], [0.36, 0.95, 0.16], 0.028, kind === 'echo' ? '#ff9fc0' : '#8f9aa8');
  },
  towels(k, colors = ['#ffffff', '#f7e3d6', '#ffffff']) { colors.forEach((c, i) => k.box(0.36, 0.07, 0.26, 0, 0.04 + i * 0.07, 0, c, 0.03)); },
  basin(k) { k.turn([[0, 0.02], [0.16, 0.02], [0.24, 0.12], [0.27, 0.13], [0.25, 0.14], [0.17, 0.05], [0, 0.04]], 0, 0, 0, '#f4f1ea'); k.cyl(0.215, 0.2, 0.01, 0, 0.1, 0, mat('#9fdcec', { roughness: 0.2 })); k.ring(0.262, 0.009, 0, 0.133, 0, '#5a7fb0').rotation.x = Math.PI / 2; },
  soap(k) { k.box(0.24, 0.03, 0.17, 0, 0.02, 0, '#c9dbe2', 0.012); k.box(0.17, 0.07, 0.11, 0, 0.07, 0, '#f2cf7a', 0.03); [[0.06, 0.13, 0.02, 0.03], [0.1, 0.12, -0.03, 0.02], [0.02, 0.125, 0.05, 0.022]].forEach(([x, y, z, r]) => k.ball(r, x, y, z, '#ffffff')); },
  pinard(k) { const h = k.sub(0, 0.12, 0); h.turn([[0.012, 0], [0.1, 0], [0.095, 0.03], [0.035, 0.1], [0.03, 0.26], [0.075, 0.28], [0.075, 0.3], [0.012, 0.3]], 0, 0, 0, '#b9773f'); h.group.rotation.z = Math.PI / 2 - 0.0; h.group.position.x = 0.15; k.box(0.42, 0.03, 0.26, 0, 0.015, 0, '#dfe9e6', 0.012); },
  tension(k) {
    k.box(0.2, 0.3, 0.1, -0.12, 0.16, 0, '#6f8f9a', 0.03); k.cyl(0.075, 0.075, 0.02, -0.12, 0.2, 0.055, '#ffffff').rotation.x = Math.PI / 2; k.limb([-0.12, 0.2, 0.07], [-0.085, 0.24, 0.07], 0.006, '#d8443e');
    k.box(0.26, 0.09, 0.16, 0.16, 0.05, 0.02, '#4c6d85', 0.04);
    k.ring(0.085, 0.011, 0.05, 0.03, 0.17, '#e86a5a').rotation.x = Math.PI / 2; k.cyl(0.035, 0.035, 0.025, 0.14, 0.02, 0.17, '#cfd8dd');
  },
  lace(k) { k.ball(0.22, 0, 0.08, 0, '#7f9fc0', 1.2, 0.5, 1); k.box(0.16, 0.01, 0.24, 0, 0.19, 0.02, '#ffffff', 0.004); for (let i = 0; i < 5; i++) k.limb([-0.1 + i * 0.05, 0.16, 0.14], [-0.12 + i * 0.06, 0.09, 0.23], 0.01, '#8a5a3a'); },
  rug(k, c, c2, rx = 1.5, rz = 1) { const r = k.cyl(1, 1, 0.02, 0, 0.012, 0, c, 48); r.scale.set(rx, 1, rz); r.castShadow = false; const q = k.cyl(1, 1, 0.022, 0, 0.014, 0, c2, 48); q.scale.set(rx * 0.86, 1, rz * 0.82); q.castShadow = false; const p = k.cyl(1, 1, 0.024, 0, 0.016, 0, c, 48); p.scale.set(rx * 0.76, 1, rz * 0.7); p.castShadow = false; },
};

// Le matériel de l'époque, utilisé dans la pièce et pour les vignettes du quiz.
export function buildTool(i) {
  const k = kit();
  if (i === 0) { const a = k.sub(-0.2), b = k.sub(0.26, 0, 0.02); O.basin(a); O.towels(b); }
  if (i === 1) { const a = k.sub(-0.16), b = k.sub(0.24, 0, 0.04); O.towels(a, ['#ffffff', '#eaf3f6', '#ffffff', '#eaf3f6']); O.soap(b); }
  if (i === 2) O.pinard(k);
  if (i === 3) O.tension(k);
  if (i === 4) O.monitor(k, '#e4d5ae', '#ffb35a', 'old');
  if (i === 5) O.monitor(k, '#ece9f6', '#b7f59b', 'crt');
  if (i === 6) O.monitor(k, '#ffffff', '#7fe8ff', 'flat');
  if (i === 7) O.monitor(k, '#ffeef4', '#ffffff', 'echo');
  return k.group;
}

/* ---------- vues par la fenêtre ---------- */
function view(kind) {
  return screen(256, 256, (g, w, h) => {
    const sky = { nuit: ['#26305e', '#7a6a98'], champs: ['#8fd0f0', '#fff0c8'], ville: ['#a9d8ee', '#eef6f4'], seventies: ['#ffc98a', '#ffeccb'], moderne: ['#a8c8f5', '#e8eefc'], rose: ['#ffd0de', '#fff2e4'], temps: ['#8a6fd0', '#ffc6dc'] }[kind];
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const hill = (c, y, a, f) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, y + Math.sin(x / f) * a); g.lineTo(w, h); g.fill(); };
    const house = (x, y, W, H, c, roof, lit) => { g.fillStyle = c; g.fillRect(x, y, W, H); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + W / 2, y - W * 0.6); g.lineTo(x + W + 5, y); g.fill(); g.fillStyle = lit; g.fillRect(x + W * 0.2, y + 10, W * 0.2, 13); g.fillRect(x + W * 0.6, y + 10, W * 0.2, 13); };
    const block = (x, y, W, c, lit) => { g.fillStyle = c; g.fillRect(x, y, W, h - y); g.fillStyle = lit; for (let a = x + 7; a < x + W - 8; a += 14) for (let b = y + 9; b < h - 8; b += 17) g.fillRect(a, b, 7, 9); };
    const cloud = (x, y, s) => { g.fillStyle = '#ffffffd8'; for (const [a, b, r] of [[0, 0, 16], [17, -7, 20], [36, 0, 15]]) { g.beginPath(); g.arc(x + a * s, y + b * s, r * s, 0, 7); g.fill(); } };
    if (kind === 'nuit') { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect((i * 67) % w, (i * 41) % 120, 2, 2); g.fillStyle = '#fff3c9'; g.beginPath(); g.arc(190, 52, 22, 0, 7); g.fill(); hill('#3c4470', 175, 10, 40); house(30, 160, 42, 42, '#55507c', '#393560', '#ffd36b'); house(95, 170, 36, 36, '#4e4a75', '#332f58', '#ffd36b'); house(168, 158, 46, 48, '#55507c', '#393560', '#ffd36b'); hill('#2c3358', 212, 6, 30); }
    if (kind === 'champs') { cloud(40, 50, 1); cloud(160, 80, 0.8); hill('#a9cf84', 150, 14, 45); hill('#8bbd6d', 178, 9, 33); house(160, 142, 48, 40, '#d6604f', '#8a3b33', '#fff0c8'); hill('#e6cf73', 205, 5, 50); hill('#d8bb58', 226, 4, 24); }
    if (kind === 'ville') { cloud(30, 45, 1); house(12, 130, 48, 126, '#e6bfa4', '#a8604c', '#7a93a8'); house(76, 112, 46, 144, '#f0dcc0', '#8a5f52', '#7a93a8'); house(138, 136, 48, 120, '#d99a82', '#935043', '#7a93a8'); house(202, 118, 46, 138, '#ecd2b0', '#7c5a50', '#7a93a8'); }
    if (kind === 'seventies') { g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(70, 70, 28, 0, 7); g.fill(); block(20, 130, 66, '#d99a6c', '#fff0cf'); block(100, 90, 58, '#c4825c', '#fff0cf'); block(174, 145, 70, '#e2ab7a', '#fff0cf'); hill('#8fa860', 226, 5, 20); }
    if (kind === 'moderne') { cloud(150, 46, 1); block(10, 116, 60, '#8fa9d8', '#eef4ff'); block(84, 74, 52, '#a5b9e2', '#eef4ff'); block(150, 124, 90, '#8199cc', '#eef4ff'); hill('#8cc48e', 224, 6, 18); }
    if (kind === 'rose') { cloud(26, 60, 1); cloud(150, 40, 0.8); hill('#c5dfae', 170, 10, 40); for (const x of [40, 110, 205]) { g.fillStyle = '#9b7358'; g.fillRect(x - 4, 165, 8, 40); g.fillStyle = '#ff9fbf'; g.beginPath(); g.arc(x, 150, 28, 0, 7); g.arc(x - 18, 164, 18, 0, 7); g.arc(x + 18, 164, 18, 0, 7); g.fill(); } hill('#a9cf95', 208, 6, 30); }
    if (kind === 'temps') { g.fillStyle = '#fff'; for (let i = 0; i < 50; i++) g.fillRect((i * 83) % w, (i * 53) % h, 2, 2); cloud(40, 200, 1.2); cloud(150, 215, 1.3); }
  }, 1.0);
}

function windowAt(k, x, kind, frame, drape) {
  k.plane(1.25, 1.35, x, 1.85, -Z + 0.015, view(kind));
  for (const s of [-1, 0, 1]) k.box(s ? 0.09 : 0.05, 1.5, 0.08, x + s * 0.65, 1.85, -Z + 0.04, frame, 0.02);
  for (const y of [1.14, 1.85, 2.56]) k.box(y === 1.85 ? 1.3 : 1.4, y === 1.85 ? 0.05 : 0.09, 0.08, x, y, -Z + 0.04, frame, 0.02);
  k.box(1.55, 0.06, 0.2, x, 1.09, -Z + 0.1, frame, 0.02);
  if (drape) {
    k.cyl(0.025, 0.025, 1.95, x, 2.72, -Z + 0.14, '#d9b25a', 10).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.cyl(0.055, 0.075, 1.6, x + s * (0.62 + i * 0.11), 1.9, -Z + 0.13, drape, 10);
  }
}

function frameAt(k, x, y, w, h, frame, draw, z = -Z) {
  k.box(w + 0.1, h + 0.1, 0.05, x, y, z + 0.03, frame, 0.02);
  return k.plane(w, h, x, y, z + 0.06, paint(192, Math.round(192 * h / w), draw));
}
const heart = (g, x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.7, y - s * 0.2, x - s * 0.8, y - s * 1.2, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.7, y - s * 0.2, x, y + s); g.fill(); };
const poster = (bg, c) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); heart(g, w / 2, h * 0.42, w * 0.2, c); g.fillStyle = c; g.globalAlpha = 0.5; g.fillRect(w * 0.2, h * 0.76, w * 0.6, 6); g.fillRect(w * 0.3, h * 0.84, w * 0.4, 6); };
function clock(k, x, y, rim) {
  k.cyl(0.24, 0.24, 0.05, x, y, -Z + 0.04, rim).rotation.x = Math.PI / 2; k.cyl(0.2, 0.2, 0.02, x, y, -Z + 0.07, '#fffdf6').rotation.x = Math.PI / 2;
  k.limb([x, y, -Z + 0.09], [x, y + 0.13, -Z + 0.09], 0.01, '#4a3040'); k.limb([x, y, -Z + 0.09], [x + 0.09, y - 0.03, -Z + 0.09], 0.012, '#4a3040');
}

/* ---------- pièce vide ---------- */
function wallpaper(kind, a, b) {
  return paint(256, 256, (g, w, h) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.strokeStyle = b;
    if (kind === 'crepi') for (let i = 0; i < 160; i++) { g.globalAlpha = 0.16; g.beginPath(); g.ellipse((i * 97) % w, (i * 61) % h, 6 + i % 14, 3 + i % 5, i, 0, 7); g.fill(); }
    if (kind === 'planches') for (let x = 0; x < w; x += 32) { g.globalAlpha = 0.5; g.fillRect(x, 0, 3, h); }
    if (kind === 'carreaux') { g.lineWidth = 3; g.globalAlpha = 0.55; for (let i = 0; i < w; i += 32) { g.strokeRect(i, -2, 32, h + 4); g.strokeRect(-2, i, w + 4, 32); } }
    if (kind === 'ronds') for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { g.globalAlpha = 0.75; g.beginPath(); g.arc(x * 64 + 32, y * 64 + 32, 25, 0, 7); g.fill(); g.fillStyle = a; g.globalAlpha = 1; g.beginPath(); g.arc(x * 64 + 32, y * 64 + 32, 14, 0, 7); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(x * 64 + 32, y * 64 + 32, 6, 0, 7); g.fill(); }
    if (kind === 'rayures') for (let x = 0; x < w; x += 32) { g.globalAlpha = 0.45; g.fillRect(x, 0, 16, h); }
    if (kind === 'pois') for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) heart(g, x * 64 + (y % 2 ? 48 : 16), y * 64 + 32, 7, b);
    if (kind === 'uni') { g.globalAlpha = 0.25; g.fillRect(0, h - 40, w, 6); }
  });
}
function shell(k, s) {
  const floor = k.add(new THREE.BoxGeometry(ROOM.w + 0.4, 0.3, ROOM.d + 0.2), s.skirt, 0, -0.16, 0);
  floor.castShadow = false;
  const top = k.add(new THREE.PlaneGeometry(ROOM.w, ROOM.d), floorMat(s.floor, s.tint || '#ffffff', s.veil), 0, 0, 0);
  top.rotation.x = -Math.PI / 2; top.castShadow = false;
  top.geometry.attributes.uv.array.forEach((v, i, arr) => { arr[i] = v * (i % 2 ? 3 : 4); });
  const paper = wallpaper(s.paper, s.wall, s.wall2);
  paper.map.wrapS = paper.map.wrapT = THREE.RepeatWrapping;
  const wall = (len, x, z, ry) => {
    const p = k.sub(x, 0, z, ry);
    const m = p.plane(len, ROOM.h, 0, ROOM.h / 2, 0, paper);
    m.geometry.attributes.uv.array.forEach((v, i, arr) => { arr[i] = i % 2 ? v * 2 : v * len / 1.55; });
    p.box(len, ROOM.h, 0.18, 0, ROOM.h / 2, -0.1, s.skirt, 0.01);
    p.box(len, 0.95, 0.05, 0, 0.475, 0.02, s.low, 0.01);
    p.box(len, 0.07, 0.09, 0, 0.97, 0.03, s.skirt, 0.02);
    p.box(len, 0.14, 0.08, 0, 0.07, 0.035, s.skirt, 0.02);
    for (let a = -len / 2 + 0.5; a < len / 2 - 0.2; a += 0.75) p.box(0.6, 0.62, 0.03, a, 0.53, 0.045, s.low, 0.02);
    p.box(len, 0.12, 0.2, 0, ROOM.h, -0.05, s.skirt, 0.03);
  };
  wall(ROOM.w, 0, -Z, 0); wall(ROOM.d, -X, 0, Math.PI / 2); wall(ROOM.d, X, 0, -Math.PI / 2);
}

const STYLES = [
  { wall: '#dcc0a0', wall2: '#b8916c', low: '#8d5f41', skirt: '#5f3c28', paper: 'crepi', floor: 'parquet', tint: '#ffffff', veil: '#8a6248', bg: '#3b2a35', sun: ['#ffcf9a', 1.5], sky: ['#ffd9b8', '#7a5a55', 1.15], fire: [-3.2, 1.0, -2.6, '#ff9a4a', 14], view: 'nuit' },
  { wall: '#e9dcb8', wall2: '#bda67a', low: '#86a07a', skirt: '#6f5238', paper: 'planches', floor: 'parquet', tint: '#ffffff', veil: '#c9a67c', bg: '#cfe3c0', sun: ['#ffedc4', 2.3], sky: ['#fff6e0', '#9aa880', 1.5], view: 'champs' },
  { wall: '#f1f4ef', wall2: '#c9d8d0', low: '#a3c2b6', skirt: '#6d8f86', paper: 'carreaux', floor: 'carrelage', tint: '#e2efe8', bg: '#cfe0da', sun: ['#fff6e6', 2.1], sky: ['#f6fbff', '#a8bdb4', 1.5], view: 'ville' },
  { wall: '#c9ece8', wall2: '#9ad4ce', low: '#6fbdb6', skirt: '#ffffff', paper: 'rayures', floor: 'carrelage', tint: '#e4fbf8', bg: '#aedfd9', sun: ['#fff4e0', 2.1], sky: ['#ffffff', '#8fc4be', 1.45], view: 'ville' },
  { wall: '#f6d9a0', wall2: '#e58a3c', low: '#a85a32', skirt: '#7a3f26', paper: 'ronds', floor: 'parquet', tint: '#ffffff', veil: '#a8785a', bg: '#eec48a', sun: ['#ffe2b0', 2.1], sky: ['#fff0d8', '#b0805a', 1.35], view: 'seventies' },
  { wall: '#e2defa', wall2: '#c6bff0', low: '#a79ee0', skirt: '#ffffff', paper: 'rayures', floor: 'carrelage', tint: '#efeaff', bg: '#cbc4ef', sun: ['#fff8ee', 2.1], sky: ['#ffffff', '#a69ed0', 1.45], view: 'moderne' },
  { wall: '#d8f1fb', wall2: '#b2e0f2', low: '#ffffff', skirt: '#78c0de', paper: 'uni', floor: 'carrelage', tint: '#eaf9ff', bg: '#b5e0f0', sun: ['#fffaf0', 2.1], sky: ['#ffffff', '#96c4d6', 1.45], view: 'moderne' },
  { wall: '#ffe3ec', wall2: '#ffc4d6', low: '#f7a9c3', skirt: '#ffffff', paper: 'pois', floor: 'parquet', tint: '#ffffff', veil: '#ecc9b4', bg: '#ffd3df', sun: ['#fff0e0', 2.1], sky: ['#fff8fa', '#d8a0b0', 1.4], view: 'rose' },
];
const HUB = { wall: '#ffd9e6', wall2: '#ffb9d0', low: '#f08fb2', skirt: '#fff4e0', paper: 'pois', floor: 'carrelage', tint: '#ffeaf2', bg: '#e9b7dd', sun: ['#fff0dc', 2.0], sky: ['#fff4fa', '#c890b8', 1.4], view: 'temps' };

/* ---------- assemblage ---------- */
function start(style) {
  const group = new THREE.Group(), k = kit(group), solids = [];
  shell(k, style);
  // place un objet : nom, x, z, rotation, emprise [largeur, profondeur], puis ses réglages
  const put = (name, x, z, ry, size, ...args) => {
    const p = k.sub(x, 0, z, ry);
    O[name](p, ...args);
    if (size) solids.push({ x, z, w: size[0] / 2, d: size[1] / 2 });
    return p;
  };
  return { group, k, solids, put };
}
function finish(r, style, extra) {
  bake(r.group);
  const flames = [];
  r.group.traverse(o => { if (o.userData.flame !== undefined) flames.push(o); });
  return {
    group: r.group, solids: r.solids, style, ...extra,
    update(t) { for (const f of flames) { const i = f.userData.flame; f.scale.y = 1.5 + Math.sin(t * 9 + i * 2) * 0.25 + Math.sin(t * 17 + i) * 0.12; } extra.update?.(t); },
    dispose() {
      r.group.removeFromParent();
      r.group.traverse(o => { o.geometry?.dispose(); if (o.material?.userData?.own) { o.material.map?.dispose(); o.material.dispose(); } });
    },
  };
}

export function buildEpoch(i) {
  const s = STYLES[i], r = start(s), { k, put } = r;
  const wood = ['#8b5a3c', '#a9744f'][i];
  const bed = (c, b, iron) => put('bed', BED.x, BED.z, 0, [1.7, 2.45], c, b, iron);
  let toolAt; // [x, z, hauteur, rotation]
  if (i === 0) {
    bed(wood, '#a8534e'); put('hearth', -3.2, -3.1, 0, [2.1, 0.9]); put('table', 2.7, -1.3, 0, [1.4, 0.85], '#7a4a2c');
    O.candle(k.sub(2.25, 0.82, -1.45)); put('cabinet', 3.4, -3.15, 0, [1.3, 0.7], '#6b3f28', false, '#d8b48a');
    put('table', -3.7, 1.2, Math.PI / 2, [0.7, 1.0], '#7a4a2c', 0.9, 0.6); O.lace(k.sub(-3.7, 0.82, 1.2, Math.PI / 2)); put('chair', -2.9, 1.2, -Math.PI / 2, [0.5, 0.5], '#7a4a2c', '#b5574f');
    windowAt(k, 1.65, s.view, '#5f3c28', '#b5574f'); O.rug(k.sub(0, 0, 0.5), '#a8534e', '#e6c79a', 1.7, 1.0);
    for (const x of [-3, 0, 3]) k.box(0.2, 0.2, 1.1, x, ROOM.h - 0.12, -Z + 0.55, '#5f3c28');
    toolAt = [2.85, -1.25, 0.82, 0];
  } else if (i === 1) {
    bed(wood, '#e8d7a8'); put('table', -2.8, -1.1, 0, [1.5, 0.85], wood, 1.4); O.oilLamp(k.sub(-3.25, 0.82, -1.25)); put('chair', -2.8, 0.05, Math.PI, [0.5, 0.5], wood, '#c8483f');
    put('cabinet', 3.5, -3.15, 0, [1.3, 0.7], '#8a5b3a', false); put('bucket', 2.1, -2.8, 0, [0.5, 0.5]); put('hen', 3.2, 0.9, -0.9, [0.5, 0.5]);
    put('hen', 2.5, 1.7, -2.2, [0.5, 0.5]); windowAt(k, 1.75, s.view, '#6f5238', '#c8483f'); windowAt(k, -2.9, s.view, '#6f5238', '#c8483f');
    O.rug(k.sub(0, 0, 0.5), '#7f9a6c', '#f1e4bd', 1.6, 0.95); // linge qui sèche
    k.limb([-4.3, 2.2, 0.4], [-4.3, 2.2, 2.6], 0.01, '#8a7a66'); ['#ffffff', '#f7e3d6', '#ffffff'].forEach((c, n) => k.box(0.02, 0.55, 0.45, -4.3, 1.92, 0.75 + n * 0.68, c, 0.008));
    toolAt = [-2.6, -1.05, 0.82, 0];
  } else if (i === 2) {
    bed('#f7faf9', '#a9c9bd', true); put('bed', -3.4, -2.2, 0, [1.6, 2.45], '#f7faf9', '#a9c9bd', true); put('bed', 3.4, -2.2, 0, [1.6, 2.45], '#f7faf9', '#a9c9bd', true);
    put('table', 2.4, 0.7, 0, [1.2, 0.7], '#ffffff', 1.1, 0.6); put('folding', -3.2, 0.9, 0.2, [1.9, 0.5], '#e6f1ec', '#9fb8ae'); windowAt(k, -1.7, s.view, '#ffffff', '#ffffff'); windowAt(k, 1.7, s.view, '#ffffff', '#ffffff');
    clock(k, 0, 2.45, '#6d8f86'); frameAt(k, -3.6, 2.0, 0.7, 0.9, '#6d8f86', poster('#fff8ea', '#d77f8c'));
    toolAt = [2.4, 0.7, 0.82, 0];
  } else if (i === 3) {
    bed('#ffffff', '#f4b6a0', true); put('curtain', -1.55, -2.35, 0, [0.35, 2.1], '#f7bfa9'); put('curtain', 1.55, -2.35, 0, [0.35, 2.1], '#f7bfa9'); put('table', -3.2, -0.6, 0, [1.3, 0.8], '#ffffff', 1.2);
    O.lamp(k.sub(-3.65, 0.82, -0.7), '#ffd9a0'); put('cabinet', 3.4, -3.15, 0, [1.3, 0.7], '#ffffff', true); put('armchair', 3.1, 0.2, -0.7, [0.95, 0.9], '#ee8a68');
    put('table', -3.6, -3.05, 0, [0.9, 0.7], '#ffffff', 0.9, 0.5); O.radio(k.sub(-3.6, 0.82, -3.05)); windowAt(k, -3.0, s.view, '#ffffff', '#ffe0a8'); clock(k, 2.2, 2.35, '#ee8a68'); O.rug(k.sub(0, 0, 0.6), '#ee8a68', '#fff4e4', 1.5, 0.85);
    toolAt = [-3.05, -0.55, 0.82, 0];
  } else if (i === 4) {
    bed('#a85a32', '#e58a3c'); put('plant', 3.95, -2.9, 0, [0.6, 0.6], '#d9722e'); put('armchair', 3.1, -0.6, -0.6, [0.95, 0.9], '#d9722e'); put('globeLamp', -1.55, -3.0, 0, [0.4, 0.4], '#ffe0a0');
    put('cabinet', -3.5, -3.15, 0, [1.3, 0.7], '#a85a32', false, '#f0b04a'); windowAt(k, 2.35, s.view, '#7a3f26', '#7a9a4a'); O.rug(k.sub(0, 0, 0.6), '#d9722e', '#ffe3ae', 1.7, 1.0); put('plant', -3.9, 1.7, 0, [0.6, 0.6], '#7a9a4a', '#5f9a58');
    frameAt(k, -2.2, 2.2, 0.6, 0.75, '#7a3f26', poster('#7a9a4a', '#ffe3ae')); toolAt = [-1.9, -0.9, 0, 0.35];
  } else if (i === 5) {
    bed('#8f8bd0', '#c6bff0'); put('crib', -2.4, -2.6, 0, [0.8, 1.1], '#ffffff', '#ffd3e0'); put('curtain', -1.4, -2.4, 0, [0.35, 2.1], '#a79ee0'); put('table', -3.3, 0.2, Math.PI / 2, [0.8, 1.3], '#f6f2ff', 1.2, 0.7);
    const pc = k.sub(-3.4, 0.82, 0.2, Math.PI / 2); pc.box(0.42, 0.36, 0.34, 0, 0.22, 0, '#e6e2d4', 0.05); pc.plane(0.32, 0.24, 0, 0.24, 0.175, screen(64, 48, (g, w, h) => { g.fillStyle = '#4a5fc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(8, 8, 34, 5); g.fillRect(8, 18, 46, 3); g.fillRect(8, 25, 40, 3); })); pc.box(0.4, 0.03, 0.14, 0, 0.02, 0.28, '#d9d4c4', 0.01);
    windowAt(k, 2.6, s.view, '#ffffff', '#ffb5d0'); frameAt(k, -3.5, 2.1, 0.7, 0.9, '#a79ee0', poster('#ffffff', '#ff8fb5')); put('armchair', 3.3, 0.5, -0.8, [0.95, 0.9], '#8f8bd0'); O.rug(k.sub(0, 0, 0.6), '#a79ee0', '#f6f2ff', 1.5, 0.85);
    toolAt = [1.9, -1.1, 0, -0.3];
  } else if (i === 6) {
    bed('#ffffff', '#8fd0ee'); put('ball', 3.0, 0.5, 0, [0.85, 0.85], '#f58fb8'); put('crib', 2.6, -2.6, 0, [0.8, 1.1], '#ffffff', '#fff0b8'); put('cabinet', -3.5, -3.15, 0, [1.3, 0.7], '#ffffff', true); put('plant', -3.9, 1.5, 0, [0.6, 0.6], '#ffffff');
    windowAt(k, 3.0, s.view, '#78c0de', null); frameAt(k, -1.9, 2.15, 1.0, 0.7, '#78c0de', poster('#fff7da', '#4fb4e0')); put('chair', -3.4, -0.4, 0.9, [0.5, 0.5], '#ffffff', '#78c0de'); O.rug(k.sub(0, 0, 0.6), '#78c0de', '#ffffff', 1.5, 0.85);
    toolAt = [-1.75, -1.3, 0, 0.35];
  } else {
    bed('#f3c9a8', '#f9a8c4'); put('pool', -3.1, -1.6, 0, [2.2, 2.2]); put('ball', -3.3, 1.3, 0, [0.85, 0.85], '#c9a5f0'); put('crib', 3.6, 0.7, 0, [0.8, 1.1], '#ffffff', '#ffe3ae'); put('plant', 3.95, -2.9, 0, [0.6, 0.6], '#ffffff');
    windowAt(k, 2.5, s.view, '#ffffff', '#ffffff'); windowAt(k, -2.9, s.view, '#ffffff', '#ffffff'); O.rug(k.sub(0, 0, 0.6), '#ff9fbf', '#fff3f7', 1.6, 0.95);
    for (let n = 0; n <= 18; n++) { const u = n / 18; k.ball(0.04, -4.2 + u * 8.4, 2.95 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.22, -Z + 0.16, glow(['#ffd56b', '#ff9fbf', '#9fdcf0'][n % 3], 0.8)).castShadow = false; }
    toolAt = [1.95, -1.1, 0, -0.35];
  }
  const tool = buildTool(i);
  tool.userData.live = true;
  tool.position.set(toolAt[0], toolAt[2], toolAt[1]);
  tool.rotation.y = toolAt[3];
  if (!toolAt[2]) r.solids.push({ x: toolAt[0], z: toolAt[1], w: 0.4, d: 0.35 });
  const room = finish(r, s, { tool: { x: toolAt[0], z: toolAt[1], y: toolAt[2] ? 1.35 : 1.75, group: tool } });
  room.group.add(bake2(tool));
  return room;
}
function bake2(g) { g.userData.live = false; const out = bake(g); g.userData.live = true; return out; }

export function buildHub(machine, portraits, scores) {
  const r = start(HUB), { k, put, solids } = r;
  const done = scores.length;
  // huit médaillons : ils s'illuminent quand l'époque est accomplie
  EPOCHS.forEach((e, i) => {
    const x = (i < 4 ? -3.62 : 1.78) + (i % 2) * 1.84, y = i % 4 < 2 ? 2.38 : 1.42, ok = i < done;
    k.cyl(0.41, 0.41, 0.06, x, y, -Z + 0.05, ok ? mat('#f0b93a', { roughness: 0.35 }) : '#e8a9c0', 40).rotation.x = Math.PI / 2;
    const m = paint(256, 256, (g, w) => {
      g.fillStyle = ok ? '#fff6dc' : '#f6cddb'; g.fillRect(0, 0, w, w);
      if (portraits[i]) { g.globalAlpha = ok ? 1 : 0.32; g.drawImage(portraits[i], 28, 8, 200, 200); g.globalAlpha = 1; }
      g.fillStyle = ok ? '#c94f82' : '#b9809a'; g.fillRect(0, 192, w, 64); g.fillStyle = '#fff'; g.font = '700 31px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText(e.years, 128, 230);
    });
    const disc = k.add(new THREE.CircleGeometry(0.36, 40), m, x, y, -Z + 0.085);
    disc.castShadow = false;
  });
  // tapis horloge
  const rug = k.add(new THREE.CircleGeometry(1.75, 64), paint(512, 512, (g, w) => {
    const c = w / 2; g.translate(c, c); g.fillStyle = '#c94f82'; g.beginPath(); g.arc(0, 0, c, 0, 7); g.fill(); g.fillStyle = '#fff4e0'; g.beginPath(); g.arc(0, 0, c * 0.92, 0, 7); g.fill(); g.strokeStyle = '#e2b04a'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, c * 0.66, 0, 7); g.stroke();
    g.fillStyle = '#b8487a'; g.font = '700 52px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { g.save(); g.rotate(i * Math.PI / 6); g.fillText(n, 0, -c * 0.79); g.restore(); });
    for (const [a, l, t] of [[0.6, 0.5, 16], [-1.1, 0.36, 22]]) { g.save(); g.rotate(a); g.fillStyle = '#c94f82'; g.fillRect(-t / 2, -c * l, t, c * l); g.restore(); } g.fillStyle = '#e2b04a'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill();
  }), 0, 0.015, 0.9);
  rug.rotation.x = -Math.PI / 2; rug.castShadow = false;
  // lutrin du livre
  const desk = k.sub(-3.2, 0, 0.1, 0.45);
  desk.cyl(0.26, 0.3, 0.08, 0, 0.04, 0, '#fff4e0'); desk.cyl(0.07, 0.1, 0.85, 0, 0.45, 0, '#fff4e0'); const board = desk.sub(0, 0.92, 0); board.group.rotation.x = 0.45;
  board.box(0.85, 0.06, 0.6, 0, 0, 0, '#e2b04a'); board.box(0.78, 0.05, 0.52, 0, 0.05, 0, '#c94f82'); for (const s of [-1, 1]) { board.box(0.36, 0.06, 0.48, s * 0.185, 0.09, 0, '#fffaf0', 0.03).rotation.z = -s * 0.06; for (let n = 0; n < 4; n++) board.box(0.24, 0.005, 0.02, s * 0.185, 0.127, -0.14 + n * 0.09, '#e3b7c6', 0.002).rotation.z = -s * 0.06; }
  solids.push({ x: -3.2, z: 0.1, w: 0.4, d: 0.35 });
  // chevalet du diplôme
  const easel = k.sub(3.2, 0, 0.1, -0.45);
  for (const s of [-1, 1]) easel.limb([s * 0.42, 0.02, 0.12], [s * 0.1, 1.75, -0.1], 0.028, '#e2b04a'); easel.limb([0, 0.02, -0.5], [0, 1.6, -0.12], 0.028, '#e2b04a'); easel.box(0.95, 0.05, 0.1, 0, 0.72, 0.08, '#e2b04a');
  const sheet = easel.sub(0, 1.12, 0.05); sheet.group.rotation.x = -0.14; sheet.box(0.98, 0.74, 0.04, 0, 0, 0, done >= 8 ? '#e2b04a' : '#e3b7c6'); sheet.plane(0.88, 0.64, 0, 0, 0.025, paint(256, 186, (g, w, h) => { g.fillStyle = done >= 8 ? '#fffaf0' : '#f8dfe8'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; if (done >= 8) { g.fillStyle = '#c94f82'; g.font = '700 34px Fredoka, sans-serif'; g.fillText('DIPLÔME', w / 2, 58); heart(g, w / 2, 118, 26, '#ff8fb5'); } else { g.fillStyle = '#b06a88'; g.font = '700 62px Fredoka, sans-serif'; g.fillText(`${done}/8`, w / 2, 116); } }));
  solids.push({ x: 3.2, z: 0.1, w: 0.5, d: 0.4 });
  put('plant', -4.0, 2.6, 0, [0.6, 0.6], '#fff4e0'); put('plant', 4.0, 2.6, 0, [0.6, 0.6], '#fff4e0');
  // socle et anneau de la machine
  k.cyl(1.25, 1.35, 0.12, 0, 0.06, -2.05, '#fff4e0', 48); k.ring(1.27, 0.035, 0, 0.12, -2.05, '#e2b04a').rotation.x = Math.PI / 2;
  const halo = k.ring(1.12, 0.022, 0, 0.3, -2.05, glow('#ffe08a', 1.2)); halo.rotation.x = Math.PI / 2; halo.userData.live = true; halo.castShadow = false;
  solids.push({ x: 0, z: -2.05, w: 1.05, d: 1.0 });
  const room = finish(r, HUB, { update(t) { halo.position.y = 1.35 + Math.sin(t * 0.9) * 1.1; } });
  if (machine) { machine.position.set(0, 0.12, -2.05); room.group.add(machine); }
  return room;
}
