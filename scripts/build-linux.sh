#!/usr/bin/env bash
# Full Linux desktop build pipeline.
#   1. type-check + build the UI  (npm run build)
#   2. test the desktop launcher's server  (python3 -m unittest)
#   3. package: .deb (Debian/Ubuntu) + portable tarball
# Artifacts land in release/.
set -euo pipefail
cd "$(dirname "$0")/.."

npm run build
python3 -m unittest discover -s tests-desktop -t .
bash scripts/build-deb.sh
bash scripts/build-tarball.sh
ls -lh release/
