import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const desktop = 'apps/desktop';
const native = join(root, desktop, 'src-tauri');
const noticeName = /^(?:licen[cs]es?|copying|notice|copyright|unlicense)(?:$|[._-])/i;

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function npmPackages(workspace) {
  const { packages } = readJson(join(root, 'package-lock.json'));
  const visited = new Set();
  const found = [];

  function addDependencies(owner, names) {
    for (const name of names) {
      let scope = owner;
      let key;
      for (;;) {
        const candidate = posix.join(scope, 'node_modules', name);
        if (packages[candidate]) {
          key = candidate;
          break;
        }
        if (scope === '.') break;
        scope = posix.dirname(scope);
      }
      if (!key || visited.has(key)) continue;
      visited.add(key);
      const directory = join(root, key);
      let manifest;
      try {
        manifest = readJson(join(directory, 'package.json'));
      } catch (error) {
        // Optional native npm packages may only be installed on another platform.
        if (error.code === 'ENOENT' && packages[key].optional) continue;
        throw error;
      }
      if (manifest.version !== packages[key].version) {
        throw new Error(`Installed npm package does not match the lockfile: ${key}`);
      }
      found.push({
        name: manifest.name,
        version: manifest.version,
        license: manifest.license,
        directory,
        source: packages[key].resolved,
      });
      addDependencies(key, Object.keys({
        ...manifest.dependencies, ...manifest.optionalDependencies, ...manifest.peerDependencies,
      }));
    }
  }

  const manifest = readJson(join(root, workspace, 'package.json'));
  addDependencies(workspace, Object.keys({ ...manifest.dependencies, ...manifest.devDependencies }));
  return found;
}

function cargoPackages(target) {
  const metadata = JSON.parse(execFileSync('cargo', [
    'metadata', '--locked', '--format-version', '1', '--filter-platform', target,
    '--manifest-path', join(native, 'Cargo.toml'),
  ], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }));
  const nodes = new Map(metadata.resolve.nodes.map(node => [node.id, node]));
  const packages = new Map(metadata.packages.map(pkg => [pkg.id, pkg]));
  const visited = new Set([metadata.resolve.root]);
  const queue = [metadata.resolve.root];
  const found = [];

  for (const id of queue) {
    for (const dependency of nodes.get(id).deps) {
      if (visited.has(dependency.pkg) || dependency.dep_kinds.every(kind => kind.kind === 'dev')) continue;
      visited.add(dependency.pkg);
      queue.push(dependency.pkg);
      const pkg = packages.get(dependency.pkg);
      found.push({
        name: pkg.name,
        version: pkg.version,
        license: pkg.license,
        licenseFile: pkg.license_file,
        directory: dirname(pkg.manifest_path),
        source: pkg.source?.startsWith('registry+')
          ? `https://crates.io/api/v1/crates/${pkg.name}/${pkg.version}/download`
          : (pkg.repository ?? pkg.source),
      });
    }
  }
  return found;
}

function originalNotices(directory, licenseFile) {
  const paths = new Set(licenseFile ? [join(directory, licenseFile)] : []);
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!noticeName.test(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isFile()) paths.add(path);
    if (entry.isDirectory()) {
      for (const file of readdirSync(path, { withFileTypes: true })) {
        if (file.isFile()) paths.add(join(path, file.name));
      }
    }
  }
  return [...paths].sort().map(path => ({
    name: relative(directory, path),
    text: readFileSync(path, 'utf8'),
  }));
}

function formatGroup(label, packages) {
  const entries = packages.sort((a, b) => a.name.localeCompare(b.name, 'en') || a.version.localeCompare(b.version, 'en'))
    .map(pkg => ({ ...pkg, notices: originalNotices(pkg.directory, pkg.licenseFile) }));
  const inventory = entries.map(pkg => {
    const missingText = pkg.notices.length ? '' : ' [no standalone notice in package]';
    const source = pkg.source ? ` | Source: ${pkg.source}` : '';
    return `${pkg.name}@${pkg.version} | ${pkg.license ?? 'see original notice'}${missingText}${source}`;
  });
  const texts = entries.flatMap(pkg => pkg.notices.map(notice => [
    `----- ${pkg.name}@${pkg.version} / ${notice.name} -----`,
    pkg.source ?? '',
    notice.text,
  ].join('\n')));
  return [`## ${label} (${entries.length})`, ...inventory, '', ...texts, ''].join('\n');
}

export function buildDependencyNotices(workspace, target) {
  const groups = [formatGroup('npm dependencies and tooling', npmPackages(workspace))];
  if (target) groups.push(formatGroup(`Cargo dependencies and tooling for ${target}`, cargoPackages(target)));
  return [
    'Z-Connect third-party dependency notices',
    'Versions are resolved from the project lockfiles. Original notice texts follow each inventory.',
    'The inventory also includes build tools and does not imply that their binaries are distributed.',
    'For the separately staged mirroring engine, see THIRD_PARTY_NOTICES.md.',
    '',
    ...groups,
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = process.argv[2] || process.env.TAURI_ENV_TARGET_TRIPLE || process.env.CARGO_BUILD_TARGET
    || execFileSync('rustc', ['-vV'], { encoding: 'utf8' }).match(/^host: (\S+)/m)[1];
  const directory = join(native, 'license-assets');
  mkdirSync(directory, { recursive: true });
  const output = join(directory, 'DEPENDENCY_LICENSES.txt');
  writeFileSync(output, buildDependencyNotices(desktop, target));
  console.log(`Wrote ${relative(root, output)} (${target})`);
}
