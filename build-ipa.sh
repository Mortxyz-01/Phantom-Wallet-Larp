#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IOS_DIR="${ROOT_DIR}/ios"
BUILD_DIR="${IOS_DIR}/build"

echo "[1/3] Syncing web assets into ios/Phantom/www..."
bash "${IOS_DIR}/sync-www.sh"

echo "[2/3] Building Phantom.app (Release, unsigned for sideloading)..."
rm -rf "${BUILD_DIR}"
xcodebuild \
  -project "${IOS_DIR}/Phantom.xcodeproj" \
  -scheme Phantom \
  -configuration Release \
  -sdk iphoneos \
  -derivedDataPath "${BUILD_DIR}/DerivedData" \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGN_IDENTITY="" \
  build

APP_PATH="${BUILD_DIR}/DerivedData/Build/Products/Release-iphoneos/Phantom.app"
if [ ! -d "${APP_PATH}" ]; then
  echo "ERROR: Built Phantom.app not found at ${APP_PATH}" >&2
  exit 1
fi

echo "[3/3] Packaging Phantom.ipa..."
rm -rf "${BUILD_DIR}/Payload" "${ROOT_DIR}/Phantom.ipa"
mkdir -p "${BUILD_DIR}/Payload"
cp -R "${APP_PATH}" "${BUILD_DIR}/Payload/Phantom.app"
(cd "${BUILD_DIR}" && zip -qr "${ROOT_DIR}/Phantom.ipa" Payload)

SIZE=$(du -h "${ROOT_DIR}/Phantom.ipa" | awk '{print $1}')
echo "SUCCESS! Unsigned IPA ready at: ${ROOT_DIR}/Phantom.ipa (${SIZE})"
echo "Sideload it with AltStore, SideStore, Sideloadly, or TrollStore."
