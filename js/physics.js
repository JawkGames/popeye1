// Langırt fiziği: top, sabit engeller (kapsül çizgiler + daireler), dönen paletler, sensörler.
// Her alt adımda: yerçekimi → hareket → paletler → engeller. Hızlı topta alt adım sayısı artar (tünelleme olmaz).
// Engeller ızgaraya (GRID birim) dağıtılır; top yalnız çevresindeki hücrelere bakar.

import { PHYS, TABLE_W, TABLE_H } from './config.js';

const GRID = 10;

/** p noktasının a-b doğru parçasına en yakın noktası: [x, y, t] */
export function closestOnSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const L2 = dx * dx + dy * dy;
  let t = L2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return [ax + dx * t, ay + dy * t, t];
}

export class World {
  constructor() {
    this.statics = [];        // { type:'seg'|'circ', ..., rad, rest, kind, el }
    this.sensors = [];        // { type:'circ'|'seg', ..., el }
    this.flippers = [];
    this.cols = Math.ceil(TABLE_W / GRID) + 2;
    this.rows = Math.ceil(TABLE_H / GRID) + 4;
    this.grid = Array.from({ length: this.cols * this.rows }, () => []);
    this.sgrid = Array.from({ length: this.cols * this.rows }, () => []);
    this.onHit = null;        // (ball, collider, impactSpeed, normal) => void
    this.onSensor = null;     // (ball, sensor, enter) => void
    this.stamp = 0;
  }

