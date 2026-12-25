// Girdi: klavye ve dokunmatik. Ekranın sol yarısı sol palet, sağ yarısı sağ palet (çoklu dokunuş);
// köşelerde görünür palet düğmeleri, top atış kanalındayken "fırlat" düğmesi (basılı tut = yay gerilir), dürtme düğmesi.
// Dokunmatik düğmeler bilgisayarda / tarayıcıda da görünür ve fareyle de çalışır.

const KEYS = {
  left: new Set(['ArrowLeft', 'KeyZ', 'KeyA', 'ShiftLeft', 'ControlLeft']),
  right: new Set(['ArrowRight', 'Slash', 'KeyM', 'KeyL', 'ShiftRight', 'ControlRight']),
  plunger: new Set(['Space', 'ArrowDown', 'Enter', 'KeyS']),
  nudge: new Set(['ArrowUp', 'KeyN', 'KeyX', 'KeyW']),
};

export class Input {
  constructor() {
    this.keys = { left: false, right: false, plunger: false };
    this.touch = { left: new Set(), right: new Set(), plunger: new Set() };
    this.nudgePressed = false;
    this.onKey = null;     // (code) => bool : oyun dışı kısayollar
    this.enabled = false;  // yalnız oyundayken
    window.addEventListener('keydown', (e) => this._key(e, true));
    window.addEventListener('keyup', (e) => this._key(e, false));
    window.addEventListener('blur', () => this.reset());
  }

  get left() { return this.keys.left || this.touch.left.size > 0; }
  get right() { return this.keys.right || this.touch.right.size > 0; }
  get plungerHeld() { return this.keys.plunger || this.touch.plunger.size > 0; }

  reset() {
    this.keys.left = this.keys.right = this.keys.plunger = false;
    for (const s of Object.values(this.touch)) s.clear();
    this.nudgePressed = false;
    this._paint();
  }

  endFrame() { this.nudgePressed = false; }

  _key(e, down) {
    const tag = e.target && e.target.tagName;
    if (this.onKey && down && !e.repeat && this.onKey(e.code)) { e.preventDefault(); return; }
    if (!this.enabled) return;
    for (const [act, set] of Object.entries(KEYS)) {
      if (!set.has(e.code)) continue;
      if (act === 'plunger' && e.code === 'Enter' && /BUTTON|INPUT/.test(tag)) return;
      if (act === 'nudge') { if (down && !e.repeat) this.nudgePressed = true; }
      else this.keys[act] = down;
      e.preventDefault();
      this._paint();
      return;
    }
  }

  /** Dokunmatik öğeleri bağlar */
  attach({ zoneL, zoneR, btnL, btnR, plunger, nudge }) {
    this.els = { btnL, btnR, plunger };
    const opt = { passive: false };
    const hold = (el, set) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        set.add(e.pointerId);
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* yok say */ }
        this._paint();
      }, opt);
      const up = (e) => { if (set.delete(e.pointerId)) this._paint(); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    };
    hold(zoneL, this.touch.left);
    hold(zoneR, this.touch.right);
    hold(btnL, this.touch.left);
    hold(btnR, this.touch.right);
    hold(plunger, this.touch.plunger);
    nudge.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.nudgePressed = true; }, opt);
  }

  _paint() {
    if (!this.els) return;
    this.els.btnL.classList.toggle('on', this.left);
    this.els.btnR.classList.toggle('on', this.right);
    this.els.plunger.classList.toggle('on', this.plungerHeld);
  }
}
