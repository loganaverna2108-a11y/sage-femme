// Le diplôme est une image : on peut l'enregistrer ou l'envoyer depuis un téléphone.
import { DISCLAIMER } from './data.js';

export async function drawDiploma({ name, total, date, portraits }) {
  await Promise.all([document.fonts.load('600 80px Fredoka'), document.fonts.load('600 30px Nunito')]).catch(() => {});
  const c = document.createElement('canvas');
  const W = c.width = 1600, H = c.height = 1131, g = c.getContext('2d');
  g.fillStyle = '#ffe1ec'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fffaf5'; g.beginPath(); g.roundRect(46, 46, W - 92, H - 92, 46); g.fill();
  g.lineWidth = 8; g.strokeStyle = '#e2b04a'; g.stroke();
  g.lineWidth = 3; g.strokeStyle = '#f5a9c5'; g.beginPath(); g.roundRect(70, 70, W - 140, H - 140, 32); g.stroke();
  g.textAlign = 'center';
  const text = (s, y, font, color, max = W - 300) => { g.font = font; g.fillStyle = color; g.fillText(s, W / 2, y, max); };
  text('DIPLÔME HONORIFIQUE', 205, '600 82px Fredoka', '#c94f82');
  text('Midwife Through Time', 268, '600 40px Nunito', '#8a4a68');
  text('décerné à', 352, '500 32px Nunito', '#6b3650');
  let size = 112;
  do { g.font = `600 ${size}px Fredoka`; size -= 4; } while (g.measureText(name).width > 1150 && size > 40);
  text(name, 470, g.font, '#6b3650', 1200);
  g.strokeStyle = '#e2b04a'; g.lineWidth = 4; g.beginPath(); g.moveTo(480, 508); g.lineTo(W - 480, 508); g.stroke();
  text('Huit époques accomplies, de 1830 à 2026', 572, '600 36px Nunito', '#6b3650');
  portraits.forEach((p, i) => {
    const x = 324 + i * 136, y = 690;
    g.save(); g.beginPath(); g.arc(x, y, 56, 0, 7); g.fillStyle = '#ffe1ec'; g.fill(); g.clip(); g.drawImage(p, x - 58, y - 54, 116, 116); g.restore();
    g.lineWidth = 5; g.strokeStyle = '#e2b04a'; g.beginPath(); g.arc(x, y, 56, 0, 7); g.stroke();
  });
  text(`${total} / 1000 points · ${date}`, 838, '700 42px Fredoka', '#c94f82');
  text('Rose, gardienne du temps', 905, 'italic 600 32px Nunito', '#8a4a68');
  g.font = '500 23px Nunito'; g.fillStyle = '#7a5566';
  const words = DISCLAIMER.split(' '), lines = [''];
  for (const w of words) { const l = lines[lines.length - 1]; if (g.measureText(l + w).width > 1080) lines.push(`${w} `); else lines[lines.length - 1] += `${w} `; }
  lines.forEach((l, i) => g.fillText(l.trim(), W / 2, 975 + i * 32));
  return new Promise(resolve => c.toBlob(resolve, 'image/png'));
}
