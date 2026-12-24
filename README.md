# Phantom Simulator

Phantom is a local crypto-wallet interface simulator for web browsers and Android. It recreates wallet-style flows for Home, Trade, Predict, Send, Receive, Deposit, Cash, profile management, and settings.

The project does not connect to a real wallet or custody service and does not sign or broadcast blockchain transactions. Balances, transfers, trades, predictions, Cash, NFTs, and market positions are simulated locally for LARP and demonstration purposes.

## Features

- **Home dashboard:** portfolio balance, PnL, token holdings, Cash, perps, predictions, and watchlist.
- **Market data:** live prices, 24-hour changes, charts, trending tokens, watchlists, and price search.
- **Trading simulator:** buy, sell, and swap with local balances.
- **Send and receive:** address and domain validation, multi-chain receive addresses, clipboard support, and QR codes.
- **Cash:** add or withdraw simulated USD, view a demo card, and convert Cash to USDC.
- **Perpetual futures:** open simulated Long or Short positions with leverage, margin, liquidation estimates, and PnL.
- **Predictions:** trade five-minute crypto markets and sports-style markets with simulated settlement and cash-out.
- **Collectibles:** view NFTs and simulate instant floor-price sales.
- **Account management:** switch accounts, add accounts, hide balances, configure a PIN or biometric lock, and customize simulator values.
- **Native Android support:** haptics, share sheet, clipboard, notifications, QR camera scanning, biometric authentication, image sharing, and edge-to-edge display.
- **LARP automatic deposits:** repeat a simulated deposit using the selected token and amount, with a configurable interval and deposit count; each deposit updates the local balance and sends a notification.

## Install the Android APK

End users do not need a PC. Publish `Phantom.apk` as an asset on the project's GitHub Release, then download it directly to the Android device.

The app uses the package ID `app.phantom.sim`, so it can be installed alongside the official Phantom app.

### Install from GitHub on Android

1. Open the project's **Releases** page on the Android device.
2. Download `Phantom.apk` from the latest release.
3. Open the downloaded APK and select **Install**.
4. If prompted, allow your browser or file manager to install unknown apps.

No Android Studio, ADB, or computer is needed for installation.

### Install with ADB

ADB is optional for developers:

```powershell
adb install -r .\Phantom.apk
```

## Run the Web/PWA Version

From the project root:

```powershell
npx serve . -l 3000
```

Open `http://localhost:3000` in a browser. For the best mobile experience, open the app in Chrome for Android and use **Add to Home screen**.

## Build the Android APK

The build script copies the web assets into the Android project and builds a release APK:

```powershell
powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
```

### Optional release signing

Signing credentials and the keystore are local files and must not be committed. To sign a release build:

1. Copy `android/keystore.properties.example` to `android/keystore.properties`.
2. Set the local keystore path, alias, and passwords in `android/keystore.properties`.
3. Keep the matching `.jks` file at the configured path.

To create a new local keystore, run `keytool -genkeypair` and enter the password interactively. The build remains possible without signing configuration, but the APK will be unsigned.

The script updates:

- `android/app/src/main/assets/www`
- `Phantom.apk` in the project root

Prerequisites for an Android build include:

- JDK 21
- Android SDK
- Android SDK Platform 35
- Gradle, provided through the included Gradle wrapper

The generated APK is written to:

```text
android/app/build/outputs/apk/release/app-release.apk
```

The script also copies it to `Phantom.apk` in the project root. Both the generated assets and APK are ignored by Git.

To distribute a build, upload the generated `Phantom.apk` to a GitHub Release. Do not commit the signing keystore or local signing properties.

## Project Structure

```text
.
├── index.html                  # Application markup
├── styles.css                  # Layout, themes, animations, and responsive styles
├── app.js                      # Application state, rendering, market engine, and interactions
├── icons.js                    # SVG icon and token rendering helpers
├── qr.js                       # QR code generation
├── manifest.json               # PWA metadata
├── assets/                     # Images and artwork
├── fonts/                      # Bundled fonts
├── build-apk.ps1               # Web asset sync and Android build script
├── .gitignore                  # Excludes generated outputs and local secrets
└── android/
    ├── build.gradle
    ├── settings.gradle
    ├── keystore.properties.example
    └── app/
        ├── build.gradle
        └── src/main/
            ├── AndroidManifest.xml
            ├── assets/www/     # Generated web asset copy (not committed)
            └── java/app/phantom/sim/MainActivity.java
```

## How It Works

### Web application

The web version is a vanilla JavaScript single-page application. It has no framework or backend:

- [index.html](./index.html) defines the UI containers and screens.
- [app.js](./app.js) loads state, calculates balances and PnL, connects to market feeds, handles actions, and renders the interface.
- [styles.css](./styles.css) contains the visual and responsive styling.
- [icons.js](./icons.js) and [qr.js](./qr.js) provide icon and QR helpers.

### State and persistence

The application stores its state in browser `localStorage` under:

```text
phantom_larp_state_v7
```

State includes accounts, balances, token holdings, watchlist entries, Cash, perps, predictions, NFTs, activities, and user preferences.

Android uses the same web assets and WebView storage to persist the same state.

### Live market data

When live market mode is enabled, the app can retrieve public market data from CoinGecko, Binance, OKX, Hyperliquid, Polymarket, DexScreener, and exchange-rate services.

Market data is not a guarantee of actual trading rates or settlement values. Cached or fallback values remain available when public services are unreachable.

### Android integration

[MainActivity.java](./android/app/src/main/java/app/phantom/sim/MainActivity.java) creates the WebView and exposes a native JavaScript bridge named `PhantomNative`.

Native Android features include:

- Haptic feedback
- Clipboard access
- Native share sheet
- Local notifications
- Gallery image saving
- QR camera permissions
- Biometric authentication
- System back gesture handling
- Edge-to-edge display and insets

## Simulator Limitations

- No real wallet is created or connected.
- No seed phrase or private key controls real assets.
- No blockchain transaction is signed or submitted.
- No funds are transferred over an exchange or blockchain.
- Market prices and predictions are informational or simulated.
- Cash, cards, swaps, staking, perps, and NFT sales are local demonstrations.
- Any QR codes, addresses, signatures, and transaction receipts are simulated.

## Security Notice

Do not enter real recovery phrases, private keys, passwords, payment details, or sensitive personal information into this simulator.
# Phantom-Wallet-Larp
