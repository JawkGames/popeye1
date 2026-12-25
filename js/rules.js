// Kurallar: puanlama, harf grupları, görevler, çoklu top, jackpot, ıspanak gücü, ekstra top, bonus.
// Masaya özgü bilgi yalnızca masa dosyasındaki `rules` kaydından okunur (grup listeleri, delik / yörünge adları).

import { SCORE, MODES } from './config.js';

const EXTRA_AT = [4, 10, 18, 28]; // bu kadar grup tamamlanınca ekstra top yanar

export class Rules {
  constructor(game) {
    this.g = game;
  }

  /** Yeni oyun */
  reset(table) {
    this.t = table;
    this.r = table.rules;
    this.groups = {};
    for (const [key, gr] of Object.entries(this.r.groups)) this.groups[key] = { ...gr, lit: new Set(), resetAt: 0 };
    this.groupOf = new Map();
    for (const [key, gr] of Object.entries(this.r.groups)) for (const id of gr.ids) this.groupOf.set(id, key);
    this.groupsDone = 0;
    this.bumperValue = SCORE.bumper;
    this.bumperHits = 0;
    this.spins = 0;
    this.saucerCount = 0;
    this.multiLit = false;
    this.extraLit = false;
    this.jackpot = SCORE.jackpot;
    this.jackpotLit = false;
    this.jackpots = 0;
    this.lastOrbit = { id: null, t: -99 };
    this.kick = { L: false, R: false };
    this.mysteryLit = true;
    this.ballReset();
  }

  /** Her top başında */
  ballReset() {
    this.bonus = 0;
    this.bonusX = 1;
    this.skillLane = null;
    this.skillUntil = 0;
    const lanes = this._skillGroup();
    if (lanes) {
      this.skillLane = lanes.ids[Math.floor(Math.random() * lanes.ids.length)];
      this.skillUntil = Infinity; // fırlatıldıktan sonra süre başlar
    }
  }

  _skillGroup() { return Object.values(this.groups).find((gr) => gr.skill) || null; }

  // ==================== olaylar ====================
  bumper(el) {
    this.bumperHits++;
    if (this.bumperHits % SCORE.bumperEvery === 0 && this.bumperValue < SCORE.bumperMax) {
      this.bumperValue += SCORE.bumperStep;
      this.g.toast('bumperUp', { n: this.bumperValue });
    }
    el.hits++;
    this.g.addScore(this.bumperValue, el.x, el.y);
    this.bonus += 1;
  }

  sling(el) { this.g.addScore(SCORE.sling, null, null); this.bonus += 1; }

  rubber() { this.g.addScore(SCORE.rubber, null, null); }

  drop(el) {
    this.g.addScore(SCORE.drop, el.a[0], el.a[1]);
    this.bonus += 2;
    this._groupHit(el.id);
  }

  target(el) {
    el.flash = 0.5;
    const key = this.groupOf.get(el.id);
    const gr = key && this.groups[key];
    if (gr && gr.lit.has(el.id)) { this.g.addScore(SCORE.target / 3, null, null); return; }
    this.g.addScore(SCORE.target, (el.a[0] + el.b[0]) / 2, (el.a[1] + el.b[1]) / 2);
    this.bonus += 2;
    this._groupHit(el.id);
  }

  rollover(el, ball) {
    const id = el.id;
    if (id.startsWith('out')) {
      this.g.addScore(SCORE.outlane, el.x, el.y);
      this.bonus += 3;
      return;
    }
    if (id.startsWith('in')) {
      this.g.addScore(SCORE.inlane, el.x, el.y);
      this.bonus += 1;
      return;
    }
    if (this.r.orbits.includes(id)) { this._orbit(id, el, ball); return; }
    // grup şeridi
    const key = this.groupOf.get(id);
    if (key) {
      const gr = this.groups[key];
      if (gr.skill && this.skillLane && this.g.time < this.skillUntil) {
        const hit = id === this.skillLane;
        this.skillLane = null;
        if (hit) {
          this.g.addScore(SCORE.skillShot, el.x, el.y, true);
          this.g.event('skill');
        }
      }
      this.g.addScore(SCORE.rollover, el.x, el.y);
      this.bonus += 2;
      this._groupHit(id);
    }
  }

