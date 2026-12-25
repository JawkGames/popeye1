// Masaların durağan + hareketli parçalarını PNG'ye basar (yerleşim kontrolü için).
// Kullanım: node tools/onizle.mjs <masa> <çıktı.png>   (gerekli: @napi-rs/canvas)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { createCanvas } = require(process.env.NAPI_CANVAS || '@napi-rs/canvas');
const { buildTable } = await import('../js/table.js');
const { paintTable, paintFront } = await import('../js/cizim/masa.js');
const P = await import('../js/cizim/parca.js');
const fs = await import('fs');
const id = process.argv[2] || 'harbor', out = process.argv[3] || `/tmp/${id}.png`;
const S = 6;
const cv = createCanvas(100 * S, 186 * S);
const c = cv.getContext('2d');
c.fillStyle = '#222'; c.fillRect(0, 0, cv.width, cv.height);
c.scale(S, S);
const t = buildTable(id);
paintTable(c, t);
for (const el of t.els.values()) {
  if (el.type === 'bumper') P.drawBumper(c, el, 0);
  if (el.type === 'drop') P.drawDrop(c, el, null, 0);
  if (el.type === 'target') P.drawTarget(c, el, 0, false);
  if (el.type === 'spinner') P.drawSpinner(c, el);
}
for (const f of t.flippers) P.drawFlipper(c, f, 0);
P.drawBall(c, { x: t.plunger.x, y: t.plunger.y, r: 2.55 });
paintFront(c, t);
fs.writeFileSync(out, cv.toBuffer('image/png'));
console.log(out);
