# Phantom Simulator

Phantom is a browser, Android, and iOS crypto-wallet simulator for demos and LARP. It includes wallet-style screens, simulated trading and deposits, market data, and account settings.

> **This is not a real wallet.** It does not store or access real funds, sign transactions, or connect to a custody service. Never enter real passwords, recovery phrases, or private keys.

## LARP tools

Open the hidden LARP dashboard by pressing and holding the account name or balance at the top of Home for **3 seconds**.

## Install on Android

Download the latest `Phantom.apk` from [GitHub Releases](https://github.com/Mortxyz-01/Phantom-Wallet-Larp/releases), open it, and follow Android's install prompts. Allow your browser or file manager to install unknown apps if requested. No PC or ADB is needed.

## Install on iOS

- **Sideload `Phantom.ipa`:** Download `Phantom.ipa` from GitHub Releases or the **Build iOS IPA** GitHub Actions workflow artifact, then install it on your iPhone using AltStore, SideStore, Sideloadly, or TrollStore.
- **Safari Web App (no PC needed):** Host or open the web app in Safari on iPhone, tap **Share** -> **Add to Home Screen**.

## Run in a browser

From the project folder:

```powershell
npx serve . -l 3000
```

Open `http://localhost:3000`.

## Build the Android APK

Requirements: JDK 21 and Android SDK Platform 35.

```powershell
powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
```

The script creates `Phantom.apk` in the project folder. Upload it to a GitHub Release to distribute it. Keep signing keystores and local signing properties private; do not commit them.

## Build the iOS IPA

- **On macOS (Xcode 15+):**
  ```bash
  chmod +x ios/sync-www.sh build-ipa.sh
  ./build-ipa.sh
  ```
  This syncs the web assets into `ios/Phantom/www/` and builds an unsigned `Phantom.ipa` in the project folder. You can also open `ios/Phantom.xcodeproj` directly in Xcode to run on a simulator or signed iPhone.
- **Without a Mac (GitHub Actions):** Push to GitHub and run the **Build iOS IPA** workflow (`.github/workflows/build-ios.yml`) to automatically compile and download `Phantom.ipa`.
