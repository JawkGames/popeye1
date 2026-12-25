// Arayüz (HTML katmanı): ana menü (masa seçimi), HUD, dokunmatik tuşlar, duraklatma, reklam güçleri,
// top sonu bonusu, oyun bitti, dil penceresi, nasıl oynanır. Düğmeler data-act ile act() içine bağlanır.

import { BOOST_SPECS, TABLES, META } from './config.js';
import { LANGUAGES } from './lang/index.js';
import { ads } from './ads.js';
import { platform } from './platform.js';
import { buildTable } from './table.js';

const $ = (id) => document.getElementById(id);
const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const SPK = '<path d="M3 9v6h4l5 4V5L7 9H3z"/>';
const W1 = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"';
const ICON = {
  sound: [
    svg(`${SPK}<path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" ${W1}/>`),
    svg(`${SPK}<path d="M19.5 6v6.6a2 2 0 1 1-1.5-1.9V6z"/><path d="M14.5 5l8 12" ${W1}/>`),
    svg(`${SPK}<path d="M16 9l5 6M21 9l-5 6" ${W1}/>`),
  ],
  pause: svg('<rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/>'),
  full: svg(`<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" ${W1}/>`),
  bolt: svg('<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>'),
  globe: svg(`<circle cx="12" cy="12" r="9" ${W1}/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" ${W1}/>`),
  film: svg('<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9.2v5.6l5-2.8z" fill="#fff"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5z"/>'),
  close: svg(`<path d="M6 6l12 12M18 6L6 18" ${W1}/>`),
  lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/>'),
  left: svg(`<path d="M15 4l-8 8 8 8" ${W1} stroke-width="3"/>`),
  right: svg(`<path d="M9 4l8 8-8 8" ${W1} stroke-width="3"/>`),
  help: svg(`<circle cx="12" cy="12" r="9" ${W1}/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.6V14" ${W1}/><circle cx="12" cy="17" r="1.2"/>`),
  vib: svg(`<rect x="8" y="3" width="8" height="18" rx="2" ${W1}/><path d="M4 8v8M20 8v8" ${W1}/>`),
  shake: svg(`<path d="M4 12h3l2-5 3 10 2-6 2 3h4" ${W1}/>`),
  ball: svg('<circle cx="12" cy="12" r="8"/>'),
};

// Güç simgeleri (emoji yerine sade SVG)
const BOOST_ICON = {
  save: svg('<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/>'),
  double: svg('<text x="12" y="17" text-anchor="middle" font-size="13" font-weight="900" font-family="Arial Black,sans-serif">x2</text>'),
  kickback: svg(`<path d="M12 21V6M6 11l6-6 6 6" ${W1} stroke-width="3"/>`),
  bigflip: svg('<path d="M3 15l16-6a2.5 2.5 0 1 1 1.5 4.6L4 18z"/>'),
  magnet: svg(`<path d="M6 3v9a6 6 0 0 0 12 0V3" ${W1} stroke-width="4"/>`),
  multi: svg('<circle cx="8" cy="12" r="5"/><circle cx="16" cy="12" r="5" opacity=".7"/>'),
  extra: svg('<circle cx="10" cy="13" r="7"/><path d="M19 3v6M16 6h6" stroke="currentColor" stroke-width="2.4"/>'),
};

export class UI {
  constructor({ save, audio, loc, input, render }) {
    this.save = save;
    this.audio = audio;
    this.loc = loc;
    this.input = input;
    this.render = render;
    this.game = null;
    this.panel = null;
    this.hud = {};
    this.busy = false;
    this.sel = Math.max(0, TABLES.findIndex((t) => t.id === save.data.last));
    this.previews = new Map();   // menü için masa nesneleri
    this.thumbs = new Map();
    this.t = (k, v) => this.loc.t(k, v);
  }

