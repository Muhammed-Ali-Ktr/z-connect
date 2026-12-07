# Contributing to Z-Connect

Bug reports, accessibility feedback, documentation fixes and narrowly scoped pull requests are welcome once the repository and its contribution terms are live.

## Before opening an issue

Search existing issues. For device problems, include the Z-Connect version, installation type, desktop OS and architecture, Android version, USB or Wi-Fi transport, and whether the problem occurs with upstream scrcpy using the same device. A short reproduction and expected versus actual behavior help. Remove serial numbers, IP addresses, pairing codes, credentials and personal content from all attachments. Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Develop and test

Follow [DEVELOPMENT.md](DEVELOPMENT.md). Run these checks from the workspace root.

```bash
npm ci
npm test
npm run build
cargo fmt --manifest-path apps/desktop/src-tauri/Cargo.toml -- --check
cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml
```

For hardware changes, state what you tested on a physical device. Include the connection method and approval state. A build, a portable launch and a hardware test each cover different outcomes. When editing UI text, keep Turkish and English in sync.

## Submit a pull request

Keep changes focused and explain the user-facing behavior. Include the checks you ran and any remaining verification. Changes to the upstream engine, binaries or license material should identify precise versions, checksums and sources. Keep generated installers, SDK downloads, local tooling, capture files and private logs out of commits.
