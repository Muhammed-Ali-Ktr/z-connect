import React from 'react';
import compactLogo from './z-connect-64.png';
import productLogo from './z-connect.webp';
import studioLogo from './zift-studio.png';
import studioDark from './zift-studio-dark.png';
import studioLight from './zift-studio-light.png';
import notices from '../../THIRD_PARTY_NOTICES.md?url';
import license from '../../LICENSE?url';
import projectNotice from '../../NOTICE?url';
import trademarks from '../../TRADEMARKS.md?url';
import engineSetup from '../../ENGINE_SETUP.md?url';
import config from '../../apps/desktop/src-tauri/tauri.conf.json';

const studioUrl = 'https://ziftstudio.site';
export const productVersion = config.version;
const websiteUrl = import.meta.env.VITE_PROJECT_WEBSITE_URL;
const githubUrl = import.meta.env.VITE_PROJECT_GITHUB_URL;
const scrcpyLicense = 'https://github.com/Genymobile/scrcpy/blob/v5.0.1/LICENSE';

type OpenLink = (url: string) => void;

function external(onOpen: OpenLink | undefined, url: string) {
  return onOpen ? (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    onOpen(url);
  } : undefined;
}

export function ProductLogo({ size = 36, hero = false, label = '' }) {
  return <img className="product-logo" src={hero ? productLogo : compactLogo}
    alt={label} width={size} height={size} />;
}

export function StudioSignature({ tr = true, onOpen }: {
  tr?: boolean;
  onOpen?: OpenLink;
}) {
  const label = tr ? 'Zift Studio tarafından geliştirildi.' : 'Developed by Zift Studio';
  return <a className="studio-signature" href={studioUrl} onClick={external(onOpen, studioUrl)}>
    <img src={studioLogo} alt="" width="22" height="22" /><span>{label}</span>
  </a>;
}

export function ProductAbout({ tr = true, onOpen, dependencyNoticesUrl }: {
  tr?: boolean;
  onOpen?: OpenLink;
  dependencyNoticesUrl?: string;
}) {
  return <div className="product-about">
    <div className="about-brand"><ProductLogo size={64} />
      <div><strong>Z-Connect</strong><div>{tr ? 'Sürüm' : 'Version'} {productVersion}</div></div>
    </div>
    <p>{tr
      ? 'Z-Connect, Android cihazların USB veya kablosuz bağlantı üzerinden bilgisayara yansıtılmasını ve fare ile klavye kullanılarak kontrol edilmesini sağlayan bir masaüstü uygulamasıdır. Zift Studio tarafından geliştirilmiştir.'
      : 'Z-Connect is a desktop application for mirroring Android devices over USB or Wi-Fi and controlling them with a mouse and keyboard. It was developed by Zift Studio.'}</p>
    <a className="studio-wordmark" href={studioUrl} onClick={external(onOpen, studioUrl)}
      aria-label={tr ? 'Zift Studio ürünü.' : 'A Zift Studio Product'}>
      <img className="studio-wordmark-dark" src={studioDark} alt="" width="104" height="65" />
      <img className="studio-wordmark-light" src={studioLight} alt="" width="152" height="41" />
    </a>
    <ul>
      <li><a href={engineSetup} download="ENGINE_SETUP.md">{tr ? 'Haricî motor kurulum rehberi' : 'External engine setup guide'}</a></li>
      <li><strong>{tr ? 'Geliştirici' : 'Developer'}</strong> · Zift Studio</li>
      <li>{websiteUrl
        ? <a href={websiteUrl} onClick={external(onOpen, websiteUrl)}>{tr ? 'Resmi internet sitesi' : 'Official website'}</a>
        : <a href={studioUrl} onClick={external(onOpen, studioUrl)}>{tr ? 'Zift Studio internet sitesi' : 'Zift Studio website'}</a>}
      </li>
      {githubUrl && <li><a href={githubUrl} onClick={external(onOpen, githubUrl)}>GitHub</a></li>}
    </ul>
    <h3>{tr ? 'Lisans ve açık kaynak' : 'License and open source'}</h3>
    <p>{tr ? 'Z-Connect kaynak kodu Apache License 2.0 ile lisanslanmıştır.' : 'Z-Connect source code is licensed under Apache License 2.0.'}</p>
    <p>Copyright (c) 2026 Muhammet Ali Kıtır (Zift Studio)</p>
    <p>{tr ? 'Z-Connect ve Zift Studio markaları kaynak kod lisansının kapsamı dışındadır.' : 'The Z-Connect and Zift Studio brands are outside the source-code license.'}</p>
    <ul>
      <li><a href={license} download="LICENSE">Apache License 2.0</a></li>
      <li><a href={projectNotice} download="NOTICE">{tr ? 'Telif bildirimi' : 'Copyright notice'}</a></li>
      <li><a href={trademarks} download="TRADEMARKS.md">{tr ? 'Marka politikası' : 'Trademark policy'}</a></li>
      <li><a href={notices} download="THIRD_PARTY_NOTICES.md">{tr ? 'Üçüncü taraf lisansları ve atıflar' : 'Third-party licenses and notices'}</a></li>
      {dependencyNoticesUrl && <li><a href={dependencyNoticesUrl} download>
        {tr ? 'Bağımlılıkların özgün lisans metinleri' : 'Original dependency license texts'}
      </a></li>}
    </ul>
    <p>scrcpy · Genymobile · <a href={scrcpyLicense} onClick={external(onOpen, scrcpyLicense)}>Apache License 2.0</a></p>
  </div>;
}