  bind(game) {
    this.game = game;
    $('btnPause').innerHTML = ICON.pause;
    $('btnBoost').innerHTML = ICON.bolt;
    for (const id of ['btnFs', 'btnFsMenu']) $(id).innerHTML = ICON.full;
    $('btnLang').innerHTML = ICON.globe;
    $('btnHelp').innerHTML = ICON.help;
    $('btnVib').innerHTML = ICON.vib;
    $('selPrev').innerHTML = ICON.left;
    $('selNext').innerHTML = ICON.right;
    $('nudgeBtn').innerHTML = ICON.shake;
    $('plungeBtn').innerHTML = `${ICON.ball}<span data-i18n="launch"></span><i id="pullBar"></i>`;
    this.refreshSound();
    this.refreshVib();
    $('credit').textContent = `Jawk Games · v${META.surum}`;

    const on = (id, fn) => $(id).addEventListener('click', () => { this.audio.unlock(); this.audio.play('click', 0.6); fn(); });
    on('btnPlay', () => this.play());
    on('btnHelp', () => this.open('howto'));
    on('btnLang', () => this.open('lang'));
    on('btnSoundMenu', () => this.cycleSound());
    on('btnSound', () => this.cycleSound());
    on('btnVib', () => this.toggleVib());
    on('btnFs', () => this.fullscreen());
    on('btnFsMenu', () => this.fullscreen());
    on('btnPause', () => this.pause());
    on('btnBoost', () => this.openBoosts());
    on('selPrev', () => this.select(-1));
    on('selNext', () => this.select(1));
    on('btnUnlock', () => this.act('unlock'));
    $('modal').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || this.busy) return;
      this.audio.unlock();
      this.audio.play('click', 0.6);
      this.act(b.dataset.act, b.dataset.arg, b.dataset.mode);
    });
    // menüde masayı kaydırarak seçme
    let sx = null;
    $('menu').addEventListener('pointerdown', (e) => { sx = e.target.closest('button') ? null : e.clientX; });
    $('menu').addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 50) this.select(e.clientX < sx ? 1 : -1); sx = null; });

    this.input.onKey = (code) => {
      if (code === 'KeyO') { this.fullscreen(); return true; }
      if (!game.inGame) {
        if (this.panel) { if (code === 'Escape') { this.close(); return true; } return false; }
        if (code === 'ArrowLeft') { this.select(-1); return true; }
        if (code === 'ArrowRight') { this.select(1); return true; }
        if (code === 'Enter' || code === 'Space') { this.play(); return true; }
        return false;
      }
      if (code === 'Escape' || code === 'KeyP') { if (this.panel === 'pause') this.close(); else if (!this.panel) this.pause(); return true; }
      if (code === 'KeyB' && !this.panel) { this.openBoosts(); return true; }
      return false;
    };
    this.applyTexts();
  }

  applyTexts() {
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = this.t(el.dataset.i18n); });
    $('keysHint').textContent = platform.isNativeApp() ? '' : this.t('keys');
    if (this.game && !this.game.inGame) this.refreshSelect();
  }

  // ==================== ortak ====================
  refreshSound() {
    const s = this.audio.soundState;
    $('btnSound').innerHTML = ICON.sound[s];
    $('btnSoundMenu').innerHTML = ICON.sound[s];
  }

  cycleSound() { this.audio.cycleSound(); this.save.touch(); this.refreshSound(); }

  refreshVib() { $('btnVib').classList.toggle('off', !this.save.settings.vibrate); }

  toggleVib() {
    this.save.settings.vibrate = !this.save.settings.vibrate;
    this.save.touch();
    this.refreshVib();
    if (this.save.settings.vibrate) try { navigator.vibrate && navigator.vibrate(30); } catch (_) { /* yok */ }
  }

  /** Tam ekran (yalnız tarayıcıda). Dikey oyun: dikey kalır */
  fullscreen(onlyEnter) {
    if (platform.isNativeApp()) return;
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      if (onlyEnter) return;
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      return;
    }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    const p = req.call(el);
    const lock = () => { try { screen.orientation.lock('portrait').catch(() => {}); } catch (_) { /* desteklenmiyor */ } };
    if (p && p.then) p.then(lock).catch(() => {}); else lock();
  }

  toast(key, vars) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = this.t(key, vars);
    $('toasts').appendChild(el);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => el.remove(), 2200);
  }

  banner(lines, ms = 1600, cls = '') {
    const el = $('banner');
    el.className = cls;
    el.innerHTML = lines.map((l, i) => `<div class="b${i}">${l}</div>`).join('');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(this._bt);
    this._bt = setTimeout(() => el.classList.add('hidden'), ms);
  }

  // ==================== menü ====================
  _preview(id) {
    if (!this.previews.has(id)) this.previews.set(id, buildTable(id));
    return this.previews.get(id);
  }

  get selId() { return TABLES[this.sel].id; }

  menuTable() { return this._preview(this.selId); }

  select(d) {
    this.sel = (this.sel + d + TABLES.length) % TABLES.length;
    this.audio.play('flipper', 0.4);
    this.refreshSelect();
  }

  refreshSelect() {
    const spec = TABLES[this.sel], id = spec.id;
    const unlocked = this.save.isUnlocked(id);
    $('selName').textContent = this.t(`tb.${id}.0`);
    $('selDesc').textContent = this.t(`tb.${id}.1`);
    $('selBest').textContent = `${this.t('best')} ${this.save.hi(id).toLocaleString('en-US')}`;
    $('selDots').innerHTML = TABLES.map((t, i) => `<i class="${i === this.sel ? 'cur' : ''}${this.save.isUnlocked(t.id) ? '' : ' lk'}"></i>`).join('');
    $('btnPlay').classList.toggle('hidden', !unlocked);
    $('lockBox').classList.toggle('hidden', unlocked);
    if (!unlocked) {
      const prev = TABLES[this.sel - 1];
      $('lockText').textContent = this.t('unlockAt', { n: spec.unlock.toLocaleString('en-US'), t: this.t(`tb.${prev.id}.0`) });
    }
  }

  play() {
    if (!this.save.isUnlocked(this.selId)) return;
    if (!platform.isNativeApp() && matchMedia('(pointer: coarse)').matches) this.fullscreen(true);
    this.startTable(this.selId);
  }

  async startTable(id) {
    this.busy = true;
    await ads.maybeInterstitial();
    this.busy = false;
    this.save.setLast(id);
    this.close(true);
    this.game.start(id);
  }

  showMenu() {
    this.close(true);
    this.input.enabled = false;
    this.input.reset();
    $('hud').classList.add('hidden');
    $('touch').classList.add('hidden');
    $('banner').classList.add('hidden');
    $('bonus').classList.add('hidden');
    $('menu').classList.remove('hidden');
    this.game.toMenu();
    this.refreshSelect();
    this.audio.music('menu');
  }

  onGameStart(g) {
    this.close(true);
    this.input.enabled = true;
    this.input.reset();
    $('menu').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('touch').classList.remove('hidden');
    this.hud = {};
    this.banner([this.t(`tb.${g.tableId}.0`), this.t('ballN', { n: 1 })], 1700);
  }

  ballBanner(g) { this.banner([this.t('ballN', { n: g.ballNo })], 1300); }

  updateHud(g) {
    const h = this.hud;
    if (h.score !== g.score) { h.score = g.score; $('hudScore').textContent = g.score.toLocaleString('en-US'); }
    const best = Math.max(this.save.hi(g.tableId), g.score);
    if (h.best !== best) { h.best = best; $('hudBest').textContent = `${this.t('best')} ${best.toLocaleString('en-US')}`; }
    const balls = `${g.ballNo}/${g.ballsTotal}${g.extraBalls ? '+' : ''}`;
    if (h.balls !== balls) {
      h.balls = balls;
      $('hudBall').innerHTML = `<span>${this.t('ball')}</span><b>${balls}</b>`;
    }
    // durum çipleri: ıspanak, çoklu top, top kurtarma, reklam güçleri
    const chips = [];
    if (g.spinach > 0) chips.push(['spin', `🥬 ${Math.ceil(g.spinach)}`]);
    if (g.multiball) chips.push(['multi', `${this.t('multi')}`]);
    if (g.ballSave > 0 && g.ballSaveArmed) chips.push(['save', `${this.t('chipSave')} ${Math.ceil(g.ballSave)}`]);
    for (const [k, v] of Object.entries(g.boosts)) chips.push(['boost', `${BOOST_ICON[k] || ''}<span>${v === Infinity ? '∞' : Math.ceil(v)}</span>`]);
    const sig = chips.map((c) => c[1]).join('|');
    if (h.chips !== sig) { h.chips = sig; $('hudChips').innerHTML = chips.map(([k, v]) => `<div class="chip c-${k}">${v}</div>`).join(''); }
    // fırlatma düğmesi yalnız top kanaldayken
    const ready = Boolean(g.ballInLane) && g.state === 'play';
    if (h.ready !== ready) { h.ready = ready; $('plungeBtn').classList.toggle('ready', ready); }
    const pull = Math.round(g.pull * 100);
    if (h.pull !== pull) { h.pull = pull; $('pullBar').style.height = `${pull}%`; }
  }

  // ==================== bonus ====================
  showBonus(a) {
    $('bonus').classList.remove('hidden');
    $('bonusX').textContent = a.x > 1 ? `× ${a.x}` : '';
    $('bonusVal').textContent = '0';
    $('bonusTitle').textContent = this.t(this.game.tilted ? 'tilted' : 'bonus');
  }

  updateBonus(a) {
    const v = Math.round(a.shown).toLocaleString('en-US');
    if (this._bv !== v) { this._bv = v; $('bonusVal').textContent = v; }
  }

  hideBonus() { $('bonus').classList.add('hidden'); }

  // ==================== olaylar ====================
  event(name, vars) {
    const t = this.t;
    switch (name) {
      case 'multiball': this.banner([t('ev.multiball'), t('ev.multiballSub')], 2200, 'big'); break;
      case 'jackpot': this.banner([t('ev.jackpot'), (vars.n || 0).toLocaleString('en-US')], 1800, 'big gold'); break;
      case 'superJackpot': this.banner([t('ev.superJackpot'), (vars.n || 0).toLocaleString('en-US')], 2200, 'big gold'); break;
      case 'spinach': this.banner([t('ev.spinach'), t('ev.spinachSub')], 2000, 'big green'); break;
      case 'extraBall': this.banner([t('ev.extraBall')], 1800, 'big'); break;
      case 'shootAgain': this.banner([t('ev.shootAgain')], 1500); break;
      case 'saved': this.banner([t('ev.saved')], 1300); break;
      case 'tilt': this.banner([t('ev.tilt')], 2200, 'big red'); break;
      case 'tiltWarn': this.banner([t('ev.tiltWarn')], 1100, 'red'); break;
      case 'skill': this.banner([t('ev.skill')], 1500, 'gold'); break;
      case 'combo': this.toast('ev.combo'); break;
      case 'group': this.banner([t('ev.group', { w: vars.word })], 1400); break;
      default: break;
    }
  }

  // ==================== pencereler ====================
  open(name, html) {
    this.panel = name;
    const body = html || this[`_${name}`]();
    $('panel').className = `panel p-${name}`;
    $('panel').innerHTML = body;
    $('modal').classList.remove('hidden');
    if (this.game.inGame) { this.game.paused = true; this.input.reset(); }
  }

  close(silent) {
    if (!this.panel && silent) return;
    this.panel = null;
    $('modal').classList.add('hidden');
    $('panel').innerHTML = '';
    if (this.game && this.game.inGame && this.game.state !== 'over') this.game.paused = false;
  }

  pause() {
    const g = this.game;
    if (!g.inGame || this.panel || g.state === 'over') return;
    this.open('pause');
  }

  openBoosts() {
    const g = this.game;
    if (!g.inGame || this.panel || g.state !== 'play') return;
    this.open('boosts');
  }

  _head(title, closable = true) {
    return `<div class="head"><h2>${title}</h2>${closable ? `<button class="ico x" data-act="close">${ICON.close}</button>` : ''}</div>`;
  }

  _pause() {
    const t = this.t;
    return `${this._head(t('paused'), false)}
      <div class="stack">
        <button class="btn big" data-act="close">${t('resume')}</button>
        <button class="btn" data-act="restart">${t('restart')}</button>
        <button class="btn" data-act="howto">${t('howto')}</button>
        <button class="btn ghost" data-act="menu">${t('menu')}</button>
      </div>`;
  }

  _boosts() {
    const t = this.t, g = this.game;
    const cards = Object.keys(BOOST_SPECS).map((id) => {
      const spec = BOOST_SPECS[id], a = g.boosts[id];
      const state = a !== undefined ? `<span class="on">${t('active')} · ${a === Infinity ? t('forBall') : t('secs', { n: Math.ceil(a) })}</span>` : '';
      const btns = spec.instant
        ? `<button class="btn ad" data-act="boost" data-arg="${id}" data-mode="long">${ICON.film}<span>${t('now')}</span></button>`
        : `<button class="btn ad" data-act="boost" data-arg="${id}" data-mode="long">${ICON.film}<span>${t('forBall')}</span></button>
           <button class="btn ad short" data-act="boost" data-arg="${id}" data-mode="short">${ICON.play}<span>${t('secs', { n: spec.short })}</span></button>`;
      return `<div class="card${a !== undefined ? ' active' : ''}"><div class="bi">${BOOST_ICON[id]}</div>
        <div class="info"><b>${t(`b.${id}.0`)}</b><p>${t(`b.${id}.1`)}</p>${state}</div><div class="acts">${btns}</div></div>`;
    }).join('');
    return `${this._head(t('boosts'))}<p class="hint">${ICON.film} ${t('adLong')} · ${ICON.play} ${t('adShort')}</p><div class="cards">${cards}</div>`;
  }

  _howto() {
    const t = this.t;
    const items = t('h');
    const list = Array.isArray(items) ? items : [];
    return `${this._head(t('howto'))}<ol class="how">${list.map((s, i) => `<li><i>${i + 1}</i><span>${s}</span></li>`).join('')}</ol>${platform.isNativeApp() ? '' : `<p class="keys">${t('keys')}</p>`}`;
  }

  _lang() {
    const cur = this.loc.lang;
    return `${this._head(this.t('language'))}<div class="langs">${LANGUAGES.map((l) => `<button class="lang${l.code === cur ? ' cur' : ''}" data-act="lang" data-arg="${l.code}"><i>${l.flag}</i>${l.name}</button>`).join('')}</div>`;
  }

  showGameOver(g, record) {
    const t = this.t;
    this.input.reset();
    const nu = this.save.newlyUnlocked;
    this.save.newlyUnlocked = null;
    const canCont = g.continues < 2;
    this.open('over', `${this._head(t('gameover'), false)}
      <div class="sub">${record ? `<b class="rec">${t('newRecord')}</b>` : ''}</div>
      <div class="rows"><div><span>${t('score')}</span><b id="ovScore">${g.score.toLocaleString('en-US')}</b></div>
        <div><span>${t('best')}</span><b>${this.save.hi(g.tableId).toLocaleString('en-US')}</b></div></div>
      ${nu ? `<p class="unl">${t('unlocked', { t: t(`tb.${nu}.0`) })}</p>` : ''}
      <div class="stack">
        ${canCont ? `<button class="btn ad big" data-act="contLong">${ICON.film}<span>${t('contLong')}</span><small>${t('adLong')}</small></button>
        <button class="btn ad short" data-act="contShort">${ICON.play}<span>${t('contShort')}</span><small>${t('adShort')}</small></button>` : ''}
        ${g.score > 0 ? `<button class="btn ad" data-act="x2">${ICON.film}<span>${t('x2')}</span><small>${t('adLong')}</small></button>` : ''}
        <button class="btn${canCont ? '' : ' big'}" data-act="again">${t('playAgain')}</button>
        <button class="btn ghost" data-act="menu">${t('menu')}</button>
      </div>`);
  }

  // ==================== düğme eylemleri ====================
  async reward(long) {
    this.busy = true;
    $('modal').classList.add('busy');
    const ok = await (long ? ads.showRewarded() : ads.showRewardedInterstitial());
    this.busy = false;
    $('modal').classList.remove('busy');
    if (!ok) this.toast('adFail');
    return ok;
  }

  async act(name, arg, mode) {
    const g = this.game;
    switch (name) {
      case 'close': this.close(); break;
      case 'menu': this.showMenu(); break;
      case 'howto': this.open('howto'); break;
      case 'restart': this.close(true); this.startTable(g.tableId); break;
      case 'again': this.close(true); this.startTable(g.tableId); break;
      case 'lang':
        if (await this.loc.setLanguage(arg)) { this.save.settings.lang = arg; this.save.touch(); this.applyTexts(); this.hud = {}; }
        this.close();
        break;
      case 'boost':
        if (await this.reward(mode === 'long')) {
          g.grantBoost(arg, mode === 'long');
          this.toast('got', { x: this.t(`b.${arg}.0`) });
          this.close();
        } else if (this.panel === 'boosts') this.open('boosts');
        break;
      case 'contLong': if (await this.reward(true)) { this.close(true); g.continueGame(true); } break;
      case 'contShort': if (await this.reward(false)) { this.close(true); g.continueGame(false); } break;
      case 'x2':
        if (await this.reward(true)) {
          g.doubleScore();
          const b = $('panel').querySelector('[data-act="x2"]');
          if (b) b.remove();
          $('ovScore').textContent = g.score.toLocaleString('en-US');
          if (this.save.newlyUnlocked) { this.toast('unlocked', { t: this.t(`tb.${this.save.newlyUnlocked}.0`) }); this.save.newlyUnlocked = null; }
        }
        break;
      case 'unlock':
        if (await this.reward(true)) { this.save.unlock(this.selId); this.audio.play('unlock'); this.refreshSelect(); }
        break;
      default: break;
    }
  }
}
