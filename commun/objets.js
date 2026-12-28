// Les objets du jeu, dessinés en SVG dans le même style que les images peintes (trait brun, couleurs douces).
const INK = '#8f6547';
const p = (d, fill = 'none', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const c = (x, y, r, fill = 'none', more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const e = (x, y, rx, ry, fill = 'none', more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const r = (x, y, w, h, q, fill = 'none', more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${fill}" ${more}/>`;
const g = (content, transform) => `<g transform="${transform}">${content}</g>`;
const NO = 'stroke="none"', THIN = 'stroke-width="1.8"';
const shine = d => p(d, 'none', 'stroke="#fff" stroke-width="3" opacity=".75"');
const heart = (x, y, s, fill = '#f08aa8', more = '') => p(`M${x} ${y + s}C${x - 1.7 * s} ${y - 0.1 * s} ${x - 0.9 * s} ${y - 1.3 * s} ${x} ${y - 0.4 * s}C${x + 0.9 * s} ${y - 1.3 * s} ${x + 1.7 * s} ${y - 0.1 * s} ${x} ${y + s}Z`, fill, more);
const star = (x, y, s, fill, more = '') => {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? s * 0.5 : s; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }
  return p(`${d}Z`, fill, more);
};
const flower = (x, y, s, fill) => [0, 1, 2, 3, 4].map(i => c(x + Math.cos(i * 1.257 - 1.57) * s, y + Math.sin(i * 1.257 - 1.57) * s, s * 0.72, fill, NO)).join('') + c(x, y, s * 0.5, '#ffd97a', NO);

const towel = (y, fill, band) => r(16, y, 68, 19, 8, fill) + p(`M22 ${y + 12.5}H78`, 'none', `stroke="${band}" stroke-width="3"`);
const trace = (y, color, w = 2.6) => p(`M22 ${y}h9l4-7 5 14 5-20 6 22 4-9h19`, 'none', `stroke="${color}" stroke-width="${w}"`);

const A = {
  linge: towel(62, '#fffaf0', '#b9a2dc') + towel(43, '#f6e4ea', '#f0a0b8') + towel(24, '#fffaf0', '#9cc7e6'),
  bassine: p('M12 44c3 24 16 36 38 36s35-12 38-36z', '#fdfcf8') + e(50, 44, 39, 11, '#8fa9d8') + e(50, 45, 32, 7.5, '#d3ecf7') + shine('M38 45q8-3 18-2') + flower(50, 64, 5, '#a9b7e8') + flower(31, 60, 3.4, '#a9b7e8') + flower(69, 60, 3.4, '#a9b7e8'),
  cahier: r(22, 14, 56, 72, 7, '#c98a72') + r(29, 14, 49, 72, 6, '#e0a78c') + r(39, 28, 30, 19, 4, '#fff6e3') + p('M44 35h20M44 41h13', 'none', THIN) + p('M62 86v-14l5 5 5-5v14', '#b9a2dc') + shine('M34 22v52'),
  telephone: g(r(30, 10, 40, 80, 9, '#6d6a80') + r(35, 19, 30, 58, 3, '#bfe4f2') + c(50, 83.500, 2.600, '#d9d6e6', NO) + shine('M41 26v18'), 'rotate(8 50 50)'),
  ecran: r(12, 16, 76, 50, 7, '#6d6a80') + r(18, 22, 64, 38, 3, '#bfe4f2') + p('M42 66h16l3 14H39z', '#a5a1b8') + r(28, 79, 44, 7, 3.500, '#c4c0d4') + shine('M26 30h16'),
  savon: r(16, 46, 62, 32, 15, '#f7c6d6') + r(27, 54, 40, 14, 7, '#fbe0e9', THIN) + c(68, 34, 11, '#dff3fb') + c(47, 26, 7.500, '#dff3fb') + c(83, 50, 6, '#dff3fb') + shine('M63 30q3-4 7-4') + shine('M43 24q2-3 4-3'),
  eau: p('M30 26c-2 14-10 22-10 38 0 14 10 22 27 22s27-8 27-22c0-16-8-24-10-38z', '#fdfcf8') + p('M66 34c18-6 24 20 7 28', 'none', 'stroke-width="6"') + p('M66 34c18-6 24 20 7 28', 'none', 'stroke="#fdfcf8" stroke-width="2.500"') + e(47, 26, 18, 6, '#a8d8ef') + p('M47 44c8 10 11 15 11 20a11 11 0 0 1-22 0c0-5 3-10 11-20z', '#8fcbe8') + shine('M42 63q1 6 5 7'),
  chapeau: e(50, 74, 40, 10, '#6c5a72') + p('M28 72c0-20-3-34-4-48 14-7 38-7 52 0-1 14-4 28-4 48-13 6-31 6-44 0z', '#7d6985') + p('M28 62c14 6 30 6 44 0v10c-13 6-31 6-44 0z', '#d88fa6') + shine('M34 30l2 22'),
  horloge: c(50, 50, 36, '#d9a559') + c(50, 50, 28, '#fffaf0') + p('M50 50V31M50 50l13 8', 'none', 'stroke-width="4"') + c(50, 50, 3.500, INK, NO) + p('M50 25v3M50 72v3M25 50h3M72 50h3', 'none', THIN) + p('M42 13q8-9 16 0', 'none', 'stroke-width="4"'),
  cadenas: p('M32 46V34a18 18 0 0 1 36 0v12', 'none', 'stroke-width="11"') + p('M32 46V34a18 18 0 0 1 36 0v12', 'none', 'stroke="#d5d0de" stroke-width="6"') + r(21, 44, 58, 42, 11, '#f3c66a') + heart(50, 64, 9, '#fff6e3') + shine('M29 52v18'),
  bulle: p('M20 20h60a10 10 0 0 1 10 10v28a10 10 0 0 1-10 10H50L32 84V68H20a10 10 0 0 1-10-10V30a10 10 0 0 1 10-10z', '#fffaf0') + heart(50, 43, 13),
  telesuivi: g(r(26, 14, 40, 76, 9, '#b9a2dc') + r(31, 23, 30, 54, 3, '#fffaf0') + heart(46, 46, 9) + p('M36 66h20', 'none', THIN), 'rotate(-6 46 52)') + p('M73 26a18 18 0 0 1 8 14M79 17a28 28 0 0 1 12 22', 'none', 'stroke="#8f78c4" stroke-width="4"'),
  camera: p('M14 26l56-10 6 26-54 14z', '#d8d5e2') + c(73, 31, 13, '#6d6a80') + c(73, 31, 6, '#e58a8a') + p('M38 52v18H20', 'none', 'stroke-width="7"') + p('M38 52v18H20', 'none', 'stroke="#b6b2c6" stroke-width="3"') + r(12, 58, 10, 26, 4, '#a5a1b8'),
  robot: p('M50 22V12', 'none', 'stroke-width="4"') + c(50, 10, 5, '#f3c66a') + r(18, 22, 64, 50, 15, '#cfe0ec') + r(26, 32, 48, 26, 11, '#6d7f9c') + c(39, 45, 5, '#bff1f5', NO) + c(61, 45, 5, '#bff1f5', NO) + r(9, 38, 9, 20, 4, '#a9bfd0') + r(82, 38, 9, 20, 4, '#a9bfd0') + r(34, 72, 32, 15, 5, '#a9bfd0'),

  panier: r(26, 34, 26, 26, 8, '#fffaf0') + r(46, 30, 28, 30, 8, '#d9ccf2') + p('M14 52h72l-8 34H22z', '#d9a469') + p('M18 63h64M21 75h58M34 53l3 32M50 53v32M66 53l-3 32', 'none', THIN) + r(10, 47, 80, 10, 5, '#e6b97f') + p('M24 47c2-40 50-40 52 0', 'none', 'stroke-width="8"') + p('M24 47c2-40 50-40 52 0', 'none', 'stroke="#e6b97f" stroke-width="3.500"'),
  diplome: g(r(16, 34, 68, 28, 6, '#fff3d6') + e(16, 48, 6, 14, '#f0d9a8') + e(84, 48, 6, 14, '#f0d9a8') + r(44, 32, 12, 32, 3, '#e58aa6') + p('M46 58l-9 27 11-6 4 10 6-31z', '#e58aa6') + c(50, 48, 10, '#f3c66a') + star(50, 48, 5.500, '#fff6e3', NO), 'rotate(-10 50 50)'),
  programme: p('M26 14h50c-5 5-5 10-4 16v44c0 8 4 10 8 12H30c-6-2-8-6-8-12V26c0-6 0-10 4-12z', '#fff0cf') + p('M33 30h29M33 39h29M33 48h22', 'none', THIN) + c(56, 64, 8.500, '#e08a8f') + p('M51 71l-3 13 8-5 8 5-3-13', '#e08a8f') + c(56, 64, 4, '#f6c3c3', NO),
  sacoche: p('M34 32c0-20 32-20 32 0', 'none', 'stroke-width="8"') + p('M34 32c0-20 32-20 32 0', 'none', 'stroke="#c98a5c" stroke-width="3.500"') + p('M18 34h64l7 46c0 5-3 7-7 7H18c-4 0-7-2-7-7z', '#b9774c') + p('M18 34h64l3 20c-20 9-50 9-70 0z', '#cf9062') + r(43, 53, 14, 13, 4, '#f3c66a') + shine('M24 42q6 4 13 5'),
  trophee: p('M30 22H14c0 18 8 26 20 27M70 22h16c0 18-8 26-20 27', 'none', 'stroke-width="6"') + p('M28 14h44c0 26-4 44-22 44S28 40 28 14z', '#f3c66a') + r(45, 57, 10, 13, 2, '#dfa945') + r(30, 70, 40, 15, 5, '#b9a2dc') + heart(50, 34, 9, '#fff6e3') + shine('M35 21q0 16 5 24'),
  medaille: p('M32 10h15l8 30H42zM68 10H53l-8 30h13z', '#9cc7e6') + c(50, 61, 26, '#f3c66a') + c(50, 61, 18, '#fbe0a2', THIN) + star(50, 61, 13, '#f0a94d', THIN) + shine('M31 56q2-9 9-13'),
  badge: r(40, 8, 20, 12, 4, '#a5a1b8') + r(18, 18, 64, 70, 10, '#fffaf0') + r(18, 18, 64, 18, 9, '#8ccfbd') + c(50, 52, 11, '#fbd9bd') + p('M39 51c0-16 22-16 22 0-5-6-17-6-22 0z', '#8a5f42') + p('M32 78c3-14 33-14 36 0z', '#8ccfbd'),
  etoile: star(50, 53, 42, '#ffd774') + star(50, 54, 22, '#ffefb8', NO) + shine('M37 38l7-3') + star(86, 18, 7, '#fff3c4', THIN) + star(15, 22, 5, '#fff3c4', THIN),
  livre: p('M50 28C38 18 22 18 10 22v52c12-4 28-4 40 6 12-10 28-10 40-6V22c-12-4-28-4-40 6z', '#fff6e3') + p('M50 28v52', 'none') + p('M19 34q11-2 22 3M19 45q11-2 22 3M19 56q11-2 22 3M81 34q-11-2-22 3M81 45q-11-2-22 3', 'none', THIN) + p('M70 20v32l5-5 5 5V20', '#e58aa6'),
  ecole: p('M12 44h76v42H12z', '#f8dcc0') + p('M8 46l24-14h36l24 14z', '#d88f86') + p('M34 34h32v52H34z', '#fbe7cf') + p('M29 36l21-22 21 22z', '#d88f86') + c(50, 45, 7, '#fffaf0') + p('M50 45v-4M50 45h3', 'none', THIN) + p('M42 86V66a8 8 0 0 1 16 0v20z', '#b9774c') + r(18, 56, 10, 13, 2, '#bfe4f2') + r(72, 56, 10, 13, 2, '#bfe4f2'),
  maison: p('M20 48v38h60V48', '#fbe7cf') + p('M66 34V16h10v26', '#d9a469') + p('M8 52L50 14l42 38-6 6-36-32-36 32z', '#d88f86') + p('M42 86V64a8 8 0 0 1 16 0v22z', '#b9774c') + r(25, 58, 11, 12, 2, '#ffe9a8') + r(64, 58, 11, 12, 2, '#ffe9a8') + heart(50, 45, 6),
  hopital: r(16, 26, 68, 60, 6, '#fffaf0') + r(30, 14, 40, 24, 6, '#a9d5ee') + heart(50, 26, 8, '#fff') + r(42, 64, 16, 22, 3, '#a9d5ee') + [23, 64].map(x => r(x, 46, 12, 11, 2, '#cfeaf6') + r(x, 65, 12, 11, 2, '#cfeaf6')).join('') + p('M50 65v21', 'none', THIN),
  mains: heart(38, 46, 24, '#b9a2dc') + heart(62, 54, 24, '#f5a5bb') + shine('M22 40q2-7 8-9') + shine('M47 48q2-7 8-9'),
  stetho: p('M28 14c-8 22-2 38 14 38s22-16 14-38', 'none', 'stroke-width="8"') + p('M28 14c-8 22-2 38 14 38s22-16 14-38', 'none', 'stroke="#8ccfbd" stroke-width="3.500"') + p('M42 52c0 40 34 38 34 12', 'none', 'stroke-width="8"') + p('M42 52c0 40 34 38 34 12', 'none', 'stroke="#8ccfbd" stroke-width="3.500"') + c(76, 54, 12, '#d8d5e2') + c(76, 54, 6, '#fffaf0', THIN) + c(28, 13, 4, '#6d6a80') + c(56, 13, 4, '#6d6a80'),

  pinard: g(e(50, 13, 24, 6, '#e6b97f') + p('M26 13v5c4 6 14 6 17 9 2 12 1 20-2 32-3 11-13 16-15 27h48c-2-11-12-16-15-27-3-12-4-20-2-32 3-3 13-3 17-9v-5c-6 8-42 8-48 0z', '#d9a469') + e(50, 86, 24, 7, '#b97f4b') + e(50, 86, 14, 3.500, '#7a5238', NO) + p('M47 32q0 16-3 28', 'none', 'stroke="#f3d3a8" stroke-width="4"'), 'rotate(18 50 50)'),
  tensio: p('M34 52C20 60 16 74 24 82s20 2 16-10', 'none', 'stroke="#6d6a80" stroke-width="5"') + e(26, 80, 11, 8, '#6d6a80') + c(34, 34, 23, '#e9e4d8') + c(34, 34, 16, '#fffaf0', THIN) + p('M34 34l8-9M24 40l3-2M34 22v3M46 38l-3-1', 'none', THIN) + p('M54 46h34a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H54c-5-10-5-26 0-36z', '#8fa9d8') + p('M66 47v34M78 47v34', 'none', THIN) + p('M56 40c8-4 14 0 14 7', 'none', 'stroke="#6d6a80" stroke-width="4"'),
  moniteur: r(12, 22, 76, 54, 8, '#efe2c8') + r(20, 30, 44, 26, 4, '#5a7a68') + g(trace(43, '#c8f2b8', 3), 'translate(8 8) scale(.8)') + c(75, 36, 5, '#e58a8a') + c(75, 50, 5, '#a5a1b8') + p('M24 64h36v20c-6 4-10-3-18 0s-12 3-18 0z', '#fffaf0') + p('M28 70l5-3 4 6 5-7 5 5 8-3', 'none', 'stroke="#e08a8f" stroke-width="2.200"'),
  doppler: r(14, 24, 40, 58, 9, '#d9ccf2') + r(20, 31, 28, 17, 3, '#cdeedd') + heart(29, 39, 4.500) + p('M37 39h8', 'none', THIN) + c(25, 60, 4, '#fffaf0') + c(38, 60, 4, '#fffaf0') + p('M54 70c18 14 24-4 20-20', 'none', 'stroke="#6d6a80" stroke-width="4"') + g(r(66, 14, 18, 38, 8, '#fffaf0') + r(66, 14, 18, 12, 6, '#8f78c4'), 'rotate(18 75 32)'),
  moniteurNum: p('M44 66h12v14H44z', '#c4c0d4') + r(30, 78, 40, 8, 4, '#d8d5e2') + r(8, 14, 84, 54, 8, '#fffaf0') + r(14, 20, 72, 42, 4, '#4f6d8c') + g(trace(34, '#a8f0c8') + trace(50, '#ffc4d4'), 'translate(-1 0)'),
  echographe: r(20, 8, 52, 40, 7, '#fffaf0') + r(26, 14, 40, 28, 3, '#56607c') + p('M46 16l17 24H29z', '#8f9bb8', NO) + c(45, 33, 5, '#f1f3fa', NO) + e(51, 35, 5, 3.600, '#f1f3fa', NO) + r(42, 48, 8, 10, 2, '#c4c0d4') + p('M16 58h62l4 12H12z', '#a6dccd') + p('M22 63h34', 'none', 'stroke="#fff" stroke-width="3"') + r(24, 70, 46, 12, 4, '#e6e3ee') + c(30, 87, 5, '#6d6a80') + c(64, 87, 5, '#6d6a80') + p('M80 62c14 0 12-26 6-30', 'none', 'stroke="#6d6a80" stroke-width="3.500"') + r(79, 20, 12, 16, 5, '#8ccfbd'),

  piece: c(50, 50, 38, '#f3c66a') + c(50, 50, 28, '#fbe0a2', THIN) + heart(50, 50, 14, '#f0a94d', THIN) + shine('M24 42q4-12 15-16'),
  bebe: p('M50 92C24 92 14 72 16 52 18 28 32 12 50 12s32 16 34 40c2 20-8 40-34 40z', '#fffaf0') + p('M18 60c18 14 46 14 64 0-1 20-12 32-32 32S19 80 18 60z', '#f6d3df') + p('M20 66C40 84 60 80 80 62', 'none', THIN) + e(50, 42, 24, 22, '#fcdcc4') + p('M44 23c4-6 12-4 10 2', 'none', 'stroke="#8a5f42" stroke-width="3"') + p('M36 43q4 4 8 0M56 43q4 4 8 0', 'none', 'stroke-width="2.600"') + p('M46 52q4 4 8 0', 'none', 'stroke-width="2.200"') + e(36, 50, 4.500, 3, '#f6a9a4', NO) + e(64, 50, 4.500, 3, '#f6a9a4', NO),
  table: p('M24 32l-4 58M76 32l4 58', 'none', 'stroke-width="9"') + p('M24 32l-4 58M76 32l4 58', 'none', 'stroke="#cf9a66" stroke-width="4.500"') + p('M24 70h52', 'none', 'stroke-width="7"') + p('M24 70h52', 'none', 'stroke="#cf9a66" stroke-width="3"') + p('M8 24v12c10 12 74 12 84 0V24z', '#fffaf0') + p('M10 38l7 7 8-4 8 6 8-4 9 5 9-5 8 4 8-6 8 4 7-7', '#fffaf0') + e(50, 24, 42, 12, '#fff6ea') + e(50, 24, 33, 8, 'none', 'stroke="#d9ccf2" stroke-width="2.500"'),
  lutrin: r(45, 46, 10, 42, 3, '#b9774c') + p('M26 92c4-8 44-8 48 0z', '#b9774c') + g(p('M50 28C38 18 22 18 10 22v44c12-4 28-4 40 6 12-10 28-10 40-6V22c-12-4-28-4-40 6z', '#fff6e3') + p('M50 28v44M19 34q11-2 22 3M19 45q11-2 22 3M81 34q-11-2-22 3M81 45q-11-2-22 3', 'none', THIN), 'translate(5 -6) scale(.9)'),
  chevalet: p('M36 14L16 94M64 14l20 80M50 14v76', 'none', 'stroke-width="9"') + p('M36 14L16 94M64 14l20 80M50 14v76', 'none', 'stroke="#cf9a66" stroke-width="4.500"') + r(16, 20, 68, 48, 5, '#e9b957') + r(22, 26, 56, 36, 2, '#fffaf0', THIN) + p('M34 36h32M38 44h24', 'none', THIN) + heart(50, 53, 5) + r(18, 67, 64, 7, 3, '#b9774c'),
};
A.bassineLinge = g(A.linge, 'translate(34 6) scale(.66)') + g(A.bassine, 'translate(-6 30) scale(.72)');
A.lingeSavon = g(A.linge, 'translate(-3 -4) scale(.78)') + g(A.savon, 'translate(38 38) scale(.62)');

const url = (body, w = 100, h = 100) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}"><g stroke="${INK}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`)}`;

const urls = {}, pictures = {};
export const artUrl = name => (urls[name] ||= url(A[name]));
function load(key, source) {
  if (!pictures[key]) { pictures[key] = new Image(); pictures[key].src = source; }
  return pictures[key];
}
export const art = name => load(name, artUrl(name));

// Porte du temps : ouverte (lumière de la couleur de l'époque) ou fermée (bois et cadenas).
export function door(color, icon, open) {
  const stones = p('M12 160V72a58 58 0 0 1 116 0v88H112V74a42 42 0 0 0-84 0v86z', open ? '#fff3e2' : '#ded6e4')
    + p('M12 104h16M12 132h16M112 104h16M112 132h16M18 52l14 10M122 52l-14 10M46 21l7 15M94 21l-7 15', 'none', THIN);
  const inside = open
    ? p('M28 160V74a42 42 0 0 1 84 0v86z', color) + e(70, 92, 33, 40, '#fff', 'stroke="none" opacity=".35"') + e(70, 92, 23, 29, '#fff', 'stroke="none" opacity=".45"') + star(40, 62, 4, '#fff', NO) + star(101, 122, 4, '#fff', NO) + star(98, 58, 3, '#fff', NO) + star(42, 128, 3, '#fff', NO) + g(A[icon], 'translate(43 66) scale(.54)')
    : p('M28 160V74a42 42 0 0 1 84 0v86z', '#b59fb0') + p('M49 38v122M70 32v128M91 38v122', 'none', 'stroke-width="2" opacity=".5"') + g(A.cadenas, 'translate(49 74) scale(.42)');
  return load(`door${color}${icon}${open}`, url(inside + stones + p('M62 4h16l5 20H57z', open ? '#f3c66a' : '#c9bfd2') + r(4, 156, 132, 12, 5, open ? '#f1ddc6' : '#cfc6d6'), 140, 170));
}
