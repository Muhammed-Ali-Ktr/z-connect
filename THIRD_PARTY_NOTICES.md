# Z-Connect third-party notices

Z-Connect’s original code is licensed under [Apache-2.0](LICENSE). This file
records upstream components and their separate terms. Their own notices,
licenses, and copyright holders remain in force.

## Separately staged Android mirroring engine

The official v1.0.0 installer and portable package omit the engine binaries
listed below. Users provision their own compatible, patched engine as described
in [ENGINE_SETUP.md](ENGINE_SETUP.md). The listed versions describe the legacy
development bundle and its provenance. They do not specify a safe v1.0.0
production engine. Engine files previously staged for development must remain
outside the official source and binary artifacts.

The local staging script verifies the SHA-256 of the official
[scrcpy 5.0.1 archives](https://github.com/Genymobile/scrcpy/releases/tag/v5.0.1).
The engine runs as a separate process. The staged archive's original files,
including the scrcpy license, are preserved.

| Component | Terms and attribution |
| --- | --- |
| scrcpy 5.0.1 client and Android server | Apache-2.0. Copyright belongs to Genymobile and the upstream contributors. See the [upstream license](https://github.com/Genymobile/scrcpy/blob/v5.0.1/LICENSE) and the original license in the engine directory. |
| ADB and Win32 USB support DLLs | The upstream Windows recipe uses Google's Platform-Tools 37.0.1 and ships `adb.exe`, `AdbWinApi.dll` and `AdbWinUsbApi.dll`. [AOSP ADB](https://android.googlesource.com/platform/packages/modules/adb/) includes Apache-2.0 source. The prebuilt files need their own provenance, component notices, and basis for redistribution. The inspected Windows archive has no separate Platform-Tools notice. Read [Google's SDK terms §§3.4–3.5](https://developer.android.com/studio/terms#3-sdk-license-from-google). |
| FFmpeg 9.0.2 | The [scrcpy recipe](https://github.com/Genymobile/scrcpy/blob/v5.0.1/app/deps/ffmpeg.sh) does not enable GPL or nonfree options. The [versioned FFmpeg license](https://github.com/FFmpeg/FFmpeg/blob/n9.0.2/LICENSE.md) identifies the default LGPL-2.1-or-later terms and embedded code with other notices, including the Independent JPEG Group attribution where applicable. Windows contains shared FFmpeg DLLs. Linux uses a separate static-link build configuration whose LGPL compliance must be reviewed against the shipped binaries. |
| dav1d 1.5.4 | BSD-2-Clause. Statically linked into FFmpeg according to the [scrcpy build recipe](https://github.com/Genymobile/scrcpy/blob/v5.0.1/app/deps/dav1d.sh). The VideoLAN and dav1d contributors' original notice is in `licenses/upstream/dav1d-1.5.4`. |
| zlib | zlib license. FFmpeg's recipe enables zlib and links it statically on Windows. Match the packaged binaries to the exact zlib source, version, and notice before publishing the engine. See the [zlib license](https://zlib.net/zlib_license.html). |
| SDL 3.4.18 | zlib license. The original [SDL notice](https://github.com/libsdl-org/SDL/blob/release-3.4.18/LICENSE.txt) is included. |
| libusb 1.0.30 | LGPL-2.1-or-later. The original [libusb license](https://github.com/libusb/libusb/blob/v1.0.30/COPYING) and authors list are included. Match corresponding source and applicable linking obligations to each distributed build. |

Original versioned texts collected from upstream are kept under
`licenses/upstream/` in native packages. Those texts supplement the original
metadata already in the staged engine archive.

## Application, website, and build dependencies

The web build emits `third-party-licenses.txt`. Native builds generate
`licenses/dependencies/DEPENDENCY_LICENSES.txt`. Each lists exact resolved
versions, licence declarations, and the original licence, copyright, and
notice texts found in the installed packages. The native report includes the
target-specific Cargo graph. The inventory includes development tools whose
executables are not part of the product.

- React, React DOM, Scheduler, and Tailwind CSS use MIT terms.
- Lucide React declares ISC. Its complete bundled license includes the
  upstream Feather icon attribution.
- Tauri and many Rust support crates offer MIT or Apache-2.0. Individual
  entries in the generated inventory retain their exact expressions.
- The rusqlite and libsqlite3-sys Rust wrappers use MIT. The bundled SQLite
  C source is in the public domain under [SQLite's dedication](https://sqlite.org/copyright.html).
- Lightning CSS declares MPL-2.0 and is used during web asset compilation.
  Its compiled CSS output does not distribute the Lightning CSS tool itself.
- Some Rust dependencies, including the CSS parser and selector packages,
  declare MPL-2.0. The native inventory gives the version-specific source
  download links. The MPL continues to apply to covered files.
- The Windows installer may download Microsoft's WebView2 bootstrapper
  using Tauri's default install mode. Microsoft's WebView2 terms are
  separate. For Linux, packaging formats may include a different set of
  GTK, WebKitGTK, and supporting system libraries. Audit the final AppImage
  file inventory and their notices independently of Cargo metadata.

## Public release disposition

The Apache-2.0 source release can include the original license texts and
build scripts. A local development build or a private CI artifact is not a
clearance to redistribute the prebuilt engine.

Both upstream archives include a scrcpy license. The pinned Linux archive
includes an ADB executable and lacks a separate ADB notice.

Before publishing engine-inclusive downloads, establish which licence and
notices apply to each Google ADB prebuilt file, or use a separately
reviewed alternative. For FFmpeg and libusb, verify the exact corresponding
source, changes and build configuration, and cover the applicable source
and relinking obligations for each distribution. Review any additional
libraries and license files included by Linux packagers, especially
AppImage. See [FFmpeg's licensing and distribution checklist](https://ffmpeg.org/legal.html).

The native CI workflow prepares engine-free candidates. Keep the website
download manifest, release assets, component notices, and published checksums
aligned. Do not include legacy engine binaries in those artifacts.
