// Masanın durağan çizimi: oyun alanı resmi (masa temasına göre), kılavuz raylar, direkler, sapanlar, delikler,
// sönük ışıklar, atış kanalı. Önde kalan katman: alt kapak (apron). Hepsi masa biriminde çizilir.

import { TAU, tone, rgba, seeded, FONT, prep } from './lib.js';
import { drawPopeye } from './popeye.js';
import { drawOlive, heart } from './olive.js';
import { INK, drawRail, drawPost, drawSling, drawInsert, drawSaucer, anchorIcon, drawRollover } from './parca.js';

/** Oyun alanının dış çizgisi (dış duvar) */
function fieldPath(c, def) {
  const pts = def.walls[0].pts;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
}

/** Durağan alt katman */
export function paintTable(c, table) {
  const def = table.def, look = table.look;
  prep(c);
  c.save();
  fieldPath(c, def);
  c.clip();
  SCENES[look.scene](c, look);
  // atış kanalı zemini
  const lg = c.createLinearGradient(90, 0, 98, 0);
  lg.addColorStop(0, 'rgba(0,0,0,0.55)'); lg.addColorStop(0.5, 'rgba(0,0,0,0.3)'); lg.addColorStop(1, 'rgba(0,0,0,0.55)');
  c.fillStyle = lg; c.fillRect(90, 46, 8, 140);
  for (let y = 150; y > 60; y -= 14) { c.save(); c.translate(94, y); c.globalAlpha = 0.5; drawInsert(c, { x: 0, y: 0, shape: 'arrow', size: 1.6, color: look.accent, rot: -90 }, 0); c.restore(); }
  // ışıklar (sönük)
  for (const ins of def.inserts) drawInsert(c, ins, 0);
  // kenar gölgesi (camın altında derinlik)
  c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.35)'; fieldPath(c, def); c.stroke();
  c.restore();

  // yazılar
  for (const lb of labels(table)) text(c, lb.t, lb.x, lb.y, lb.s, lb.col || '#fff6dc', lb.rot || 0);

  // delikler, şerit düğmeleri, döner kanat yuvaları
  for (const s of def.saucers) drawSaucer(c, s);
  for (const r of def.rollovers) drawRollover(c, r, 0);
  for (const k of def.kickbacks) kickbackHousing(c, k);

  // raylar + direkler
  for (const w of def.walls) drawRail(c, w.pts, w.rad, w.kind);
  for (const p of def.posts) drawPost(c, p.x, p.y, p.r, p.kind);
  for (const s of def.slings) drawSling(c, s, 0, look.accent);
  // atış kanalı kapısı
  for (const g of def.gates) {
    c.strokeStyle = INK; c.lineWidth = 1.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(g.a[0], g.a[1]); c.lineTo(g.b[0], g.b[1]); c.stroke();
    c.strokeStyle = '#d0d8e0'; c.lineWidth = 0.55; c.stroke();
  }
}

/** Ön katman: alt kapak ve atış kanalı kapağı (topun önünde kalır) */
export function paintFront(c, table) {
  const look = table.look;
  prep(c);
  // alt kapak
  c.save();
  c.beginPath();
  c.moveTo(2, 176); c.lineTo(30, 176); c.quadraticCurveTo(46, 171, 62, 176); c.lineTo(90, 176); c.lineTo(90, 186); c.lineTo(2, 186); c.closePath();
  const g = c.createLinearGradient(0, 172, 0, 186);
  g.addColorStop(0, tone(look.felt2, 0.15)); g.addColorStop(1, tone(look.felt2, -0.5));
  c.fillStyle = g; c.fill();
  c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.moveTo(2.5, 176.8); c.lineTo(30, 176.8); c.quadraticCurveTo(46, 171.8, 62, 176.8); c.lineTo(89.5, 176.8);
  c.lineWidth = 0.35; c.strokeStyle = look.accent; c.stroke();
  c.restore();
  text(c, 'POPEYE PINBALL', 46, 180.6, 3.0, look.accent);
  // kart yuvaları
  for (const x of [8, 84]) {
    c.fillStyle = '#f3ead2'; c.fillRect(x - 5, 178, 10, 5);
    c.strokeStyle = INK; c.lineWidth = 0.3; c.strokeRect(x - 5, 178, 10, 5);
  }
  text(c, 'JAWK', 8, 180.6, 1.6, INK);
  text(c, '3 BALLS', 84, 180.6, 1.3, INK);
  // atış kanalı kapağı
  c.fillStyle = tone(look.wood, -0.3); c.fillRect(90, 176, 8, 10);
  c.strokeStyle = INK; c.lineWidth = 0.6; c.strokeRect(90, 176, 8, 10);
}

