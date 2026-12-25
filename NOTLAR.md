# Popeye Pinball — notlar

## Oyun
- Dikey ekran langırt. Masa 100 × 180 birim (`TABLE_W`, `TABLE_H`), fizik 120 Hz sabit adım, hızlı topta alt adımlar (`PHYS`).
- 3 masa (`TABLES`): **Sweethaven Limanı** (açık), **Gemi Güvertesi** (Liman'da 400.000 puan ya da uzun reklamla açılır), **Fırtına Feneri** (Gemi'de 750.000 ya da uzun reklam).
- Her oyun 3 top. Her topun ilk 12 saniyesi top kurtarma (`BALL.saveTime`).
- Kurallar (`rules.js`):
  - Üst şeritler (SPIN / AHOY / SOS): hepsi yanınca bonus çarpanı +1 (en çok 6x). Paletler yanan şeritleri kaydırır. Atışta yanıp sönen şerit = ustalık atışı (25.000).
  - OLIVE düşen hedefleri: hepsi düşünce çoklu top yanar → deliğe atınca 2 toplu çoklu top; çoklu topta yörüngeler jackpot (100.000, her biri +50.000), delik süper jackpot (2 kat).
  - Yeşil hedefler (POP / PIPE): Ispanak Gücü — 25 sn puanlar 2 kat, paletler yeşil parlar, top kurtarma açık.
  - Liman'da SEA hedefleri ve tüm masalarda döner kanat (30 tur): dış şerit geri tepmesini yakar.
  - Deliğe her 3. girişte Ispanak Gücü. 4, 10, 18, 28 grup tamamlanınca ekstra top yanar (deliğe at).
  - Fırtına Feneri'nde gizemli sandık: rastgele puan / bonus çarpanı / geri tepme / top kurtarma / ıspanak / (nadiren) ekstra top.
  - Tamponlar her 25 vuruşta +150 değer kazanır (en çok 1.500). Yörüngeler arası 3,5 sn içinde kombo +5.000.
  - Dürtme: masayı sallar; çok sık dürtmek 2 uyarıdan sonra TILT (top bonussuz düşer).
- Kontroller: ekranın sol yarısı / sağ yarısı paletler (köşelerde görünür düğmeler), FIRLAT basılı tut-bırak, ortada dürtme düğmesi. Klavye: ← Z sol, → M sağ, Boşluk / ↓ fırlat, ↑ / N dürt, O tam ekran, Esc / P duraklat, B güçler.

## Reklam
- Kimlikler `AD_CONFIG` (AdMob, mesmeserdal hesabı, uygulama "Popeye Pinball" `~2571733417`): geçiş `/4703072733`, ödüllü `/8315014687`, ödüllü geçiş `/6151885773`.
- Geçiş: masaya başlarken (en az 90 sn arayla, ödüllüden sonra 60 sn sessiz).
- Güç menüsü (şimşek / B): uzun ödüllü = bu top boyunca, kısa ödüllü geçiş = `BOOST_SPECS.short` sn. Çoklu top ve ekstra top anında.
- Oyun bitti: uzun reklam = +1 top ve 20 sn top kurtarma, kısa reklam = +1 top (oyun başına 2 devam), uzun reklam = skoru 2 katla.
- Kilitli masa: uzun reklamla hemen açılır. Tarayıcıda reklam yerine "TEST" perdesi çıkar, ödül hemen verilir.

## Sesler (hepsi CC0 — https://github.com/wyzowl/sfx-kit, OGG'ye çevrildi)
| Dosya | Kaynak ses |
|---|---|
| flipper.ogg | mechanical-switch-heavy |
| flipdown.ogg | click-rocker-soft |
| bumper.ogg | impact-medium-hard |
| sling.ogg | impact-medium-firm |
| rubber.ogg | impact-light-soft |
| metal.ogg | impact-light-hard |
| target.ogg | click-latch-firm |
| drop.ogg | mechanical-latch-light |
| rollover.ogg | tone-ding-high |
| spinner.ogg | click-hover-firm |
| saucer.ogg | impact-heavy-soft |
| eject.ogg | whoosh-fast-hard |
| launch.ogg | move-spring |
| pull.ogg | mechanical-ratchet-heavy |
| drain.ogg | notification-failure-fall |
| save.ogg | notification-attention-clear |
| multiball.ogg | celebration-popper |
| jackpot.ogg | notification-success-flourish |
| shine.ogg | shimmer-short-bright |
| extraball.ogg | notification-success-chime |
| tick.ogg | click-tap-firm |
| mode.ogg | notification-success-sparkle |
| tiltwarn.ogg | notification-alert-clear |
| tilt.ogg | notification-failure-thud |
| gameover.ogg | notification-failure-low |
| record.ogg | celebration-fireworks |
| click.ogg | click-button-medium |
| coin.ogg | money-coin-drop |
| lane.ogg | notification-success-ding-ding |
| nudge.ogg | impact-heavy-soft |
| kick.ogg | impact-heavy-hard |
| unlock.ogg | notification-success-fanfare |
| gate.ogg | click-toggle-soft |

## Sürümler
- v1.0.0: İlk sürüm — 3 masa, fizik, kurallar, 16 dil, AdMob, kodla çizilmiş masa resimleri, Popeye / Olive, kapak ve ikonlar.
