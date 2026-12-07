# Z-Connect v1.0.0 manuel test listesi

- Test tarihi:
- Z-Connect sürümü ve paket SHA-256:
- İşletim sistemi, sürümü ve mimarisi:
- Android sürümü ve cihaz modeli:
- scrcpy, ADB ve FFmpeg sürümleri:

Önce haricî motoru [kurulum rehberine](ENGINE_SETUP.md) göre hazırlayın.
Önceki fiziksel denemede proje sahibi kendi bilgisayarı ve Android cihazında
denediği özelliklerde sorun görmediğini bildirdi. Aşağıdaki alanlar v1.0.0
adayı ve yeni motor yapılandırması için ayrı değerlendirilir.

| Test | Beklenen sonuç | Durum |
| --- | --- | --- |
| Temiz Windows kurulumu ve kaldırma | Uygulama açılır, simge görünür ve kullanıcı verisi davranışı anlaşılır | ☐ Başarılı ☐ Başarısız |
| 0.1.0 → 1.0.0 yükseltme, ADB önce açık sonra kapalı | Dosya kilidi için açık yönlendirme sağlanır, diğer ADB süreçleri etkilenmez | ☐ Başarılı ☐ Başarısız |
| Taşınabilir ZIP | Arşivden çıkarılan EXE kurulum olmadan açılır ve haricî motoru bulur | ☐ Başarılı ☐ Başarısız |
| Linux DEB, RPM ve AppImage | Paket açılır, sistem bağımlılıkları bulunur ve USB izinleri çalışır | ☐ Başarılı ☐ Başarısız |
| Motor bulunamadığında başlangıç | Uygulama açılır ve motor kurulumunu anlatan hata gösterir | ☐ Başarılı ☐ Başarısız |
| USB izin reddi ve onayı | Reddedilen cihazda işlem başlamaz, onaydan sonra cihaz kullanılabilir | ☐ Başarılı ☐ Başarısız |
| Wi-Fi adresi, eşleştirme kodu, mDNS ve deneysel QR | Geçerli yöntemler bağlanır, geçersiz veya süresi dolmuş eşleştirme reddedilir | ☐ Başarılı ☐ Başarısız |
| Yansıtma, fare, klavye ve ses | Görüntü ve desteklenen girişler doğru cihazda çalışır | ☐ Başarılı ☐ Başarısız |
| Favori, adlandırma ve cihazı unutma | Yerel seçim korunur, Android yetkisi ayrı yönetilir | ☐ Başarılı ☐ Başarısız |
| PNG ekran görüntüsü ve MKV kayıt | Dosyalar oluşturulur, açılabilir ve oturum kapanınca kayıt sonlanır | ☐ Başarılı ☐ Başarısız |
| İki yönlü dosya ve klasör aktarımı | Türkçe adlar, boş klasörler ve içerik korunur | ☐ Başarılı ☐ Başarısız |
| Aktarım iptali ve bağlantı kopması | İptal geri bildirilir, tamamlanan dosyalar korunur, yarım dosya tamamlanmış görünmez | ☐ Başarılı ☐ Başarısız |
| Wi-Fi kesintisi ve yeniden bağlanma | Yeniden deneme ayarı dikkate alınır, uygulama yanıt vermeyi sürdürür | ☐ Başarılı ☐ Başarısız |
| Uzun yansıtma oturumu ve yüksek profil | CPU, RAM ve ağ tüketimi ölçülür, belirgin birikme veya çökme gözlenmez | ☐ Başarılı ☐ Başarısız |
