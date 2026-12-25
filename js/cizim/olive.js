// Olive (1919 çizgi roman görünümü): çok ince uzun boy, ensede siyah topuz, kırmızı bluz, uzun siyah etek,
// kocaman botlar. Popeye çizimiyle aynı dil (lib.js: mürekkep kenar + hacim gölgesi). Birim: ±0.5 kutu.

import { INK, LW, circ, ell, line, limb, vol, pBlob, pEll, tone, shine } from './lib.js';

const SKIN = '#f8cfa8', RED = '#d8362c', BLACK = '#232025', BOOT = '#3a2a20', WHITE = '#fbfbf6';

/** o: { time, wave (el sallama), hearts (kalp çıkar) } */
export function drawOlive(c, o = {}) {
  const t = o.time || 0;
  const sway = Math.sin(t * 2.2) * 0.012;
  c.save();
  c.translate(sway, 0);
  // botlar
  for (const s of [-1, 1]) {
    vol(c, pBlob([[s * 0.02, 0.4], [s * 0.13, 0.385], [s * 0.15, 0.44], [s * 0.02, 0.455]]), BOOT, { x: s * 0.08, y: 0.42, r: 0.05 });
    line(c, s * 0.035, 0.33, s * 0.04, 0.4, INK, 0.05);
    line(c, s * 0.035, 0.33, s * 0.04, 0.4, '#f0e3d2', 0.026);
  }
  // uzun etek
  vol(c, pBlob([[-0.06, 0.02], [0.06, 0.02], [0.11, 0.2], [0.13, 0.35], [-0.13, 0.35], [-0.11, 0.2]]), BLACK, { x: 0, y: 0.2, r: 0.12 });
  line(c, -0.03, 0.12, -0.045, 0.33, tone(BLACK, 0.25), 0.012);
  line(c, 0.04, 0.12, 0.055, 0.33, tone(BLACK, 0.25), 0.012);
  // ince gövde + bluz
  vol(c, pBlob([[-0.055, -0.15], [0.055, -0.15], [0.065, 0.03], [-0.065, 0.03]]), RED, { x: 0, y: -0.06, r: 0.07 });
  line(c, -0.06, 0.025, 0.06, 0.025, INK, 0.03);
  ell(c, 0, -0.145, 0.045, 0.02, WHITE, LW * 0.7);
  // kollar: biri belde, öbürü el sallar
  const wave = o.wave ? Math.sin(t * 8) * 0.12 : 0;
  limb(c, -0.055, -0.13, -0.12, -0.03, 0.03, RED);
  limb(c, -0.12, -0.03, -0.06, 0.02, 0.026, SKIN);
  if (o.wave) {
    limb(c, 0.055, -0.13, 0.13, -0.2, 0.03, RED);
    limb(c, 0.13, -0.2, 0.15 + wave * 0.3, -0.32, 0.026, SKIN);
    circ(c, 0.15 + wave * 0.3, -0.335, 0.022, SKIN, LW * 0.8);
  } else {
    limb(c, 0.055, -0.13, 0.12, -0.03, 0.03, RED);
    limb(c, 0.12, -0.03, 0.06, 0.02, 0.026, SKIN);
  }
  // uzun boyun
  limb(c, 0, -0.2, 0, -0.15, 0.03, SKIN);
  // baş: uzun yüz, ensede topuz
  vol(c, pEll(-0.065, -0.27, 0.045, 0.04), BLACK, { x: -0.065, y: -0.27, r: 0.04 });
  vol(c, pBlob([[-0.05, -0.33], [0.0, -0.37], [0.05, -0.33], [0.055, -0.24], [0.02, -0.195], [-0.03, -0.2], [-0.05, -0.25]]), SKIN, { x: 0, y: -0.28, r: 0.06 });
  // saç (ortadan ayrık, düz)
  vol(c, pBlob([[-0.058, -0.3], [-0.045, -0.36], [0.0, -0.38], [0.05, -0.355], [0.058, -0.3], [0.0, -0.345]]), BLACK, { x: 0, y: -0.34, r: 0.05 });
  // göz, burun, ağız
  ell(c, -0.018, -0.29, 0.01, 0.016, INK, 0);
  ell(c, 0.022, -0.29, 0.01, 0.016, INK, 0);
  line(c, -0.034, -0.312, -0.006, -0.316, INK, 0.008);
  line(c, 0.008, -0.316, 0.036, -0.312, INK, 0.008);
  line(c, 0.002, -0.28, 0.014, -0.25, INK, 0.009);
  c.beginPath(); c.arc(0.004, -0.232, 0.018, 0.25, Math.PI - 0.25); c.lineWidth = 0.009; c.strokeStyle = INK; c.stroke();
  circ(c, -0.03, -0.25, 0.012, 'rgba(240,110,100,0.45)', 0);
  circ(c, 0.035, -0.25, 0.012, 'rgba(240,110,100,0.45)', 0);
  shine(c, -0.02, -0.345, 0.03, 0.008, 0.35);
  // kalpler
  if (o.hearts) {
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.6 + i / 3) % 1;
      c.globalAlpha = Math.sin(k * Math.PI);
      heart(c, 0.12 + Math.sin(k * 6 + i) * 0.03, -0.38 - k * 0.2, 0.025 + k * 0.01);
      c.globalAlpha = 1;
    }
  }
  c.restore();
}

export function heart(c, x, y, s, fill = '#ff4f7a') {
  c.beginPath();
  c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.4, x, y - s * 0.45);
  c.bezierCurveTo(x + s * 0.7, y - s * 1.4, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = LW * 0.6;
  c.strokeStyle = INK;
  c.stroke();
}

