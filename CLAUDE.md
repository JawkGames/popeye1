# Popeye Pinball – çalışma notları

Dikey (portrait) mobil langırt oyunu. Saf JavaScript ES modülleri + Canvas 2D; tüm görseller kodla çizilir. Son ürün Android AAB + APK; tarayıcı sürümü yalnız test içindir. Paket `com.jawk.popeyepinball`.

## Kurallar
- Her değişiklikte `js/config.js` → `META.surum` artırılır (Android sürüm adı buradan okunur) ve `NOTLAR.md` sürüm geçmişine bir satır yazılır.
- Kontrol: tüm js için `node --check`. Masa yerleşimi değişirse `node tools/onizle.mjs <masa> /tmp/x.png` ile PNG'ye bakılır (`NAPI_CANVAS` = @napi-rs/canvas yolu).
- Push'tan sonra commit'e sabit test linki verilir: `https://raw.githack.com/JawkGames/<repo>/<commit>/index.html`.
- Android derlemesi yalnız kullanıcı isteyince: `mobil` dalına gönderim (`.github/workflows/derle.yml`, `scripts/hazirla.js`). Dikey ekran (`sensorPortrait`), tam ekran, ekran açık kalır, titreşim izni, R8, donanım özellikleri `required=false`.
- AdMob kimlikleri yalnız `js/config.js` → `AD_CONFIG` (mesmeserdal hesabı, uygulama "Popeye Pinball"). Test kimliği kullanılmaz.

## Yapı
- `js/physics.js` fizik (kapsül duvarlar, daireler, dönen paletler, sensörler, ızgara). `js/table.js` masa tanımından çalışan masa kurar.
- `js/tables/parts.js` ortak parçalar (dış duvar + kemer, atış kanalı, paletler, sapanlar, şeritler, yörünge, üst şerit, hedef sıraları). Yeni masa = `js/tables/<id>.js` (yalnız veri) + `table.js` BUILDERS + `config.js` TABLES + dil dosyalarında `tb.<id>` + `cizim/masa.js` SCENES içinde resim + `audio.js` TUNES içinde müzik.
- `js/rules.js` puan kuralları (harf grupları, çoklu top, jackpot, ıspanak gücü, gizemli sandık, ekstra top, bonus). Masaya özgü kural bilgisi masa dosyasındaki `rules` kaydında.
- `js/game.js` akış (top, atış, delikler, top kurtarma, dürtme/tilt, bonus, oyun sonu, reklam güçleri). `js/render.js` çizim; `js/cizim/` çizim parçaları (masa resmi `masa.js`, parçalar `parca.js`, Popeye `popeye.js`, Olive `olive.js`, kapak `kapak.js`).
- `js/ui.js` menü / HUD / pencereler; `js/input.js` dokunmatik + klavye; `js/ads.js` AdMob; `js/audio.js` sesler + kodla çalınan müzik; `js/lang/` 16 dil.

## Karakter kuralı
Yalnız 1929 Popeye ve 1919 Olive kullanılır (kamu malı çizgi roman hâlleri). Bluto (1932) ve sonraki karakterler kullanılmaz.
