// Oyun akışı: masa kurma, toplar, atış kanalı, paletler, delikler, top kurtarma, eğme (tilt), çoklu top,
// top sonu bonusu, oyun sonu, reklam güçleri. Puan kuralları rules.js'te.

import { PHYS, PLUNGER, BUMPER, SLING, KICKBACK, BALL, TILT, MODES, SCORE, BOOST_SPECS, FLIPPER } from './config.js';
import { buildTable } from './table.js';
import { Rules } from './rules.js';

let ballSeq = 0;

export class Game {
  constructor({ save, audio, input, ui }) {
    this.save = save;
    this.audio = audio;
    this.input = input;
    this.ui = ui;
    this.rules = new Rules(this);
    this.table = null;
    this.state = 'menu';     // menu | play | bonus | over
    this.paused = false;
    this.time = 0;
    this.fx = [];            // puan yazıları, kıvılcımlar
    this.balls = [];
    this.shake = 0;
  }

  get inGame() { return this.state !== 'menu'; }

  // ==================== kurulum ====================
  start(tableId) {
    this.table = buildTable(tableId);
    this.tableId = tableId;
    const w = this.table.world;
    w.onHit = (b, col, sp, nx, ny) => this._hit(b, col, sp, nx, ny);
    w.onSensor = (b, s, enter) => { if (enter) this._sensor(b, s); };
    this.rules.reset(this.table);
    this.score = 0;
    this.ballNo = 1;
    this.ballsTotal = BALL.perGame;
    this.extraBalls = 0;
    this.continues = 0;
    this.balls = [];
    this.fx = [];
    this.time = 0;
    this.multiball = false;
    this.spinach = 0;
    this.ballSave = 0;
    this.autoQueue = 0;
    this.autoTimer = 0;
    this.boosts = {};
    this.tilted = false;
    this.tiltMeter = 0;
    this.tiltWarn = 0;
    this.pull = 0;
    this.paused = false;
    this.state = 'play';
    this.prevL = false;
    this.prevR = false;
    this.lastMetal = 0;
    this.startHi = this.save.hi(tableId);
    this._newBall();
    this.ui.onGameStart(this);
    this.audio.music(this.table.look.scene);
  }

  toMenu() {
    this.state = 'menu';
    this.paused = false;
    this.balls = [];
  }

  _mkBall(x, y) {
    return { id: ++ballSeq, x, y, vx: 0, vy: 0, r: PHYS.ballR, active: true, held: false, trail: [] };
  }

  /** Yeni top atış kanalına */
  _newBall() {
    const p = this.table.plunger;
    this.balls = this.balls.filter((b) => b.active);
    this.balls.push(this._mkBall(p.x, p.y));
    this.rules.ballReset();
    this.ballSave = BALL.saveTime;
    this.ballSaveArmed = false; // fırlatınca süre başlar
    this.tilted = false;
    this.tiltWarn = 0;
    this.tiltMeter = 0;
    for (const k of Object.keys(this.boosts)) if (this.boosts[k] === Infinity) delete this.boosts[k];
    this._applyBigFlip();
  }

