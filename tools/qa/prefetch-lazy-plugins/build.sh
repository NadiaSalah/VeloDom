#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
for arm in previous current; do
  if [[ "$arm" == previous ]]; then tarball="$(realpath "$PREVIOUS_TARBALL")"; else tarball="$(realpath "$CURRENT_TARBALL")"; fi
  mkdir -p "$arm"; cp -r fixture/. "$arm/"
  printf '{"private":true,"type":"module","dependencies":{"velodom":"file:%s","vite":"8.4.6"}}\n' "$tarball" > "$arm/package.json"
  sha256sum "$tarball"
  (cd "$arm"; npm_config_cache=/tmp/vd-compat-npm-cache npm install --no-audit --no-fund; ./node_modules/.bin/vite build)
done
(cd current; QA_PRELOAD=1 ./node_modules/.bin/vite build --outDir dist-preload)
