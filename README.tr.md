# Z-Connect

Android ekranını USB veya Wi-Fi üzerinden Windows ya da Linux masaüstüne
yansıt ve kontrol et. [English](README.md)

**Sürüm 1.0.0 · Yayın adayı**  
Zift Studio tarafından geliştirildi. [Stüdyo](https://ziftstudio.site) · [Geliştirici portföyü](https://muhammetalikitir.com)

![Z-Connect masaüstü ayarları önizlemesi](docs/publication/assets/z-connect-settings.jpg)

## Özellikler

- scrcpy ile Android ekran yansıtma, fare ve klavye kontrolü.
- USB ve kablosuz ADB, yerel cihaz keşfi ve deneysel QR eşleştirme.
- Kayıtlı cihaz adları ve favoriler, PNG ekran görüntüsü, MKV kayıt ve çift yönlü dosya aktarımı.
- Türkçe ve İngilizce arayüz, açık, koyu ve sistem temaları.

## Kurulum

1. Doğrulanmış sürüm hazır olduğunda Windows kurulum dosyasını veya taşınabilir
   ZIP’i bu deponun **Releases** bölümünden indir. Dosyanın SHA-256 değerini
   yayımlanan özetle karşılaştır. Windows x64’te WebView2 Runtime gerekir.
2. scrcpy, aynı sürümün Android sunucusu ve ADB’yi [haricî motor rehberine](ENGINE_SETUP.md)
   göre hazırla. Resmî paketler bu ikilileri içermez.
3. Android cihazda USB hata ayıklamayı onayla. Kablosuz hata ayıklama Android
   11 veya üzerini gerektirir. Linux x64 için WebKitGTK 4.1 ve uygun USB
   izinleri gerekir. Linux paketleri hedef dağıtımlarda doğrulanmalıdır.

Proje sahibi mevcut uygulamayı kendi bilgisayarında ve Android cihazında
denediğini ve test ettiği senaryolarda sorun görmediğini bildirdi. v1.0.0
adayı için [ayrı fiziksel test listesi](RELEASE_TEST_CHECKLIST.md) bulunur.

## Geliştirme ve lisans

Node.js 24 ve kararlı Rust ile `npm ci`, `npm run lint`, `npm test` ve
`npm run build` komutlarını çalıştır. Yerel derleme ve paketleme için
[geliştirme rehberine](DEVELOPMENT.md) bak.

Özgün kaynak kod [Apache License 2.0](LICENSE) ile lisanslanmıştır.
Copyright (c) 2026 Muhammet Ali Kıtır (Zift Studio).
[NOTICE](NOTICE) · [Üçüncü taraf bildirimleri](THIRD_PARTY_NOTICES.md) · [Marka politikası](TRADEMARKS.md)

Z-Connect, Genymobile ve katkıcılarının ayrı lisanslı scrcpy projesini kullanır.
[Katkı rehberi](CONTRIBUTING.md) · [Yol haritası](ROADMAP.md) · [Özel güvenlik bildirimi](SECURITY.md)
