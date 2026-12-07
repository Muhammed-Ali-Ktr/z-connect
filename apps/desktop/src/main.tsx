// Copyright (c) 2026 Muhammet Ali Kıtır (Zift Studio)
// SPDX-License-Identifier: Apache-2.0

import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { Cable, CircleHelp, Folder, House, Info, MonitorSmartphone, QrCode, Radio, Settings, Smartphone, Star, Wifi } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { ProductAbout, ProductLogo, StudioSignature, productVersion } from '../../../assets/branding/Brand';
import '../../../assets/branding/branding.css';
import './styles.css';

type Device = { serial: string; state: string; model: string; wireless: boolean };
type Saved = { serial: string; name: string; favorite: boolean; last_seen: number };
type Snapshot = { devices: Device[]; sessions: string[]; saved: Saved[] };
type Page = 'home' | 'devices' | 'files' | 'settings' | 'help' | 'about';
type PairingImage = { width: number; modules: boolean[]; seconds: number };
type FileEntry = { name: string; directory: boolean };
const internalStorage = '/sdcard';
const empty: Snapshot = { devices: [], sessions: [], saved: [] };
const nav = { home: House, devices: Smartphone, files: Folder, settings: Settings, help: CircleHelp, about: Info };
const profiles = ['economy', 'performance', 'balanced', 'high', 'ultra'];
const get = (key: string, fallback: string) => localStorage.getItem(key) ?? fallback;