  /** Ball launched: skill shot window opens */
  launched() { if (this.skillLane) this.skillUntil = this.g.time + 4.5; }

  spinner(el, revs) {
    this.spins += revs;
    this.g.addScore(SCORE.spinner * revs, null, null);
    this.bonus += revs * 0.25;
    if (this.spins >= 30) {
      this.spins -= 30;
      this._lightKickback();
    }
  }

  _orbit(id, el, ball) {
    const g = this.g;
    if (this.jackpotLit && g.multiball) {
      g.addScore(this.jackpot, el.x, el.y, true);
      g.event('jackpot', { n: this.jackpot });
      this.jackpots++;
      this.jackpot += SCORE.jackpotStep;
      return;
    }
    const now = g.time;
    let pts = SCORE.orbit;
    if (this.lastOrbit.id && this.lastOrbit.id !== id && now - this.lastOrbit.t < 3.5) {
      pts += SCORE.combo;
      g.event('combo');
    }
    this.lastOrbit = { id, t: now };
    g.addScore(pts, el.x, el.y);
    this.bonus += 3;
  }

  saucer(el) {
    const g = this.g;
    if (el.id === this.r.mystery) return this._mystery(el);
    this.saucerCount++;
    if (g.multiball && this.jackpotLit) {
      const pts = this.jackpot * 2;
      g.addScore(pts, el.x, el.y, true);
      g.event('superJackpot', { n: pts });
      this.jackpot += SCORE.jackpotStep;
      return 1.4;
    }
    if (this.multiLit && !g.multiball) {
      this.multiLit = false;
      g.startMultiball(MODES.multiball.balls);
      return 2.6;
    }
    if (this.extraLit) {
      this.extraLit = false;
      g.awardExtraBall();
      return 1.8;
    }
    g.addScore(SCORE.saucer, el.x, el.y);
    this.bonus += 4;
    if (this.saucerCount % 3 === 0) { g.startSpinach(); return 1.6; }
    return 1.0;
  }

  _mystery(el) {
    const g = this.g;
    const opts = ['points', 'bonusX', 'kickback', 'save', 'spinach', 'bigPoints'];
    if (this.groupsDone >= 2 && !this.extraLit && Math.random() < 0.12) opts.push('extra');
    const pick = opts[Math.floor(Math.random() * opts.length)];
    g.toast(`m_${pick}`);
    switch (pick) {
      case 'points': g.addScore(25000, el.x, el.y, true); break;
      case 'bigPoints': g.addScore(60000, el.x, el.y, true); break;
      case 'bonusX': this._bonusX(); break;
      case 'kickback': this._lightKickback(); break;
      case 'save': g.giveBallSave(20); break;
      case 'spinach': g.startSpinach(); break;
      case 'extra': this.extraLit = true; break;
      default: break;
    }
    g.sound('mode');
    return 1.3;
  }

  // ==================== gruplar ====================
  _groupHit(id) {
    const key = this.groupOf.get(id);
    if (!key) return;
    const gr = this.groups[key];
    if (gr.lit.has(id)) return;
    gr.lit.add(id);
    if (gr.lit.size < gr.ids.length) return;
    // grup tamam
    this.groupsDone++;
    this.g.addScore(SCORE.groupDone, null, null, true);
    this.g.event('group', { word: gr.letters });
    this._award(gr.award);
    if (gr.drop) gr.resetAt = this.g.time + 1.6;
    else gr.lit.clear();
    if (EXTRA_AT.includes(this.groupsDone)) { this.extraLit = true; this.g.toast('extraLit'); }
  }

