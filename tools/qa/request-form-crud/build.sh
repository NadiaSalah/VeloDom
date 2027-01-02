#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
source ../prepare-arm.sh
if [[ "${QA_PAIR:-0}" == 1 || "${QA_MAIN_ONLY:-0}" == 1 ]]; then
  prepare_arm main "$(realpath "${MAIN_TARBALL:?Set MAIN_TARBALL}")"
fi
if [[ "${QA_MAIN_ONLY:-0}" != 1 ]]; then
  prepare_arm candidate "$(realpath "${VELODOM_TEST_TARBALL:?Set VELODOM_TEST_TARBALL}")"
  (cd candidate; QA_PRELOAD=1 ./node_modules/.bin/vite build --outDir dist-preload)
fi