/** Geri tepme yuvası */
function kickbackHousing(c, k) {
  c.fillStyle = INK; c.fillRect(k.x - 2.2, k.y + 1.4, 4.4, 3);
  c.fillStyle = '#7d8893'; c.fillRect(k.x - 1.7, k.y + 1.8, 3.4, 2.2);
}

function text(c, str, x, y, size, col, rot = 0) {
  c.save();
  c.translate(x, y);
  if (rot) c.rotate(rot);
  c.font = `900 ${size}px ${FONT}`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size * 0.28; c.strokeStyle = INK; c.strokeText(str, 0, 0);
  c.fillStyle = col; c.fillText(str, 0, 0);
  c.restore();
}

/** Ortak yazılar (masa öğelerinden çıkarılır) */
function labels(table) {
  const d = table.def, out = [];
  for (const s of d.spinners) out.push({ t: 'SPIN', x: (s.a[0] + s.b[0]) / 2, y: s.a[1] + 6.5, s: 1.5 });
  for (const k of d.kickbacks) out.push({ t: 'KICK', x: k.x, y: 160, s: 1.1, rot: -Math.PI / 2 });
  for (const ins of d.inserts) if (ins.id === 'shootAgain') out.push({ t: 'SHOOT AGAIN', x: ins.x, y: ins.y + 4.6, s: 1.5, col: '#ffd6cf' });
  out.push({ t: 'BONUS', x: 46, y: 133.2, s: 1.6, col: '#bff6ff' });
  return out;
}

function popeye(c, x, y, size, t = 0) {
  c.save(); c.translate(x, y); c.scale(size, size); prep(c);
  drawPopeye(c, { view: 'front', cheer: true, time: t });
  c.restore();
}

function olive(c, x, y, size) {
  c.save(); c.translate(x, y); c.scale(size, size); prep(c);
  drawOlive(c, { wave: true, time: 0.3 });
  c.restore();
}

/** Yuvarlak çerçeveli resim (madalyon) */
function medallion(c, x, y, r, bg, ring, draw) {
  c.beginPath(); c.arc(x + 0.6, y + 0.8, r + 1.2, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fill();
  c.beginPath(); c.arc(x, y, r + 1.2, 0, TAU); c.fillStyle = INK; c.fill();
  c.beginPath(); c.arc(x, y, r + 0.8, 0, TAU); c.fillStyle = ring; c.fill();
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  const g = c.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, tone(bg, 0.35)); g.addColorStop(1, bg);
  c.fillStyle = g; c.fill(); c.clip();
  draw();
  c.restore();
}

function waves(c, y0, y1, col, step = 5, amp = 0.8, seed = 1) {
  const rnd = seeded(seed);
  c.strokeStyle = col; c.lineCap = 'round';
  for (let y = y0; y < y1; y += step) {
    c.lineWidth = 0.35 + rnd() * 0.3;
    c.beginPath();
    const ph = rnd() * 6;
    for (let x = 0; x <= 100; x += 2) {
      const yy = y + Math.sin(x * 0.25 + ph) * amp;
      if (x === 0) c.moveTo(x, yy); else c.lineTo(x, yy);
    }
    c.stroke();
  }
}

function planks(c, x0, y0, x1, y1, col, horizontal = true, w = 6, seed = 3) {
  const rnd = seeded(seed);
  if (horizontal) {
    for (let y = y0; y < y1; y += w) {
      c.fillStyle = tone(col, (rnd() - 0.5) * 0.18); c.fillRect(x0, y, x1 - x0, w);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x0, y + w - 0.35, x1 - x0, 0.35);
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x0 + rnd() * (x1 - x0), y + rnd() * w, 6 + rnd() * 10, 0.15); }
      const joint = x0 + rnd() * (x1 - x0);
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(joint, y, 0.3, w);
      c.fillStyle = 'rgba(20,10,0,0.55)';
      c.beginPath(); c.arc(joint - 1, y + w * 0.3, 0.22, 0, TAU); c.arc(joint - 1, y + w * 0.7, 0.22, 0, TAU); c.fill();
    }
  } else {
    for (let x = x0; x < x1; x += w) {
      c.fillStyle = tone(col, (rnd() - 0.5) * 0.2); c.fillRect(x, y0, w, y1 - y0);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + w - 0.35, y0, 0.35, y1 - y0);
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(0,0,0,0.1)'; c.fillRect(x + rnd() * w, y0 + rnd() * (y1 - y0), 0.15, 8 + rnd() * 14); }
      for (let k = 0; k < 3; k++) {
        const jy = y0 + rnd() * (y1 - y0);
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x, jy, w, 0.3);
      }
    }
  }
}

