// Masa 1 — Liman (Sweethaven Limanı): iki yörünge, 4 üst şerit, 3 tampon, ortada OLIVE düşen hedefleri,
// arkasında ıspanak kutusu deliği. Sol/sağ duran hedefler (POP / SEA).

import { emptyDef, base, leftOrbit, rightOrbit, topLanes, dropBank, targetBank, MID } from './parts.js';

export default function build() {
  const d = emptyDef();
  base(d);
  leftOrbit(d, { x: 12.5, bottom: 104 });
  rightOrbit(d, { x: 80, bottom: 104 });
  topLanes(d, ['lane1', 'lane2', 'lane3', 'lane4'], [35, 45, 55, 65], { letters: 'SPIN' });

  d.bumpers.push({ id: 'bump1', x: 37, y: 44, r: 5.2, skin: 'can' });
  d.bumpers.push({ id: 'bump2', x: 61, y: 44, r: 5.2, skin: 'ring' });
  d.bumpers.push({ id: 'bump3', x: 49, y: 60, r: 5.2, skin: 'barrel' });

  // OLIVE düşen hedefleri + arkasındaki ıspanak kutusu deliği
  // (hafif eğik: üstüne düşen top kenara yuvarlanıp iner)
  dropBank(d, ['dO', 'dL', 'dI', 'dV', 'dE'], [32.5, 88.5], [59.5, 92.5], { letters: 'OLIVE', color: '#ff5d8f', lampOff: [0, -4.4] });
  d.saucers.push({ id: 'can', x: MID, y: 77, r: 3.3, eject: [90, 290], jitter: 22, skin: 'can' });

  // duran hedefler: sol POP (yörünge duvarının sağ yüzü), sağ SEA (sağ yörünge duvarının sol yüzü)
  targetBank(d, ['tP1', 'tO', 'tP2'], [14.1, 64], [14.1, 92], { letters: 'POP', color: '#4ad06b', lampOff: [4, 0] });
  targetBank(d, ['tS', 'tE', 'tA'], [78.4, 64], [78.4, 92], { letters: 'SEA', color: '#3fb0ff', lampOff: [-4, 0] });

  // yörünge sensörleri + döner kanat
  d.spinners.push({ id: 'spinL', a: [2.9, 80], b: [11.7, 80] });
  d.rollovers.push({ id: 'orbitL', x: 7.2, y: 60, r: 3.2, look: 'hidden' });
  d.rollovers.push({ id: 'orbitR', x: 85, y: 76, r: 3.2, look: 'button' });

  // ışıklar: atış okları
  d.inserts.push({ id: 'arrowL', x: 7.2, y: 112, shape: 'arrow', size: 3.2, color: '#ff9f2e', rot: -90 });
  d.inserts.push({ id: 'arrowR', x: 85, y: 112, shape: 'arrow', size: 3.2, color: '#ff9f2e', rot: -90 });
  d.inserts.push({ id: 'arrowC', x: MID, y: 99.5, shape: 'arrow', size: 2.6, color: '#ff5d8f', rot: -90 });
  d.inserts.push({ id: 'canLamp', x: MID, y: 70, shape: 'star', size: 2.8, color: '#57e05f' });
  d.inserts.push({ id: 'jackL', x: 7.2, y: 100, shape: 'pill', size: 2.4, color: '#ffe14a', label: 'JP' });
  d.inserts.push({ id: 'jackR', x: 85, y: 100, shape: 'pill', size: 2.4, color: '#ffe14a', label: 'JP' });
  d.inserts.push({ id: 'spinLamp', x: 7.2, y: 90, shape: 'circle', size: 2.0, color: '#7fe7ff', label: '' });

  return {
    id: 'harbor',
    def: d,
    look: { felt: '#1d5f9e', felt2: '#0e3a6b', wood: '#8a5a32', rail: '#c9d3dc', accent: '#ffd54a', scene: 'harbor' },
    rules: {
      groups: {
        lanes: { ids: ['lane1', 'lane2', 'lane3', 'lane4'], letters: 'SPIN', laneChange: true, award: 'bonusX', skill: true },
        olive: { ids: ['dO', 'dL', 'dI', 'dV', 'dE'], letters: 'OLIVE', drop: true, award: 'litMulti' },
        pop: { ids: ['tP1', 'tO', 'tP2'], letters: 'POP', award: 'spinach' },
        sea: { ids: ['tS', 'tE', 'tA'], letters: 'SEA', award: 'kickback' },
      },
      saucer: 'can',
      orbits: ['orbitL', 'orbitR'],
      orbitArrows: { orbitL: 'arrowL', orbitR: 'arrowR' },
      jackpotLamps: { orbitL: 'jackL', orbitR: 'jackR' },
      spinners: { spinL: 'spinLamp' },
      centerArrow: 'arrowC',
      saucerLamp: 'canLamp',
    },
  };
}
