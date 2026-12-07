# Z-Connect v1.0.0 yayın öncesi denetimi

## Fiziksel doğrulama

Proje sahibi mevcut uygulamayı kendi bilgisayarı ve Android cihazında test etti
ve denediği özelliklerde sorunla karşılaşmadığını bildirdi. Cihaz modelleri,
işletim sistemi sürümü ve senaryo listesi paylaşılmadı. Bu kayıt önceki
uygulamaya aittir. Ayrı motor kullanan v1.0.0 adayı için
[manuel test matrisi](RELEASE_TEST_CHECKLIST.md) yeniden uygulanır.

## Değişiklikler ve güvenlik

- **P0:** npm, Cargo, Tauri ve sürüm belgeleri v1.0.0’a alındı.
- **P0:** `serde_json` 1.0.157, `rusqlite` 0.41.1 ve onun getirdiği
  `libsqlite3-sys` 0.39.1 kullanılıyor. Bunlar denetimde belirtilen
  serde_json ve gömülü SQLite açıklarının düzeltmelerini içerir.
- **P0:** Kurulum ve taşınabilir paketler scrcpy, ADB, FFmpeg, libusb ve
  bunların yardımcı ikililerini taşımaz. Kullanıcı ayrı, güvenilir ve yamalı
  bir motor kurar. Haricî motorun güvenliği kendi sürümüne bağlıdır.
  [Motor rehberi](ENGINE_SETUP.md) · [Üçüncü taraf bildirimleri](THIRD_PARTY_NOTICES.md)
- **P1:** İptal ve dosya başına süre sınırı uygulanır. Gönderilen dosyalar
  tamamlanıncaya kadar geçici bir ad taşır. Bağlantı tümüyle kaybolursa
  uzak geçici dosya temizlenemeyebilir. Önceden tamamlanmış dosyalar korunur.
- **P1:** Motor dosyaları kurulum dizininden ayrı tutulur. Eski kurulum
  açıkken yükseltme ve gerçek donanımla yeniden bağlantı hâlâ doğrulanmalıdır.
  QR eşleştirme deneysel olarak işaretlenir.
- **P2:** Arka plandaki ADB sorgu sıklığı düşürüldü. Yansıtma ayarları tek
  IPC girdisine taşındı. TypeScript lint ve CI güvenlik denetimleri eklendi.

## Güvenlik doğrulaması

- npm audit bildirim bulmadı. OSV, kilitlenen 445 Rust paketinde üç
  bildirimli paket buldu. Önceki `serde_json` ve `libsqlite3-sys`
  bildirimleri yeni kilit dosyasından kalktı.
- `glib` 0.18.5 Linux GTK zincirinde kalıyor. Bakım uyarıları `chrono`
  ve `proc-macro-error` için açık. Tauri zincirinin uyumlu geçişi ve Linux
  doğrulaması tamamlanmadan bu bildirimler çözülmüş sayılmaz.
  [glib](https://rustsec.org/advisories/RUSTSEC-2024-0429.html) ·
  [chrono](https://rustsec.org/advisories/RUSTSEC-2026-0543.html) ·
  [proc-macro-error](https://rustsec.org/advisories/RUSTSEC-2024-0370.html)

## Değişen dosya grupları

- Sürüm ve bağımlılıklar: `package*.json`, çalışma alanı manifestleri,
  `Cargo.toml`, `Cargo.lock` ve `tauri.conf.json`.
- Masaüstü: `adb.rs`, `files.rs`, Rust ve React giriş dosyaları, Windows
  NSIS yükseltme kontrolü ve ortak Hakkında bileşeni.
- Web: `website/index.html`, Vite yapılandırması, sürüm manifesti,
  indirme doğrulaması ve ilgili Node testleri.
- Yayın: GitHub iş akışı ve PR şablonu, `.gitignore`, `.env.example`,
  Windows ve kaynak paketleme betikleri, iki README, lisans ve geliştirme
  belgeleri, yayın notları, test listesi ve güncel arayüz önizlemeleri.

## Yayın kararı

Windows x64 release NSIS ve taşınabilir ZIP üretildi. İkisinin içeriği,
lisans belgeleri ve SHA-256 değerleri doğrulandı. Kurulum EXE’si Authenticode
imzası taşımıyor. Bu ortamda kullanılabilir kullanıcı imzalama sertifikası
bulunmadı. Linux için uygun yerel derleme ortamı bulunmadığından paket üretilmedi.

TypeScript/Vite, frontend lint, iki Node testi, sekiz Rust birim testi ve
sıkı Clippy geçti. Fiziksel cihaz gerektiren otomatik Rust testi atlandı.
Mobil ve masaüstü tarayıcı önizlemesi ile lisans bağlantıları doğrulandı.
Temiz Windows kurulumu ve yeni adayın haricî motorla çalışması bu denetimde
canlı olarak doğrulanmadı.

**NO-GO:** Yeni adayın fiziksel cihaz testleri, temiz Windows ve yükseltme
testleri, hedef Linux paket ve cihaz doğrulaması, imza durumu ve canlı yayın
bağlantıları değerlendirilmeden resmî kararlı sürüm yayımlanmaz.

## Kaynak ve yayın dosyaları

- **GitHub kaynak deposu:** Seçili kaynak ağacı, çalışma alanı manifestleri,
  kilit dosyaları, lisans ve marka belgeleri, logo varlıkları, web, test ve
  CI betikleri. `scripts/source-release.mjs` bu dosyalardan ayrı bir ZIP üretir.
  GitHub’a yüklerken arşivi açıp içindeki dosyaları kullanın.
- **GitHub Releases:** Yalnızca doğrulanmış v1.0.0 kurulum EXE’si, taşınabilir
  ZIP, doğrulanmışsa Linux paketleri ve bunların SHA-256 dosyaları.
  Kaynak ZIP’ini kurulum dosyalarının yerine kullanmayın.
- **Yükleme dışında:** Eski 0.1.0 EXE/ZIP, yerel scrcpy Git kopyası, motor
  ikilileri, derleme çıktıları, yedekler, anahtarlar ve veritabanları.
