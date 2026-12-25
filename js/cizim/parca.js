// Masa parçalarının çizimi (masa birimi; 1 = masa genişliğinin %1'i). Hem durağan katman (masa.js) hem
// her karede çizilen hareketli parçalar (render.js) bu işlevleri kullanır.

import { TAU, rgba, tone, FONT } from './lib.js';

export const INK = '#15100d';

/** Kalın yuvarlak uçlu çizgi dizisi (ray / kılavuz) */
export function railPath(c, pts) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
}

/** Metal ray: koyu kenar + gövde + parlak çizgi */
export function drawRail(c, pts, rad, kind) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  railPath(c, pts);
  c.strokeStyle = INK;
  c.lineWidth = rad * 2 + 0.55;
  c.stroke();
  if (kind === 'wood') {
    railPath(c, pts); c.strokeStyle = '#7a4a26'; c.lineWidth = rad * 2; c.stroke();
    railPath(c, pts); c.strokeStyle = '#a8703f'; c.lineWidth = rad * 0.9; c.stroke();
    return;
  }
  railPath(c, pts); c.strokeStyle = '#8e9aa6'; c.lineWidth = rad * 2; c.stroke();
  railPath(c, pts); c.strokeStyle = '#d9e2ea'; c.lineWidth = rad * 0.85; c.stroke();
  c.save(); c.translate(-rad * 0.25, -rad * 0.25);
  railPath(c, pts); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = rad * 0.3; c.stroke();
  c.restore();
}

/** Lastik direk */
export function drawPost(c, x, y, r, kind) {
  c.beginPath(); c.arc(x + 0.35, y + 0.45, r + 0.3, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fill();
  if (kind === 'metal') {
    c.beginPath(); c.arc(x, y, r + 0.25, 0, TAU); c.fillStyle = INK; c.fill();
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#b8c4cf'; c.fill();
    c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, TAU); c.fillStyle = '#ffffff'; c.fill();
    return;
  }
  c.beginPath(); c.arc(x, y, r + 0.25, 0, TAU); c.fillStyle = INK; c.fill();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#f4f1ea'; c.fill();
  c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.fillStyle = '#d8362c'; c.fill();
  c.beginPath(); c.arc(x - r * 0.25, y - r * 0.25, r * 0.18, 0, TAU); c.fillStyle = '#ffffff'; c.fill();
}

/** Sapan: plastik üst kapak + beyaz lastik kenar. flash: kick anı */
export function drawSling(c, s, flash = 0, color = '#ffd54a') {
  const [a, b, d] = [s.a, s.b, s.c];
  const cx = (a[0] + b[0] + d[0]) / 3, cy = (a[1] + b[1] + d[1]) / 3;
  c.lineJoin = 'round';
  // gölge
  c.beginPath(); c.moveTo(a[0] + 0.5, a[1] + 0.6); c.lineTo(b[0] + 0.5, b[1] + 0.6); c.lineTo(d[0] + 0.5, d[1] + 0.6); c.closePath();
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fill();
  // plastik
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.closePath();
  const gr = c.createLinearGradient(a[0], a[1], d[0], d[1]);
  gr.addColorStop(0, tone(color, 0.25)); gr.addColorStop(1, tone(color, -0.25));
  c.fillStyle = gr; c.fill();
  c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke();
  c.lineWidth = 1.8; c.strokeStyle = flash > 0 ? '#ffffff' : '#efece4'; c.stroke();
  // kick yüzü kalın lastik
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]);
  c.lineWidth = 2.3; c.strokeStyle = flash > 0 ? '#fffbd0' : '#f8f6f0'; c.stroke();
  c.beginPath(); c.moveTo(a[0] - 0.3, a[1] + 0.2); c.lineTo(d[0] - 0.3, d[1] + 0.2);
  c.lineWidth = 0.4; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.stroke();
  // yıldız / çapa
  c.save(); c.translate(cx, cy + 0.6); c.scale(0.8, 0.8);
  anchorIcon(c, INK, 0.5);
  c.restore();
}

