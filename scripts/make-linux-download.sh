#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (C) 2026 Carol and Josh (jhdrummer3).
# Builds the Linux download for a release: dist/SonaBallpark-Linux.tar.gz
# and dist/SonaBallpark-Linux-Installer.sh.
#   bash scripts/make-linux-download.sh [TAG]     (default: the newest tag)
# The download holds the app's code from TAG. The starter "sona-ballpark" at the top runs it.
set -euo pipefail
cd "$(dirname "$0")/.."
TAG=${1:-$(git describe --tags --abbrev=0)}
OUT=dist; mkdir -p "$OUT"
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
git archive --prefix=SonaBallpark/ "$TAG" | tar x -C "$W"
# Only the starter and the .sh scripts may be marked as programs.
find "$W/SonaBallpark" -type f -exec chmod a-x {} +
chmod +x "$W/SonaBallpark/sona-ballpark" "$W/SonaBallpark"/scripts/*.sh
tar czf "$OUT/SonaBallpark-Linux.tar.gz" --owner=0 --group=0 --sort=name -C "$W" SonaBallpark
cp scripts/linux-installer.sh "$OUT/SonaBallpark-Linux-Installer.sh"
echo "Made $OUT/SonaBallpark-Linux.tar.gz and $OUT/SonaBallpark-Linux-Installer.sh from $TAG."
