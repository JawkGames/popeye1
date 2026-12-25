// Masa tanımından (js/tables/*.js) çalışan masa kurar: fizik dünyası + durumlu öğeler (tampon, hedef, ışık…).
// Çizim ve kurallar bu öğe nesnelerini okur; masa dosyaları yalnızca veri tutar.

import { World, Flipper } from './physics.js';
import { PHYS, FLIPPER } from './config.js';
import harbor from './tables/harbor.js';
import ship from './tables/ship.js';
import storm from './tables/storm.js';

const BUILDERS = { harbor, ship, storm };

const KIND_REST = { wood: PHYS.wallRest, metal: PHYS.wallRest, rubber: PHYS.rubberRest };

export function buildTable(id) {
  const spec = BUILDERS[id]();
  const d = spec.def;
  const w = new World();
  const els = new Map();
  const add = (el) => { els.set(el.id, el); return el; };

  for (const wall of d.walls) {
    for (let i = 0; i < wall.pts.length - 1; i++) {
      const [ax, ay] = wall.pts[i], [bx, by] = wall.pts[i + 1];
      w.addSeg(ax, ay, bx, by, { rad: wall.rad, kind: wall.kind, rest: KIND_REST[wall.kind] });
    }
  }
  for (const p of d.posts) w.addCirc(p.x, p.y, p.r, { kind: p.kind, rest: KIND_REST[p.kind] });

  for (const b of d.bumpers) {
    const el = add({ ...b, type: 'bumper', flash: 0, hits: 0 });
    w.addCirc(b.x, b.y, b.r, { kind: 'bumper', rest: 0.5, el });
  }
  for (const s of d.slings) {
    const el = add({ ...s, type: 'sling', flash: 0 });
    w.addSeg(s.a[0], s.a[1], s.c[0], s.c[1], { rad: 1.0, kind: 'sling', rest: PHYS.rubberRest, el });
    w.addSeg(s.a[0], s.a[1], s.b[0], s.b[1], { rad: 1.0, kind: 'rubber', rest: PHYS.rubberRest });
    w.addSeg(s.b[0], s.b[1], s.c[0], s.c[1], { rad: 1.0, kind: 'rubber', rest: PHYS.rubberRest });
  }
  for (const t of d.drops) {
    const el = add({ ...t, type: 'drop', up: true, anim: 0 });
    el.col = w.addSeg(t.a[0], t.a[1], t.b[0], t.b[1], { rad: 1.0, kind: 'drop', rest: 0.32, el });
  }
  for (const t of d.targets) {
    const el = add({ ...t, type: 'target', flash: 0 });
    w.addSeg(t.a[0], t.a[1], t.b[0], t.b[1], { rad: 0.9, kind: 'target', rest: 0.34, el });
  }
  for (const r of d.rollovers) {
    const el = add({ ...r, type: 'rollover', flash: 0 });
    w.addSensor({ type: 'circ', x: r.x, y: r.y, r: r.r, el });
  }
  for (const s of d.spinners) {
    const el = add({ ...s, type: 'spinner', angle: 0, speed: 0, acc: 0 });
    w.addSensor({ type: 'seg', ax: s.a[0], ay: s.a[1], bx: s.b[0], by: s.b[1], el });
  }
  for (const s of d.saucers) {
    const el = add({ ...s, type: 'saucer', ball: null, timer: 0, cool: 0 });
    w.addSensor({ type: 'circ', x: s.x, y: s.y, r: s.r, el });
  }
  for (const k of d.kickbacks) {
    const el = add({ ...k, type: 'kickback', fire: 0 });
    w.addSensor({ type: 'circ', x: k.x, y: k.y, r: k.r, el });
  }
  for (const g of d.gates) {
    const el = add({ ...g, type: 'gate', swing: 0 });
    w.addSeg(g.a[0], g.a[1], g.b[0], g.b[1], { rad: 0.5, kind: 'gate', rest: 0.2, oneWay: g.pass, el });
  }

  const flippers = d.flippers.map((f) => {
    const len = f.len || FLIPPER.len, k = len / FLIPPER.len;
    const left = f.side === 'L';
    const fl = new Flipper({
      id: f.id, x: f.x, y: f.y, len, r1: FLIPPER.r1 * (f.upper ? 0.85 : 1), r2: FLIPPER.r2 * (f.upper ? 0.9 : 1),
      restA: left ? FLIPPER.rest : Math.PI - FLIPPER.rest,
      upA: left ? FLIPPER.up : Math.PI - FLIPPER.up,
      upSpeed: FLIPPER.upSpeed / Math.max(0.75, k * 0.95), downSpeed: FLIPPER.downSpeed, side: f.side,
    });
    fl.upper = Boolean(f.upper);
    w.addFlipper(fl);
    return fl;
  });

  const lamps = new Map();
  for (const ins of d.inserts) lamps.set(ins.id, { ...ins, on: 0, blink: 0, glow: 0 });

  return { id, spec, def: d, world: w, els, flippers, lamps, plunger: d.plunger, drainY: d.drainY, look: spec.look, rules: spec.rules };
}