/** Çapa simgesi (merkez 0,0, yükseklik ~6) */
export function anchorIcon(c, col = INK, lw = 0.6) {
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -2.6); c.lineTo(0, 2.4); c.stroke();
  c.beginPath(); c.moveTo(-1.4, -1.5); c.lineTo(1.4, -1.5); c.stroke();
  c.beginPath(); c.arc(0, 0.4, 2.1, 0.25, Math.PI - 0.25); c.stroke();
  c.beginPath(); c.arc(0, -3.1, 0.6, 0, TAU); c.stroke();
}

/** Işık (insert). on: 0..1 parlaklık. Kapalıyken koyu renkli cam. */
export function drawInsert(c, ins, on) {
  const col = ins.color, s = ins.size;
  c.save();
  c.translate(ins.x, ins.y);
  if (ins.rot) c.rotate((ins.rot * Math.PI) / 180);
  insertPath(c, ins.shape, s);
  if (on <= 0.02) {
    c.fillStyle = rgba(tone(col, -0.55), 0.85); c.fill();
    c.lineWidth = 0.35; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.stroke();
    insertPath(c, ins.shape, s * 0.62);
    c.fillStyle = rgba(tone(col, -0.3), 0.5); c.fill();
  } else {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 1.2);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, tone(col, 0.35)); g.addColorStop(1, col);
    c.globalAlpha = on;
    c.fillStyle = g; c.fill();
    c.lineWidth = 0.3; c.strokeStyle = tone(col, -0.4); c.stroke();
    c.globalAlpha = 1;
  }
  if (ins.label) {
    c.rotate(-((ins.rot || 0) * Math.PI) / 180);
    c.font = `900 ${s * (ins.label.length > 2 ? 0.55 : 0.95)}px ${FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = on > 0.5 ? INK : 'rgba(255,255,255,0.55)';
    c.fillText(ins.label, 0, s * 0.06);
  }
  c.restore();
}

function insertPath(c, shape, s) {
  c.beginPath();
  switch (shape) {
    case 'tri': c.moveTo(s, 0); c.lineTo(-s * 0.7, -s * 0.85); c.lineTo(-s * 0.7, s * 0.85); c.closePath(); break;
    case 'arrow':
      c.moveTo(s * 1.3, 0); c.lineTo(-s * 0.1, -s); c.lineTo(-s * 0.1, -s * 0.45); c.lineTo(-s * 1.2, -s * 0.45);
      c.lineTo(-s * 1.2, s * 0.45); c.lineTo(-s * 0.1, s * 0.45); c.lineTo(-s * 0.1, s); c.closePath(); break;
    case 'pill': {
      const w = s * 1.5, h = s * 0.75;
      c.moveTo(-w + h, -h); c.lineTo(w - h, -h); c.arc(w - h, 0, h, -Math.PI / 2, Math.PI / 2); c.lineTo(-w + h, h); c.arc(-w + h, 0, h, Math.PI / 2, Math.PI * 1.5); c.closePath();
      break;
    }
    case 'star':
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.45 : s; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); break;
    default: c.arc(0, 0, s, 0, TAU);
  }
}

/** Parıltı sprite'ı (renk başına bir kez) */
const glowCache = new Map();
export function glowSprite(col) {
  if (!glowCache.has(col)) {
    const cv = (typeof OffscreenCanvas !== 'undefined') ? new OffscreenCanvas(64, 64) : Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(col, 0.75)); gr.addColorStop(0.4, rgba(col, 0.28)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    glowCache.set(col, cv);
  }
  return glowCache.get(col);
}

// ==================== tamponlar ====================
const SKINS = {
  can: { base: '#2f8f3a', cap: '#5fd35a', ring: '#d9e2ea', label: '#f3e9b0' },
  ring: { base: '#b02a20', cap: '#ff5246', ring: '#f4f1ea' },
  barrel: { base: '#6b4122', cap: '#b97a40', ring: '#3a3f46' },
  wheel: { base: '#5a3518', cap: '#c78a4a', ring: '#e9d9a8' },
  buoy: { base: '#a71f2b', cap: '#ff4757', ring: '#ffffff' },
};

export function drawBumper(c, b, flash) {
  const sk = SKINS[b.skin] || SKINS.ring;
  const r = b.r, x = b.x, y = b.y;
  // gölge + taban halkası
  c.beginPath(); c.arc(x + 0.8, y + 1.1, r + 0.6, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fill();
  c.beginPath(); c.arc(x, y, r + 0.45, 0, TAU); c.fillStyle = INK; c.fill();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#e8e2d2'; c.fill();
  c.beginPath(); c.arc(x, y, r * 0.86, 0, TAU); c.fillStyle = sk.base; c.fill();
  // kapak
  const cr = r * 0.72;
  const gr = c.createRadialGradient(x - cr * 0.35, y - cr * 0.4, cr * 0.1, x, y, cr);
  const capCol = flash > 0 ? '#fffbe0' : sk.cap;
  gr.addColorStop(0, tone(capCol, 0.5)); gr.addColorStop(0.6, capCol); gr.addColorStop(1, tone(capCol, -0.3));
  c.beginPath(); c.arc(x, y, cr, 0, TAU); c.fillStyle = gr; c.fill();
  c.lineWidth = 0.35; c.strokeStyle = INK; c.stroke();
  c.save(); c.translate(x, y);
  switch (b.skin) {
    case 'can': {
      c.fillStyle = sk.label; c.fillRect(-cr * 0.85, -cr * 0.32, cr * 1.7, cr * 0.64);
      c.strokeStyle = INK; c.lineWidth = 0.25; c.strokeRect(-cr * 0.85, -cr * 0.32, cr * 1.7, cr * 0.64);
      c.font = `900 ${cr * 0.42}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1f6b2a';
      c.fillText('SPINACH', 0, cr * 0.02);
      break;
    }
    case 'ring':
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, cr * 0.78, i * Math.PI / 2 + 0.3, i * Math.PI / 2 + 0.95); c.strokeStyle = sk.ring; c.lineWidth = cr * 0.32; c.stroke(); }
      c.beginPath(); c.arc(0, 0, cr * 0.42, 0, TAU); c.fillStyle = tone(sk.base, -0.3); c.fill();
      break;
    case 'barrel':
      for (const k of [-0.45, 0.45]) { c.fillStyle = sk.ring; c.fillRect(-cr * 0.95, k * cr - cr * 0.08, cr * 1.9, cr * 0.16); }
      for (const k of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(k * cr, -cr * 0.9); c.lineTo(k * cr, cr * 0.9); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.2; c.stroke(); }
      break;
    case 'wheel':
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * cr * 1.25, Math.sin(a) * cr * 1.25); c.strokeStyle = sk.ring; c.lineWidth = cr * 0.16; c.stroke(); }
      c.beginPath(); c.arc(0, 0, cr * 0.62, 0, TAU); c.strokeStyle = sk.ring; c.lineWidth = cr * 0.16; c.stroke();
      c.beginPath(); c.arc(0, 0, cr * 0.2, 0, TAU); c.fillStyle = sk.ring; c.fill();
      break;
    case 'buoy':
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, cr, i * Math.PI / 2, i * Math.PI / 2 + Math.PI / 4); c.closePath(); c.fillStyle = sk.ring; c.fill(); }
      c.beginPath(); c.arc(0, 0, cr * 0.25, 0, TAU); c.fillStyle = '#ffd54a'; c.fill();
      break;
    default: break;
  }
  c.restore();
  c.beginPath(); c.ellipse(x - cr * 0.35, y - cr * 0.45, cr * 0.38, cr * 0.18, -0.5, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill();
}

