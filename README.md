# Phantom Simulator

Phantom is a browser and Android crypto-wallet simulator for demos and LARP. It includes wallet-style screens, simulated trading and deposits, market data, and account settings.

> **This is not a real wallet.** It does not store or access real funds, sign transactions, or connect to a custody service. Never enter real passwords, recovery phrases, or private keys.

## Demo

Screenshots and demo videos are in the [`Demo`](./Demo/) folder.

![LARP control panel](./Demo/Larp-Dashboard.png)
![Account and display settings](./Demo/larp-dashboard2.png)

- [App demo](./Demo/demo.mp4)
- [Notification demo](./Demo/Demo-Notification.mp4)
- [Additional video](./Demo/Video.mp4)

https://github.com/user-attachments/assets/7646ca6d-1a58-47ab-b830-6706248a8d10


## Install on Android

Download `Phantom.apk` from the project's GitHub Releases page, open it, and follow Android's install prompts. Allow your browser or file manager to install unknown apps if requested. No PC or ADB is needed.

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

The script creates `Phantom.apk` in the project folder. To publish it, upload the APK to a GitHub Release. Keep signing keystores and local signing properties private; do not commit them.
