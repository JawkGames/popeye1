// Popeye Pinball — tüm sabitler tek merkezde.
// Yeni masa = js/tables/ içinde yeni dosya + TABLES listesine bir satır. Yeni güç = BOOST_SPECS'e bir kayıt.
// Fizik, puan ve kurallar bu tabloları okur; başka yerde sayı değiştirmek gerekmez.

import { deviceLanguage } from './lang/index.js';

// Oyun sürümü (her değişiklikte artırılır; Android sürüm adı da buradan okunur)
export const META = { surum: '1.0.0', ad: 'Popeye Pinball' };

// ==================== REKLAM (AdMob) ====================
export const AD_CONFIG = {
  appId: 'ca-app-pub-7983529419004158~2571733417',
  interstitialId: 'ca-app-pub-7983529419004158/4703072733',          // geçiş
  rewardedInterstitialId: 'ca-app-pub-7983529419004158/6151885773',  // ödüllü geçiş (kısa)
  rewardedId: 'ca-app-pub-7983529419004158/8315014687',              // ödüllü (uzun)
  isTestMode: false,
  interstitialCooldown: 90, // iki geçiş reklamı arası en az (sn)
  afterRewardQuiet: 60,     // ödüllü reklamdan sonra geçiş reklamı çıkmayan süre (sn)
};

// ==================== MASA / FİZİK ====================
// Dünya birimi: masa 100 birim genişliğinde, 180 birim boyunda. y aşağı doğru artar.
export const TABLE_W = 100;
export const TABLE_H = 180;
export const FIXED_DT = 1 / 120;

export const PHYS = {
  gravity: 385,        // birim/sn² (masanın eğimi)
  ballR: 2.55,
  maxSpeed: 980,
  maxSub: 14,          // bir adımda en çok alt adım (hızlı topta tünelleme olmasın)
  subStep: 0.9,        // alt adımda en çok kaç birim yol (top yarıçapının ~üçte biri)
  wallRest: 0.42,      // metal / ahşap duvar sekmesi
  rubberRest: 0.72,    // lastik
  flipperRest: 0.28,
  friction: 0.012,     // teğet sürtünme (çarpışmada)
  roll: 0.9993,        // her alt adımda hız kaybı (yuvarlanma)
};

export const FLIPPER = {
  len: 15.2,
  r1: 2.25,            // dönme noktası yarıçapı
  r2: 1.25,            // uç yarıçapı
  rest: 0.5,           // dinlenme açısı (rad, yatayın altında)
  up: -0.5,            // kalkık açı (rad, yatayın üstünde)
  upSpeed: 27,         // rad/sn
  downSpeed: 15,
  bigLen: 18.5,        // "Dev Kol" gücüyle uzunluk
};

export const PLUNGER = { minV: 210, maxV: 470, pullTime: 0.9, autoV: 440 };

export const BUMPER = { kick: 300, flash: 0.14 };
export const SLING = { kick: 245, minHit: 20 };
export const KICKBACK = { v: 520 };

export const BALL = {
  perGame: 3,
  saveTime: 12,        // her topun ilk saniyelerinde top kurtarma
  maxBalls: 4,
};

export const TILT = { warnings: 2, decay: 0.5, nudgeAmount: 1.0, threshold: 2.6, nudgeV: 60 };

// ==================== PUANLAR ====================
export const SCORE = {
  bumper: 300, bumperStep: 150, bumperEvery: 25, bumperMax: 1500,
  sling: 50, rubber: 10, rollover: 1000, inlane: 500, outlane: 2500,
  target: 750, drop: 1000, spinner: 120, saucer: 5000, orbit: 3500, combo: 5000,
  groupDone: 15000, skillShot: 25000, superSkill: 75000,
  jackpot: 100000, jackpotStep: 50000, superJackpot: 500000,
  extraBall: 50000, spinachMul: 2,
  bonusPerHit: 25, bonusMax: 6,
};

export const MODES = {
  spinach: { time: 25, mul: 2 },        // Ispanak Gücü: puanlar 2 kat + top kurtarma
  multiball: { balls: 2, save: 15 },
};

// ==================== REKLAM GÜÇLERİ ====================
// long: uzun ödüllü reklamla bu top boyunca · short: kısa ödüllü geçişle `short` saniye · instant: anında
export const BOOST_SPECS = {
  save:     { short: 45 },               // top kurtarma
  double:   { short: 40 },               // puan 2 kat
  kickback: { short: 60 },               // iki dış şeritte de geri tepme
  bigflip:  { short: 40 },               // dev kollar
  magnet:   { short: 40 },               // orta boşluktan düşen topu bir kez kurtarır (mıknatıs)
  multi:    { instant: true },           // hemen çoklu top
  extra:    { instant: true },           // +1 top
};

// ==================== MASALAR ====================
// unlock: bir önceki masada bu skora ulaşınca açılır (ya da uzun reklamla)
export const TABLES = [
  { id: 'harbor', unlock: 0 },
  { id: 'ship', unlock: 400000 },
  { id: 'storm', unlock: 750000 },
];

export const DEFAULT_SETTINGS = {
  lang: deviceLanguage(),
  musicOff: false,
  muted: false,
  vibrate: true,
};
