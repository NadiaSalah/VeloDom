#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
arms=(candidate)
if [[ "${QA_PAIR:-0}" == 1 ]]; then arms=(main candidate); fi
for arm in "${arms[@]}"; do
  if [[ "$arm" == candidate && -n "${VELODOM_TEST_TARBALL:-}" ]]; then tarball="$(realpath "$VELODOM_TEST_TARBALL")"; else tarball="$(find "$PWD/../artifacts/$arm" -maxdepth 1 -name '*.tgz' | head -1)"; fi
  test -f "$tarball"
  mkdir -p "$arm"
  cp -r fixture/. "$arm/"
  printf '{"private":true,"type":"module","dependencies":{"velodom":"file:%s","vite":"8.4.6"}}\n' "$tarball" > "$arm/package.json"
  sha256sum "$tarball"
  (cd "$arm"; npm_config_cache="${npm_config_cache:-/tmp/vd-promotion-qa-cache}" npm install --no-audit --no-fund; ./node_modules/.bin/vite build; node -e "console.log(JSON.parse(require('fs').readFileSync('node_modules/velodom/package.json')).version)")
done
cd candidate
QA_PRELOAD=1 ./node_modules/.bin/vite build --outDir dist-preload
