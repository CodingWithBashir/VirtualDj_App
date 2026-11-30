#!/usr/bin/env bash
# Build the NEXDJ .deb package (Debian/Ubuntu desktop install).
# Produces release/nexdj_<version>_all.deb (~2 MB).
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION=$(node -p "require('./package.json').version")
STAGE=$(mktemp -d)
OUT=release
mkdir -p "$OUT"

trap 'rm -rf "$STAGE"' EXIT

# --- Filesystem layout -------------------------------------------------------
PKG="$STAGE/nexdj_$VERSION"
mkdir -p "$PKG/DEBIAN" \
         "$PKG/opt/nexdj" \
         "$PKG/usr/bin" \
         "$PKG/usr/share/applications" \
         "$PKG/usr/share/icons/hicolor/512x512/apps" \
         "$PKG/usr/share/doc/nexdj"

# --- Application files -------------------------------------------------------
cp -r dist "$PKG/opt/nexdj/dist"
mkdir -p "$PKG/opt/nexdj/lib"
install -m 644 desktop/nexdj_launcher.py "$PKG/opt/nexdj/lib/nexdj_launcher.py"
install -m 755 desktop/nexdj_launcher.py "$PKG/usr/bin/nexdj"
install -m 644 desktop/icon.png "$PKG/usr/share/icons/hicolor/512x512/apps/nexdj.png"
cp LICENSE "$PKG/usr/share/doc/nexdj/copyright"

cat > "$PKG/usr/share/applications/nexdj.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=NEXDJ
GenericName=DJ Software
Comment=The Next Generation of DJ Performance
Exec=/usr/bin/nexdj
Icon=nexdj
Terminal=false
Categories=AudioVideo;Audio;Mixer;
StartupWMClass=NEXDJ
EOF

# --- Package metadata --------------------------------------------------------
INSTALLED_SIZE=$(du -sk "$PKG/opt" "$PKG/usr" | awk '{s+=$1} END {print s}')
cat > "$PKG/DEBIAN/control" <<EOF
Package: nexdj
Version: $VERSION
Architecture: all
Maintainer: NEXDJ Project <nexdj@localhost>
Depends: python3 (>= 3.8), python3-gi, gir1.2-webkit2-4.1 | gir1.2-webkit2-4.0
Recommends: xdg-utils
Section: sound
Priority: optional
Installed-Size: $INSTALLED_SIZE
Description: NEXDJ — The Next Generation of DJ Performance
 Professional DJ desktop software: real Web Audio engine (decks, mixer, EQ,
 loops, cues, recording), local library with BPM/key analysis, playlists and
 set preparation. Uses the system WebKitGTK webview; no browser is bundled.
 .
 Web: https://github.com/CodingWithBashir/VirtualDj_App
EOF

dpkg-deb --build --root-owner-group "$PKG" "$OUT/nexdj_${VERSION}_all.deb"
echo "Built $OUT/nexdj_${VERSION}_all.deb"
