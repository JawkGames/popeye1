// Masa 2 — Gemi Güvertesi: sağ yörünge, solda üst palet, sağda dikey OLIVE düşen hedefleri,
// 4 üst şerit (AHOY), dümen tamponları, hazine sandığı deliği, sol duvarda POP hedefleri.

import { emptyDef, base, rightOrbit, topLanes, dropBank, targetBank } from './parts.js';

export default function build() {
  const d = emptyDef();
  base(d);
  rightOrbit(d, { x: 80, bottom: 104 });
  topLanes(d, ['lane1', 'lane2', 'lane3', 'lane4'], [33, 43, 53, 63], { letters: 'AHOY' });

  d.bumpers.push({ id: 'bump1', x: 27, y: 46, r: 5.2, skin: 'wheel' });
  d.bumpers.push({ id: 'bump2', x: 47, y: 42, r: 5.2, skin: 'wheel' });
  d.bumpers.push({ id: 'bump3', x: 37, y: 59, r: 5.2, skin: 'wheel' });

  // sağda dikey OLIVE sırası (sola bakar)
  dropBank(d, ['dO', 'dL', 'dI', 'dV', 'dE'], [75.2, 50], [75.2, 82], { letters: 'OLIVE', color: '#ff5d8f', lampOff: [-5, 0] });
  // hazine sandığı deliği
  d.saucers.push({ id: 'chest', x: 56, y: 70, r: 3.3, eject: [120, 280], jitter: 18, skin: 'chest' });

  // sol duvardaki POP hedefleri ve üst palet
  targetBank(d, ['tP1', 'tO', 'tP2'], [7.4, 54], [7.4, 82], { letters: 'POP', color: '#4ad06b', lampOff: [4.2, 0] });
  d.walls.push({ pts: [[2.6, 52], [6.6, 54], [6.6, 82], [3.2, 90]], kind: 'metal', rad: 0.7 });
  d.flippers.push({ id: 'flipU', x: 6.2, y: 95, side: 'L', len: 11.5, upper: true });

  d.spinners.push({ id: 'spinR', a: [80.9, 88], b: [89.1, 88] });
  d.rollovers.push({ id: 'orbitR', x: 85, y: 70, r: 3.2, look: 'button' });

  d.inserts.push({ id: 'arrowR', x: 85, y: 112, shape: 'arrow', size: 3.2, color: '#ff9f2e', rot: -90 });
  d.inserts.push({ id: 'jackR', x: 85, y: 120, shape: 'pill', size: 2.4, color: '#ffe14a', label: 'JP' });
  d.inserts.push({ id: 'arrowC', x: 56, y: 82, shape: 'arrow', size: 3.4, color: '#ff5d8f', rot: -90 });
  d.inserts.push({ id: 'chestLamp', x: 56, y: 63, shape: 'star', size: 2.8, color: '#57e05f' });
  d.inserts.push({ id: 'spinLamp', x: 85, y: 96, shape: 'circle', size: 2.0, color: '#7fe7ff', label: '' });

  return {
    id: 'ship',
    def: d,
    look: { felt: '#7a4a24', felt2: '#4e2c12', wood: '#5b3417', rail: '#d8c08a', accent: '#ffd54a', scene: 'ship' },
    rules: {
      groups: {
        lanes: { ids: ['lane1', 'lane2', 'lane3', 'lane4'], letters: 'AHOY', laneChange: true, award: 'bonusX', skill: true },
        olive: { ids: ['dO', 'dL', 'dI', 'dV', 'dE'], letters: 'OLIVE', drop: true, award: 'litMulti' },
        pop: { ids: ['tP1', 'tO', 'tP2'], letters: 'POP', award: 'spinach' },
      },
      saucer: 'chest',
      orbits: ['orbitR'],
      orbitArrows: { orbitR: 'arrowR' },
      jackpotLamps: { orbitR: 'jackR' },
      spinners: { spinR: 'spinLamp' },
      centerArrow: 'arrowC',
      saucerLamp: 'chestLamp',
    },
  };
}
