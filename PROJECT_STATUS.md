# Z-CONNECT proje durumu

## v1.0.0 yayın adayı

Haricî motor kurulumu ve güncel doğrulama sonuçları için
[yayın öncesi denetimine](RELEASE_AUDIT.md) ve
[fiziksel test listesine](RELEASE_TEST_CHECKLIST.md) bakın. Proje sahibi önceki
uygulamada kendi bilgisayarı ve Android cihazıyla denediği özelliklerde sorun
görmediğini bildirdi. Aşağıdaki kayıt 0.1.0 geliştirme dönemine aittir.

28 Kasım 2026 · Windows x64 geliştirme ortamı

## Uygulanan

- Bağımsız Tauri 2, Rust, React, TypeScript, Vite, Tailwind CSS, Lucide ve SQLite masaüstü projesi.
- Resmî Scrcpy 5.0.1 ve ADB paketinin SHA-256 kontrollü hazırlanması.
- USB cihaz listesinin yenilenmesi, yetki durumunun gösterilmesi ve cihaz başına native Scrcpy oturumu.
- Yerel Wi-Fi adresiyle bağlantı, mDNS keşfi, kodla eşleştirme, deneysel Android QR akışı ve isteğe bağlı sınırlı oturum yeniden denemesi.
- Cihaz adı, favoriler, son oturum başlangıcı, Türkçe ve İngilizce, açık/koyu/sistem teması ve başlangıç rehberi.
- Beş sabit performans profili, ses ve fiziksel klavye seçeneği, tam ekran ve üstte tutma, PNG ekran görüntüsü ve yeni oturumda MKV kaydı.
- İlk sürüm Download klasörüyle sınırlıydı. Yayımlanmamış geliştirme paketinde dosya türüne göre filtre olmadan paylaşılan depolama gezintisi, çoklu seçim, iki yönlü klasör aktarımı, yerel dosya/klasör seçicileri ve iptal var.
- Statik indirme sitesi, manifest doğrulaması ve Windows/Linux native CI tarifleri.

## Doğrulama

- Windows native derleme ve altı Rust birim testi geçti. İki Node sürüm manifesti testi geçti.
- Scrcpy ve ADB sürüm komutları çalıştı. ADB cihaz listesi boş döndü.
- Üretim ve geliştirme npm bağımlılıklarının denetimi bildirilmiş güvenlik açığı bulmadı.
- Güncel TypeScript ve Vite masaüstü ile web üretim derlemeleri tamamlandı.
- Windows NSIS kurulum dosyası, taşınabilir ZIP ve SHA-256 listesi `release-output/` altında üretildi. ZIP ayrı bir klasöre açıldı ve içindeki uygulama Windows’ta Türkçe arayüzü ve “ADB hazır” durumunu gösterdi. NSIS paketinin temiz makineye kurulumu ayrıca test edilmeli.
- Linux Scrcpy motor arşivi SHA-256 doğrulamasından geçti. Linux masaüstü derlemesi ve paketleme bu ortamda çalıştırılmadı.
- Statik önizleme, sürüm manifestini HTTP üzerinden döndürdü. Uygulama içi tarayıcı loopback adresine zaman aşımı verdi.
- Geliştirici kendi Windows bilgisayarı ve Android telefonunda USB ve Wi-Fi bağlantılarını başarıyla test ettiğini bildirdi. Test, bu donanım kurulumu ve bağlantı yöntemleri için geçerlidir. Ekran aktarımı ve giriş için ayrıntılı test kaydı ile QR, PNG/MKV ve çoklu cihaz doğrulaması bekliyor.
- Güncellenen aktarım akışı bir Android cihazda Wi-Fi üzerinden denendi. Geçici albüm gönderilip geri indirildi. Türkçe adlar ve boş alt klasör korundu, ikili içeriğin birebir eşleştiği doğrulandı. USB ve bellek kartı aktarımı bu testte denenmedi.

## Açık işler

- Aşama 2: gerçek Android donanımıyla ekran aktarımı ve giriş senaryolarının ayrıntılı test kaydı.
- Aşama 3: USB ve Wi-Fi transport kimliklerini birleştirme, favori cihazlara tercihli otomatik bağlanma, gerçek QR uyumluluk testleri.
- Aşama 4: markalı native kontrol araç çubuğu, manuel codec/bitrate/tampon ayarları ve cihaz yeteneği tespiti, dinamik profil, ölçülen FPS/çözünürlük ve cihaz bataryası.
- Aşama 5: bayt bazlı aktarım ilerlemesi ve geçmişi, oyun profilleri ve tuş eşleştirme, ayrıntılı bağlantı geçmişi.
- Aşama 6: Linux paket sonuçları, temiz sistem kurulum testleri, upstream bileşenler için eksiksiz lisans dağıtım incelemesi, gerçek yayın deposu, imzalı güncelleyici, web ekran görüntüleri ve yayın manifesti.
- Aşama 7: bağlantı kopması, performans, bellek, platform uyumluluğu ve uzun çalışma testleri.
- Aşama 8: isteğe bağlı özel ağ modülü.