function rope(c, pts, w = 1.2) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
  c.strokeStyle = '#6b4a22'; c.lineWidth = w + 0.3; c.stroke();
  c.strokeStyle = '#d8b874'; c.lineWidth = w; c.stroke();
  c.setLineDash([0.6, 0.9]); c.strokeStyle = '#8f6a32'; c.lineWidth = w * 0.8; c.stroke(); c.setLineDash([]);
}

function lighthouse(c, x, y, h, beam) {
  const w = h * 0.22;
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * 0.6, -h * 0.8); c.lineTo(w * 0.6, -h * 0.8); c.lineTo(w, 0); c.closePath();
  c.fillStyle = '#f4f1ea'; c.fill(); c.lineWidth = 0.4; c.strokeStyle = INK; c.stroke();
  c.save(); c.clip();
  for (let k = 0; k < 3; k++) { c.fillStyle = '#d8362c'; c.fillRect(-w, -h * (0.2 + k * 0.25), w * 2, h * 0.11); }
  c.restore();
  c.fillStyle = '#2a2f3a'; c.fillRect(-w * 0.75, -h * 0.84, w * 1.5, h * 0.05);
  c.fillStyle = beam ? '#fff3a8' : '#ffd54a'; c.fillRect(-w * 0.45, -h * 0.96, w * 0.9, h * 0.12);
  c.strokeStyle = INK; c.lineWidth = 0.3; c.strokeRect(-w * 0.45, -h * 0.96, w * 0.9, h * 0.12);
  c.beginPath(); c.moveTo(-w * 0.6, -h * 0.96); c.lineTo(0, -h * 1.08); c.lineTo(w * 0.6, -h * 0.96); c.closePath(); c.fillStyle = '#d8362c'; c.fill(); c.stroke();
  c.restore();
}

function gull(c, x, y, s) {
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 0.35;
  c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x - s / 2, y - s * 0.6, x, y); c.quadraticCurveTo(x + s / 2, y - s * 0.6, x + s, y); c.stroke();
}

