#!/usr/bin/env bash
# Renders build/icon.svg -> build/icon.png (1024x1024) with macOS QuickLook.
# electron-builder turns the PNG into icon.icns at package time.
# Usage: npm run icon --workspace=apps/desktop
set -euo pipefail
cd "$(dirname "$0")/.."

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

qlmanage -t -s 1024 -o "$tmp" build/icon.svg >/dev/null
mv "$tmp/icon.svg.png" build/icon.png
echo "Wrote build/icon.png"
