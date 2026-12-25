// Ses: assets/sounds içindeki OGG efektler (SFX Kit, CC0) + kodla çalınan özgün müzikler (adım sıralayıcı).
// Ses düğmesi: 1. dokunuş müziği kapatır, 2. dokunuş efektleri de kapatır, 3. dokunuş hepsini açar.

const SOUNDS = ['flipper', 'flipdown', 'bumper', 'sling', 'rubber', 'metal', 'target', 'drop', 'rollover', 'spinner', 'saucer',
  'eject', 'launch', 'pull', 'drain', 'save', 'multiball', 'jackpot', 'shine', 'extraball', 'tick', 'mode', 'tiltwarn', 'tilt',
  'gameover', 'record', 'click', 'coin', 'lane', 'nudge', 'kick', 'unlock', 'gate'];

// Özgün ezgiler (kodla çalınır). lead: sekizlik notalar (MIDI, 0 = sus), bass: dörtlük notalar.
// Her masanın kendi deniz havası, çoklu top ve ıspanak gücünde hızlı parçalar.
const TUNES = {
  menu: { bpm: 112,
    lead: [67, 0, 72, 74, 76, 0, 74, 72, 69, 0, 72, 0, 67, 0, 0, 0, 65, 0, 69, 72, 74, 72, 69, 65, 67, 0, 71, 74, 72, 0, 0, 0],
    bass: [48, 55, 52, 55, 53, 60, 57, 60, 50, 57, 53, 57, 55, 62, 59, 55] },
  harbor: { bpm: 132,
    lead: [72, 76, 79, 76, 81, 79, 76, 72, 74, 77, 81, 77, 79, 0, 76, 0, 72, 76, 79, 84, 83, 79, 76, 74, 72, 74, 76, 77, 79, 0, 0, 0],
    bass: [48, 55, 48, 55, 50, 57, 55, 50, 48, 55, 52, 55, 53, 50, 43, 48] },
  ship: { bpm: 124,
    lead: [69, 0, 69, 72, 76, 0, 74, 72, 71, 0, 71, 74, 77, 0, 76, 74, 72, 0, 72, 76, 79, 77, 76, 74, 72, 71, 69, 68, 69, 0, 0, 0],
    bass: [45, 52, 45, 52, 47, 52, 44, 52, 45, 52, 48, 52, 50, 47, 40, 45] },
  storm: { bpm: 140,
    lead: [62, 65, 69, 0, 70, 69, 65, 62, 61, 64, 69, 0, 67, 65, 64, 61, 62, 65, 69, 74, 73, 70, 69, 67, 65, 64, 62, 61, 62, 0, 0, 0],
    bass: [38, 45, 38, 45, 46, 41, 46, 41, 45, 40, 45, 40, 43, 38, 33, 38] },
  multiball: { bpm: 168,
    lead: [76, 79, 84, 79, 76, 79, 84, 88, 86, 83, 79, 83, 86, 0, 83, 0, 77, 81, 84, 81, 77, 81, 84, 89, 88, 84, 79, 84, 88, 0, 91, 0],
    bass: [52, 59, 52, 59, 55, 62, 55, 62, 53, 60, 53, 60, 55, 62, 43, 55] },
  spinach: { bpm: 156,
    lead: [79, 0, 79, 81, 83, 0, 83, 84, 86, 0, 84, 83, 81, 0, 79, 0, 76, 0, 76, 79, 81, 0, 81, 83, 84, 83, 81, 79, 81, 0, 0, 0],
    bass: [43, 50, 43, 50, 48, 55, 48, 55, 45, 52, 45, 52, 50, 57, 38, 50] },
};

const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.raw = new Map();
    this.buffers = new Map();
    this.track = null;
    this.tempo = 1;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.hidden = false;
  }

  /** Efekt dosyalarını indirir; her dosyada onProgress(0..1) çağrılır */
  async preload(onProgress) {
    let done = 0;
    await Promise.all(SOUNDS.map(async (name) => {
      try {
        const res = await fetch(`./assets/sounds/${name}.ogg`);
        if (res.ok) this.raw.set(name, await res.arrayBuffer());
      } catch (_) { /* ses inemezse oyun sessiz devam eder */ }
      done++;
      if (onProgress) onProgress(done / SOUNDS.length);
    }));
    if (this.ctx) this._decode();
  }

  _decode() {
    for (const [name, ab] of this.raw) {
      if (this.buffers.has(name)) continue;
      this.buffers.set(name, null);
      try {
        this.ctx.decodeAudioData(ab.slice(0), (buf) => this.buffers.set(name, buf), () => {});
      } catch (_) { /* yok say */ }
    }
  }

  /** İlk dokunuşta ses motorunu açar */
  unlock() {
    if (this.hidden) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.applyVolumes();
      this._decode();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.track && !this.timer) this._start();
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.sfxGain.gain.value = this.settings.muted ? 0 : 0.9;
    this.musicGain.gain.value = this.settings.muted || this.settings.musicOff ? 0 : 0.42;
  }

  /** 0 = hepsi açık, 1 = müzik kapalı, 2 = hepsi kapalı */
  get soundState() { return this.settings.muted ? 2 : this.settings.musicOff ? 1 : 0; }

  cycleSound() {
    const s = (this.soundState + 1) % 3;
    this.settings.musicOff = s >= 1;
    this.settings.muted = s === 2;
    this.applyVolumes();
    return s;
  }

  setBackground(hidden) {
    this.hidden = hidden;
    if (!this.ctx) return;
    try { if (hidden) this.ctx.suspend(); else this.ctx.resume(); } catch (_) { /* yok say */ }
  }

  play(name, vol = 1, rate = 1) {
    if (!this.ctx || this.settings.muted || this.hidden) return;
    const buf = this.buffers.get(name);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  // ---------- müzik ----------
  music(key, tempo = 1) {
    if (this.track === key && this.timer) { this.tempo = tempo; return; }
    this.stopMusic();
    this.track = key;
    this.tempo = tempo;
    this.step = 0;
    if (this.ctx) this._start();
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.track = null;
  }


  _start() {
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = setInterval(() => this._tick(), 50);
  }

  _tick() {
    const tune = TUNES[this.track], ctx = this.ctx;
    if (!tune || !ctx || ctx.state !== 'running') return;
    const stepDur = 60 / (tune.bpm * this.tempo) / 2;
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.02;
    while (this.nextTime < ctx.currentTime + 0.14) {
      const i = this.step % tune.lead.length;
      if (tune.lead[i]) this._note(tune.lead[i], this.nextTime, stepDur * 0.9, 'square', 0.085);
      if (i % 2 === 0 && tune.bass[(i / 2) % tune.bass.length]) this._note(tune.bass[(i / 2) % tune.bass.length], this.nextTime, stepDur * 1.7, 'triangle', 0.2);
      if (i % 4 === 2) this._hat(this.nextTime);
      this.step++;
      this.nextTime += stepDur;
    }
  }

  _note(midi, at, dur, type, vol) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq(midi);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(at);
    o.stop(at + dur + 0.02);
  }

  _hat(at) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1800, at);
    o.frequency.exponentialRampToValueAtTime(300, at + 0.04);
    g.gain.setValueAtTime(0.03, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(at);
    o.stop(at + 0.06);
  }
}