// ==================== temalar ====================
const SCENES = {
  harbor(c, look) {
    // gün batımı göğü + deniz
    const sky = c.createLinearGradient(0, 0, 0, 60);
    sky.addColorStop(0, '#ff9a55'); sky.addColorStop(0.45, '#ffb978'); sky.addColorStop(1, '#ffd9a0');
    c.fillStyle = sky; c.fillRect(0, 0, 100, 60);
    c.beginPath(); c.arc(50, 50, 13, 0, TAU); c.fillStyle = 'rgba(255,240,170,0.75)'; c.fill();
    const sea = c.createLinearGradient(0, 48, 0, 186);
    sea.addColorStop(0, '#2f86c9'); sea.addColorStop(0.5, look.felt); sea.addColorStop(1, look.felt2);
    c.fillStyle = sea; c.fillRect(0, 48, 100, 140);
    waves(c, 52, 125, 'rgba(255,255,255,0.18)', 4.2, 0.7, 7);
    // uzakta Sweethaven kıyısı + deniz feneri
    c.fillStyle = '#4d6b7a';
    c.beginPath(); c.moveTo(0, 49); c.lineTo(10, 44); c.lineTo(18, 46); c.lineTo(26, 42); c.lineTo(34, 47); c.lineTo(40, 49); c.closePath(); c.fill();
    lighthouse(c, 22, 46, 12, false);
    gull(c, 70, 22, 2); gull(c, 76, 18, 1.5); gull(c, 28, 26, 1.6);
    // iskele tahtaları (alt bölüm)
    c.save();
    c.beginPath(); c.moveTo(0, 116); c.lineTo(100, 116); c.lineTo(100, 186); c.lineTo(0, 186); c.closePath(); c.clip();
    planks(c, 0, 116, 100, 186, '#9a6a3c', true, 5.5, 11);
    c.restore();
    rope(c, [[2, 116], [30, 118.5], [62, 118.5], [90, 116]], 1.0);
    // madalyonlar
    medallion(c, 46, 112, 9.5, '#7fd0ff', '#ffd54a', () => popeye(c, 46, 115.5, 16, 0.4));
    medallion(c, 25, 108, 5.8, '#ffc6d6', '#ff5d8f', () => { olive(c, 25, 111.5, 13); });
    c.save(); c.globalAlpha = 0.85; heart(c, 33, 102.5, 1.6); c.restore();
    // çapa süsü
    c.save(); c.translate(67, 108); c.globalAlpha = 0.55; anchorIcon(c, '#ffe9a8', 0.8); c.restore();
  },

  ship(c, look) {
    planks(c, 0, 0, 100, 186, look.felt, false, 6.2, 21);
    // dümen
    c.save(); c.globalAlpha = 0.22; c.translate(37, 50);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 21, Math.sin(a) * 21); c.strokeStyle = '#ffe2a8'; c.lineWidth = 1.6; c.stroke(); }
    c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.lineWidth = 2.4; c.stroke();
    c.restore();
    // lomboz pencereler
    for (const [x, y] of [[26, 80], [68, 114]]) {
      c.beginPath(); c.arc(x, y, 3.4, 0, TAU); c.fillStyle = '#c99a3a'; c.fill(); c.lineWidth = 0.4; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.arc(x, y, 2.5, 0, TAU); const g = c.createLinearGradient(x, y - 2.5, x, y + 2.5); g.addColorStop(0, '#9ad6ff'); g.addColorStop(1, '#2c6fb0'); c.fillStyle = g; c.fill();
      c.beginPath(); c.arc(x - 0.8, y - 0.8, 0.7, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill();
    }
    rope(c, [[3, 112], [20, 116], [40, 114.5], [62, 116], [80, 112]], 1.1);
    medallion(c, 40, 100, 9.5, '#9ad6ff', '#ffd54a', () => popeye(c, 40, 103.5, 16, 1.2));
    medallion(c, 62, 98, 6.2, '#ffc6d6', '#ff5d8f', () => olive(c, 62, 102, 14));
    c.save(); c.translate(22, 92); c.globalAlpha = 0.5; anchorIcon(c, '#ffe9a8', 0.8); c.restore();
  },

  storm(c, look) {
    const sky = c.createLinearGradient(0, 0, 0, 186);
    sky.addColorStop(0, '#1b2245'); sky.addColorStop(0.35, look.felt); sky.addColorStop(1, look.felt2);
    c.fillStyle = sky; c.fillRect(0, 0, 100, 186);
    // bulutlar
    const rnd = seeded(5);
    for (let i = 0; i < 14; i++) {
      c.beginPath(); c.ellipse(rnd() * 100, 8 + rnd() * 40, 8 + rnd() * 10, 3 + rnd() * 3, 0, 0, TAU);
      c.fillStyle = rgba('#5a6390', 0.25 + rnd() * 0.2); c.fill();
    }
    // şimşek
    c.strokeStyle = 'rgba(255,240,160,0.75)'; c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(70, 6); c.lineTo(66, 16); c.lineTo(71, 17); c.lineTo(64, 30); c.stroke();
    c.beginPath(); c.moveTo(24, 10); c.lineTo(21, 18); c.lineTo(25, 19); c.lineTo(19, 28); c.stroke();
    // dalgalı deniz
    const sea = c.createLinearGradient(0, 110, 0, 186);
    sea.addColorStop(0, '#1d4f6e'); sea.addColorStop(1, '#0b2236');
    c.fillStyle = sea; c.fillRect(0, 112, 100, 74);
    waves(c, 110, 180, 'rgba(190,235,255,0.22)', 3.6, 1.1, 13);
    // yağmur
    c.strokeStyle = 'rgba(180,210,255,0.18)'; c.lineWidth = 0.18;
    for (let i = 0; i < 140; i++) { const x = rnd() * 100, y = rnd() * 186; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1.2, y + 4); c.stroke(); }
    lighthouse(c, 66, 124, 16, true);
    medallion(c, 46, 120, 9, '#5b7fb3', '#ffd54a', () => popeye(c, 46, 123.5, 15.5, 2.2));
  },
};

/** Masa küçük resmi (menüde) için fırtınanın feneri vb. hareketli ışık: render.js çağırır */
export function stormBeam(c, t) {
  const a = Math.sin(t * 0.8) * 0.9 - Math.PI / 2;
  c.save();
  c.translate(66, 107.5);
  c.rotate(a);
  const g = c.createLinearGradient(0, 0, 60, 0);
  g.addColorStop(0, 'rgba(255,240,160,0.35)'); g.addColorStop(1, 'rgba(255,240,160,0)');
  c.beginPath(); c.moveTo(0, 0); c.lineTo(60, -9); c.lineTo(60, 9); c.closePath();
  c.fillStyle = g; c.fill();
  c.restore();
}
