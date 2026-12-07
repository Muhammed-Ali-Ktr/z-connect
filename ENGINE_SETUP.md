# Haricî motor kurulumu / External engine setup

Z-Connect v1.0.0 Windows ve Linux paketleri uygulamayı, proje lisansını ve
bildirimleri içerir. Android bağlantısı için, kullanım ve lisans koşullarını
incelediğiniz bir scrcpy motorunu ayrıca hazırlayın. Bu yöntem motoru otomatik
indirmez ve eski kurulumdan kalan motoru otomatik kullanıma almaz.

1. scrcpy ve ADB’yi güvenilir upstream ya da işletim sistemi sağlayıcısından
   edinin. Paketlediğiniz platform ve mimari için güvenlik güncellemelerinin
   uygulandığını doğrulayın. Özellikle FFmpeg 9.0.2 ile etkin HEVC desteği
   kullanan eski paketi kararlı adayın motoru olarak kullanmayın.
2. Z-Connect’i bir kez açıp kapatın. Motor klasörünü aşağıdaki konumda oluşturun.
   - Windows: `%LOCALAPPDATA%\com.zconnect.desktop\engine`
   - Linux: `${XDG_DATA_HOME:-$HOME/.local/share}/com.zconnect.desktop/engine`
3. Uyumlu scrcpy istemcisini, **aynı sürümün** `scrcpy-server` dosyasını ve ADB
   çalıştırılabilir dosyasını klasöre yerleştirin. Windows’ta dosyalar
   `scrcpy.exe` ve `adb.exe` adlarını taşır ve kendi dinamik kütüphaneleri
   yanlarında bulunur. Linux’ta adlar `scrcpy` ve `adb` olur, ikisine de
   çalıştırma izni verilir ve sistem kütüphaneleri kurulur. Linux USB bağlantısı
   için dağıtımınızın udev izinlerini uygulayın.
4. Z-Connect’i açın. Güncelleme öncesinde Z-Connect ve yansıtma oturumlarını
   kapatın. Eski 0.1.0 kurulum klasöründe ADB dosyası kilitliyse yalnızca o
   kurulumun `engine/adb.exe` sürecinin kapandığını doğrulayın. Başka ADB
   süreçlerini kapatmayın.

## English

Z-Connect v1.0.0 uses a separately provisioned Android engine. Put a trusted,
patched scrcpy client, its matching `scrcpy-server`, ADB, and the libraries
required by your platform in the per-user engine directory above. The Windows
installer and portable archive use the same location. Installing Z-Connect
does not download or replace these engine files. Verify the engine version
and test USB and wireless operation before distributing or supporting a setup.

Upstream references

- [scrcpy source and releases](https://github.com/Genymobile/scrcpy)
- [Android Platform-Tools and terms](https://developer.android.com/tools/releases/platform-tools)
- [FFmpeg security advisory](https://osv.dev/vulnerability/CVE-2026-125183)
- [Third-party notices](THIRD_PARTY_NOTICES.md)