  // ==================== ana döngü ====================
  update(dt) {
    if (this.state === 'menu' || this.paused) return;
    this.time += dt;
    const t = this.table;
    const inp = this.input;

    // paletler (eğilmişse çalışmaz)
    const L = inp.left && !this.tilted && this.state === 'play';
    const R = inp.right && !this.tilted && this.state === 'play';
    if (L && !this.prevL) { this.sound('flipper', 0.75, 1.0); this.rules.laneChange(-1); this.vibrate(8); }
    if (R && !this.prevR) { this.sound('flipper', 0.75, 1.06); this.rules.laneChange(1); this.vibrate(8); }
    if (!L && this.prevL) this.sound('flipdown', 0.35);
    if (!R && this.prevR) this.sound('flipdown', 0.35);
    this.prevL = L; this.prevR = R;
    for (const f of t.flippers) f.pressed = f.side === 'L' ? L : R;

    // dürtme
    if (inp.nudgePressed) this._nudge();
    this.tiltMeter = Math.max(0, this.tiltMeter - TILT.decay * dt);

    // atış kanalı
    this._plunger(dt);

    // fizik
    t.world.step(this.balls, dt, PHYS.gravity);

    // öğeler
    for (const el of t.els.values()) this._updateEl(el, dt);

    // düşen toplar
    for (const b of this.balls) {
      if (b.active && !b.held && b.y > t.drainY) this._drain(b);
      if (b.active && !b.held) {
        b.trail.push(b.x, b.y);
        if (b.trail.length > 12) b.trail.splice(0, 2);
      }
    }
    if (this.balls.some((b) => !b.active)) this.balls = this.balls.filter((b) => b.active);

    // süreler
    if (this.ballSaveArmed && this.ballSave > 0) this.ballSave -= dt;
    if (this.spinach > 0) { this.spinach -= dt; if (this.spinach <= 0) { this.spinach = 0; this.toast('spinachEnd'); this._musicMode(); } }
    for (const [k, v] of Object.entries(this.boosts)) {
      if (v !== Infinity && typeof v === 'number') {
        this.boosts[k] = v - dt;
        if (this.boosts[k] <= 0) { delete this.boosts[k]; if (k === 'bigflip') this._applyBigFlip(); }
      }
    }
    this.rules.update(dt);

    // otomatik atış (çoklu top, kurtarılan top)
    if (this.autoQueue > 0 && this.state === 'play') {
      const p = t.plunger;
      const laneBusy = this.balls.some((b) => b.x > p.lane[0] && b.y > 120 && !b.held);
      if (!laneBusy) {
        this.autoTimer += dt;
        if (this.autoTimer > 0.5) {
          this.autoTimer = 0;
          this.autoQueue--;
          const b = this._mkBall(p.x, p.y);
          b.vy = -PLUNGER.autoV * (0.92 + Math.random() * 0.12);
          this.balls.push(b);
          this.sound('launch', 0.8);
        }
      }
    }

    // fx
    for (const f of this.fx) f.t += dt;
    if (this.fx.length) this.fx = this.fx.filter((f) => f.t < f.life);
    this.shake = Math.max(0, this.shake - dt * 3);

    // ışıklar
    for (const lamp of t.lamps.values()) lamp.on = 0;
    this.rules.lamps((id, v) => { const l = t.lamps.get(id); if (l) l.on = v; });
    for (const lamp of t.lamps.values()) {
      const target = lamp.on === 2 ? (Math.sin(this.time * 9) > 0 ? 1 : 0.15) : lamp.on;
      lamp.glow += (target - lamp.glow) * Math.min(1, dt * 18);
    }
    for (const f of t.flippers) f.glow = this.spinach > 0 ? 1 : 0;

    if (this.state === 'bonus') this._bonusTick(dt);
  }

  _updateEl(el, dt) {
    switch (el.type) {
      case 'bumper': case 'sling': case 'target': case 'rollover':
        if (el.flash > 0) el.flash = Math.max(0, el.flash - dt);
        break;
      case 'drop':
        el.anim += ((el.up ? 0 : 1) - el.anim) * Math.min(1, dt * 14);
        break;
      case 'spinner':
        if (el.speed > 0) {
          el.angle += el.speed * dt * Math.PI * 2;
          el.acc += el.speed * dt;
          const n = Math.floor(el.acc);
          if (n > 0) { el.acc -= n; this.rules.spinner(el, n); this.sound('spinner', 0.5, 1 + Math.min(0.5, el.speed / 40)); }
          el.speed = Math.max(0, el.speed - dt * (el.speed * 1.6 + 1.2));
        }
        break;
      case 'saucer':
        if (el.cool > 0) el.cool -= dt;
        if (el.ball) {
          el.timer -= dt;
          const b = el.ball;
          b.x += (el.x - b.x) * Math.min(1, dt * 12);
          b.y += (el.y - b.y) * Math.min(1, dt * 12);
          if (el.timer <= 0) this._eject(el);
        }
        break;
      case 'gate':
        el.swing = Math.max(0, el.swing - dt * 3);
        break;
      case 'kickback':
        if (el.fire > 0) el.fire -= dt;
        break;
      default: break;
    }
  }

