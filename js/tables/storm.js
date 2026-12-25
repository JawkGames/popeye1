// Masa 3 — Fırtına Feneri: iki yörünge (ikisinde de döner kanat), SOS üst şeritleri, 4 tampon,
// solda eğik OLIVE sırası, ortada PIPE hedefleri, sağda üst palet, iki delik (fener + gizemli sandık).

import { emptyDef, base, leftOrbit, rightOrbit, topLanes, dropBank, targetBank } from './parts.js';

export default function build() {
  const d = emptyDef();
  base(d);
  leftOrbit(d, { x: 12.5, bottom: 100 });
  rightOrbit(d, { x: 80, bottom: 108 });
  topLanes(d, ['lane1', 'lane2', 'lane3'], [40, 50, 60], { letters: 'SOS' });

  d.bumpers.push({ id: 'bump1', x: 31, y: 40, r: 4.8, skin: 'buoy' });
  d.bumpers.push({ id: 'bump2', x: 58, y: 40, r: 4.8, skin: 'buoy' });
  d.bumpers.push({ id: 'bump3', x: 44, y: 51, r: 4.8, skin: 'buoy' });
  d.bumpers.push({ id: 'bump4', x: 65, y: 56, r: 4.8, skin: 'buoy' });

  // sol: eğik OLIVE sırası, üstünde fener deliği
  dropBank(d, ['dO', 'dL', 'dI', 'dV', 'dE'], [16, 70], [38, 82], { letters: 'OLIVE', color: '#ff5d8f', lampOff: [2.6, 5.2] });
  d.saucers.push({ id: 'light', x: 24, y: 61, r: 3.3, eject: [70, 280], jitter: 15, skin: 'light' });
  // sağ: gizemli sandık deliği
  d.saucers.push({ id: 'mystery', x: 66, y: 77, r: 3.3, eject: [110, 280], jitter: 15, skin: 'chest' });

  // ortada PIPE hedefleri (aşağı bakar, hafif eğik)
  targetBank(d, ['tP', 'tI', 'tP2', 'tE'], [39, 98], [57, 100], { letters: 'PIPE', color: '#4ad06b', lampOff: [0, 5] });

  // sağda üst palet
  d.flippers.push({ id: 'flipU', x: 78.2, y: 98, side: 'R', len: 11, upper: true });

  d.spinners.push({ id: 'spinL', a: [2.9, 82], b: [11.7, 82] });
  d.spinners.push({ id: 'spinR', a: [80.9, 86], b: [89.1, 86] });
  d.rollovers.push({ id: 'orbitL', x: 7.2, y: 60, r: 3.2, look: 'hidden' });
  d.rollovers.push({ id: 'orbitR', x: 85, y: 66, r: 3.2, look: 'button' });

  d.inserts.push({ id: 'arrowL', x: 7.2, y: 108, shape: 'arrow', size: 3.2, color: '#ff9f2e', rot: -90 });
  d.inserts.push({ id: 'arrowR', x: 85, y: 116, shape: 'arrow', size: 3.2, color: '#ff9f2e', rot: -90 });
  d.inserts.push({ id: 'jackL', x: 7.2, y: 116, shape: 'pill', size: 2.4, color: '#ffe14a', label: 'JP' });
  d.inserts.push({ id: 'jackR', x: 85, y: 124, shape: 'pill', size: 2.4, color: '#ffe14a', label: 'JP' });
  d.inserts.push({ id: 'arrowC', x: 26, y: 92, shape: 'arrow', size: 3.4, color: '#ff5d8f', rot: -110 });
  d.inserts.push({ id: 'lightLamp', x: 24, y: 54, shape: 'star', size: 2.6, color: '#57e05f' });
  d.inserts.push({ id: 'mysteryLamp', x: 66, y: 84, shape: 'circle', size: 2.4, color: '#c77dff', label: '?' });
  d.inserts.push({ id: 'spinLampL', x: 7.2, y: 92, shape: 'circle', size: 2.0, color: '#7fe7ff', label: '' });
  d.inserts.push({ id: 'spinLampR', x: 85, y: 96, shape: 'circle', size: 2.0, color: '#7fe7ff', label: '' });

  return {
    id: 'storm',
    def: d,
    look: { felt: '#2a2f5c', felt2: '#12142e', wood: '#3c2a1c', rail: '#aab6c8', accent: '#ffe14a', scene: 'storm' },
    rules: {
      groups: {
        lanes: { ids: ['lane1', 'lane2', 'lane3'], letters: 'SOS', laneChange: true, award: 'bonusX', skill: true },
        olive: { ids: ['dO', 'dL', 'dI', 'dV', 'dE'], letters: 'OLIVE', drop: true, award: 'litMulti' },
        pipe: { ids: ['tP', 'tI', 'tP2', 'tE'], letters: 'PIPE', award: 'spinach' },
      },
      saucer: 'light',
      mystery: 'mystery',
      orbits: ['orbitL', 'orbitR'],
      orbitArrows: { orbitL: 'arrowL', orbitR: 'arrowR' },
      jackpotLamps: { orbitL: 'jackL', orbitR: 'jackR' },
      spinners: { spinL: 'spinLampL', spinR: 'spinLampR' },
      centerArrow: 'arrowC',
      saucerLamp: 'lightLamp',
      mysteryLamp: 'mysteryLamp',
    },
  };
}
