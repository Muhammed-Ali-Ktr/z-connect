# Z-Connect

Mirror and control an Android device from Windows or Linux over USB or Wi-Fi.
[Türkçe](README.tr.md)

**Version 1.0.0 · Release candidate**  
Developed by Zift Studio. [Studio](https://ziftstudio.site) · [Developer portfolio](https://muhammetalikitir.com)

![Z-Connect desktop settings preview](docs/publication/assets/z-connect-settings.jpg)

## Features

- Android display mirroring and mouse or keyboard input through scrcpy.
- USB and wireless ADB connection, local discovery, and experimental QR pairing.
- Saved device names and favorites, PNG screenshots, MKV recording, and two-way file transfer.
- English and Turkish interfaces with light, dark, and system themes.

## Install

1. When a verified release is available, download the Windows installer or
   portable ZIP from this repository’s **Releases** page. Verify SHA-256 using
   the accompanying checksum file. Windows x64 requires WebView2 Runtime.
2. Prepare scrcpy, its matching Android server and ADB using the
   [external engine guide](ENGINE_SETUP.md). Official packages omit these binaries.
3. Approve USB debugging on your Android device. Use Android 11 or later for
   wireless debugging. Linux x64 requires WebKitGTK 4.1 and suitable USB permissions.
   Linux packages need validation on their target distributions.

The maintainer tested the existing application on their computer and Android
device and reported no issues in the scenarios they tried. The v1.0.0 candidate
and its separately provisioned engine have a [separate test checklist](RELEASE_TEST_CHECKLIST.md).

## Development

Install Node.js 24 and stable Rust, then run `npm ci`, `npm run lint`,
`npm test`, and `npm run build`. See the
[development and packaging guide](DEVELOPMENT.md) for native prerequisites and release commands.

## License and contribution

The original source is available under [Apache License 2.0](LICENSE).
Copyright (c) 2026 Muhammet Ali Kıtır (Zift Studio).
[NOTICE](NOTICE) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Trademark policy](TRADEMARKS.md)

Z-Connect uses the independently licensed scrcpy project by Genymobile and
contributors. See the [contribution guide](CONTRIBUTING.md), [roadmap](ROADMAP.md),
and [private reporting instructions](SECURITY.md).
