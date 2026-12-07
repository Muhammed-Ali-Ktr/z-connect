import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { cp, mkdir, mkdtemp, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const version = 'v5.0.1';
const targets = {
  win32: ['scrcpy-win64', 'zip', 'b12a2c4ee8be317422451fc7dcf8ee20a71b5ea7ef9ad73ddd825a25316227a5'],
  linux: ['scrcpy-linux-x86_64', 'tar.gz', '9f969d30cc574816077edecda65719c1c70b0aee1df1ba5fa00779ac07b8fd6e'],
};
const target = targets[process.platform];
if (!target || process.arch !== 'x64') throw new Error('Engine staging requires Windows or Linux x64');
const [prefix, extension, expected] = target;
const directory = `${prefix}-${version}`;
const cache = join(root, '.build-tools');
await mkdir(cache, { recursive: true });
const staging = await mkdtemp(join(cache, 'engine-'));
const archive = join(staging, `${directory}.${extension}`);

function run(binary, args) {
  const result = spawnSync(binary, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${binary} failed (${result.status})`);
}

const provided = process.argv[2];
if (provided) {
  await cp(provided, archive);
} else {
  run('curl', ['--fail', '--silent', '--show-error', '--location', '--retry', '2',
    '--output', archive, `https://github.com/Genymobile/scrcpy/releases/download/${version}/${directory}.${extension}`]);
}
const hash = createHash('sha256');
for await (const bytes of createReadStream(archive)) hash.update(bytes);
if (hash.digest('hex') !== expected) throw new Error('Unexpected Scrcpy archive SHA-256');
run('tar', ['-xf', archive, '-C', staging]);
const source = join(staging, directory);
const suffix = process.platform === 'win32' ? '.exe' : '';
const keep = await readdir(source, { withFileTypes: true });
for (const required of [`adb${suffix}`, `scrcpy${suffix}`, 'scrcpy-server']) {
  if (!keep.some(item => item.isFile() && item.name === required)) throw new Error(`Missing engine file ${required}`);
}
const output = join(root, 'apps/desktop/src-tauri/engine');
const staged = (await readdir(output)).filter(name => name !== 'README.md');
const stamp = join(output, 'SCRCPY-PROVENANCE.txt');
if (staged.length && !(await readFile(stamp, 'utf8').catch(() => '')).includes(expected)) {
  throw new Error('Clear the previous staged engine before installing a different build');
}
await cp(source, output, { recursive: true, verbatimSymlinks: true });
const { writeFile } = await import('node:fs/promises');
await writeFile(stamp, `Genymobile Scrcpy ${version}\nArchive: ${directory}.${extension}\nSHA-256: ${expected}\n`);
console.log(`Staged verified ${directory} in ${output}`);
