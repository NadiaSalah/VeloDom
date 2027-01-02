#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
source ../prepare-arm.sh
# Current-only is the normal gate. Historical pairing is explicitly requested.
if [[ "${QA_PAIR:-0}" == 1 || "${QA_ARM:-}" == previous ]]; then
  prepare_arm previous "$(realpath "${PREVIOUS_TARBALL:?Set PREVIOUS_TARBALL}")"
fi
if [[ "${QA_ARM:-}" != previous ]]; then
  prepare_arm current "$(realpath "${CURRENT_TARBALL:?Set CURRENT_TARBALL}")"
  (cd current; QA_PRELOAD=1 ./node_modules/.bin/vite build --outDir dist-preload)
fi
