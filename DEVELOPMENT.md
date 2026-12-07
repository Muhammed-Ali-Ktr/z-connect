# Geliştirme ve dağıtım

## Geliştirme ortamı

Node.js 24, Rust stable, Windows’ta Microsoft C++ Build Tools, Windows SDK ve WebView2 gerekir. Linux’ta Ubuntu 24.04 CI bağımlılıklarını `.github/workflows/build.yml` dosyasından kontrol edin.

```sh
npm ci
node scripts/icon.mjs
npm run lint
npm test
npm run build
cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml
npm run dev
```

Fiziksel cihazla geliştirme için [haricî motoru](ENGINE_SETUP.md) hazırlayın.
`scripts/stage-engine.mjs` eski test arşivinin kaynak ve SHA-256 kaydını
yeniden incelemek için korunur. Bu arşiv resmî paket girdisi değildir.

## Windows paketleme

Visual Studio x64 geliştirme ortamında `scripts/local-windows-build.cmd` komutunu çalıştırın. Script Rust testlerinden sonra NSIS kurulumunu ve taşınabilir ZIP'i oluşturmaya çalışır. Ayrıca `npm run bundle -- --bundles nsis` ve ardından `scripts/windows-artifacts.ps1` komutlarını ayrı çalıştırabilirsiniz. Çıktı hedefi `release-output/`.

## Linux paketleme

Native x86_64 Linux ortamında `npm run bundle -- --bundles deb,rpm,appimage` çalıştırın. Paketleri `apps/desktop/src-tauri/target/release/bundle/` altında kontrol edin. USB erişimi için dağıtımın Android udev kurallarını kullanın. Uygulamayı normal kullanıcı olarak başlatın.

## Statik site ve yayın

```sh
npm run dev -w @z-connect/website
npm run build -w @z-connect/website
```

`website/dist/` çıktısını statik bir barındırıcıya yükleyebilirsiniz. Gerçek
GitHub Release dosyaları yayımlandıktan sonra `website/public/releases.json`
listesini doldurun. Her sürüm `version`, ISO `date`, `notes` ve `assets`
alanlarını kullanır. Her dosya için sürümlü paket adı, GitHub Release HTTPS
adresi ve 64 haneli `sha256` gereklidir. GitHub Actions doğrulama çıktısı
üretir. Release yayımlama işlemi depo sahibine aittir.

## Donanım doğrulama

1. USB veri kablosuyla bir Android bağlayın. Yetkiyi reddetme, onaylama ve bağlantıyı kesme durumlarını gözlemleyin.
2. İki yetkili cihazla iki eş zamanlı görüntü oturumu açın. Birinin bağlantısını kesin ve diğer oturumun çalışmasını kontrol edin.
3. Native pencerede fare, klavye, Türkçe fiziksel düzen, pano, ses ve çoklu dokunma kısayollarını test edin.
4. Ekran görüntüsünü açın. MKV oturumunu kapatıp kaydı baştan sona oynatın.
5. Android 11+ ile manuel kod ve QR yöntemini farklı ağ ayarlarında deneyin. QR süresini, iptali ve ikinci kullanımın reddedilmesini doğrulayın.
6. Dosyalar bölümünde çoklu gönderim, Download klasöründen indirme, yinelenen dosya adı ve yarıda iptal senaryolarını deneyin.
7. Paketleri temiz Windows ve hedef Linux sistemlerinde kurun. USB izinleri, kaldırma, varsayılan tarayıcı ve WebView çalışma zamanını kontrol edin.

Windows'ta tek yetkili Android cihaz bağlıyken `scripts/local-windows-build.cmd hardware` komutu, paylaşılmış Download alanında geçici bir albümle iki yönlü aktarımı doğrular. Bu test normal birim testi çalıştırmalarında atlanır.
## Marka dosyaları ve yayın adresleri

Marka dosyaları `assets/branding` dizinindedir. Beş orijinal görselden dosyaları
yeniden üretmek için Pillow kurulu bir geliştirme ortamında
`python scripts/branding.py <kaynak-dizin>` komutunu çalıştırın.

Yayındaki sitenin adresini, varsa alt diziniyle birlikte,
`VITE_PROJECT_WEBSITE_URL` olarak tanımlayın. Web derlemesi bu adresi sosyal
önizleme görselinin mutlak URL’si için kullanır. Hakkında alanındaki depo
bağlantısı için `VITE_PROJECT_GITHUB_URL` kullanılır. GitHub Actions depo
adresini otomatik sağlar ve site adresini `ZCONNECT_WEBSITE_URL` depo
değişkeninden alır.

## Dağıtım lisansları

Web derlemesi özgün bağımlılık bildirimlerini `third-party-licenses.txt`
olarak yazar. Tauri paketleme adımı, hedefe özgü Cargo ve kurulu npm
bağımlılıkları için `licenses/dependencies/DEPENDENCY_LICENSES.txt`
dosyasını oluşturur. Kurulum ve taşınabilir paketler bu dosyayı, proje
lisans belgelerini ve `licenses/upstream/` içindeki bildirimleri taşır.
Haricî motorun dağıtım durumu
[üçüncü taraf bildirimlerinde](THIRD_PARTY_NOTICES.md) kayıtlıdır.

