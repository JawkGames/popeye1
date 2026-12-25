// Kayıt (localStorage): ayarlar, masa rekorları, açılan masalar.

import { DEFAULT_SETTINGS, TABLES } from './config.js';

const KEY = 'popeyepinball.v1';

export class Save {
  constructor() {
    this.data = { settings: { ...DEFAULT_SETTINGS }, hi: {}, unlocked: [TABLES[0].id], last: TABLES[0].id, plays: 0 };
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && typeof raw === 'object') {
        Object.assign(this.data, raw);
        this.data.settings = { ...DEFAULT_SETTINGS, ...(raw.settings || {}) };
      }
    } catch (_) { /* bozuk kayıt: varsayılanlarla devam */ }
    this._timer = null;
  }

  get settings() { return this.data.settings; }

  touch() {
    if (this._timer) return;
    this._timer = setTimeout(() => { this._timer = null; this.flush(); }, 400);
  }

  flush() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (_) { /* depolama kapalı */ }
  }

  hi(table) { return this.data.hi[table] || 0; }

  /** Rekor kırıldıysa true; ayrıca eşiği geçen masanın sonrakini açar */
  setHiScore(table, score) {
    let rec = false;
    if (score > this.hi(table)) { this.data.hi[table] = score; rec = true; }
    const i = TABLES.findIndex((t) => t.id === table);
    const next = TABLES[i + 1];
    if (next && score >= next.unlock && !this.isUnlocked(next.id)) { this.data.unlocked.push(next.id); this.newlyUnlocked = next.id; }
    this.touch();
    return rec;
  }

  isUnlocked(id) { return this.data.unlocked.includes(id); }

  unlock(id) { if (!this.isUnlocked(id)) { this.data.unlocked.push(id); this.touch(); } }

  setLast(id) { this.data.last = id; this.data.plays++; this.touch(); }
}
