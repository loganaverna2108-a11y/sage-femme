// Les huit futures mamans, construites par code dans le style de l'héroïne, et les coiffes de la sage-femme.
import * as THREE from 'three';
import { kit, bake } from './kit.js';

export const LOOKS = [
  { skin: '#f3c9a8', hair: '#6b4128', style: 'bonnet', dress: '#7f6a8f', trim: '#efe6da', shawl: '#b5574f' },
  { skin: '#f6cfae', hair: '#d9a34a', style: 'foulard', dress: '#7c9a72', trim: '#f3ead6', apron: '#f7f0e0', scarf: '#c8483f' },
  { skin: '#f5cdb0', hair: '#94482a', style: 'crans', dress: '#e9eef2', trim: '#8fb3a6' },
  { skin: '#d9a27a', hair: '#2f2226', style: 'carre', dress: '#8fd0cb', trim: '#ffffff', band: '#ee8a68' },
  { skin: '#f4cbb0', hair: '#c4622d', style: 'long', dress: '#f0a23c', trim: '#a8492a', band: '#7a9a4a', dots: '#fff0c9' },
  { skin: '#efc3a0', hair: '#4d3226', style: 'queue', dress: '#b3a8ea', trim: '#f6f2ff', band: '#ff8fb5' },
  { skin: '#f8d6bd', hair: '#e6c06a', style: 'court', dress: '#8fd0ee', trim: '#ffffff', glasses: '#40566b' },
  { skin: '#8d5a3c', hair: '#2a1a18', style: 'boucles', dress: '#f7a3c0', trim: '#fff3f7', band: '#ffd56b' },
];

