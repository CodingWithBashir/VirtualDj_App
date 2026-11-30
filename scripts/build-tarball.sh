#!/usr/bin/env bash
# Build the portable NEXDJ Linux tarball.
# Produces release/nexdj_<version>_linux.tar.gz (~2 MB).
# The bundled `nexdj` launcher runs the same desktop shell as the deb
# (system WebKitGTK webview; falls back to the default browser).
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION=$(node -p "require('./package.json').version")
STAGE=$(mktemp -d)
OUT=release
NAME="nexdj-${VERSION}-linux"
mkdir -p "$OUT"

trap 'rm -rf "$STAGE"' EXIT

mkdir -p "$STAGE/$NAME/bin" "$STAGE/$NAME/share"
cp -r dist "$STAGE/$NAME/dist"
install -m 755 desktop/nexdj_launcher.py "$STAGE/$NAME/bin/nexdj"
install -m 644 desktop/icon.png "$STAGE/$NAME/share/nexdj.png"

cat > "$STAGE/$NAME/README-linux.txt" <<EOF
NEXDJ $VERSION — portable Linux build
=====================================

Run it:

  ./bin/nexdj

Requirements (provided by your distribution, not bundled):
  - python3 (>= 3.8) and python3-gi
  - WebKitGTK: gir1.2-webkit2-4.1 (Ubuntu 22.04+/Debian 12+) or 4.0 (older)

If no desktop webview is available, the launcher keeps serving the app on
127.0.0.1 and opens your default browser — stated plainly, never faked.

Optional menu integration (replace \$HOME/nexdj with this folder's path):

  mkdir -p ~/.local/share/applications ~/.local/share/icons/hicolor/512x512/apps
  cp share/nexdj.png ~/.local/share/icons/hicolor/512x512/apps/nexdj.png
  sed -e 's|Exec=.*|Exec=$HOME/nexdj/bin/nexdj|' \\
      -e 's|Icon=.*|Icon=nexdj|' \\
      > ~/.local/share/applications/nexdj.desktop <<'DESK'
  [Desktop Entry]
  Type=Application
  Name=NEXDJ
  GenericName=DJ Software
  Exec=/path/to/nexdj/bin/nexdj
  Icon=nexdj
  Terminal=false
  Categories=AudioVideo;Audio;Mixer;
  DESK

Source: https://github.com/CodingWithBashir/VirtualDj_App
EOF

tar -czf "$OUT/nexdj_${VERSION}_linux.tar.gz" -C "$STAGE" "$NAME"
echo "Built $OUT/nexdj_${VERSION}_linux.tar.gz"
