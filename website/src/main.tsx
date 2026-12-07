// Copyright (c) 2026 Muhammet Ali Kıtır (Zift Studio)
// SPDX-License-Identifier: Apache-2.0

import { Cable, Radio, Wifi } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { platform, readReleases } from './releases.mjs';
import { ProductAbout, ProductLogo, StudioSignature } from '../../assets/branding/Brand';
import '../../assets/branding/branding.css';
import './styles.css';

const methods = [
  [Cable, 'USB', 'Veri kablosunu takın ve Android’deki erişim isteğini onaylayın.'],
  [Wifi, 'Wi-Fi', 'Aynı yerel ağdaki kablosuz hata ayıklama hizmetlerini bulun veya IP adresini girin.'],
  [Radio, 'Eşleştirme kodu', 'Android’in kablosuz hata ayıklama ekranındaki altı haneli kodu kullanın.'],
] as const;

function App() {
  const [result, setResult] = useState<ReturnType<typeof readReleases> | null>(null);
  const [failed, setFailed] = useState(false);
  const suggestion = platform(navigator.userAgent);
  const [filter, setFilter] = useState(suggestion ?? 'Tümü');
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}releases.json`, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error('Manifest'); return response.json(); })
      .then(data => setResult(readReleases(data)))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  return <>
    <header><a className="brand" href="#top"><ProductLogo /> Z-Connect</a>
      <nav aria-label="Ana menü"><a href="#baglanti">Bağlantı</a><a href="#indir">İndir</a><a href="#yardim">Yardım</a><a href="#hakkinda">Hakkında</a></nav>
    </header>
    <main id="top">
      <section className="hero">
        <div><h1>Android ekranınız bilgisayarınızda.</h1>
          <p>Telefonunuzu USB veya yerel Wi-Fi üzerinden bağlayın. Ekranı açın ve fare ile klavyenizle kontrol edin.</p>
          <a className="cta" href="#indir">İndirmeler</a></div>
        <div className="hero-icon"><ProductLogo size={320} hero label="Z-Connect" /></div>
      </section>
      <section id="baglanti"><h2>Bağlantı seçenekleri</h2>
        <div className="methods">{methods.map(([Icon, title, detail]) => <article key={title}>
          <Icon size={25}/><h3>{title}</h3><p>{detail}</p></article>)}</div>
        <p className="hint">Android kablosuz hata ayıklama Android 11 ve üzerini gerektirir. QR eşleştirme için cihaz doğrulaması bekleniyor.</p>
      </section>
      <section id="indir"><h2 className="section-brand"><ProductLogo size={32} /> İndirmeler</h2>
        <div className="filters" aria-label="İşletim sistemi">{['Tümü','Windows','Linux'].map(os =>
          <button key={os} type="button" aria-pressed={filter === os} onClick={() => setFilter(os)}>{os}</button>)}</div>
        {suggestion && <p className="hint">Algılanan işletim sistemi {suggestion}.</p>}
        {failed ? <p role="alert">Sürüm listesi şu anda yüklenemiyor.</p> :
          result === null ? <p role="status">Sürüm listesi yükleniyor.</p> :
          !result.some(release => release.assets.some(asset => filter === 'Tümü' || asset.os === filter))
          ? <p role="status">Bu seçim için yayımlanmış indirme bulunmuyor.</p> :
          result.map(release => {
            const assets = release.assets.filter(asset => filter === 'Tümü' || asset.os === filter);
            return assets.length > 0 && <article className="release" key={release.version}>
              <h3>{release.version}</h3>{release.date && <p>{release.date}</p>}{release.notes && <p>{release.notes}</p>}
              <ul>{assets.map(asset => <li key={asset.name}><a href={asset.url}>{asset.name}</a><span>{asset.os}{asset.bytes ? ` · ${(asset.bytes / 1024 ** 2).toFixed(1)} MB` : ''}</span>{asset.sha256 && <code>SHA-256 {asset.sha256}</code>}</li>)}</ul>
            </article>;
          })}
      </section>
      <section id="yardim"><h2>Kurulum ve yardım</h2>
        <details><summary>Sistem gereksinimleri</summary><p>Windows x64 için WebView2 gerekir. Linux x86_64 için WebKitGTK 4.1 ve USB kullanımında uygun udev izinleri gerekir. Cihazda USB hata ayıklama veya Android 11 ve üzerindeki kablosuz hata ayıklama açık olmalıdır.</p></details>
        <details><summary>Windows ve taşınabilir sürüm</summary><p>Yayımlandığında kurulum dosyasını çalıştırın. Taşınabilir sürümü kullanmak için ZIP dosyasını bir klasöre açıp uygulamayı çalıştırın.</p></details>
        <details><summary>Linux kurulumu</summary><p>Yayımlandığında dağıtımınızın paket yöneticisiyle DEB veya RPM paketini açın. AppImage için çalıştırma izni verin.</p></details>
        <details><summary>Cihazım neden görünmüyor?</summary><p>USB kablosunun veri aktarımını desteklediğini ve Android’de erişim isteğini onayladığınızı kontrol edin. Wi-Fi için iki cihazın aynı ağda olduğundan emin olun.</p></details>
      </section>
      <section><h2>Sürüm geçmişi</h2>{result?.length ? <ul>{result.map(release => <li key={release.version}>{release.version} {release.date} {release.notes}</li>)}</ul> : <p>Sürüm geçmişi yayın dosyaları eklendiğinde burada görünür.</p>}</section>
      <section><h2>Gizlilik</h2><p>Ekran aktarımı ve cihaz kontrolü yerel bağlantı üzerinden gerçekleşir. Z-CONNECT telemetri veya analitik göndermez. İndirme bağlantıları dosyayı barındıran hizmete yönlendirir.</p></section>
      <section id="hakkinda"><h2>Hakkında</h2>
        <ProductAbout dependencyNoticesUrl={`${import.meta.env.BASE_URL}third-party-licenses.txt`} />
      </section>
    </main>
    <footer><StudioSignature /></footer>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