function hair(k, L) {
  const H = L.hair;
  const top = k.add(new THREE.SphereGeometry(0.325, 32, 20, 0, Math.PI * 2, 0, 1.3), H, 0, 1.17, -0.012);
  top.rotation.x = -0.42;
  k.ball(0.305, 0, 1.17, -0.05, H, 1.04, 1, 0.95);
  const bangs = (list, y = 1.35) => list.forEach(([x, w, h, tilt = 0]) => {
    k.ball(0.1, x, y - Math.abs(x) * 0.35, 0.235 - Math.abs(x) * 0.35, H, w, h, 0.55).rotation.z = tilt;
  });
  const side = (r, y, sy, z = 0.05) => [-1, 1].forEach(s => k.ball(r, s * 0.29, y, z, H, 0.62, sy, 1));
  switch (L.style) {
    case 'bonnet':
      bangs([[-0.11, 1.3, 0.75, 0.5], [0.11, 1.3, 0.75, -0.5]], 1.37);
      k.ball(0.345, 0, 1.22, -0.075, '#fbf6ec', 1.03, 0.96, 0.98);
      k.ring(0.315, 0.035, 0, 1.2, 0.075, '#fffdf7').scale.set(1.04, 1.08, 1);
      for (let i = 0; i < 15; i++) {
        const a = -0.45 + (i / 14) * (Math.PI + 0.9);
        k.ball(0.042, Math.cos(a) * 0.345, 1.2 + Math.sin(a) * 0.36, 0.09, '#ffffff');
      }
      [-1, 1].forEach(s => k.limb([s * 0.28, 1.05, 0.1], [s * 0.05, 0.875, 0.17], 0.014, '#b5574f'));
      break;
    case 'foulard':
      bangs([[-0.12, 1.4, 0.8, 0.5], [0.12, 1.4, 0.8, -0.5]], 1.36);
      k.ball(0.342, 0, 1.24, -0.075, L.scarf, 1.02, 0.94, 0.96);
      k.ring(0.315, 0.026, 0, 1.23, 0.06, '#e8776c').rotation.x = -0.12;
      [-1, 1].forEach(s => { // tresses
        for (let i = 0; i < 5; i++) k.ball(0.062 - i * 0.005, s * (0.27 - i * 0.012), 0.99 - i * 0.075, 0.09 + i * 0.014, H);
        k.ball(0.036, s * 0.215, 0.62, 0.15, L.scarf);
      });
      break;
    case 'crans':
      bangs([[-0.02, 1.3, 0.9, 0.3], [0.12, 1.2, 0.8, -0.4], [-0.15, 1, 0.7, 0.6]], 1.38);
      [-1, 1].forEach(s => [[0.3, 1.1, 0.02, 0.1], [0.3, 0.98, 0.0, 0.105], [0.22, 0.92, -0.12, 0.11], [0.1, 0.9, -0.2, 0.11]].forEach(([x, y, z, r]) => k.ball(r, s * x, y, z, H)));
      k.ball(0.11, -0.1, 1.45, 0.05, H, 1.3, 0.8, 1);
      break;
    case 'carre':
      bangs([[-0.17, 1, 1.1], [-0.06, 1, 1.15], [0.06, 1, 1.15], [0.17, 1, 1.1]], 1.34);
      side(0.17, 1.03, 1.25);
      k.ball(0.28, 0, 1.03, -0.09, H, 1.12, 0.8, 0.85);
      k.ring(0.333, 0.022, 0, 1.2, -0.03, L.band, Math.PI).rotation.x = -0.2;
      break;
    case 'long':
      bangs([[-0.13, 1.4, 0.8, 0.6], [0.13, 1.4, 0.8, -0.6]], 1.37);
      side(0.15, 0.95, 2.1, 0.02);
      k.ball(0.29, 0, 0.92, -0.12, H, 1.05, 1.35, 0.6);
      k.ring(0.332, 0.02, 0, 1.27, 0, L.band).rotation.x = Math.PI / 2 - 0.16;
      break;
    case 'queue':
      bangs([[-0.05, 1.7, 0.95, 0.3], [0.15, 1, 0.8, -0.5]], 1.36);
      side(0.12, 1.12, 1.3, 0.06);
      k.ring(0.06, 0.028, 0.27, 0.97, 0.03, L.band).rotation.x = Math.PI / 2; // queue ramenée sur l'épaule
      [[0.27, 0.9, 0.06, 0.085], [0.265, 0.8, 0.12, 0.088], [0.25, 0.7, 0.16, 0.074], [0.24, 0.61, 0.18, 0.052]].forEach(([x, y, z, r]) => k.ball(r, x, y, z, H));
      break;
    case 'court':
      bangs([[-0.13, 1.4, 0.95, 0.35], [0.03, 1.2, 0.95, 0.2], [0.16, 0.9, 0.8, -0.4]], 1.36);
      side(0.14, 1.1, 1.15, 0.04);
      k.ball(0.27, 0, 1.08, -0.1, H, 1.08, 0.85, 0.85);
      break;
    case 'boucles':
      for (let i = 0; i < 46; i++) { // sphères réparties autour de la tête, sauf devant le visage
        const y = 1 - (i / 45) * 1.45, r = Math.sqrt(1 - y * y), a = i * 2.39996;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (z > 0.35 && y < 0.6) continue;
        k.ball(0.098, x * 0.33, 1.2 + y * 0.31, -0.05 + z * 0.3, H);
      }
      k.ring(0.345, 0.022, 0, 1.3, 0.02, L.band).rotation.x = Math.PI / 2 - 0.3;
      break;
  }
}

