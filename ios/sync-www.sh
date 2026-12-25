#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
WWW_DIR="${SCRIPT_DIR}/Phantom/www"

rm -rf "${WWW_DIR}"
mkdir -p "${WWW_DIR}"

for file in index.html styles.css icons.js qr.js app.js manifest.json; do
  if [ -f "${ROOT_DIR}/${file}" ]; then
    cp -f "${ROOT_DIR}/${file}" "${WWW_DIR}/${file}"
  fi
done

if [ -d "${ROOT_DIR}/fonts" ]; then
  mkdir -p "${WWW_DIR}/fonts"
  cp -Rf "${ROOT_DIR}/fonts/." "${WWW_DIR}/fonts/"
fi

if [ -d "${ROOT_DIR}/assets" ]; then
  mkdir -p "${WWW_DIR}/assets"
  cp -Rf "${ROOT_DIR}/assets/." "${WWW_DIR}/assets/"
fi

echo "[iOS] Web assets, fonts & artwork synced to ios/Phantom/www"