  // ==================== çarpışma olayları ====================
  _hit(b, col, sp, nx, ny) {
    const el = col.el;
    switch (col.kind) {
      case 'bumper': {
        const k = BUMPER.kick;
        const vn = b.vx * nx + b.vy * ny;
        b.vx += nx * (k - vn);
        b.vy += ny * (k - vn);
        el.flash = BUMPER.flash;
        this.rules.bumper(el);
        this.sound('bumper', 0.9, 0.95 + Math.random() * 0.1);
        this.spark(b.x - nx * b.r, b.y - ny * b.r, '#fff3a0', 6);
        this.vibrate(14);
        break;
      }
      case 'sling':
        if (sp > SLING.minHit) {
          b.vx += nx * SLING.kick;
          b.vy += ny * SLING.kick;
          el.flash = 0.12;
          this.rules.sling(el);
          this.sound('sling', 0.85);
          this.spark(b.x - nx * b.r, b.y - ny * b.r, '#ffffff', 4);
          this.vibrate(10);
        }
        break;
      case 'drop':
        if (el.up) {
          el.up = false;
          col.solid = false;
          this.rules.drop(el);
          this.sound('drop', 0.9);
          this.vibrate(10);
        }
        break;
      case 'target':
        if (sp > 15) { this.rules.target(el); this.sound('target', 0.85); }
        break;
      case 'rubber':
        if (sp > 45) { this.rules.rubber(); this.sound('rubber', Math.min(0.7, sp / 300)); }
        break;
      case 'metal': case 'wood':
        if (sp > 70 && this.time - this.lastMetal > 0.05) { this.lastMetal = this.time; this.sound('metal', Math.min(0.55, sp / 500), 0.9 + Math.random() * 0.2); }
        break;
      case 'gate':
        el.swing = 1;
        break;
      default: break;
    }
  }