function face(k, L) {
  const skin = L.skin;
  k.ball(0.3, 0, 1.15, 0, skin, 1, 0.94, 0.95);
  [-1, 1].forEach(s => k.ball(0.05, s * 0.295, 1.12, 0, skin, 0.6, 1, 1));
  const open = k.sub(), happy = k.sub();
  open.group.userData.live = happy.group.userData.live = true;
  [-1, 1].forEach(s => {
    open.ball(0.05, s * 0.105, 1.125, 0.258, '#3a2230', 0.72, 1.1, 0.5);
    open.ball(0.015, s * 0.105 + 0.013, 1.148, 0.283, '#ffffff', 1, 1, 0.5);
    const arc = happy.ring(0.042, 0.011, s * 0.105, 1.115, 0.277, '#3a2230', Math.PI);
    arc.rotation.y = s * 0.33;
    const brow = k.limb([s * 0.07, 1.232, 0.262], [s * 0.14, 1.226, 0.24], 0.009, L.hair);
    brow.castShadow = false;
    k.ball(0.045, s * 0.175, 1.05, 0.215, L.skin === '#8d5a3c' ? '#b5604f' : '#f29a9a', 1, 0.62, 0.35).rotation.y = s * 0.6;
  });
  const smile = k.ring(0.035, 0.0085, 0, 1.052, 0.272, '#a8465a', Math.PI);
  smile.rotation.set(0.2, 0, Math.PI);
  k.ball(0.018, 0, 1.088, 0.287, skin);
  if (L.glasses) {
    [-1, 1].forEach(s => { open.ring(0.072, 0.009, s * 0.105, 1.125, 0.288, L.glasses).rotation.y = s * 0.2; happy.ring(0.072, 0.009, s * 0.105, 1.125, 0.288, L.glasses).rotation.y = s * 0.2; });
    k.limb([-0.035, 1.13, 0.3], [0.035, 1.13, 0.3], 0.007, L.glasses);
  }
  happy.group.visible = false;
  return { open: open.group, happy: happy.group };
}

export function buildMother(index) {
  const L = LOOKS[index];
  const root = new THREE.Group();
  const lower = kit(), upper = kit(), armsBelly = kit(), armsBaby = kit();
  const D = L.dress;

  // jupe, ventre rond, pieds
  lower.turn([[0, 0.05], [0.29, 0.05], [0.305, 0.08], [0.28, 0.22], [0.235, 0.42], [0.2, 0.6], [0.17, 0.72], [0, 0.72]], 0, 0, 0, D);
  lower.ring(0.297, 0.014, 0, 0.1, 0, L.trim).rotation.x = Math.PI / 2;
  [-1, 1].forEach(s => lower.ball(0.075, s * 0.1, 0.045, 0.07, index < 2 ? '#5a3a2a' : '#fff6f0', 0.85, 0.6, 1.35));
  const belly = lower.ball(0.225, 0, 0.55, 0.115, D, 0.98, 1, 0.98);
  belly.userData.live = true;
  if (L.apron) lower.add(new THREE.LatheGeometry([[0.318, 0.13], [0.29, 0.24], [0.25, 0.42]].map(p => new THREE.Vector2(...p)), 24, -0.8, 1.6), L.apron, 0, 0, 0);
  if (L.dots) for (let i = 0; i < 26; i++) {
    const a = i * 2.4, y = 0.12 + (i % 7) * 0.06, r = 0.3 - (y - 0.08) * 0.19;
    lower.ball(0.021, Math.sin(a) * r, y, Math.cos(a) * r, L.dots, 1, 1, 1);
  }

  // buste, tête
  upper.turn([[0, 0.55], [0.18, 0.56], [0.175, 0.7], [0.165, 0.8], [0.1, 0.875], [0, 0.885]], 0, 0, 0, D);
  upper.cyl(0.06, 0.07, 0.1, 0, 0.885, 0, L.skin);
  upper.ring(0.085, 0.022, 0, 0.872, 0.01, L.trim).rotation.x = Math.PI / 2 - 0.25;
  if (L.shawl) {
    upper.turn([[0.21, 0.66], [0.215, 0.74], [0.17, 0.83], [0.1, 0.885]], 0, 0, -0.005, L.shawl).material.side = THREE.DoubleSide;
    upper.ball(0.032, 0, 0.8, 0.185, '#e2b04a');
  }
  if (index >= 2) [0.8, 0.73].forEach(y => upper.ball(0.014, 0, y, 0.172, L.trim));
  const eyes = face(upper, L);
  hair(upper, L);

  const sleeve = L.shawl || D;
  [-1, 1].forEach(s => {
    armsBelly.limb([s * 0.165, 0.8, 0], [s * 0.265, 0.62, 0.05], 0.052, sleeve);
    armsBelly.limb([s * 0.265, 0.62, 0.05], [s * 0.15, 0.52, 0.27], 0.045, L.skin);
    armsBelly.ball(0.05, s * 0.125, 0.52, 0.3, L.skin);
    armsBaby.limb([s * 0.165, 0.8, 0], [s * 0.26, 0.66, 0.1], 0.052, sleeve);
    armsBaby.limb([s * 0.26, 0.66, 0.1], [s * 0.1, 0.63, 0.29], 0.045, L.skin);
    armsBaby.ball(0.05, s * 0.07, 0.63, 0.31, L.skin);
  });

  const top = new THREE.Group();
  top.add(upper.group, armsBelly.group, armsBaby.group);
  armsBaby.group.visible = false;
  [lower.group, upper.group, armsBelly.group, armsBaby.group].forEach(bake);
  root.add(lower.group, top);
  const cradle = new THREE.Group();
  cradle.position.set(0, 0.68, 0.24);
  top.add(cradle);

  let inBed = false;
  return {
    root,
    cradle,
    // breath : 0 (poumons vides) à 1 (poumons pleins)
    update(time, breath) {
      const b = breath ?? 0.5 + Math.sin(time * 1.7) * 0.5;
      belly.scale.set(0.98 + b * 0.03, 1 + b * 0.03, 0.98 + b * 0.05);
      const lean = inBed ? -0.3 : 0;
      top.rotation.x = lean + (b - 0.5) * 0.035;
      top.rotation.z = Math.sin(time * 0.8) * 0.018;
      if (!inBed) root.position.y = 0;
    },
    lieDown(x, y, z) {
      inBed = true;
      lower.group.visible = armsBelly.group.visible = false;
      armsBaby.group.visible = true;
      eyes.open.visible = false;
      eyes.happy.visible = true;
      root.position.set(x, y - 0.56, z);
      root.rotation.y = 0;
    },
    dispose() { root.traverse(o => o.geometry?.dispose()); },
  };
}

