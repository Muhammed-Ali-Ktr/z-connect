# Değişiklik günlüğü

## Yayımlanmamış — Dosya aktarımı

- Yansıtma devam ederken dosyalara cihaz satırından ulaşma.
- Paylaşılan dahili depolamada gezinti, çoklu seçim, alt klasörleriyle birlikte albüm ve klasör aktarımı, uygun bellek kartı köklerini listeleme.
- Bilgisayarda dosya ve hedef klasör seçimi. Aktarımlar mevcut dosyaların üzerine yazmadan benzersiz bir hedef klasör oluşturur.

## 1.0.0 — İlk kararlı sürüm adayı

- Windows ve Linux paketleri, haricî scrcpy ve ADB ile çalışacak şekilde hazırlandı.
- SQLite ve serde_json güvenlik güncellemeleri uygulandı.
- Dosya aktarımı süre sınırı, kısmi aktarım davranışı ve yeniden deneme aralığı güncellendi.
- v1.0.0 belgeleri ve yayın kontrol listesi hazırlandı.

## 0.1.0 — Geliştirme

İlk önizleme dönemi. Proje sahibi kendi bilgisayarında ve Android cihazında denediği özelliklerde sorunla karşılaşmadığını bildirdi. v1.0.0 adayı için [fiziksel test listesi](RELEASE_TEST_CHECKLIST.md) ayrıca uygulanır.

- Tauri 2 masaüstü arayüzü ve native Scrcpy entegrasyonu.
- USB cihaz listesi, manuel Wi-Fi, kodla eşleştirme, mDNS keşfi ve deneysel QR.
- Bağımsız cihaz oturumları, yerel kayıtlar, performans profilleri, ekran görüntüsü ve oturum başında MKV kaydı.
- Yerel statik indirme sitesi ve native derleme iş akışı.
- Download klasörü için sürükle bırak ile gönderme, indirme ve iptal.
