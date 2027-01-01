#!/bin/sh
set -eu
cd "$(dirname "$0")"
tarball="$(realpath "${1:-../artifacts/base/velodom-1.0.1.tgz}")"
test -f "$tarball"
mkdir -p node_modules
# Extract into temporary local directory, then replace only our fixture install.
tmp="$(mktemp -d node_modules/.package.XXXXXX)"
trap 'rm -rf "$tmp"' EXIT
tar -xzf "$tarball" --strip-components=1 -C "$tmp"
test -f "$tmp/lib/index.js"
rm -rf node_modules/velodom
mv "$tmp" node_modules/velodom
sha256sum "$tarball" > package-fingerprint.txt
node run.mjs
