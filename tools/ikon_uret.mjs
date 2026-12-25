// Uygulama ikonları (şeffaf zeminli Popeye başı + krom top), web ikonları, Play simgesi ve tanıtım görseli.
// Kullanım: NAPI_CANVAS=<@napi-rs/canvas yolu> node tools/ikon_uret.mjs
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { createCanvas } = require(process.env.NAPI_CANVAS || '@napi-rs/canvas');
const { drawPopeyeHead } = await import('../js/cizim/popeye.js');
const { drawBall } = await import('../js/cizim/parca.js');
const { drawCover } = await import('../js/cizim/kapak.js');
const { prep } = await import('../js/cizim/lib.js');

function icon(size, pad = 0.04, bg = null) {
  const cv = createCanvas(size, size);
  const c = cv.getContext('2d');
  if (bg) { c.fillStyle = bg; c.fillRect(0, 0, size, size); }
  prep(c);
  const s = size * (1 - pad * 2);
  c.save();
  c.translate(size / 2 - s * 0.06, size / 2 - s * 0.03);
  c.scale(s * 0.74, s * 0.74);
  drawPopeyeHead(c);
  c.restore();
  c.save();
  c.translate(size / 2, size / 2);
  c.scale(s / 100, s / 100);
  drawBall(c, { x: 31, y: 31, r: 13 });
  c.restore();
  return cv;
}
const out = (p, cv) => { fs.mkdirSync(p.split('/').slice(0, -1).join('/'), { recursive: true }); fs.writeFileSync(p, cv.toBuffer('image/png')); };
const MIP = { mdpi: [48, 108], hdpi: [72, 162], xhdpi: [96, 216], xxhdpi: [144, 324], xxxhdpi: [192, 432] };
for (const [k, [a, f]] of Object.entries(MIP)) {
  out(`android-res/mipmap-${k}/ic_launcher.png`, icon(a));
  out(`android-res/mipmap-${k}/ic_launcher_round.png`, icon(a));
  out(`android-res/mipmap-${k}/ic_launcher_foreground.png`, icon(f, 0.2));
}
out('assets/icons/favicon.png', icon(64));
out('assets/icons/icon-192.png', icon(192));
out('assets/icons/icon-512.png', icon(512));
out('magaza/play_ikon_512.png', icon(512, 0.06, '#2f86c9'));
const fg = createCanvas(1024, 500);
drawCover(fg.getContext('2d'), 1024, 500);
out('magaza/tanitim_1024x500.png', fg);
console.log('ok');
