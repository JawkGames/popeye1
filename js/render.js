// Çizim: ekran düzeni, durağan katmanlar (masa resmi + ön kapak, masa başına bir kez), her karede ışıklar,
// tamponlar, hedefler, paletler, toplar ve efektler. Ağır işler (gölge bulanıklığı, filtre) her karede yapılmaz.

import { TABLE_W } from './config.js';
import { paintTable, paintFront, stormBeam } from './cizim/masa.js';
import { drawInsert, drawBumper, drawDrop, drawTarget, drawSpinner, drawFlipper, drawBall, drawSling, drawRollover, glowSprite, INK } from './cizim/parca.js';
import { FONT, TAU, prep } from './cizim/lib.js';

const FIELD_H = 186;   // çizilen masa yüksekliği (alt kapak dahil)

export class Render {
  constructor(canvas) {
    this.cv = canvas;
    this.c = canvas.getContext('2d');
    this.layers = new Map();   // masa id -> { base, front, s }
    this.resize();
  }

  resize() {
    const W = window.innerWidth, H = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = W; this.H = H;
    this.cv.width = Math.round(W * this.dpr);
    this.cv.height = Math.round(H * this.dpr);
    const top = Math.min(64, H * 0.075);
    const s = Math.min(W / TABLE_W, (H - top - 4) / FIELD_H);
    const tw = TABLE_W * s, th = FIELD_H * s;
    const spare = H - top - th;
    this.view = { s, ox: (W - tw) / 2, oy: top + Math.max(0, spare * 0.18), tw, th };
    this.layers.clear();
    this.bg = null;
  }

  _layer(table) {
    let L = this.layers.get(table.id);
    if (L) return L;
    const { s, tw, th } = this.view, k = s * this.dpr;
    const mk = () => { const cv = document.createElement('canvas'); cv.width = Math.ceil(tw * this.dpr); cv.height = Math.ceil(th * this.dpr); return cv; };
    const base = mk(), front = mk();
    let c = base.getContext('2d'); c.scale(k, k); paintTable(c, table);
    c = front.getContext('2d'); c.scale(k, k); paintFront(c, table);
    L = { base, front };
    this.layers.set(table.id, L);
    return L;
  }

  _bg() {
    if (this.bg) return this.bg;
    const cv = document.createElement('canvas');
    cv.width = this.cv.width; cv.height = this.cv.height;
    const c = cv.getContext('2d');
    c.scale(this.dpr, this.dpr);
    const g = c.createLinearGradient(0, 0, 0, this.H);
    g.addColorStop(0, '#2a1a10'); g.addColorStop(1, '#0d0806');
    c.fillStyle = g; c.fillRect(0, 0, this.W, this.H);
    // dolap ahşabı yan şeritler
    const { ox, oy, tw, th } = this.view;
    c.fillStyle = 'rgba(0,0,0,0.5)';
    c.fillRect(ox - 8, oy - 4, tw + 16, th + 10);
    const wg = c.createLinearGradient(ox - 8, 0, ox + tw + 8, 0);
    wg.addColorStop(0, '#5a3418'); wg.addColorStop(0.02, '#9a6436'); wg.addColorStop(0.98, '#9a6436'); wg.addColorStop(1, '#5a3418');
    c.fillStyle = wg;
    c.fillRect(ox - 6, oy - 3, tw + 12, th + 6);
    // geniş ekranda yanlarda dalga deseni
    if (this.W > tw + 60) {
      c.strokeStyle = 'rgba(255,214,140,0.07)'; c.lineWidth = 2;
      for (let y = 20; y < this.H; y += 26) {
        c.beginPath();
        for (let x = 0; x <= this.W; x += 12) c[x ? 'lineTo' : 'moveTo'](x, y + Math.sin(x * 0.05 + y) * 5);
        c.stroke();
      }
    }
    this.bg = cv;
    return cv;
  }

