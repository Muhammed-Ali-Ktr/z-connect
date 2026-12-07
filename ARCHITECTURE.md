# Mimari kararlar

## Yerel görüntü ve kontrol

React, TypeScript, Vite, Tailwind ve Lucide arayüzü Tauri 2 WebView içinde çalışır. Rust komutları, yerel ADB aracından cihaz durumunu alır ve yalnızca yetkili bir cihaz için Scrcpy süreci başlatır. Görüntü Tauri IPC’ye girmez. SDL penceresi video, ses, fare, klavye ve pano işlemlerini üstlenir.

```mermaid
flowchart LR
    UI[React arayüzü] --> IPC[Tauri komutları]
    IPC --> ADB[ADB istemcisi]
    IPC --> DB[(Yerel SQLite)]
    IPC --> SC[Scrcpy süreci]
    ADB --> AND[Yetkili Android cihaz]
    SC <--> AND
    SC --> WIN[Native SDL penceresi]
```

Z-Connect, [kullanıcının hazırladığı motoru](ENGINE_SETUP.md) uygulamanın
yerel veri dizininden mutlak yollarla çalıştırır. Resmî dağıtım paketleri motor
ikilisi içermez. İstemci, sunucu ve beraberindeki kütüphaneler birlikte
güncellenmelidir.

## Cihaz ve oturum sınırları

ADB cihaz listesi görünür arayüzde yaklaşık 1,6 saniyede, arka planda yaklaşık
8 saniyede bir yenilenir. Her taşıma seri numarası için en fazla bir canlı
scrcpy süreci bulunur. Uygulama kapanırken sahip olduğu yansıtma süreçlerine
kapanış isteği gönderir. ADB sunucusu diğer istemcilerle paylaşılabilir.

Cihaz adı, favori ve son oturum başlangıcı SQLite’ta, arayüz tercihleri WebView yerel deposunda tutulur. USB ve Wi-Fi transport kimlikleri farklı görünebilir ve ayrı kayıt olarak saklanır. Ekran görüntüleri ve yeni oturum kayıtları varsayılan olarak Belgeler/Z-CONNECT altında oluşturulur.

## Dosya aktarımı

Dosyalar paneli, yansıtma devam ederken yetkili telefonun paylaşılan dahili depolamasında ve ADB'nin görebildiği uyumlu bellek kartlarında gezinir. Dosya filtresi uzantıya göre çalışmaz. Kullanıcı birden fazla öğe ve alt klasörleriyle birlikte bir klasör seçebilir. Masaüstü kaynakları, işletim sistemi seçicisi veya sürükle bırak ile alınır. İndirme hedefi işletim sistemi seçicisinden gelir. Her aktarım hedefte yeni bir Z-CONNECT klasörü oluşturur.

Rust katmanı telefon yolunu paylaşılan depolama köküne bağlar ve Android'in korunan uygulama dizinlerini filtreler. Dizin aktarımı düzenli dosyaları, boş klasörleri ve dosya ağacını korur. Yerel sembolik bağlantılar ve Windows reparse point'leri ve uygun olmayan hedef dosya adları reddedilir. Uygulama özel veritabanları ve yalnızca bulutta bulunan içerik için ilgili Android uygulamasının dışa aktarma işlevi gerekir.

## Kablosuz eşleştirme

Manuel eşleştirme ve deneysel QR kodu Android’in ADB mekanizmasını kullanır. QR kodu 60 saniyelik rastgele bir hizmet adı ve sır içerir. Eşleşme, ADB'nin bildirdiği mDNS hizmet adı üzerinden seçilir. Sır yalnızca bellekte ve ADB’nin standart girdisinde kullanılır. Telefon, eşleştirme portunu ve görüntü aktarımı için farklı bir bağlantı portunu açar.

## Dağıtım

Platforma özel arşivler CI’da hazırlanır. İndirme sitesi statik bir sürüm manifesti okur. Boş manifest, kullanıcıya yayımlanmış paket bulunmadığını bildirir. İmzalı otomatik güncelleme, sürüm deposu ve anahtar yönetimi eklendiğinde ayrı bir teslimat adımıdır.
