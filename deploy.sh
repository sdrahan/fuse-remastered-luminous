#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if (( $# > 1 )); then
  echo 'Usage: ./deploy.sh [--dry-run]' >&2
  exit 2
fi
case "${1:-}" in
  --dry-run|"") command -v cf >/dev/null || {
    echo 'Install the Cloudflare CLI with npm install --global cf, then run cf auth login.' >&2
    exit 1
  } ;;
  *) echo 'Usage: ./deploy.sh [--dry-run]' >&2; exit 2 ;;
esac

test -s cloudflare.config.ts
npm test
npm run build
test -s dist/index.html
test -s dist/sw.js
cf deploy ./dist "$@"