  /** Oyun karesi */
  draw(game) {
    const t = game.table;
    const c = this.c, dpr = this.dpr, { s, ox, oy, tw, th } = this.view;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this._bg(), 0, 0);
    const sh = game.shake > 0 ? game.shake * 3 : 0;
    const sx = sh ? (Math.random() - 0.5) * sh : 0, sy = sh ? (Math.random() - 0.5) * sh : 0;
    const L = this._layer(t);
    c.drawImage(L.base, (ox + sx) * dpr, (oy + sy) * dpr, tw * dpr, th * dpr);
    c.setTransform(dpr * s, 0, 0, dpr * s, (ox + sx) * dpr, (oy + sy) * dpr);
    prep(c);
    this._dynamic(c, game, t, game.time);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(L.front, (ox + sx) * dpr, (oy + sy) * dpr, tw * dpr, th * dpr);
    c.setTransform(dpr * s, 0, 0, dpr * s, (ox + sx) * dpr, (oy + sy) * dpr);
    this._fx(c, game);
    if (game.tilted) this._tilt(c, game.time);
  }

  /** Menü arka planı: seçili masa, ışıklar sırayla yanar (vitrin) */
  drawAttract(table, time) {
    const c = this.c, dpr = this.dpr, { s, ox, oy, tw, th } = this.view;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this._bg(), 0, 0);
    const L = this._layer(table);
    c.drawImage(L.base, ox * dpr, oy * dpr, tw * dpr, th * dpr);
    c.setTransform(dpr * s, 0, 0, dpr * s, ox * dpr, oy * dpr);
    prep(c);
    let i = 0;
    for (const lamp of table.lamps.values()) {
      lamp.glow = (Math.sin(time * 4 - i * 0.55) + 1) / 2 > 0.6 ? 1 : 0;
      i++;
    }
    const fake = { time, spinach: 0, balls: [], pull: 0, state: 'menu' };
    this._dynamic(c, fake, table, time);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(L.front, ox * dpr, oy * dpr, tw * dpr, th * dpr);
    c.fillStyle = 'rgba(10,5,2,0.45)';
    c.fillRect(0, 0, this.W * dpr, this.H * dpr);
  }

  _dynamic(c, game, t, time) {
    // ışıklar
    c.globalCompositeOperation = 'lighter';
    for (const lamp of t.lamps.values()) {
      if (lamp.glow > 0.05) {
        const sz = lamp.size * 4.2;
        c.globalAlpha = lamp.glow * 0.9;
        c.drawImage(glowSprite(lamp.color), lamp.x - sz / 2, lamp.y - sz / 2, sz, sz);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    for (const lamp of t.lamps.values()) if (lamp.glow > 0.05) drawInsert(c, lamp, Math.min(1, lamp.glow));

    if (t.look.scene === 'storm') stormBeam(c, time);

    // öğeler
    const lampOn = (id) => { const l = t.lamps.get(`${id}Lamp`); return l && l.glow > 0.5; };
    for (const el of t.els.values()) {
      switch (el.type) {
        case 'bumper':
          drawBumper(c, el, el.flash);
          if (el.flash > 0) {
            c.globalCompositeOperation = 'lighter';
            const sz = el.r * 5;
            c.drawImage(glowSprite('#fff2a0'), el.x - sz / 2, el.y - sz / 2, sz, sz);
            c.globalCompositeOperation = 'source-over';
          }
          break;
        case 'sling': if (el.flash > 0) drawSling(c, el, el.flash, t.look.accent); break;
        case 'drop': drawDrop(c, el, null, el.anim); break;
        case 'target': drawTarget(c, el, el.flash, lampOn(el.id)); break;
        case 'spinner': drawSpinner(c, el); break;
        case 'rollover': if (el.flash > 0 && el.look !== 'hidden') drawRollover(c, el, el.flash); break;
        case 'kickback':
          if (el.fire > 0) { c.fillStyle = '#ffd54a'; c.fillRect(el.x - 1.6, el.y - 1 - el.fire * 10, 3.2, 3); }
          break;
        default: break;
      }
    }
    for (const f of t.flippers) drawFlipper(c, f, f.glow);

    // fırlatıcı
    const p = t.plunger, pull = game.pull || 0;
    const py = p.stop + 0.6 + pull * 6.5;
    c.fillStyle = '#5d6872';
    for (let i = 0; i < 6; i++) { c.fillRect(p.x - 2.2, py + 1.2 + i * (1.3 - pull * 0.4), 4.4, 0.45); }
    c.fillStyle = INK; c.fillRect(p.x - 3.1, py - 0.7, 6.2, 1.8);
    c.fillStyle = '#d0d8e0'; c.fillRect(p.x - 2.8, py - 0.5, 5.6, 1.3);
    c.fillStyle = '#d8362c'; c.fillRect(p.x - 1.1, py + 1.1, 2.2, 8);

    // toplar
    for (const b of game.balls) {
      if (game.spinach > 0 && b.trail && b.trail.length > 4) {
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < b.trail.length; i += 2) {
          c.globalAlpha = (i / b.trail.length) * 0.35;
          c.drawImage(glowSprite('#6bff7a'), b.trail[i] - 3, b.trail[i + 1] - 3, 6, 6);
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
      }
      drawBall(c, b);
    }
  }

  _fx(c, game) {
    for (const f of game.fx) {
      const k = f.t / f.life;
      if (f.kind === 'spark') {
        c.globalAlpha = 1 - k;
        c.fillStyle = f.color;
        c.beginPath(); c.arc(f.x + f.vx * f.t, f.y + f.vy * f.t, 0.5 * (1 - k) + 0.2, 0, TAU); c.fill();
      } else if (f.kind === 'pts') {
        c.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        const size = f.big ? 4.2 : 2.6;
        c.font = `900 ${size}px ${FONT}`;
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        const y = f.y - 3 - k * 6;
        c.lineWidth = size * 0.3; c.strokeStyle = INK; c.strokeText(f.text, f.x, y);
        c.fillStyle = f.big ? '#ffe14a' : '#ffffff'; c.fillText(f.text, f.x, y);
      }
    }
    c.globalAlpha = 1;
  }

  _tilt(c, time) {
    c.globalAlpha = 0.6 + Math.sin(time * 8) * 0.3;
    c.font = `900 14px ${FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = INK; c.strokeText('TILT', 46, 90);
    c.fillStyle = '#ff4a3a'; c.fillText('TILT', 46, 90);
    c.globalAlpha = 1;
  }
}