  _award(a) {
    switch (a) {
      case 'bonusX': this._bonusX(); break;
      case 'litMulti':
        if (this.g.multiball) { this.jackpot += SCORE.jackpotStep; this.g.toast('jackpotUp'); }
        else { this.multiLit = true; this.g.toast('multiLit'); }
        break;
      case 'spinach': this.g.startSpinach(); break;
      case 'kickback': this._lightKickback(); break;
      default: break;
    }
  }

  _bonusX() {
    if (this.bonusX >= SCORE.bonusMax) { this.g.addScore(25000, null, null, true); return; }
    this.bonusX++;
    this.g.toast('bonusX', { n: this.bonusX });
  }

  _lightKickback() {
    if (!this.kick.L) this.kick.L = true;
    else if (!this.kick.R) this.kick.R = true;
    else { this.g.addScore(10000, null, null); return; }
    this.g.toast('kickLit');
  }

  /** Paletle şerit kaydırma: yanan şerit ışıkları bir yana döner */
  laneChange(dir) {
    for (const gr of Object.values(this.groups)) {
      if (!gr.laneChange || gr.lit.size === 0 || gr.lit.size === gr.ids.length) continue;
      const n = gr.ids.length;
      const next = new Set();
      gr.ids.forEach((id, i) => { if (gr.lit.has(id)) next.add(gr.ids[(i + dir + n) % n]); });
      gr.lit = next;
    }
    if (this.skillLane) {
      const gr = this._skillGroup();
      const i = gr.ids.indexOf(this.skillLane);
      this.skillLane = gr.ids[(i + dir + gr.ids.length) % gr.ids.length];
    }
  }

  update(dt) {
    for (const gr of Object.values(this.groups)) {
      if (gr.resetAt && this.g.time >= gr.resetAt) {
        gr.resetAt = 0;
        gr.lit.clear();
        if (gr.drop) this.g.resetDrops(gr.ids);
      }
    }
  }

  endMultiball() {
    this.jackpotLit = false;
    this.jackpot = Math.max(SCORE.jackpot, Math.round(this.jackpot * 0.5 / 1000) * 1000);
  }

  bonusTotal() { return Math.round(this.bonus) * SCORE.bonusPerHit * 10 * this.bonusX; }

  // ==================== ışıklar ====================
  /** Her karede ışık durumlarını hesaplar (0 sönük, 1 yanık, 2 yanıp söner) */
  lamps(set) {
    const g = this.g, r = this.r;
    for (const gr of Object.values(this.groups)) {
      for (const id of gr.ids) set(`${id}Lamp`, gr.lit.has(id) ? 1 : 0);
    }
    if (this.skillLane && g.time < this.skillUntil) set(`${this.skillLane}Lamp`, 2);
    for (const s of ['L', 'R']) set(`kickLamp${s}`, this.kick[s] ? 1 : 0);
    for (let i = 2; i <= 6; i++) set(`bx${i}`, this.bonusX >= i ? 1 : 0);
    set('shootAgain', g.extraBalls > 0 ? 1 : 0);
    const jp = this.jackpotLit && g.multiball;
    for (const [orb, lamp] of Object.entries(r.orbitArrows || {})) {
      const combo = this.lastOrbit.id && this.lastOrbit.id !== orb && g.time - this.lastOrbit.t < 3.5;
      set(lamp, jp || combo ? 2 : 0);
    }
    for (const lamp of Object.values(r.jackpotLamps || {})) set(lamp, jp ? 2 : 0);
    if (r.centerArrow) set(r.centerArrow, this.multiLit || this.extraLit || jp ? 2 : 0);
    if (r.saucerLamp) set(r.saucerLamp, this.multiLit || this.extraLit ? 2 : g.spinach > 0 ? 1 : 0);
    if (r.mysteryLamp) set(r.mysteryLamp, 2);
    const spinFill = this.spins / 30;
    for (const lamp of Object.values(r.spinners || {})) set(lamp, spinFill > 0.66 ? 2 : spinFill > 0.33 ? 1 : 0);
  }
}
