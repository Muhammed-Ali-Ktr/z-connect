const formats = new Map([
  ['Windows-x64-Setup.exe', 'Windows'],
  ['Windows-x64-Portable.zip', 'Windows'],
  ['Linux-x64.deb', 'Linux'],
  ['Linux-x64.rpm', 'Linux'],
  ['Linux-x64.AppImage', 'Linux'],
]);

export function platform(ua = '') {
  if (/Android|iPhone|iPad/i.test(ua)) return null;
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Linux/i.test(ua)) return 'Linux';
  return null;
}

export function readReleases(manifest) {
  if (!Array.isArray(manifest?.releases)) throw new Error('Invalid release manifest');
  return manifest.releases.filter(release =>
    typeof release?.version === 'string' && /^[0-9]+\.[0-9]+\.[0-9]+$/.test(release.version)
      && Array.isArray(release.assets)
  ).map(release => ({
    version: release.version,
    date: typeof release.date === 'string' ? release.date : '',
    notes: typeof release.notes === 'string' ? release.notes : '',
    assets: release.assets.flatMap(asset => {
      const prefix = `Z-Connect-${release.version}-`;
      const os = typeof asset?.name === 'string' && asset.name.startsWith(prefix)
        ? formats.get(asset.name.slice(prefix.length)) : undefined;
      if (!os || typeof asset?.url !== 'string' || typeof asset.sha256 !== 'string'
          || !/^[a-f0-9]{64}$/i.test(asset.sha256)) return [];
      try {
        const url = new URL(asset.url);
        if (url.origin !== 'https://github.com' || url.username || url.password
            || !/^\/[^/]+\/[^/]+\/releases\/download\//.test(url.pathname)
            || !url.pathname.endsWith(`/v${release.version}/${asset.name}`)) return [];
        return [{
          name: asset.name, os, url: url.href,
          bytes: Number.isSafeInteger(asset.bytes) && asset.bytes > 0 ? asset.bytes : null,
          sha256: asset.sha256.toLowerCase(),
        }];
      } catch { return []; }
    }),
  })).filter(release => release.assets.length > 0);
}
