// Masa yapı taşları. Her masa aynı alt bölümü (paletler, sapanlar, şeritler, atış kanalı, üst kemer) paylaşır;
// üst bölümü kendi dosyasında kurar. Sağ taraf, oyun alanının ortasına (x = 46) göre sol tarafın aynasıdır.

export const MID = 46;               // oyun alanının ortası (sol duvar 2, atış kanalı duvarı 90)
export const mx = (x) => MID * 2 - x; // aynalama
export const ARC = { cx: 50, cy: 50, r: 48 };

/** Yay noktaları (derece; 0 = sağ, 90 = aşağı, 180 = sol, 270 = yukarı) */
export function arcPts(cx, cy, r, a0, a1, n = 16) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

export function emptyDef() {
  return { walls: [], posts: [], bumpers: [], slings: [], flippers: [], drops: [], targets: [], rollovers: [], spinners: [], saucers: [], gates: [], kickbacks: [], inserts: [], labels: [] };
}

/** Bütün masalarda ortak: dış duvarlar, üst kemer, atış kanalı, alt bölüm */
export function base(def) {
  // dış duvarlar + üst kemer (atış kanalının dışından sol duvara)
  def.walls.push({ pts: [[2, 184], [2, 50], ...arcPts(ARC.cx, ARC.cy, ARC.r, 180, 360, 44).slice(1), [98, 184]], kind: 'wood', rad: 0.8, rim: true });
  // atış kanalı iç duvarı (üst ucu yuvarlak)
  def.walls.push({ pts: [[90, 184], [90, 53]], kind: 'metal', rad: 0.8 });
  def.posts.push({ x: 90, y: 53, r: 0.9, kind: 'metal' });
  // atış kanalının çıkış kapısı: top yukarı geçer, yukarıdan geleni oyun alanına iter
  def.gates.push({ id: 'shooterGate', a: [90.4, 52.6], b: [97.4, 45.5], pass: [0, -1] });
  def.plunger = { x: 94, y: 167.6, stop: 171, lane: [90, 98] };
  def.drainY = 185;

  // ---------- alt bölüm (sol, sonra ayna) ----------
  for (const s of [1, -1]) {
    const X = (x) => (s > 0 ? x : mx(x));
    const L = s > 0 ? 'L' : 'R';
    // dış şerit / iç şerit ayırıcı
    def.walls.push({ pts: [[X(9.1), 121], [X(9.1), 145.5], [X(25.6), 156.4]], kind: 'metal', rad: 0.8 });
    def.posts.push({ x: X(9.1), y: 121, r: 1.5, kind: 'rubber' });
    // sapan (kick yüzü üst köşeden alt köşeye)
    def.slings.push({ id: `sling${L}`, a: [X(16.2), 123.5], b: [X(16.2), 140.5], c: [X(24.6), 146.8], side: L });
    def.flippers.push({ id: `flip${L}`, x: X(28), y: 158, side: L });
    // şerit sensörleri
    def.rollovers.push({ id: `out${L}`, x: X(5.5), y: 136, r: 2.6, look: 'button' });
    def.rollovers.push({ id: `in${L}`, x: X(12.7), y: 134, r: 2.6, look: 'button' });
    // geri tepme (dış şeridin dibinde, ışığı yanınca topu geri fırlatır)
    def.kickbacks.push({ id: `kick${L}`, x: X(5.5), y: 170, r: 2.8 });
    def.inserts.push({ id: `kickLamp${L}`, x: X(5.5), y: 154, shape: 'circle', size: 2.2, color: '#ff4a3a', label: 'K' });
    def.inserts.push({ id: `inLamp${L}`, x: X(12.7), y: 127.5, shape: 'tri', size: 1.6, color: '#ffd54a', rot: 90 });
    def.inserts.push({ id: `outLamp${L}`, x: X(5.5), y: 129.5, shape: 'tri', size: 1.6, color: '#ffd54a', rot: 90 });
  }
  // orta alt: tekrar oyna + çarpan ışıkları
  def.inserts.push({ id: 'shootAgain', x: MID, y: 151, shape: 'pill', size: 3.4, color: '#ff4a3a', label: 'AGAIN' });
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.18 + 0.16 * i);
    def.inserts.push({ id: `bx${i + 2}`, x: MID - Math.cos(a) * 15, y: 146 - Math.sin(a) * 8, shape: 'circle', size: 2.3, color: '#7fe7ff', label: `${i + 2}x` });
  }
}

