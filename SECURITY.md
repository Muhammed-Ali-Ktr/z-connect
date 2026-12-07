# Güvenlik

## Vulnerability reporting / Güvenlik açığı bildirimi

Use **Security → Report a vulnerability** on the official GitHub repository once the maintainer enables private vulnerability reporting. Include the affected version, OS, connection type and impact. Remove serial numbers, addresses, pairing codes, keys and private files. Report issues specific to the external engine through its upstream channel.

Depo sahibi özel güvenlik bildirimi özelliğini etkinleştirdikten sonra resmî deponun **Security → Report a vulnerability** kanalını kullanın. Etkilenen sürümü, işletim sistemini, bağlantı türünü ve etkiyi yazın. Seri numaralarını, ağ adreslerini, eşleştirme kodlarını, anahtarları ve özel dosyaları çıkarın.

## Tasarım ve kapsam

- Android hata ayıklama izni gerekir. Uygulama yalnızca ADB’nin yetkili olarak gördüğü cihazda ekran ve kontrol oturumu başlatır.
- Rust, sabit motor konumundan programı doğrudan çalıştırır. Seri, bağlantı adresi, eşleştirme kodu ve profil parametreleri doğrulanır.
- Manuel Wi-Fi adresleri özel ağ, link-local ve CGNAT aralıklarıyla sınırlandırılmıştır. Android 11+ Kablosuz hata ayıklama tercih edilmelidir. Eski ADB TCP/IP, şifrelenmemiş taşıma kullanabilir.
- UI, yalnızca yerel Tauri penceresinde çalışır. IPC, uygulama fonksiyonları ve gerekli olay izinleri ile sınırlıdır.
- Proje ADB anahtarlarını üretmez veya saklamaz. ADB’nin işletim sistemi kullanıcı profiline yazdığı kimlik bilgileri, ADB tarafından yönetilir. Kayıtlı cihazı Z-CONNECT’ten unutmak Android yetkisini kaldırmaz. Android’de eşleştirmeyi ayrıca kaldırabilirsiniz.
- Motor arşivi sabit SHA-256 ile doğrulanır. Arşiv bütünlüğünü doğrulamak uygulama ve yayın imzasının yerini tutmaz.
- Ekran görüntüleri, kayıtlar ve ayarlar yerel kalır. Telemetri bulunmaz.
- Haricî ADB istemcisi varsayılan yerel ADB sunucusunu başka istemcilerle paylaşabilir. Bilgisayara verilen Android hata ayıklama iznini yalnızca güvendiğiniz bir ortamda kullanın.
- Yerel paketlerde SHA-256 değerleri bulunur. Kod imzalama ve imzalı otomatik güncelleyici henüz yoktur.