  _cells(minX, minY, maxX, maxY, fn) {
    const c0 = Math.max(0, Math.floor(minX / GRID) + 1), c1 = Math.min(this.cols - 1, Math.floor(maxX / GRID) + 1);
    const r0 = Math.max(0, Math.floor(minY / GRID) + 2), r1 = Math.min(this.rows - 1, Math.floor(maxY / GRID) + 2);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) fn(r * this.cols + c);
  }

  _insert(grid, o) {
    const pad = (o.rad || 0) + PHYS.ballR + 1;
    if (o.type === 'seg') this._cells(Math.min(o.ax, o.bx) - pad, Math.min(o.ay, o.by) - pad, Math.max(o.ax, o.bx) + pad, Math.max(o.ay, o.by) + pad, (i) => grid[i].push(o));
    else this._cells(o.x - o.r - pad, o.y - o.r - pad, o.x + o.r + pad, o.y + o.r + pad, (i) => grid[i].push(o));
  }

  addSeg(ax, ay, bx, by, opt = {}) {
    const o = { type: 'seg', ax, ay, bx, by, rad: opt.rad ?? 0.7, rest: opt.rest ?? PHYS.wallRest, kind: opt.kind || 'metal', el: opt.el || null, oneWay: opt.oneWay || null, solid: true, _s: 0 };
    this.statics.push(o);
    this._insert(this.grid, o);
    return o;
  }

  addCirc(x, y, r, opt = {}) {
    const o = { type: 'circ', x, y, r, rad: 0, rest: opt.rest ?? PHYS.rubberRest, kind: opt.kind || 'rubber', el: opt.el || null, solid: true, _s: 0 };
    this.statics.push(o);
    this._insert(this.grid, o);
    return o;
  }

  addSensor(o) {
    o.inside = new Set();
    o._s = 0;
    this.sensors.push(o);
    this._insert(this.sgrid, o);
    return o;
  }

  addFlipper(f) { this.flippers.push(f); return f; }

  /** Tüm topları ve paletleri dt kadar ilerletir (ortak alt adımlarla) */
  step(balls, dt, gravity) {
    let maxSp = 0;
    for (const b of balls) if (b.active && !b.held) maxSp = Math.max(maxSp, Math.hypot(b.vx, b.vy));
    let flipMove = false;
    for (const f of this.flippers) if (f.moving()) flipMove = true;
    const n = Math.min(PHYS.maxSub, Math.max(flipMove ? 4 : 1, Math.ceil((maxSp * dt) / PHYS.subStep)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      for (const f of this.flippers) f.update(h);
      for (const b of balls) {
        if (!b.active || b.held) continue;
        b.vy += gravity * h;
        b.vx += (b.ax || 0) * h;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.vx *= PHYS.roll;
        b.vy *= PHYS.roll;
        for (const f of this.flippers) this._flipper(b, f);
        this._statics(b);
        this._sensors(b);
      }
      for (let a = 0; a < balls.length; a++) for (let c = a + 1; c < balls.length; c++) this._ballBall(balls[a], balls[c]);
    }
    for (const b of balls) {
      if (!b.active || b.held) continue;
      const s2 = Math.hypot(b.vx, b.vy);
      if (s2 > PHYS.maxSpeed) { b.vx *= PHYS.maxSpeed / s2; b.vy *= PHYS.maxSpeed / s2; }
    }
  }

  _cellOf(grid, x, y) {
    const c = Math.floor(x / GRID) + 1, r = Math.floor(y / GRID) + 2;
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return null;
    return grid[r * this.cols + c];
  }

  _statics(b) {
    const cell = this._cellOf(this.grid, b.x, b.y);
    if (!cell) return;
    const R = b.r;
    for (const o of cell) {
      if (!o.solid) continue;
      let cx, cy, rad;
      if (o.type === 'seg') { const p = closestOnSeg(b.x, b.y, o.ax, o.ay, o.bx, o.by); cx = p[0]; cy = p[1]; rad = o.rad; }
      else { cx = o.x; cy = o.y; rad = o.r; }
      let dx = b.x - cx, dy = b.y - cy;
      const d2 = dx * dx + dy * dy, lim = R + rad;
      if (d2 >= lim * lim) continue;
      const d = Math.sqrt(d2) || 0.0001;
      let nx = dx / d, ny = dy / d;
      if (d2 < 1e-8) { nx = 0; ny = -1; }
      // tek yönlü kapı: izin verilen yönde gidiyorsa geçir
      if (o.oneWay && b.vx * o.oneWay[0] + b.vy * o.oneWay[1] > 0) continue;
      const vn = b.vx * nx + b.vy * ny;
      b.x += nx * (lim - d);
      b.y += ny * (lim - d);
      if (vn < 0) {
        const tx = b.vx - vn * nx, ty = b.vy - vn * ny;
        const e = o.rest;
        b.vx = tx * (1 - PHYS.friction) - e * vn * nx;
        b.vy = ty * (1 - PHYS.friction) - e * vn * ny;
        if (this.onHit) this.onHit(b, o, -vn, nx, ny);
      }
    }
  }

  _flipper(b, f) {
    const ca = Math.cos(f.angle), sa = Math.sin(f.angle);
    const tx = f.x + ca * f.len, ty = f.y + sa * f.len;
    const p = closestOnSeg(b.x, b.y, f.x, f.y, tx, ty);
    const rad = f.r1 + (f.r2 - f.r1) * p[2];
    const dx = b.x - p[0], dy = b.y - p[1];
    const lim = b.r + rad, d2 = dx * dx + dy * dy;
    if (d2 >= lim * lim) return;
    const d = Math.sqrt(d2) || 0.0001;
    const nx = dx / d, ny = dy / d;
    b.x += nx * (lim - d);
    b.y += ny * (lim - d);
    // temas noktasının yüzey hızı (ω × r)
    const cx = p[0] + nx * rad - f.x, cy = p[1] + ny * rad - f.y;
    const svx = -f.omega * cy, svy = f.omega * cx;
    const rvx = b.vx - svx, rvy = b.vy - svy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const e = 0.2 + Math.min(0.25, Math.abs(f.omega) * 0.012) + (f.rest || 0);
      const tvx = rvx - vn * nx, tvy = rvy - vn * ny;
      b.vx = svx + tvx * (1 - PHYS.friction * 0.5) - e * vn * nx;
      b.vy = svy + tvy * (1 - PHYS.friction * 0.5) - e * vn * ny;
      if (this.onHit) this.onHit(b, f.col, -vn, nx, ny);
    }
  }

  _sensors(b) {
    const cell = this._cellOf(this.sgrid, b.x, b.y);
    const stamp = ++this.stamp;
    if (cell) {
      for (const s of cell) {
        if (s._s === stamp) continue;
        s._s = stamp;
        let inside;
        if (s.type === 'seg') { const p = closestOnSeg(b.x, b.y, s.ax, s.ay, s.bx, s.by); inside = Math.hypot(b.x - p[0], b.y - p[1]) < b.r + 0.4; }
        else inside = Math.hypot(b.x - s.x, b.y - s.y) < s.r;
        const was = s.inside.has(b);
        if (inside && !was) { s.inside.add(b); if (this.onSensor) this.onSensor(b, s, true); }
        else if (!inside && was) { s.inside.delete(b); if (this.onSensor) this.onSensor(b, s, false); }
      }
    }
    // hücre dışında kalan eski girişleri temizle
    for (const s of this.sensors) if (s._s !== stamp && s.inside.has(b)) { s.inside.delete(b); if (this.onSensor) this.onSensor(b, s, false); }
  }

  _ballBall(a, b) {
    if (!a.active || !b.active || a.held || b.held) return;
    const dx = b.x - a.x, dy = b.y - a.y, lim = a.r + b.r, d2 = dx * dx + dy * dy;
    if (d2 >= lim * lim || d2 < 1e-6) return;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, pen = (lim - d) / 2;
    a.x -= nx * pen; a.y -= ny * pen; b.x += nx * pen; b.y += ny * pen;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (vn >= 0) return;
    const j = -vn * 0.95;
    a.vx -= j * nx; a.vy -= j * ny; b.vx += j * nx; b.vy += j * ny;
  }

  /** Sensör çıkarır (top içindeyken öğe kaybolursa) */
  forget(b) { for (const s of this.sensors) s.inside.delete(b); }
}

/** Palet: dönme noktası, uzunluk, açılar. dir -1 sol (yukarı = açı azalır), +1 sağ */
export class Flipper {
  constructor(o) {
    this.id = o.id;
    this.x = o.x; this.y = o.y;
    this.len = o.len; this.baseLen = o.len;
    this.r1 = o.r1; this.r2 = o.r2;
    this.restA = o.restA; this.upA = o.upA;
    this.dir = Math.sign(o.upA - o.restA);
    this.angle = o.restA;
    this.omega = 0;
    this.pressed = false;
    this.upSpeed = o.upSpeed; this.downSpeed = o.downSpeed;
    this.side = o.side;
    this.col = { type: 'flipper', kind: 'flipper', el: this };
    this.glow = 0;
  }

  moving() { return this.angle !== (this.pressed ? this.upA : this.restA); }

  update(dt) {
    const target = this.pressed ? this.upA : this.restA;
    const speed = this.pressed ? this.upSpeed : this.downSpeed;
    const prev = this.angle;
    const diff = target - this.angle;
    const stepA = speed * dt;
    this.angle = Math.abs(diff) <= stepA ? target : this.angle + Math.sign(diff) * stepA;
    this.omega = (this.angle - prev) / dt;
  }
}
