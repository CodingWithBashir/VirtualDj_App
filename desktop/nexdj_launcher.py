#!/usr/bin/env python3
"""NEXDJ desktop launcher (Linux).

A real desktop shell for the NEXDJ application:

- serves the built UI from `dist/` on a localhost-only HTTP server,
- displays it in the system WebKitGTK webview (the same engine Tauri Linux
  apps use — provided by the OS, not bundled),
- falls back to the user's default browser when no desktop webview exists
  (stated plainly on the terminal; nothing is faked).

Install layouts supported:
  deb:    /opt/nexdj/dist + /usr/bin/nexdj  (icon from hicolor theme)
  tarball: <root>/dist with this file at <root>/bin/nexdj (icon at <root>/share/nexdj.png)
  repo:   run from the checkout (dist produced by `npm run build`)
"""
from __future__ import annotations

import http.server
import os
import shutil
import subprocess
import sys
import threading
from pathlib import Path
from urllib.parse import urlsplit

APP_TITLE = "NEXDJ"
MIME = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript",
    ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
    ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf",
    ".wasm": "application/wasm", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav",
}


def resolve_dist_root() -> Path:
    """Find the built UI next to this launcher, or at the deb install path."""
    here = Path(__file__).resolve().parent
    candidates = [
        here.parent / "dist",                      # tarball layout: <root>/bin/launcher
        here.parent / "share" / "nexdj" / "dist",  # alternative layout
        here / "dist",                             # repo layout: desktop/launcher
        Path("/opt/nexdj/dist"),                   # deb layout
    ]
    for c in candidates:
        if (c / "index.html").is_file():
            return c
    raise SystemExit(
        "NEXDJ: built UI not found.\n"
        "  In the repository run `npm run build` first; in installed packages\n"
        "  /opt/nexdj/dist must contain index.html."
    )


def make_handler(root: Path):
    root = str(Path(root).resolve())

    class UiHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=root, **kwargs)

        def send_head(self):
            # SPA fallback: extension-less paths that miss on disk resolve to
            # index.html (vue-router history mode). Missing assets still 404.
            clean = urlsplit(self.path).path
            p = self.translate_path(clean)
            if not os.path.exists(p) and not os.path.splitext(clean)[1]:
                self.path = "/index.html"
            return super().send_head()

        def guess_type(self, path):
            ext = os.path.splitext(path)[1].lower()
            if ext in MIME:
                return MIME[ext]
            return super().guess_type(path)

        def log_message(self, fmt, *args):  # keep the desktop terminal quiet
            pass

    return UiHandler


def start_server(root: Path):
    """Serve `root` on 127.0.0.1 with an ephemeral port. Returns (server, url)."""
    handler = make_handler(root)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}/"


def find_icon() -> Path | None:
    here = Path(__file__).resolve().parent
    for c in (
        Path("/usr/share/icons/hicolor/512x512/apps/nexdj.png"),  # deb
        here.parent / "share" / "nexdj.png",                      # tarball
        here.parent / "desktop" / "icon.png",                     # repo
    ):
        if c.is_file():
            return c
    return None


def run_webview(url: str, icon: Path | None) -> bool:
    """Show the app in the system WebKitGTK webview. False when unavailable."""
    try:
        import gi  # python3-gi
    except ImportError:
        print("NEXDJ: PyGObject (python3-gi) not available.")
        return False
    version = None
    for v in ("4.1", "4.0"):
        try:
            gi.require_version("WebKit2", v)
            version = v
            break
        except (ValueError, TypeError):
            continue
    if version is None:
        print("NEXDJ: WebKitGTK not available (install gir1.2-webkit2-4.1).")
        return False
    from gi.repository import Gdk, Gtk, WebKit2

    try:
        if Gtk.init_check() is not True and Gtk.init_check() != (True,):
            print("NEXDJ: no display available; cannot open the desktop window.")
            return False
    except Exception:
        print("NEXDJ: no display available; cannot open the desktop window.")
        return False

    win = Gtk.Window(title=APP_TITLE)
    win.set_default_size(1440, 900)
    if icon is not None and icon.is_file():
        try:
            win.set_default_icon_from_file(str(icon))
        except Exception:
            pass
    settings = WebKit2.Settings()
    # A DJ app must be able to start audio without a click first.
    settings.set_property("media-playback-requires-user-gesture", False)
    try:
        settings.set_property("background-color", Gdk.RGBA(16 / 255, 18 / 255, 22 / 255, 1.0))
    except Exception:
        pass  # older WebKitGTK without background-color
    view = WebKit2.WebView.new_with_settings(settings)
    view.load_uri(url)
    win.add(view)
    win.connect("destroy", Gtk.main_quit)
    win.show_all()
    Gtk.main()
    return True


def run_browser(url: str) -> None:
    """Honest fallback: keep serving and open the default browser."""
    print(f"NEXDJ: no desktop webview found — opening {url} in your browser instead.")
    opener = shutil.which("xdg-open")
    if opener:
        subprocess.Popen([opener, url])
    try:
        while True:
            threading.Event().wait(3600)
    except KeyboardInterrupt:
        pass


def main() -> int:
    root = resolve_dist_root()
    server, url = start_server(root)
    print(f"{APP_TITLE} ready: {url}  (serving {root})")
    try:
        if run_webview(url, find_icon()):
            return 0
        run_browser(url)
        return 0
    finally:
        server.shutdown()


if __name__ == "__main__":
    sys.exit(main())
