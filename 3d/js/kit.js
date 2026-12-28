// Petites briques pour construire les objets 3D par code.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from '../lib/utils/BufferGeometryUtils.js';

const cache = new Map();
export function mat(color, extra) {
  if (color?.isMaterial) return color;
  const key = color + JSON.stringify(extra || {});
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra }));
  return cache.get(key);
}
export const glow = (color, power = 1) => mat(color, { emissive: color, emissiveIntensity: power });

export function kit(group = new THREE.Group()) {
  const add = (geometry, color, x, y, z, live) => {
    const mesh = new THREE.Mesh(geometry, mat(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.live = !!live;
    group.add(mesh);
    return mesh;
  };
  return {
    group,
    add,
    box: (w, h, d, x, y, z, c, r = 0.03) => add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), c, x, y, z),
    cyl: (top, bottom, h, x, y, z, c, seg = 28) => add(new THREE.CylinderGeometry(top, bottom, h, seg), c, x, y, z),
    ball: (r, x, y, z, c, sx = 1, sy = 1, sz = 1) => {
      const m = add(new THREE.SphereGeometry(r, 28, 20), c, x, y, z);
      m.scale.set(sx, sy, sz);
      return m;
    },
    ring: (R, r, x, y, z, c, arc = Math.PI * 2) => add(new THREE.TorusGeometry(R, r, 10, 40, arc), c, x, y, z),
    turn: (points, x, y, z, c, seg = 36) => add(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), seg), c, x, y, z),
    // membre arrondi entre deux points
    limb: (a, b, r, c, r2 = r) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A);
      const m = add(new THREE.CapsuleGeometry(r, dir.length(), 6, 14), c, ...A.clone().add(B).multiplyScalar(0.5).toArray());
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      m.scale.set(1, 1, r2 / r);
      return m;
    },
    plane: (w, h, x, y, z, c) => {
      const m = add(new THREE.PlaneGeometry(w, h), c, x, y, z);
      m.castShadow = false;
      return m;
    },
    sub: (x = 0, y = 0, z = 0, ry = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = ry;
      group.add(g);
      return kit(g);
    },
  };
}

// Réunit toutes les pièces fixes de même matière : beaucoup moins de travail pour un téléphone.
export function bake(root) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const lots = new Map(), old = [];
  (function walk(node) {
    if (node.userData.live) return;
    if (node.isMesh) {
      let g = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      g.applyMatrix4(inverse.clone().multiply(node.matrixWorld));
      const key = node.material.uuid + node.castShadow;
      if (!lots.has(key)) lots.set(key, { material: node.material, cast: node.castShadow, list: [] });
      lots.get(key).list.push(g);
      old.push(node);
    }
    node.children.forEach(walk);
  })(root);
  for (const mesh of old) { mesh.removeFromParent(); mesh.geometry.dispose(); }
  for (const { material, cast, list } of lots.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(list), material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    root.add(mesh);
    list.forEach(g => g.dispose());
  }
  return root;
}

export function paint(w, h, draw, extra) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.85, ...extra });
  material.userData.own = true;
  return material;
}
// image lumineuse (écran, fenêtre)
export function screen(w, h, draw, power = 0.9) {
  const m = paint(w, h, draw, { color: '#000' });
  m.emissive.set('#fff');
  m.emissiveMap = m.map;
  m.emissiveIntensity = power;
  return m;
}