/** Sol yörünge: dış duvar ile iç duvar arasında yukarı kıvrılan şerit */
export function leftOrbit(def, { x = 12.5, bottom = 104, top = 50, curveTo = 207 } = {}) {
  const r = ARC.cx - x;
  def.walls.push({ pts: [[x, bottom], [x, top], ...arcPts(ARC.cx, ARC.cy, r, 180, curveTo, 6).slice(1)], kind: 'metal', rad: 0.8 });
  def.posts.push({ x, y: bottom, r: 1.3, kind: 'rubber' });
}

/** Sağ yörünge: iç duvar ile atış kanalı duvarı arasında */
export function rightOrbit(def, { x = 80, bottom = 104, top = 50, curveTo = -26 } = {}) {
  const r = x - ARC.cx;
  def.walls.push({ pts: [[x, bottom], [x, top], ...arcPts(ARC.cx, ARC.cy, r, 0, curveTo, 6).slice(1)], kind: 'metal', rad: 0.8 });
  def.posts.push({ x, y: bottom, r: 1.3, kind: 'rubber' });
}

/** Üst şeritler: ayırıcılar + şerit sensörleri. xs: şerit ortaları */
export function topLanes(def, ids, xs, { y0 = 15, y1 = 24, letters = '' } = {}) {
  const w = xs.length > 1 ? xs[1] - xs[0] : 10;
  const seps = [xs[0] - w / 2, ...xs.map((x) => x + w / 2)];
  for (const x of seps) {
    def.walls.push({ pts: [[x, y0], [x, y1]], kind: 'metal', rad: 0.75 });
    def.posts.push({ x, y: y1, r: 1.0, kind: 'rubber' });
  }
  xs.forEach((x, i) => {
    def.rollovers.push({ id: ids[i], x, y: (y0 + y1) / 2 + 1, r: 2.7, look: 'lane' });
    def.inserts.push({ id: `${ids[i]}Lamp`, x, y: y1 + 4.2, shape: 'circle', size: 2.4, color: '#ffd54a', label: letters[i] || '' });
  });
}

/** Düşen hedef sırası a→b arasında eşit aralıklı n hedef */
export function dropBank(def, ids, a, b, { letters = '', color = '#ff6a3d', lampOff = [0, 5] } = {}) {
  const n = ids.length, gap = 0.9;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
    const p1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uy = (p1[1] - p0[1]) / L;
    const A = [p0[0] + ux * gap / 2, p0[1] + uy * gap / 2], B = [p1[0] - ux * gap / 2, p1[1] - uy * gap / 2];
    def.drops.push({ id: ids[i], a: A, b: B, color });
    def.inserts.push({ id: `${ids[i]}Lamp`, x: (A[0] + B[0]) / 2 + lampOff[0], y: (A[1] + B[1]) / 2 + lampOff[1], shape: 'circle', size: 2.2, color, label: letters[i] || '' });
  }
}

/** Duran hedefler (a→b arası n tane, aralarında boşluk) */
export function targetBank(def, ids, a, b, { letters = '', color = '#4ad06b', lampOff = [0, 0] } = {}) {
  const n = ids.length;
  for (let i = 0; i < n; i++) {
    const t0 = i / n + 0.12 / n, t1 = (i + 1) / n - 0.12 / n;
    const A = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
    const B = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
    def.targets.push({ id: ids[i], a: A, b: B, color });
    def.inserts.push({ id: `${ids[i]}Lamp`, x: (A[0] + B[0]) / 2 + lampOff[0], y: (A[1] + B[1]) / 2 + lampOff[1], shape: 'circle', size: 1.9, color, label: letters[i] || '' });
  }
}