function App() {
  const [lang, setLang] = useState(get('language', 'system'));
  const [theme, setTheme] = useState(get('theme', 'system'));
  const [page, setPage] = useState<Page>('home');
  const [state, setState] = useState(empty);
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState('');
  const [pollError, setPollError] = useState('');
  const [notice, setNotice] = useState('');
  const [address, setAddress] = useState('');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<'connect' | 'pair' | null>(null);
  const [services, setServices] = useState<[string, string][]>([]);
  const [qr, setQr] = useState<PairingImage | null>(null);
  const [qrMessage, setQrMessage] = useState('');
  const [pairedDevice, setPairedDevice] = useState('');
  const [profile, setProfile] = useState(get('profile', 'balanced'));
  const [audio, setAudio] = useState(get('audio', 'true') === 'true');
  const [hid, setHid] = useState(get('hid', 'false') === 'true');
  const [top, setTop] = useState(get('top', 'false') === 'true');
  const [fullscreen, setFullscreen] = useState(get('fullscreen', 'false') === 'true');
  const [record, setRecord] = useState(false);
  const [retry, setRetry] = useState(get('retry', 'false') === 'true');
  const [lost, setLost] = useState<{ serial: string; attempt: number } | null>(null);
  const [working, setWorking] = useState(false);
  const [guide, setGuide] = useState(get('guide', 'new') === 'new');
  const [editing, setEditing] = useState<Saved | null>(null);
  const [fileDevice, setFileDevice] = useState('');
  const [remoteFiles, setRemoteFiles] = useState<FileEntry[] | null>(null);
  const [directory, setDirectory] = useState(internalStorage);
  const [volumes, setVolumes] = useState([internalStorage]);
  const [checkedFiles, setCheckedFiles] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [transferring, setTransferring] = useState(false);
  const tr = lang === 'tr' || (lang === 'system' && navigator.language.toLowerCase().startsWith('tr'));
  const t = (turkish: string, english: string) => tr ? turkish : english;
  const labels = { home: t('Ana Sayfa', 'Home'), devices: t('Cihazlar', 'Devices'),
    files: t('Dosyalar', 'Files'), settings: t('Ayarlar', 'Settings'),
    help: t('Yardım', 'Help'), about: t('Hakkında', 'About') };
  const openBrandLink = isTauri() ? (url: string) => {
    void invoke('open_brand_link', { url }).catch(() => {
      setFailure(t('Bağlantı tarayıcıda açılamadı.', 'The link could not be opened in the browser.'));
    });
  } : undefined;
  const errors: Record<string, string> = {
    engine: t('Haricî scrcpy ve ADB motoru bulunamadı. Kurulum rehberindeki motor adımlarını tamamlayın.', 'The external scrcpy and ADB engine is missing. Follow the engine setup guide.'),
    adb: t('ADB başlatılamadı veya işlem başarısız oldu.', 'ADB could not start or the operation failed.'),
    timeout: t('ADB yanıt vermedi. Bağlantıyı kontrol edin.', 'ADB timed out. Check the connection.'),
    address: t('Yerel bir IP adresi ve port girin.', 'Enter a local IP address and port.'),
    pair: t('Eşleştirme başarısız. Telefondaki kodu ve eşleştirme portunu kontrol edin.', 'Pairing failed. Check the code and pairing port on the phone.'),
    connect: t('Bağlantı başarısız. Kablosuz hata ayıklama ekranındaki bağlantı portunu kontrol edin.', 'Connection failed. Check the connection port on the Wireless debugging screen.'),
    device: t('Cihaz hazır değil. Android erişim iznini kontrol edin.', 'The device is unavailable. Check Android authorization.'),
    session: t('Scrcpy oturumu sona erdi. Cihazı ve görüntü ayarlarını kontrol edin.', 'The Scrcpy session ended. Check the device and video settings.'),
    'session-start': t('Scrcpy oturumu hemen kapandı. Motor dosyalarının sürüm uyumunu ve cihaz yetkisini kontrol edin.', 'Scrcpy exited during startup. Check engine version compatibility and device authorization.'),
    name: t('1–80 karakterlik bir cihaz adı girin.', 'Enter a device name of 1–80 characters.'),
    capture: t('Ekran görüntüsü kaydedilemedi.', 'The screenshot could not be saved.'),
    transfer: t('Dosya işlemi tamamlanamadı. Cihaz ve dosya adını kontrol edin.', 'The file operation could not be completed. Check the device and file name.'),
    'transfer-cancelled': t('Aktarım iptal edildi.', 'Transfer cancelled.'),
    'transfer-timeout': t('Dosya aktarımı 30 dakikalık süre sınırına ulaştı.', 'The file transfer reached its 30-minute limit.'),
    'transfer-path': t('Klasöre erişilemiyor veya dosya adı hedefte kullanılamıyor.', 'The folder is inaccessible or the file name is unsupported at the destination.'),
    'transfer-list-limit': t('Bu klasörün listesi görüntülenemeyecek kadar büyük.', 'This folder contains too many entries to display.'),
    'transfer-name-conflict': t('Dosya adları hedefte çakışıyor veya hedef sistemle uyumlu değil.', 'File names conflict or are unsupported on the destination system.'),
    qr: t('QR eşleştirme başlatılamadı.', 'QR pairing could not start.'),
    'qr-expired': t('QR kodun süresi doldu. Yeni bir kod oluşturun.', 'The QR code expired. Generate a new one.'),
    browser: t('Cihaz işlemleri masaüstü uygulamasında kullanılabilir.', 'Device operations require the desktop app.'),
  };

  useEffect(() => {
    document.documentElement.lang = tr ? 'tr' : 'en';
    document.documentElement.dataset.theme = theme;
    for (const [key, value] of Object.entries({ language: lang, theme, profile, audio, hid, top, fullscreen, retry })) {
      localStorage.setItem(key, String(value));
    }
  }, [tr, lang, theme, profile, audio, hid, top, fullscreen, retry]);

  useEffect(() => {
    if (!isTauri()) { setPollError('browser'); return; }
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const value = await invoke<Snapshot>('snapshot');
        if (active) { setState(value); setPollError(''); setReady(true); }
      } catch (error) {
        if (active) { setPollError(String(error)); setReady(false); }
      }
      if (active) timer = setTimeout(refresh, document.hidden ? 8000 : 1600);
    }
    void refresh();
    const unsubscribe = listen<[string, boolean]>('mirror-ended', event => {
      if (active) {
        const [serial, retryable] = event.payload;
        setFailure(retryable ? 'session' : 'session-start');
        if (retryable) setLost({ serial, attempt: 0 });
      }
    });
    const unlistenFiles = listen('files-dropped', () => {
      void invoke<string[]>('dropped_files').then(files => {
        if (active) {
          setSelectedFiles(files);
          setPage('files');
        }
      }).catch(() => { if (active) setFailure('transfer'); });
    });
    return () => {
      active = false;
      clearTimeout(timer);
      void unsubscribe.then(fn => fn()).catch(() => {});
      void unlistenFiles.then(fn => fn()).catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (!qr) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const end = setTimeout(() => {
      setQr(null);
      setFailure('qr-expired');
      void invoke('cancel_qr').catch(() => {});
    }, qr.seconds * 1000);
    async function poll() {
      try {
        const paired = await invoke<string | null>('poll_qr');
        if (!active) return;
        if (paired !== null) {
          setQr(null);
          setQrMessage('paired');
          setPairedDevice(paired);
        } else {
          timer = setTimeout(poll, 750);
        }
      } catch (error) {
        if (active) {
          setQr(null);
          setFailure(String(error));
          void invoke('cancel_qr').catch(() => {});
        }
      }
    }
    void poll();
    return () => { active = false; clearTimeout(timer); clearTimeout(end); };
  }, [qr]);

  const matched = pairedDevice && state.devices.find(device =>
    (device.serial === pairedDevice || device.serial.startsWith(pairedDevice + '._adb-tls-connect._tcp')) &&
    device.wireless && device.state === 'device' && !state.sessions.includes(device.serial));
  const matchedSerial = matched ? matched.serial : '';
  useEffect(() => {
    if (!pairedDevice) return;
    const expiry = setTimeout(() => setPairedDevice(''), 15_000);
    return () => clearTimeout(expiry);
  }, [pairedDevice]);
  useEffect(() => {
    if (!matchedSerial || working) return;
    setPairedDevice('');
    void invoke('mirror', { serial: matchedSerial, options: { profile, audio, hid, top, fullscreen, record: false } })
      .catch(error => setFailure(String(error)));
  }, [matchedSerial, working, profile, audio, hid, top, fullscreen]);

  const canRetry = !!lost && state.devices.some(device => device.serial === lost.serial && device.state === 'device') &&
    !state.sessions.includes(lost.serial);
  useEffect(() => {
    if (!retry || !lost || working) return;
    const timer = setTimeout(async () => {
      if (canRetry) {
        try {
          await invoke('mirror', { serial: lost.serial, options: { profile, audio, hid, top, fullscreen, record: false } });
          setLost(null);
          setFailure('');
          return;
        } catch {
          setFailure('session');
        }
      }
      setLost(current => current === lost && lost.attempt < 2 ? { ...lost, attempt: lost.attempt + 1 } : null);
    }, 2500 * 2 ** lost.attempt);
    return () => clearTimeout(timer);
  }, [retry, lost, canRetry, working, profile, audio, hid, top, fullscreen]);

  async function run(action: () => Promise<void>) {
    setFailure(''); setNotice(''); setWorking(true);
    try { await action(); }
    catch (error) { setFailure(String(error)); }
    finally { setWorking(false); }
  }

  function cancelQr() {
    if (qr) {
      setQr(null);
      void run(() => invoke('cancel_qr'));
    }
    setQrMessage('');
    setPairedDevice('');
  }

  function changePage(next: Page) {
    cancelQr();
    setPage(next);
  }

  function mirror(device: Device) {
    setLost(null);
    return run(async () => {
      if (state.sessions.includes(device.serial)) {
        await invoke('stop', { serial: device.serial });
      } else {
        const destination = await invoke<string | null>('mirror', { serial: device.serial, options: { profile, audio, hid, top, fullscreen, record } });
        if (destination) setNotice(t(`Kayıt hedefi: ${destination}`, `Recording destination: ${destination}`));
      }
    });
  }
  function wireless(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      try {
        await invoke('wireless', { address, code: mode === 'pair' ? code : null });
        if (mode === 'pair') {
          setMode('connect'); setAddress('');
          setNotice(t('Eşleştirme tamamlandı. Cihaz görünmezse bağlantı adresini girin.', 'Pairing complete. If the device does not appear, enter its connection address.'));
        }
      } finally { setCode(''); }
    });
  }

  async function readFolder(serial: string, next: string) {
    const entries = await invoke<FileEntry[]>('list_files', { serial, directory: next });
    setDirectory(next);
    setRemoteFiles(entries);
    setCheckedFiles([]);
  }

  function selectFileDevice(serial: string) {
    setFileDevice(serial);
    setRemoteFiles(null);
    setCheckedFiles([]);
    setVolumes([internalStorage]);
    setDirectory(internalStorage);
    if (serial) void run(async () => {
      setVolumes(await invoke<string[]>('list_volumes', { serial }));
      await readFolder(serial, internalStorage);
    });
  }

  function transfer(entries: string[] | null) {
    setTransferring(true);
    void run(async () => {
      try {
        const path = await invoke<string | null>('transfer_file', { serial: fileDevice, directory, entries });
        if (path) {
          if (!entries) await readFolder(fileDevice, directory);
          setNotice(t(`Aktarım tamamlandı: ${path}`, `Transfer complete: ${path}`));
        }
      } finally {
        setTransferring(false);
      }
    });
  }

  const guideSteps = [
    t('Android’de Ayarlar → Telefon hakkında bölümünde Derleme numarasına yedi kez dokunun.', 'In Android Settings → About phone, tap Build number seven times.'),
    t('Geliştirici seçeneklerinden USB hata ayıklamayı açın.', 'Enable USB debugging in Developer options.'),
    t('Telefonu veri destekleyen bir USB kablosuyla bağlayın ve erişim isteğini onaylayın.', 'Use a USB data cable and approve the access prompt on your phone.'),
    t('Kablosuz kullanım için Kablosuz hata ayıklamayı açın ve eşleştirme kodunu kullanın.', 'For Wi-Fi, enable Wireless debugging and use the pairing code.'),
    t('Algılanan cihazlar listesinden Ekranı aç seçeneğine tıklayın.', 'Select Open screen next to a detected device.'),
  ];

  return <div className="shell">
    <aside>
      <div className="brand"><ProductLogo size={34} /><strong>Z-Connect</strong></div>
      <nav aria-label={t('Ana menü', 'Main menu')}>
        {(Object.keys(nav) as Page[]).map(item => {
          const Icon = nav[item];
          return <button key={item} aria-current={page === item ? 'page' : undefined} onClick={() => changePage(item)}><Icon size={17}/>{labels[item]}</button>;
        })}
      </nav>
      <div className="version">
        <span>v{productVersion}</span>
        <StudioSignature tr={tr} onOpen={openBrandLink} />
      </div>
    </aside>
    <main>
      <header><span className="status"><i data-ready={ready}/>{ready ? t('ADB hazır', 'ADB ready') : t('ADB kullanılamıyor', 'ADB unavailable')}</span>
        <button className="icon" aria-label={labels.settings} onClick={() => changePage('settings')}><Settings size={19}/></button></header>
      <div className="content">
        {(failure || pollError) && <p role="alert" className="error">{errors[failure || pollError] ?? t('İşlem tamamlanamadı.', 'The operation could not be completed.')}</p>}
        {notice && <p role="status" className="notice">{notice}</p>}
        {page === 'home' && <>
          <h1>{t('Android cihazını bağla', 'Connect your Android')}</h1>
          <p className="intro">{t('Ekranını bilgisayarında aç ve fare ile klavyeni kullan.', 'Open your screen on this computer and use your mouse and keyboard.')}</p>
          {guide && <section className="panel guide"><div><strong>{t('İlk bağlantı', 'First connection')}</strong>
            <p>{t('Telefonunda hata ayıklamayı etkinleştirerek başla.', 'Start by enabling debugging on your phone.')}</p></div>
            <button onClick={() => changePage('help')}>{t('Rehberi aç', 'Open guide')}</button>
            <button onClick={() => { setGuide(false); localStorage.setItem('guide', 'dismissed'); }}>{t('Atla', 'Skip')}</button></section>}
          <div className="methods">
            <button onClick={() => { cancelQr(); setMode(null); document.getElementById('detected')?.focus(); }}>
              <Cable size={24}/><strong>USB</strong><small>{t('Kabloyla bağlan', 'Connect with a cable')}</small></button>
            <button disabled={!ready || working} onClick={() => { cancelQr(); setMode('connect'); setAddress(''); setCode(''); }}>
              <Wifi size={24}/><strong>Wi-Fi</strong><small>{t('Yerel ağ üzerinden bağlan', 'Connect over your local network')}</small></button>
            <button disabled={!ready || working} onClick={() => { cancelQr(); setMode('pair'); setAddress(''); setCode(''); }}>
              <Radio size={24}/><strong>{t('Eşleştirme kodu', 'Pairing code')}</strong><small>{t('Android kablosuz hata ayıklama', 'Android Wireless debugging')}</small></button>
            <button disabled={!ready || working || !!qr} onClick={() => {
              setMode(null); setCode(''); setQrMessage('');
              void run(async () => setQr(await invoke<PairingImage>('create_qr')));
            }}><QrCode size={24}/><strong>QR</strong><small>{t('Deneysel eşleştirme', 'Experimental pairing')}</small></button>
          </div>
          {qrMessage === 'paired' && <p className="notice" role="status">{t('Eşleştirme tamamlandı. Algılanan cihazlardan ekranı açabilirsiniz.', 'Pairing complete. Open the screen from the detected devices list.')}</p>}
          {qr && <section className="panel connection">
            <h2>{t('QR ile eşleştir (deneysel)', 'Pair with QR (experimental)')}</h2>
            <p>{t('Android’de Kablosuz hata ayıklama → QR kodla cihaz eşleştir seçeneğini açın. Kod 60 saniye geçerlidir.', 'In Android, open Wireless debugging → Pair device with QR code. The code is valid for 60 seconds.')}</p>
            <svg className="pairing-qr" role="img" aria-label={t('ADB eşleştirme QR kodu', 'ADB pairing QR code')} viewBox={`-4 -4 ${qr.width + 8} ${qr.width + 8}`} shapeRendering="crispEdges">
              <rect x="-4" y="-4" width={qr.width + 8} height={qr.width + 8} fill="white"/>
              <path fill="black" d={qr.modules.map((dark, index) => dark ? `M${index % qr.width} ${Math.floor(index / qr.width)}h1v1h-1z` : '').join('')}/>
            </svg>
            <button type="button" onClick={cancelQr}>{t('İptal', 'Cancel')}</button>
          </section>}
          {mode && <form className="panel connection" onSubmit={wireless}>
            <h2>{mode === 'pair' ? t('Kablosuz eşleştirme', 'Wireless pairing') : t('Wi-Fi ile bağlan', 'Connect over Wi-Fi')}</h2>
            <p>{mode === 'pair' ? t('Telefonda “Eşleştirme koduyla cihaz eşleştir” ekranındaki IP ve portu kullanın.', 'Use the address on the phone’s “Pair device with pairing code” screen.') : t('Kablosuz hata ayıklama ekranındaki IP adresini ve bağlantı portunu girin.', 'Use the address and connection port on the Wireless debugging screen.')}</p>
            <div className="form-row"><label>{t('IP adresi ve port', 'IP address and port')}<input value={address} required placeholder="192.168.1.10:37001" onChange={e => setAddress(e.target.value)}/></label>
            {mode === 'pair' && <label>{t('Altı haneli kod', 'Six-digit code')}<input type="password" inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value)}/></label>}
            <button className="primary" disabled={!ready || working}>{mode === 'pair' ? t('Eşleştir', 'Pair') : t('Bağlan', 'Connect')}</button>
            {mode === 'connect' && <button type="button" disabled={!ready || working} onClick={() => void run(async () => {
              const found = await invoke<[string,string][]>('discover');
              setServices(found);
              if (!found.length) setNotice(t('Yakında kablosuz hata ayıklama hizmeti bulunamadı.', 'No nearby Wireless debugging services found.'));
            })}>{t('Ağda ara', 'Discover')}</button>}
            <button type="button" onClick={() => { setMode(null); setCode(''); }}>{t('Kapat', 'Close')}</button></div>
            {mode === 'connect' && services.length > 0 && <ul>{services.map(([name, endpoint]) =>
              <li key={name + endpoint}><button type="button" onClick={() => setAddress(endpoint)}>{name} · {endpoint}</button></li>)}</ul>}
          </form>}
        </>}
        {(page === 'home' || page === 'devices') && <>
          <h2 id="detected" tabIndex={-1}>{t('Algılanan cihazlar', 'Detected devices')}</h2>
          <div className="panel">
            {!state.devices.length && <div className="empty"><MonitorSmartphone size={30}/><strong>{t('Cihaz algılanmadı', 'No devices detected')}</strong><p>{t('Telefonunu bağla ve erişim isteğini onayla.', 'Connect your phone and approve the access request.')}</p></div>}
            {state.devices.map(device => {
              const saved = state.saved.find(item => item.serial === device.serial);
              const open = state.sessions.includes(device.serial);
              return <div className="device" key={device.serial}>
                <Smartphone size={20}/><div><strong>{saved?.name ?? device.model}</strong><small>{device.wireless ? 'Wi-Fi' : 'USB'} · {device.state === 'device' ? t('Yetkili', 'Authorized') : device.state === 'unauthorized' ? t('Telefondan izin verin', 'Approve access on your phone') : device.state}</small></div>
                {device.state === 'device' && <button disabled={working || !ready} onClick={() => void run(async () => {
                  const path = await invoke<string>('screenshot', { serial: device.serial });
                  setNotice(t(`Ekran görüntüsü kaydedildi: ${path}`, `Screenshot saved: ${path}`));
                })}>{t('Ekran görüntüsü', 'Screenshot')}</button>}
                {device.state === 'device' && <button disabled={working || !ready} onClick={() => {
                  changePage('files'); selectFileDevice(device.serial);
                }}>{labels.files}</button>}
                <button disabled={working || (!open && (!ready || device.state !== 'device'))} onClick={() => void mirror(device)}>{open ? t('Ekranı kapat', 'Close screen') : t('Ekranı aç', 'Open screen')}</button>
              </div>;
            })}
          </div>
          <h2>{t('Kayıtlı cihazlar', 'Saved devices')}</h2>
          <div className="panel">
            {!state.saved.length && <p className="muted padded">{t('Ekranını açtığınız cihazlar burada görünür.', 'Devices appear here once you open their screen.')}</p>}
            {state.saved.map(device => <div className="device" key={device.serial}><Star size={17} fill={device.favorite ? 'currentColor' : 'none'}/>
              <div><strong>{device.name}</strong><small>{new Date(device.last_seen * 1000).toLocaleString(tr ? 'tr' : 'en')}</small></div>
              <button onClick={() => setEditing(device)}>{t('Düzenle', 'Edit')}</button>
              <button disabled={working} onClick={() => void run(() => invoke('forget_device', { serial: device.serial }))}>{t('Unut', 'Forget')}</button></div>)}
          </div>
          {editing && <form className="panel connection" onSubmit={event => { event.preventDefault(); void run(async () => {
            await invoke('edit_device', { serial: editing.serial, name: editing.name, favorite: editing.favorite }); setEditing(null);
          }); }}><div className="form-row">
            <label>{t('Cihaz adı', 'Device name')}<input required maxLength={80} value={editing.name} onChange={event => setEditing({ ...editing, name: event.target.value })}/></label>
            <label className="check"><input type="checkbox" checked={editing.favorite} onChange={event => setEditing({ ...editing, favorite: event.target.checked })}/>{t('Favori', 'Favorite')}</label>
            <button className="primary" disabled={working}>{t('Kaydet', 'Save')}</button>
            <button type="button" onClick={() => setEditing(null)}>{t('İptal', 'Cancel')}</button></div></form>}
        </>}
        {page === 'files' && <>
          <h1>{labels.files}</h1>
          <p className="intro">{t('Telefonun paylaşılan depolamasındaki dosya ve klasörleri aktarın. Yansıtma oturumu açık kalabilir.', 'Transfer files and folders from shared phone storage while mirroring stays open.')}</p>
          <p className="muted">{t('Kişiler, sohbetler ve yalnızca bulutta bulunan içerikleri önce ilgili uygulamadan dosya olarak dışa aktarın.', 'Export contacts, chats and cloud-only content to a file in their app first.')}</p>
          <div className="form-row">
            <label>{t('Yetkili cihaz', 'Authorized device')}<select value={fileDevice} disabled={working} onChange={event => selectFileDevice(event.target.value)}><option value="">{t('Cihaz seçin', 'Select a device')}</option>
              {state.devices.filter(device => device.state === 'device').map(device => <option key={device.serial} value={device.serial}>{device.model} · {device.serial}</option>)}
            </select></label>
            {fileDevice && <label>{t('Depolama', 'Storage')}<select disabled={!ready || working}
              value={volumes.find(root => directory === root || directory.startsWith(root + '/')) ?? internalStorage}
              onChange={event => { const root = event.target.value; void run(() => readFolder(fileDevice, root)); }}>
              {volumes.map(root => <option key={root} value={root}>{root === internalStorage ? t('Dahili depolama', 'Internal storage') : root.split('/').at(-1)}</option>)}
            </select></label>}
            <button disabled={!fileDevice || !ready || working} onClick={() => void run(() => readFolder(fileDevice, directory))}>{t('Yenile', 'Refresh')}</button>
            {transferring && <button onClick={() => void invoke('cancel_transfer').catch(() => setFailure('transfer'))}>{t('Aktarımı iptal et', 'Cancel transfer')}</button>}
          </div>
          {transferring && <p role="status">{t('Aktarım hazırlanıyor veya sürüyor…', 'Preparing or transferring…')}</p>}
          {remoteFiles !== null && <>
            <h2>{t('Telefon dosyaları', 'Phone files')}</h2>
            <div className="panel padded file-toolbar">
              <button disabled={working || !ready || volumes.includes(directory)} onClick={() => void run(() => readFolder(fileDevice, directory.slice(0, directory.lastIndexOf('/'))))}>{t('Üst klasör', 'Parent folder')}</button>
              <strong className="file-path" aria-label={t('Geçerli klasör', 'Current folder')}>{directory}</strong>
              <button disabled={working || !ready || checkedFiles.length === 0} onClick={() => transfer(checkedFiles)}>{t('Seçilenleri bilgisayara indir', 'Download selected to computer')} ({checkedFiles.length})</button>
            </div>
            <div className="panel file-list">
              {!remoteFiles.length && <p className="padded">{t('Bu klasör boş.', 'This folder is empty.')}</p>}
              {remoteFiles.map(file => <div className="device" key={file.name}>
                <input type="checkbox" disabled={working || !ready || (checkedFiles.length >= 100 && !checkedFiles.includes(file.name))}
                  aria-label={t(`${file.name} seç`, `Select ${file.name}`)} checked={checkedFiles.includes(file.name)}
                  onChange={event => { const checked = event.target.checked; setCheckedFiles(current => checked ? [...current, file.name] : current.filter(name => name !== file.name)); }}/>
                <div>{file.directory
                  ? <button disabled={working || !ready} onClick={() => void run(() => readFolder(fileDevice, directory + '/' + file.name))}><Folder size={16} aria-hidden="true"/> {file.name}</button>
                  : file.name}</div>
              </div>)}
            </div>
          </>}
          <h2>{t('Bilgisayardan gönder', 'Send from computer')}</h2>
          <div className="panel padded">
            <p>{t('Dosya veya klasör seçin ya da bu pencereye sürükleyin. Telefonun açık klasöründe yeni bir Z-CONNECT klasörü oluşturulur.', 'Choose files or folders, or drop them onto this window. A new Z-CONNECT folder is created in the open phone folder.')}</p>
            {selectedFiles.length > 0 && <ul>{selectedFiles.map((file, index) => <li key={index}>{file}</li>)}</ul>}
            <div className="form-row">
              {[false, true].map(folders => <button key={String(folders)} disabled={working || !ready} onClick={() => void run(async () => {
                const paths = await invoke<string[] | null>('pick_uploads', { folders });
                if (paths) setSelectedFiles(paths);
              })}>{folders ? t('Klasör seç', 'Choose folders') : t('Dosya seç', 'Choose files')}</button>)}
              <button disabled={remoteFiles === null || !fileDevice || !ready || working || !selectedFiles.length} onClick={() => transfer(null)}>{t('Bu telefon klasörüne gönder', 'Send to this phone folder')}</button>
            </div>
          </div>
        </>}
        {page === 'settings' && <><h1>{labels.settings}</h1><section className="panel preferences">
          <label>{t('Dil', 'Language')}<select value={lang} onChange={e => setLang(e.target.value)}><option value="system">{t('Sistem', 'System')}</option><option value="tr">Türkçe</option><option value="en">English</option></select></label>
          <label>{t('Tema', 'Theme')}<select value={theme} onChange={e => setTheme(e.target.value)}><option value="system">{t('Sistem', 'System')}</option><option value="light">{t('Açık', 'Light')}</option><option value="dark">{t('Koyu', 'Dark')}</option></select></label>
          <label>{t('Görüntü profili', 'Video profile')}<select value={profile} onChange={e => setProfile(e.target.value)}>
            {profiles.map((key, index) => <option value={key} key={key}>{[t('Tasarruf', 'Economy'), t('Performans', 'Performance'), t('Dengeli', 'Balanced'), t('Yüksek kalite', 'High quality'), 'Ultra'][index]}</option>)}</select></label>
          {([
            [t('Sesi bilgisayara aktar', 'Forward device audio'), audio, setAudio],
            [t('Fiziksel klavye (UHID)', 'Physical keyboard (UHID)'), hid, setHid],
            [t('Pencereyi üstte tut', 'Keep window on top'), top, setTop],
            [t('Tam ekran başlat', 'Start fullscreen'), fullscreen, setFullscreen],
            [t('Yeni oturumları kaydet', 'Record new sessions'), record, setRecord],
            [t('Kopmada yeniden bağlanmayı dene', 'Retry interrupted sessions'), retry, value => { setRetry(value); setLost(null); }],
          ] as [string, boolean, (value: boolean) => void][]).map(([label, checked, set]) =>
            <label key={label}>{label}<input type="checkbox" checked={checked} onChange={e => set(e.target.checked)}/></label>)}
        </section></>}
        {page === 'help' && <><h1>{t('Bağlantı rehberi', 'Connection guide')}</h1>
          <section className="panel padded"><ol>{guideSteps.map(step => <li key={step}>{step}</li>)}</ol></section>
          <h2>{t('Scrcpy pencere kısayolları', 'Scrcpy window shortcuts')}</h2>
          <section className="panel preferences">{[
            [t('Ana ekran', 'Home'), 'Alt + H'], [t('Geri', 'Back'), 'Alt + B'], [t('Son uygulamalar', 'Recent apps'), 'Alt + S'],
            [t('Tam ekran', 'Fullscreen'), 'Alt + F'], [t('Telefon ekranını kapat', 'Turn off phone display'), 'Alt + O'], [t('Döndür', 'Rotate'), 'Alt + R'],
          ].map(([label, key]) => <div key={key}><span>{label}</span><kbd>{key}</kbd></div>)}</section></>}
        {page === 'about' && <><h1>{labels.about}</h1>
          <section className="panel"><ProductAbout tr={tr} onOpen={openBrandLink} /></section></>}
      </div>
    </main>
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