// ==================== hedefler ====================
export function drawDrop(c, d, letter, anim) {
  const mx = (d.a[0] + d.b[0]) / 2, my = (d.a[1] + d.b[1]) / 2;
  const L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]);
  const ang = Math.atan2(d.b[1] - d.a[1], d.b[0] - d.a[0]);
  c.save();
  c.translate(mx, my);
  c.rotate(ang);
  // yuva
  c.fillStyle = '#0e0b0a';
  c.fillRect(-L / 2, -1.1, L, 2.2);
  if (anim < 0.98) {
    const h = 2.6 * (1 - anim);
    c.globalAlpha = 1 - anim * 0.6;
    c.fillStyle = INK; c.fillRect(-L / 2 - 0.2, -h - 0.2 + 1.0, L + 0.4, h + 0.4);
    const gr = c.createLinearGradient(0, -h + 1, 0, 1);
    gr.addColorStop(0, tone(d.color, 0.3)); gr.addColorStop(1, tone(d.color, -0.25));
    c.fillStyle = gr; c.fillRect(-L / 2, -h + 1, L, h);
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(-L / 2 + 0.3, -h + 1.25, L - 0.6, 0.35);
    if (letter && h > 1.2) {
      c.rotate(-ang);
      c.font = `900 ${1.9}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK;
      c.fillText(letter, 0, (-h + 2) / 2 + 0.1);
    }
    c.globalAlpha = 1;
  }
  c.restore();
}

export function drawTarget(c, t, flash, lit) {
  const mx = (t.a[0] + t.b[0]) / 2, my = (t.a[1] + t.b[1]) / 2;
  const L = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]);
  const ang = Math.atan2(t.b[1] - t.a[1], t.b[0] - t.a[0]);
  c.save();
  c.translate(mx, my);
  c.rotate(ang);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(-L / 2 + 0.4, -0.6, L, 2.0);
  c.fillStyle = INK; c.fillRect(-L / 2 - 0.2, -1.05, L + 0.4, 2.1);
  const col = flash > 0 ? '#ffffff' : lit ? tone(t.color, 0.35) : t.color;
  const gr = c.createLinearGradient(0, -0.9, 0, 0.9);
  gr.addColorStop(0, tone(col, 0.35)); gr.addColorStop(1, tone(col, -0.3));
  c.fillStyle = gr; c.fillRect(-L / 2, -0.85, L, 1.7);
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-L / 2 + 0.3, -0.7, L - 0.6, 0.3);
  c.restore();
}

/** Şerit / düğme sensörü */
export function drawRollover(c, r, flash) {
  if (r.look === 'hidden') return;
  if (r.look === 'lane') {
    // tel geçit
    c.strokeStyle = '#c4ced8'; c.lineWidth = 0.35; c.lineCap = 'round';
    c.beginPath(); c.moveTo(r.x, r.y - 2.2); c.lineTo(r.x, r.y + 2.2); c.stroke();
    c.strokeStyle = flash > 0 ? '#fff6a0' : 'rgba(255,255,255,0.7)'; c.lineWidth = 0.15;
    c.beginPath(); c.moveTo(r.x - 0.1, r.y - 2.1); c.lineTo(r.x - 0.1, r.y + 2.1); c.stroke();
    return;
  }
  // yıldız düğme
  c.beginPath(); c.arc(r.x, r.y, 1.35, 0, TAU); c.fillStyle = INK; c.fill();
  const g = c.createRadialGradient(r.x - 0.4, r.y - 0.4, 0.1, r.x, r.y, 1.2);
  g.addColorStop(0, flash > 0 ? '#fffbd8' : '#f2f5f8'); g.addColorStop(1, flash > 0 ? '#ffd54a' : '#8995a1');
  c.beginPath(); c.arc(r.x, r.y, 1.1, 0, TAU); c.fillStyle = g; c.fill();
}

export function drawSpinner(c, s) {
  const mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2;
  const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
  const ang = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
  c.save();
  c.translate(mx, my);
  c.rotate(ang);
  // tel
  c.strokeStyle = '#d0d8e0'; c.lineWidth = 0.3;
  c.beginPath(); c.moveTo(-L / 2, 0); c.lineTo(L / 2, 0); c.stroke();
  const h = Math.cos(s.angle) * 1.8;
  c.fillStyle = INK; c.fillRect(-L / 2 + 0.6, -Math.abs(h) - 0.25, L - 1.2, Math.abs(h) * 2 + 0.5);
  const gr = c.createLinearGradient(0, -Math.abs(h), 0, Math.abs(h));
  gr.addColorStop(0, h > 0 ? '#ffe887' : '#c8d2dc'); gr.addColorStop(1, h > 0 ? '#d99a1c' : '#6c7884');
  c.fillStyle = gr; c.fillRect(-L / 2 + 0.85, -Math.abs(h), L - 1.7, Math.abs(h) * 2);
  c.restore();
}

export function drawSaucer(c, s) {
  c.beginPath(); c.arc(s.x, s.y, s.r + 1.3, 0, TAU); c.fillStyle = INK; c.fill();
  const g = c.createRadialGradient(s.x, s.y, 0.2, s.x, s.y, s.r + 1.0);
  g.addColorStop(0, '#000000'); g.addColorStop(0.65, '#1a1512'); g.addColorStop(0.8, '#9aa6b2'); g.addColorStop(1, '#5c6772');
  c.beginPath(); c.arc(s.x, s.y, s.r + 1.0, 0, TAU); c.fillStyle = g; c.fill();
}

/** Palet: beyaz gövde, kırmızı lastik, vida. glow: ıspanak gücünde yeşil parıltı */
export function drawFlipper(c, f, glow) {
  const ca = Math.cos(f.angle), sa = Math.sin(f.angle);
  const tx = f.x + ca * f.len, ty = f.y + sa * f.len;
  const shape = (pad, ox = 0, oy = 0) => {
    const r1 = f.r1 + pad, r2 = f.r2 + pad;
    const nx = -sa, ny = ca;
    c.beginPath();
    c.moveTo(f.x + ox + nx * r1, f.y + oy + ny * r1);
    c.lineTo(tx + ox + nx * r2, ty + oy + ny * r2);
    c.arc(tx + ox, ty + oy, r2, f.angle + Math.PI / 2, f.angle - Math.PI / 2, true);
    c.lineTo(f.x + ox - nx * r1, f.y + oy - ny * r1);
    c.arc(f.x + ox, f.y + oy, r1, f.angle - Math.PI / 2, f.angle + Math.PI / 2, true);
    c.closePath();
  };
  shape(0.2, 0.7, 1.0); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fill();
  if (glow > 0) {
    shape(1.2); c.fillStyle = rgba('#5fff6a', 0.35 + Math.sin(Date.now() / 90) * 0.1); c.fill();
  }
  shape(0.45); c.fillStyle = INK; c.fill();
  shape(0.25); c.fillStyle = glow > 0 ? '#58c95a' : '#d8362c'; c.fill();
  shape(-0.35);
  const gr = c.createLinearGradient(f.x - sa * 2, f.y + ca * 2, f.x + sa * 2, f.y - ca * 2);
  gr.addColorStop(0, '#d5d0c6'); gr.addColorStop(0.5, '#fbfaf6'); gr.addColorStop(1, '#e9e5dc');
  c.fillStyle = gr; c.fill();
  c.beginPath(); c.arc(f.x, f.y, f.r1 * 0.45, 0, TAU); c.fillStyle = '#9aa6b2'; c.fill();
  c.lineWidth = 0.2; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.moveTo(f.x - f.r1 * 0.3, f.y); c.lineTo(f.x + f.r1 * 0.3, f.y); c.stroke();
}

/** Krom top */
export function drawBall(c, b) {
  c.beginPath(); c.ellipse(b.x + 0.9, b.y + 1.2, b.r, b.r * 0.92, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.42)'; c.fill();
  const g = c.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.08, b.x, b.y, b.r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#e6ecf2'); g.addColorStop(0.6, '#8b97a3'); g.addColorStop(0.85, '#4a535c'); g.addColorStop(1, '#2a3036');
  c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fillStyle = g; c.fill();
  c.beginPath(); c.ellipse(b.x + b.r * 0.15, b.y + b.r * 0.5, b.r * 0.55, b.r * 0.18, 0, 0, TAU); c.fillStyle = 'rgba(190,140,90,0.35)'; c.fill();
  c.beginPath(); c.arc(b.x - b.r * 0.38, b.y - b.r * 0.42, b.r * 0.2, 0, TAU); c.fillStyle = '#ffffff'; c.fill();
}
