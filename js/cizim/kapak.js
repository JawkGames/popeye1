// Kapak (yükleme ekranı): deniz + gün batımı, ortada Popeye ve Olive, langırt topu ve paletler, oyun logosu.
// Ekran oranına göre yerleşir (dikey telefon, yatay tablet / bilgisayar).

import { TAU, FONT, prep, tone } from './lib.js';
import { drawPopeye } from './popeye.js';
import { drawOlive } from './olive.js';
import { drawBall, drawFlipper, INK } from './parca.js';

export function drawCover(c, W, H) {
  prep(c);
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#ff8f4a'); sky.addColorStop(0.42, '#ffcf8a'); sky.addColorStop(0.43, '#3d93d6'); sky.addColorStop(1, '#0c2f57');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  const u = Math.min(W, H * 0.62) / 100;   // ölçek birimi
  const cx = W / 2, hz = H * 0.425;
  c.beginPath(); c.arc(cx, hz, 16 * u, Math.PI, TAU); c.fillStyle = 'rgba(255,240,170,0.8)'; c.fill();
  // dalgalar
  c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = Math.max(1, u * 0.5);
  for (let y = hz + 4 * u; y < H; y += 5 * u) {
    c.beginPath();
    for (let x = 0; x <= W; x += 3 * u) c[x ? 'lineTo' : 'moveTo'](x, y + Math.sin(x / (4 * u) + y) * u);
    c.stroke();
  }
  // ışık huzmeleri
  c.save(); c.globalAlpha = 0.12; c.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI - Math.PI; c.beginPath(); c.moveTo(cx, hz); c.arc(cx, hz, Math.max(W, H), a, a + 0.12); c.closePath(); c.fill(); }
  c.restore();
  // karakterler (yatay ekranda logo solda, karakterler sağda ve daha büyük)
  const wide = W > H * 1.2;
  const figure = (draw, x, y, sc) => { c.save(); c.translate(x, y); c.scale(sc, sc); prep(c); draw(); c.restore(); };
  if (wide) {
    const v = H / 100;
    figure(() => drawOlive(c, { wave: true, hearts: true, time: 0.6 }), W * 0.8, H * 0.6, 62 * v);
    figure(() => drawPopeye(c, { view: 'front', cheer: true, time: 0.2 }), W * 0.62, H * 0.58, 78 * v);
    c.save(); c.translate(W * 0.7, H * 0.95); c.scale(v * 1.2, v * 1.2);
    drawFlipper(c, { x: -26, y: 0, len: 18, r1: 2.6, r2: 1.4, angle: -0.35 }, 0);
    drawFlipper(c, { x: 26, y: 0, len: 18, r1: 2.6, r2: 1.4, angle: Math.PI + 0.35 }, 0);
    drawBall(c, { x: -14, y: -14, r: 3.4 });
    c.restore();
    logo(c, W * 0.27, H * 0.4, Math.min(W * 0.4 / 100, H / 50));
    return;
  }
  figure(() => drawOlive(c, { wave: true, hearts: true, time: 0.6 }), cx + 22 * u, hz + 30 * u, 44 * u);
  figure(() => drawPopeye(c, { view: 'front', cheer: true, time: 0.2 }), cx - 10 * u, hz + 28 * u, 56 * u);
  // paletler ve top
  c.save(); c.translate(cx, hz + 58 * u); c.scale(u * 1.1, u * 1.1);
  drawFlipper(c, { x: -26, y: 0, len: 18, r1: 2.6, r2: 1.4, angle: -0.35 }, 0);
  drawFlipper(c, { x: 26, y: 0, len: 18, r1: 2.6, r2: 1.4, angle: Math.PI + 0.35 }, 0);
  drawBall(c, { x: -14, y: -14, r: 3.4 });
  c.restore();
  // logo
  logo(c, cx, H * 0.16, u);
}

export function logo(c, x, y, u) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.04);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const big = `900 ${17 * u}px ${FONT}`, small = `900 ${11 * u}px ${FONT}`;
  for (const [txt, font, yy, col] of [['POPEYE', big, 0, '#ffe14a'], ['PINBALL', small, 14 * u, '#ffffff']]) {
    c.font = font;
    c.lineWidth = 4 * u; c.strokeStyle = INK; c.strokeText(txt, 0, yy + u);
    c.lineWidth = 2.6 * u; c.strokeStyle = '#d8362c'; c.strokeText(txt, 0, yy);
    const g = c.createLinearGradient(0, yy - 8 * u, 0, yy + 8 * u);
    g.addColorStop(0, tone(col, 0.4)); g.addColorStop(1, tone(col, -0.15));
    c.fillStyle = g; c.fillText(txt, 0, yy);
  }
  c.restore();
}