  _sensor(b, s) {
    const el = s.el;
    if (!el || b.held) return;
    switch (el.type) {
      case 'rollover':
        el.flash = 0.4;
        this.rules.rollover(el, b);
        this.sound(el.look === 'lane' ? 'rollover' : 'gate', 0.7, el.look === 'lane' ? 1 : 1.3);
        break;
      case 'spinner': {
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 40) el.speed = Math.min(36, el.speed + sp * 0.055);
        break;
      }
      case 'saucer':
        if (el.cool > 0 || el.ball) return;
        if (Math.hypot(b.vx, b.vy) > 620) return;
        el.ball = b;
        b.held = true;
        b.vx = 0; b.vy = 0;
        b.trail.length = 0;
        el.timer = this.rules.saucer(el) || 1.0;
        this.sound('saucer', 0.9);
        this.vibrate(18);
        break;
      case 'kickback': {
        const side = el.id.endsWith('L') ? 'L' : 'R';
        const free = this.boosts.kickback;
        if (this.rules.kick[side] || free) {
          if (!free) this.rules.kick[side] = false;
          b.vx = (side === 'L' ? 1 : -1) * 6;
          b.vy = -KICKBACK.v;
          el.fire = 0.25;
          this.sound('kick', 0.95);
          this.shake = 0.6;
          this.vibrate(30);
          this.toast('kickback');
        }
        break;
      }
      default: break;
    }
  }

  _eject(el) {
    const b = el.ball;
    el.ball = null;
    el.cool = 0.7;
    b.held = false;
    const a = ((el.eject[0] + (Math.random() * 2 - 1) * (el.jitter || 0)) * Math.PI) / 180;
    b.x = el.x; b.y = el.y;
    b.vx = Math.cos(a) * el.eject[1];
    b.vy = Math.sin(a) * el.eject[1];
    this.sound('eject', 0.8);
    this.spark(el.x, el.y, '#ffffff', 5);
  }

  resetDrops(ids) {
    for (const id of ids) {
      const el = this.table.els.get(id);
      if (!el || el.up) continue;
      // içinden top geçiyorsa biraz sonra kaldır
      const busy = this.balls.some((b) => Math.hypot(b.x - (el.a[0] + el.b[0]) / 2, b.y - (el.a[1] + el.b[1]) / 2) < 6);
      if (busy) { setTimeout(() => this.resetDrops([id]), 400); continue; }
      el.up = true;
      el.col.solid = true;
    }
    this.sound('target', 0.6, 0.8);
  }

  // ==================== atış kanalı ====================
  get ballInLane() {
    const p = this.table && this.table.plunger;
    if (!p) return null;
    return this.balls.find((b) => !b.held && b.x > p.lane[0] && b.y > p.y - 4 && Math.abs(b.vy) < 40) || null;
  }

  _plunger(dt) {
    const b = this.state === 'play' ? this.ballInLane : null;
    if (this.input.plungerHeld && b) {
      if (this.pull === 0) this.sound('pull', 0.6);
      this.pull = Math.min(1, this.pull + dt / PLUNGER.pullTime);
    } else if (this.pull > 0) {
      if (b) {
        const v = PLUNGER.minV + (PLUNGER.maxV - PLUNGER.minV) * this.pull;
        b.vy = -v;
        b.y -= 0.5;
        this.sound('launch', 0.9);
        this.rules.launched();
        this.ballSaveArmed = true;
      }
      this.pull = 0;
    }
  }

  // ==================== top kaybı ====================
  _drain(b) {
    b.active = false;
    this.table.world.forget(b);
    const others = this.balls.filter((o) => o.active && o !== b).length;
    if (!this.tilted) {
      if (this.boosts.magnet && b.x > 34 && b.x < 58) {
        delete this.boosts.magnet;
        b.active = true;
        b.y = this.table.drainY - 18;
        b.vy = -430; b.vx = (Math.random() - 0.5) * 60;
        this.toast('magnetSave');
        this.sound('save');
        this.shake = 0.5;
        return;
      }
      if (this.ballSave > 0 || this.boosts.save) {
        this.autoQueue++;
        this.event('saved');
        return;
      }
    }
    if (others > 0 || this.autoQueue > 0) {
      if (this.multiball && others + this.autoQueue <= 1) this._endMultiball();
      return;
    }
    if (this.multiball) this._endMultiball();
    this._endOfBall();
  }

  _endOfBall() {
    this.state = 'bonus';
    this.sound('drain');
    this.vibrate(60);
    const total = this.tilted ? 0 : this.rules.bonusTotal();
    this.bonusAnim = { t: 0, total, shown: 0, x: this.rules.bonusX, done: false };
    this.ui.showBonus(this.bonusAnim);
    this.spinach = 0;
  }

  _bonusTick(dt) {
    const a = this.bonusAnim;
    a.t += dt;
    if (!a.done) {
      const step = Math.max(1, Math.ceil(a.total / 40));
      const prev = a.shown;
      a.shown = Math.min(a.total, a.shown + step * dt * 60);
      if (Math.floor(prev / step) !== Math.floor(a.shown / step) && a.t > 0.4) this.sound('tick', 0.4);
      if (a.shown >= a.total && a.t > 1.2) { a.done = true; a.t = 0; this.score += a.total; this.save.setHiScore(this.tableId, this.score); }
    } else if (a.t > 1.0) {
      this.ui.hideBonus();
      if (this.extraBalls > 0) {
        this.extraBalls--;
        this.state = 'play';
        this.event('shootAgain');
        this._newBall();
      } else if (this.ballNo < this.ballsTotal) {
        this.ballNo++;
        this.state = 'play';
        this._newBall();
        this.ui.ballBanner(this);
      } else this._gameOver();
    }
    this.ui.updateBonus(a);
  }

  _gameOver() {
    this.state = 'over';
    const rec = this.score > this.startHi;
    this.save.setHiScore(this.tableId, this.score);
    this.sound(rec ? 'record' : 'gameover');
    this.audio.music('menu');
    this.ui.showGameOver(this, rec);
  }

  /** Reklamla devam: +1 top */
  continueGame(withSave) {
    this.continues++;
    this.ballsTotal++;
    this.ballNo++;
    this.state = 'play';
    this._newBall();
    if (withSave) { this.ballSave = 20; }
    this.ui.ballBanner(this);
    this.audio.music(this.table.look.scene);
  }

  doubleScore() {
    this.score *= 2;
    this.save.setHiScore(this.tableId, this.score);
  }

  // ==================== modlar ====================
  startMultiball(n) {
    if (this.multiball) { this.autoQueue += 1; return; }
    this.multiball = true;
    this.rules.jackpotLit = true;
    this.autoQueue += Math.max(1, n - 1);
    this.ballSave = Math.max(this.ballSave, MODES.multiball.save);
    this.ballSaveArmed = true;
    this.event('multiball');
    this.shake = 1;
    this.vibrate(80);
    this._musicMode();
  }

  _endMultiball() {
    this.multiball = false;
    this.rules.endMultiball();
    this.toast('multiEnd');
    this._musicMode();
  }

  startSpinach() {
    this.spinach = MODES.spinach.time;
    this.ballSave = Math.max(this.ballSave, MODES.spinach.time * 0.6);
    this.ballSaveArmed = true;
    this.event('spinach');
    this.vibrate(50);
    this._musicMode();
  }

  giveBallSave(s) { this.ballSave = Math.max(this.ballSave, s); this.ballSaveArmed = true; }

  awardExtraBall() {
    this.extraBalls++;
    this.addScore(SCORE.extraBall, null, null);
    this.event('extraBall');
  }

  _musicMode() {
    const scene = this.table.look.scene;
    this.audio.music(this.multiball ? 'multiball' : this.spinach > 0 ? 'spinach' : scene);
  }

  // ==================== eğme ====================
  _nudge() {
    if (this.state !== 'play' || this.tilted) return;
    this.tiltMeter += TILT.nudgeAmount;
    this.shake = 0.7;
    this.sound('nudge', 0.7);
    this.vibrate(25);
    for (const b of this.balls) {
      if (b.held || b.x > 90) continue;
      b.vy -= TILT.nudgeV;
      b.vx += (Math.random() - 0.5) * 50;
    }
    if (this.tiltMeter > TILT.threshold) {
      this.tiltMeter = 0;
      this.tiltWarn++;
      if (this.tiltWarn > TILT.warnings) {
        this.tilted = true;
        this.ballSave = 0;
        this.event('tilt');
      } else this.event('tiltWarn');
    }
  }

  // ==================== reklam güçleri ====================
  /** long: bu top boyunca, kısa: belirli saniye */
  grantBoost(id, long) {
    const spec = BOOST_SPECS[id];
    if (spec.instant) {
      if (id === 'multi') this.startMultiball(2);
      if (id === 'extra') this.awardExtraBall();
      return;
    }
    this.boosts[id] = long ? Infinity : spec.short;
    if (id === 'save') this.ballSaveArmed = true;
    this._applyBigFlip();
  }

  _applyBigFlip() {
    if (!this.table) return;
    const big = Boolean(this.boosts.bigflip);
    for (const f of this.table.flippers) {
      if (f.upper) continue;
      f.len = big ? FLIPPER.bigLen : f.baseLen;
    }
  }

  // ==================== yardımcılar ====================
  get mul() { return (this.spinach > 0 ? MODES.spinach.mul : 1) * (this.boosts.double ? 2 : 1); }

  addScore(pts, x, y, big) {
    if (this.tilted || this.state === 'over') return;
    const v = Math.round(pts * this.mul / 10) * 10;
    this.score += v;
    if (x !== null && x !== undefined) this.fx.push({ kind: 'pts', x, y, text: v.toLocaleString('en-US'), t: 0, life: big ? 1.4 : 0.9, big: Boolean(big) });
  }

  spark(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 30 + Math.random() * 60;
      this.fx.push({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, t: 0, life: 0.25 + Math.random() * 0.2 });
    }
  }

  sound(name, vol = 1, rate = 1) { this.audio.play(name, vol, rate); }

  vibrate(ms) {
    if (!this.save.settings.vibrate) return;
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) { /* desteklenmiyor */ }
  }

  toast(key, vars) { this.ui.toast(key, vars); }

  event(name, vars) {
    const SND = { multiball: 'multiball', jackpot: 'jackpot', superJackpot: 'jackpot', spinach: 'mode', extraBall: 'extraball', saved: 'save', tilt: 'tilt', tiltWarn: 'tiltwarn', skill: 'coin', combo: 'shine', group: 'lane', shootAgain: 'extraball' };
    if (SND[name]) this.sound(SND[name]);
    if (name === 'jackpot' || name === 'superJackpot') { this.sound('shine', 0.8); this.shake = 0.8; this.vibrate(60); }
    this.ui.event(name, vars);
  }
}