// Coiffe de la sage-femme selon l'époque, posée sur sa tête (repère : 0 = haut du crâne).
export function buildCap(index) {
  const k = kit();
  if (index <= 1) {
    k.ball(0.15, 0, 0.0, 0, '#fffaf0', 1.05, 0.62, 1);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; k.ball(0.032, Math.cos(a) * 0.155, -0.03, Math.sin(a) * 0.15, '#ffffff'); }
    k.ring(0.145, 0.014, 0, 0.0, 0, index ? '#7c9a72' : '#c94f82').rotation.x = Math.PI / 2;
  } else if (index <= 4) {
    k.cyl(0.15, 0.125, 0.09, 0, 0.02, 0, '#ffffff');
    k.cyl(0.128, 0.128, 0.02, 0, -0.012, 0, ['#8fb3a6', '#4fa8a2', '#e08a3a'][index - 2]);
    k.ball(0.022, -0.017, 0.035, 0.137, '#e86a92'); k.ball(0.022, 0.017, 0.035, 0.137, '#e86a92');
    k.ball(0.022, 0, 0.018, 0.137, '#e86a92');
  } else { // barrette à cœur
    const c = ['#8f7fe0', '#4fb4e0', '#ff7fae'][index - 5];
    k.ball(0.042, -0.03, 0.02, 0.13, c, 1, 1, 0.5); k.ball(0.042, 0.03, 0.02, 0.13, c, 1, 1, 0.5);
    k.cyl(0.062, 0, 0.075, 0, -0.03, 0.13, c, 4).scale.z = 0.35;
  }
  return bake(k.group);
}
