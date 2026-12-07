import test from 'node:test';
import assert from 'node:assert/strict';
import { platform, readReleases } from '../website/src/releases.mjs';

test('suggests desktop downloads without labeling Android as Linux', () => {
  assert.equal(platform('Windows NT 10.0'), 'Windows');
  assert.equal(platform('X11 Linux x86_64'), 'Linux');
  assert.equal(platform('Linux Android 15'), null);
});

test('only matching GitHub release assets with a SHA-256 are exposed', () => {
  const name = 'Z-Connect-1.0.0-Windows-x64-Setup.exe';
  const asset = { name, url: `https://github.com/example/z-connect/releases/download/v1.0.0/${name}`, bytes: 100, sha256: 'a'.repeat(64) };
  const [release] = readReleases({ releases: [{ version: '1.0.0', assets: [
    asset, { ...asset, url: 'javascript:alert(1)' }, { ...asset, name: 'other.exe' },
    { ...asset, sha256: undefined }, { ...asset, url: asset.url.replace('github.com', 'example.com') },
    { ...asset, url: asset.url.replace('/v1.0.0/', '/v0.1.0/') }
  ] }] });
  assert.deepEqual(release.assets, [{ ...asset, os: 'Windows' }]);
  assert.deepEqual(readReleases({ releases: [] }), []);
  assert.throws(() => readReleases({}));
});
