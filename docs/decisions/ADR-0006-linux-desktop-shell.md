# ADR-0006 — Linux desktop shell: system WebKitGTK, no bundled browser

Status: accepted · Date: 2026-11-30

## Context

A ready-to-use Linux desktop app is required. The build sandbox cannot download
GitHub release assets (`objects.githubusercontent.com` is blocked), so Electron,
Neutralino and AppImage tooling cannot fetch their runtime binaries here. Rust is
absent, so Tauri cannot compile.

## Decision

Ship the desktop shell with **zero bundled browser binary**: a small Python
launcher (`desktop/nexdj_launcher.py`) serves the built UI on 127.0.0.1 and opens
it in the **system WebKitGTK** webview — the same engine Tauri Linux apps depend
on. Packaging:

- `nexdj_<version>_all.deb` — Debian/Ubuntu: `apt install ./nexdj_*.deb`,
  menu entry + hicolor icon included (`Architecture: all` — no binaries shipped).
- portable tarball — unpack and run `./bin/nexdj` on any distro with
  python3-gi + WebKitGTK.

Graceful fallback: without a desktop webview the launcher says so plainly and
opens the default browser against the same local server. Nothing is faked.

## Consequences

+ Ready-to-use desktop app today; tiny artifacts (~1.5 MB each); also runs on
  arm64 (no bundled binaries).
− Requires python3-gi + WebKitGTK (standard on desktop Ubuntu/Debian; one apt
  line on minimal systems). No per-app Chromium version pinning.
− The GUI cannot be exercised in the headless sandbox; verified via unit tests
  of the server layer (tests-desktop), package structure (dpkg-deb/tar
  inspection), and the launcher's fallback logic.
Electron/Tauri remain documented upgrade paths (ADR-0002) for the
bundled-browser and native-audio milestones.
