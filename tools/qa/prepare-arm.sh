#!/bin/bash
# Source this helper from an individual QA runner directory.
prepare_arm() {
  local arm="$1" tarball="$2"
  test -f "$tarball"
  # The only deleted paths are these ignored, generated fixture directories.
  case "$arm" in previous|current|main|candidate) ;; *) return 1;; esac
  case "$tarball" in "$PWD/$arm/"*) echo "Archive cannot live inside the fixture reset directory" >&2; return 1;; esac
  rm -rf -- "$arm"
  mkdir -p "$arm"
  cp -r fixture/. "$arm/"
  cp "$tarball" "$arm/velodom.tgz"
  printf '%s\n' '{"private":true,"type":"module","dependencies":{"velodom":"file:./velodom.tgz","vite":"8.4.6"}}' > "$arm/package.json"
  sha256sum "$arm/velodom.tgz"
  (cd "$arm"; npm_config_cache="${npm_config_cache:-/tmp/vd-qa-npm-cache}" npm install --no-audit --no-fund; ./node_modules/.bin/vite build)
}
