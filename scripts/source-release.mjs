import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, mkdtempSync, lstatSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const name = `Z-Connect-${version}`;
const output = join(root, 'release-output', 'source');
const staging = mkdtempSync(join(tmpdir(), 'z-connect-source-'));
const roots = [
  '.env.example', '.gitignore', '.github', 'ARCHITECTURE.md', 'CHANGELOG.md', 'CODE_OF_CONDUCT.md',
  'CONTRIBUTING.md', 'DEVELOPMENT.md', 'ENGINE_SETUP.md', 'LICENSE', 'NOTICE', 'PROJECT_STATUS.md',
  'README.md', 'README.tr.md', 'RELEASE_TEST_CHECKLIST.md', 'ROADMAP.md', 'SECURITY.md',
  'THIRD_PARTY_NOTICES.md', 'TRADEMARKS.md', 'RELEASE_AUDIT.md', 'package.json', 'package-lock.json',
  'assets/branding', 'licenses/upstream', 'scripts', 'tests',
  'apps/desktop/package.json', 'apps/desktop/index.html', 'apps/desktop/tsconfig.json',
  'apps/desktop/vite.config.mjs', 'apps/desktop/src',
  'apps/desktop/src-tauri/Cargo.toml', 'apps/desktop/src-tauri/Cargo.lock',
  'apps/desktop/src-tauri/build.rs', 'apps/desktop/src-tauri/tauri.conf.json', 'apps/desktop/src-tauri/windows-installer-hooks.nsh',
  'apps/desktop/src-tauri/capabilities', 'apps/desktop/src-tauri/src',
  'apps/desktop/src-tauri/engine/README.md', 'apps/desktop/src-tauri/license-assets/README.txt',
  'website/package.json', 'website/index.html', 'website/tsconfig.json', 'website/vite.config.mjs',
  'website/src', 'website/public/releases.json',
  'docs/publication/assets', 'docs/publication/github-release-v1.0.0.md',
];

const excluded = /(?:^|[\\/])(?:\.git|node_modules|dist|target|__pycache__|\.env)(?:[\\/]|$)|(?:\.exe|\.dll|\.zip|\.pyc|\.pfx|\.pem|\.log)$/i;
try {
  for (const item of roots) {
    const destination = join(staging, name, item);
    mkdirSync(dirname(destination), { recursive: true });
    cpSync(join(root, item), destination, {
      recursive: true,
      filter: entry => !excluded.test(entry.slice(root.length)) && !lstatSync(entry).isSymbolicLink(),
    });
  }
  mkdirSync(output, { recursive: true });
  const archive = join(output, `${name}-Source.zip`);
  execFileSync('tar', ['-a', '-cf', archive, '-C', staging, name], { stdio: 'inherit' });
  const sha = createHash('sha256').update(readFileSync(archive)).digest('hex');
  writeFileSync(`${archive}.sha256`, `${sha}  ${name}-Source.zip\n`);
  console.log(archive);
} finally {
  rmSync(staging, { recursive: true });
}
