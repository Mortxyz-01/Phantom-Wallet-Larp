(() => {
  const STORAGE_KEY = 'phantom_larp_state_v7';
  const HOLD_DURATION_MS = 3000;
  const Icons = window.PhantomIcons;
  const QR = window.PhantomQR;

  const isNativeApp = () => typeof window.PhantomNative !== 'undefined';
  const isNativeIOS = () => isNativeApp() && window.PhantomNative.platform === 'ios';
  const isNativeAndroid = () => isNativeApp();
  const isMobileViewport = () => isNativeApp() || window.matchMedia('(max-width: 520px)').matches;
  const nativeOsLabel = () => (isNativeIOS() ? 'iOS' : 'Android');

  function nativeCopy(text) {
    if (isNativeApp() && window.PhantomNative.copyText) {
      window.PhantomNative.copyText(String(text));
      return;
    }
    navigator.clipboard?.writeText(String(text)).catch(() => {});
  }

  async function nativeReadClipboard() {
    if (isNativeApp() && window.PhantomNative.readClipboard) {
      try { return String((await window.PhantomNative.readClipboard()) || ''); } catch { return ''; }
    }
    try {
      if (navigator.clipboard?.readText) return await navigator.clipboard.readText();
    } catch { /* ignore */ }
    return '';
  }

  function nativeShare(title, text) {
    if (isNativeAndroid() && window.PhantomNative.shareText) {
      window.PhantomNative.shareText(String(title), String(text));
      return;
    }
    if (navigator.share) {
      navigator.share({ title, text }).catch(() => {});
    } else {
      nativeCopy(text);
      showToast('Copied to clipboard');
    }
  }

  function nativeVibrate(ms = 40) {
    if (isNativeAndroid() && window.PhantomNative.vibrate) {
      window.PhantomNative.vibrate(ms);
      return;
    }
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  function nativeHaptic(type = 'tick') {
    if (isNativeAndroid() && window.PhantomNative.hapticTick) {
      try { window.PhantomNative.hapticTick(type); return; } catch { /* fallback */ }
    }
    if (type === 'heavy') nativeVibrate(36);
    else if (type === 'click') nativeVibrate(14);
    else nativeVibrate(8);
  }

  function nativeShowSystemNotification(title, body, delayMs = 0) {
    if (isNativeAndroid() && window.PhantomNative.showSystemNotification) {
      try {
        return !!window.PhantomNative.showSystemNotification(String(title), String(body), Number(delayMs) || 0);
      } catch { return false; }
    }
    return false;
  }

  function nativeShareImage(dataUrl, caption = '') {
    const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    if (isNativeAndroid() && window.PhantomNative.shareImageBase64) {
      try { window.PhantomNative.shareImageBase64(b64, caption); return; } catch { /* fallback */ }
    }
    // Browser fallback: Web Share file or download
    try {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `phantom-pnl-${Date.now()}.png`;
      a.click();
      showToast('Card image downloaded');
    } catch {
      showToast('Unable to share image');
    }
  }

  function nativeSaveImage(dataUrl, filename = `Phantom_PnL_${Date.now()}.png`) {
    const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    if (isNativeApp() && window.PhantomNative.saveImageToGallery) {
      try {
        const res = window.PhantomNative.saveImageToGallery(b64, filename);
        if (res && typeof res.then === 'function') {
          res.then((ok) => showToast(ok ? (isNativeIOS() ? 'Saved to Photos' : 'Saved to Gallery') : 'Could not save image'))
            .catch(() => showToast('Could not save image'));
        } else {
          showToast(res ? (isNativeIOS() ? 'Saved to Photos' : 'Saved to Gallery') : 'Could not save image');
        }
        return;
      } catch { /* fallback */ }
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
    showToast('Saved image');
  }

  let pendingBioCallback = null;
  window.__phantomBiometricResult = (ok) => {
    const cb = pendingBioCallback;
    pendingBioCallback = null;
    if (cb) cb(!!ok);
  };

  window.__phantomNotificationPermissionResult = (granted) => {
    if (!granted) showToast(`Allow Phantom notifications in ${nativeOsLabel()} Settings to receive system alerts.`);
  };

  function nativeAuthenticateBiometric(cb) {
    if (isNativeAndroid() && window.PhantomNative.authenticateBiometric) {
      pendingBioCallback = cb;
      try { window.PhantomNative.authenticateBiometric(); return; } catch { /* fallback */ }
    }
    cb(false);
  }

  // Multi-Currency Support (Live FX + offline fallback)
  const CURRENCY_CONFIG = {
    USD: { symbol: '$', rate: 1, decimals: 2, locale: 'en-US' },
    IDR: { symbol: 'Rp', rate: 16250, decimals: 0, locale: 'id-ID' },
    EUR: { symbol: '€', rate: 0.92, decimals: 2, locale: 'en-US' },
    GBP: { symbol: '£', rate: 0.79, decimals: 2, locale: 'en-US' },
    SGD: { symbol: 'S$', rate: 1.34, decimals: 2, locale: 'en-US' },
    JPY: { symbol: '¥', rate: 154, decimals: 0, locale: 'en-US' }
  };

  // 11 Official Receive Networks Matching Phantom Android Video (00:46 & 01:10)
  const RECEIVE_NETWORKS = [
    { id: 'cash', name: 'Cash', subTag: '', desc: 'Stablecoins only', isCash: true, qrIcon: 'cash_pair' },
    { id: 'sol', name: 'Solana', subTag: '', chainKey: 'sol', qrIcon: 'sol' },
    { id: 'eth', name: 'Ethereum', subTag: '', chainKey: 'eth', qrIcon: 'eth' },
    { id: 'btc_taproot', name: 'Bitcoin', subTag: 'Taproot', chainKey: 'btc_taproot', qrIcon: 'btc' },
    { id: 'btc_segwit', name: 'Bitcoin', subTag: 'Native Segwit', chainKey: 'btc_segwit', qrIcon: 'btc' },
    { id: 'robinhood', name: 'Robinhood Chain', subTag: '', chainKey: 'eth', qrIcon: 'robinhood' },
    { id: 'bnb', name: 'BNB Chain', subTag: '', chainKey: 'eth', qrIcon: 'bnb' },
    { id: 'arc', name: 'Arc', subTag: '', chainKey: 'eth', qrIcon: 'arc' },
    { id: 'base', name: 'Base', subTag: '', chainKey: 'eth', qrIcon: 'base' },
    { id: 'polygon', name: 'Polygon', subTag: '', chainKey: 'eth', qrIcon: 'polygon' },
    { id: 'hyperevm', name: 'HyperEVM', subTag: 'Lite', chainKey: 'eth', qrIcon: 'hyperevm' }
  ];

  const VALIDATORS = [
    { name: 'Phantom Validator', apy: 7.42, fee: '0% Fee' },
    { name: 'Jito (MEV Boost)', apy: 7.85, fee: '5% MEV' },
    { name: 'Helius Validator', apy: 7.60, fee: '0% Fee' }
  ];

  const SEED_WORD_POOL = [
    'phantom', 'orbit', 'velvet', 'prism', 'cobalt', 'cipher', 'zenith', 'harbor',
    'quartz', 'signal', 'meadow', 'anchor', 'glacier', 'voyage', 'marble', 'breeze',
    'summit', 'beacon', 'aurora', 'canyon', 'timber', 'spark', 'horizon', 'ember'
  ];

  const VERIFIED_BADGE_SVG = `<svg class="verified-check" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.3 2 3.1-.3.9 3 2.7 1.6-1 2.9 1 2.9-2.7 1.6-.9 3-3.1-.3L12 22l-2.3-2-3.1.3-.9-3L3 15.7l1-2.9-1-2.9 2.7-1.6.9-3 3.1.3L12 2zm-1.1 13.1l5-5-1.4-1.4-3.6 3.6-1.6-1.6-1.4 1.4 3 3z"/></svg>`;

  const HEART_SVG = (filled) => filled
    ? `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
    : `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;

  const BINANCE_SYMBOLS = new Set([
    'SOL', 'BTC', 'ETH', 'JUP', 'WIF', 'BONK', 'PENGU', 'DOGE', 'PEPE', 'SUI',
    'XRP', 'BNB', 'TON', 'RAY', 'PYTH', 'TRUMP', 'ARB', 'AVAX', 'LINK', 'AAVE',
    'RENDER', 'ORCA', 'APT', 'OP', 'ADA', 'DOT', 'NEAR', 'ATOM', 'SHIB', 'FLOKI',
    'BOME', 'MEW', 'ZEC', 'ONDO'
  ]);

  const COINGECKO_MAP = {
    SOL: 'solana',
    BTC: 'bitcoin',
    ETH: 'ethereum',
    ZEC: 'zcash',
    ONDO: 'ondo-finance',
    JUP: 'jupiter-exchange-solana',
    WIF: 'dogwifcoin',
    BONK: 'bonk',
    PENGU: 'pudgy-penguins',
    POPCAT: 'popcat',
    FART: 'fartcoin',
    FARTCOIN: 'fartcoin',
    AI16Z: 'ai16z',
    BRETT: 'based-brett',
    HYPE: 'hyperliquid',
    DOGE: 'dogecoin',
    PEPE: 'pepe',
    SUI: 'sui',
    XRP: 'ripple',
    BNB: 'binancecoin',
    TON: 'the-open-network',
    RAY: 'raydium',
    PYTH: 'pyth-network',
    TRUMP: 'official-trump',
    ARB: 'arbitrum',
    AVAX: 'avalanche-2',
    LINK: 'chainlink',
    AAVE: 'aave',
    RENDER: 'render-token',
    ORCA: 'orca'
  };

  const STABLECOINS = new Set(['USDC', 'USDT', 'DAI', 'FDUSD', 'USDE', 'PYUSD']);

  // Universal catalog of swappable / buyable tokens
  const MARKET_CATALOG = [
    { symbol: 'SOL', name: 'Solana', chain: 'sol', price: 58.70, change24h: 2.11, mc: '$35.01B MC' },
    { symbol: 'USDC', name: 'USD Coin', chain: 'sol', price: 1.00, change24h: 0.01, mc: '$42.80B MC' },
    { symbol: 'BTC', name: 'Bitcoin', chain: 'btc', price: 46809.21, change24h: 3.08, mc: '$942.01B MC' },
    { symbol: 'ETH', name: 'Ethereum', chain: 'eth', price: 1505.14, change24h: 2.36, mc: '$184.12B MC' },
    { symbol: 'JUP', name: 'Jupiter', chain: 'sol', price: 0.1902, change24h: 2.15, mc: '$512.4M MC' },
    { symbol: 'WIF', name: 'dogwifhat', chain: 'sol', price: 0.1090, change24h: 4.81, mc: '$109.0M MC' },
    { symbol: 'BONK', name: 'Bonk', chain: 'sol', price: 0.000012, change24h: 3.10, mc: '$892.4M MC' },
    { symbol: 'FART', name: 'Fartcoin', chain: 'sol', price: 0.06384, change24h: 3.83, mc: '$63.84M MC' },
    { symbol: 'POPCAT', name: 'Popcat', chain: 'sol', price: 0.1450, change24h: 5.20, mc: '$142.1M MC' },
    { symbol: 'PENGU', name: 'Pudgy Penguins', chain: 'sol', price: 0.0085, change24h: 4.10, mc: '$534.2M MC' },
    { symbol: 'HYPE', name: 'Hyperliquid', chain: 'sol', price: 66.84, change24h: 5.40, mc: '$15.72B MC' },
    { symbol: 'ZEC', name: 'Zcash', chain: 'sol', price: 701.87, change24h: -2.14, mc: '$11.97B MC' },
    { symbol: 'XRP', name: 'XRP', chain: 'sol', price: 0.7634, change24h: 1.92, mc: '$48.65B MC' },
    { symbol: 'ONDO', name: 'Ondo', chain: 'eth', price: 0.1576, change24h: 5.68, mc: '$767.0M MC' },
    { symbol: 'PEPE', name: 'Pepe', chain: 'eth', price: 0.0000084, change24h: 6.15, mc: '$3.54B MC' },
    { symbol: 'TRUMP', name: 'OFFICIAL TRUMP', chain: 'sol', price: 8.42, change24h: 3.40, mc: '$1.68B MC' }
  ];

  const DEFAULT_STATE = {
    activeAccountId: 'acc_main',
    showStatusBar: !isMobileViewport(),
    showCashCard: true,
    showTargetsCard: true,
    realtimeMarket: true,
    liveTick: false,
    slippagePct: 0.5,
    currency: 'USD',
    hideBalances: false,
    biometricLock: false,
    pinCode: '',
    autoLockMinutes: 15,
    preferredExplorer: 'Solscan',
    hiddenTokens: [],
    watchlist: [
      { symbol: 'BTC', name: 'Bitcoin', mc: '$942.01B MC', price: 46809.21, change24h: 3.08, chain: 'btc' },
      { symbol: 'ETH', name: 'Ethereum', mc: '$184.12B MC', price: 1505.14, change24h: 2.36, chain: 'eth' },
      { symbol: 'SOL', name: 'Solana', mc: '$35.01B MC', price: 58.70, change24h: 2.11, chain: 'sol' }
    ],
    followedTraders: [],
    connectedDapps: ['Jupiter', 'Hyperliquid'],
    accounts: [
      {
        id: 'acc_main',
        name: 'Account 1',
        handle: '@account1',
        avatar: '',
        walletAddress: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
        cashBalance: 0.00,
        cashApyText: 'Earning 6% APY',
        pnlOverrideDollar: null,
        pnlOverridePct: null,
        tokens: [
          { id: 'sol', name: 'Solana', symbol: 'SOL', chain: 'sol', balance: 0.00065, price: 58.70, change24h: 2.11, verified: true, color: '#9945FF' }
        ],
        perps: [],
        predictions: [],
        nfts: [
          { id: 'n1', name: 'Mad Lads #4209', collection: 'Mad Lads', floorSol: 58.4, floor: '58.4 SOL', bg: 'linear-gradient(135deg, #FF512F 0%, #DD2476 100%)', count: 1 },
          { id: 'n2', name: 'Tensorian #8812', collection: 'Tensorians', floorSol: 14.2, floor: '14.2 SOL', bg: 'linear-gradient(135deg, #1E3C72 0%, #2A5298 100%)', count: 1 }
        ],
        activities: [
          { id: 'a1', dateGroup: 'Today', type: 'received', title: 'Received', subtitle: 'From Coinbase Hot Wallet', amountText: '+0.00065 SOL', positive: true, time: '11:25', sig: '5xKp9mN2vR8qW4tY7uJ1hF6gD3sA9zX2cV5bN8mK4jL1' }
        ]
      },
      {
        id: 'acc_whale',
        name: 'Main Vault',
        handle: '@solwhale',
        avatar: 'whale',
        walletAddress: '4vBn9xLmPq7R2sT8uV1wX3yZ5aB6cD7eF8gH9jK2mN4p',
        cashBalance: 12450.00,
        cashApyText: 'Earning 6% APY',
        pnlOverrideDollar: null,
        pnlOverridePct: null,
        tokens: [
          { id: 'sol', name: 'Solana', symbol: 'SOL', chain: 'sol', balance: 2150.5, price: 58.70, change24h: 2.11, verified: true, color: '#9945FF' },
          { id: 'usdc', name: 'USD Coin', symbol: 'USDC', chain: 'sol', balance: 28450.00, price: 1.00, change24h: 0.01, verified: true, color: '#2775CA' },
          { id: 'eth', name: 'Ethereum', symbol: 'ETH', chain: 'eth', balance: 1.45, price: 1505.14, change24h: 2.36, verified: true, color: '#627EEA' }
        ],
        perps: [
          { id: 'p1', market: 'SOL-PERP', side: 'LONG', leverage: 10, margin: 4500, entryPrice: 54.20, markPrice: 58.70 }
        ],
        predictions: [],
        nfts: [
          { id: 'nt1', name: 'SMB #1337', collection: 'SMB Gen2', floorSol: 36.0, floor: '36.0 SOL', bg: 'linear-gradient(135deg, #11998E 0%, #38EF7D 100%)', count: 1 }
        ],
        activities: [
          { id: 'at1', dateGroup: 'Today', type: 'received', title: 'Received', subtitle: 'From Binance Hot Wallet', amountText: '+120 SOL', positive: true, time: '14:22', sig: '9kL2mN4pQ6rS8tU1vW3xY5zA7bC9dE2fG4hI6jK8lM1n' }
        ]
      },
      {
        id: 'acc_vault',
        name: 'Cold Vault',
        handle: '@vault',
        avatar: 'vault',
        walletAddress: '9qW7eR5tY3uI1oP8mN6bV4cX2zL9kJ8hG6fD4sA2qW1e',
        cashBalance: 85000.00,
        cashApyText: 'Earning 6% APY',
        pnlOverrideDollar: null,
        pnlOverridePct: null,
        tokens: [
          { id: 'btc', name: 'Bitcoin', symbol: 'BTC', chain: 'btc', balance: 2.45, price: 46809.21, change24h: 3.08, verified: true, color: '#F7931A' },
          { id: 'sol', name: 'Solana', symbol: 'SOL', chain: 'sol', balance: 2100, price: 58.70, change24h: 2.11, verified: true, color: '#9945FF' },
          { id: 'usdc', name: 'USD Coin', symbol: 'USDC', chain: 'sol', balance: 240000, price: 1.00, change24h: 0.01, verified: true, color: '#2775CA' }
        ],
        perps: [],
        predictions: [],
        nfts: [
          { id: 'nv1', name: 'CryptoPunk #4012', collection: 'CryptoPunks', floorSol: 1100, floor: '42.0 ETH', bg: 'linear-gradient(135deg, #3A7BD5 0%, #3A6073 100%)', count: 1 }
        ],
        activities: [
          { id: 'av1', dateGroup: 'Dec 20', type: 'received', title: 'Received', subtitle: 'From Ledger Vault', amountText: '+2.45 BTC', positive: true, time: '08:15', sig: '7gH5fD3sA1qW9eR7tY5uI3oP1mN8bV6cX4zL2kJ9hG3f' }
        ]
      }
    ]
  };

  // ==================== MARKET & FEED DATA ====================
  const HOME_PERP_CARDS = [
    { market: 'ETH-PERP', symbol: 'ETH', oiText: '$351.19M Shorts', sentiment: 'Very Bearish', longPct: 25, shortPct: 75, price: 1505.14, maxLev: 25 },
    { market: 'SOL-PERP', symbol: 'SOL', oiText: '$104.82M Shorts', sentiment: 'Very Bearish', longPct: 22, shortPct: 78, price: 58.70, maxLev: 20 },
    { market: 'BTC-PERP', symbol: 'BTC', oiText: '$184.20M Longs', sentiment: 'Bullish', longPct: 61, shortPct: 39, price: 46809.21, maxLev: 40 },
    { market: 'ZEC-PERP', symbol: 'ZEC', oiText: '$94.67M Shorts', sentiment: 'Very Bearish', longPct: 28, shortPct: 72, price: 701.87, maxLev: 20 }
  ];

  const FIVE_MIN_MARKETS = [
    { id: 'fm_btc', symbol: 'BTC', title: 'BTC 5min', upPct: 76, downPct: 24, secOffset: 266 },
    { id: 'fm_sol', symbol: 'SOL', title: 'SOL 5min', upPct: 53, downPct: 47, secOffset: 266 },
    { id: 'fm_hype', symbol: 'HYPE', title: 'HYPE 5min', upPct: 6, downPct: 94, secOffset: 183 },
    { id: 'fm_eth', symbol: 'ETH', title: 'ETH 5min', upPct: 61, downPct: 39, secOffset: 266 }
  ];

  const TRADE_FOR_YOU = [
    { name: 'INSTAR', symbol: 'INSTAR', mc: '$173.5K MC', change: -2.86, viewers: 1, viewerKey: 'default', price: 0.00173 },
    { name: 'Grizzly', symbol: 'GRIZ', mc: '$162.8K MC', change: 14.20, viewers: 7, viewerKey: 'whale', price: 0.00162 },
    { name: 'Fartcoin', symbol: 'FART', mc: '$63.8M MC', change: 3.83, viewers: 42, viewerKey: 'degen', price: 0.06384 }
  ];

  const TRADE_MARKETS_BY_FILTER = {
    Trending: [
      { rank: 1, name: 'KOMA', symbol: 'KOMA', mc: '$14.17M MC', price: 0.0142, change: 40.72 },
      { rank: 2, name: 'BSB', symbol: 'BSB', mc: '$4.24M MC', price: 0.0706, change: 20.44 },
      { rank: 3, name: 'REPPO', symbol: 'REPPO', mc: '$7.81M MC', price: 0.0168, change: 49.33 },
      { rank: 0, name: 'Qavvi', symbol: 'QAVVI', mc: '$754.05K MC', price: 0.00077411, change: 17510, changeText: '+17.51K%' },
      { rank: 0, name: 'DRV', symbol: 'DRV', mc: '$342.32M MC', price: 0.32, change: 5.04 }
    ],
    Perps: [
      { rank: 1, name: 'BTC-PERP', symbol: 'BTC', mc: '$1.84B OI', price: 46809.21, change: 3.08, isPerp: true },
      { rank: 2, name: 'SOL-PERP', symbol: 'SOL', mc: '$642.1M OI', price: 58.70, change: 2.11, isPerp: true },
      { rank: 3, name: 'ETH-PERP', symbol: 'ETH', mc: '$918.4M OI', price: 1505.14, change: 2.36, isPerp: true },
      { rank: 0, name: 'ZEC-PERP', symbol: 'ZEC', mc: '$94.67M OI', price: 701.87, change: -2.14, isPerp: true },
      { rank: 0, name: 'WIF-PERP', symbol: 'WIF', mc: '$48.2M OI', price: 0.1090, change: 4.81, isPerp: true }
    ],
    Memes: [
      { rank: 1, name: 'dogwifhat', symbol: 'WIF', mc: '$109.0M MC', price: 0.1090, change: 4.81 },
      { rank: 2, name: 'Fartcoin', symbol: 'FART', mc: '$63.84M MC', price: 0.06384, change: 3.83 },
      { rank: 3, name: 'Bonk', symbol: 'BONK', mc: '$892.4M MC', price: 0.000012, change: 3.10 },
      { rank: 0, name: 'STONK', symbol: 'STONK', mc: '$5.86M MC', price: 0.0586, change: 8.06 },
      { rank: 0, name: 'Qavvi', symbol: 'QAVVI', mc: '$754.05K MC', price: 0.000774, change: 34930, changeText: '+34.93K%' }
    ],
    Graduated: [
      { rank: 1, name: 'Qavvi', symbol: 'QAVVI', mc: '$754.05K MC', price: 0.000774, change: 34930, changeText: '+34.93K%' },
      { rank: 2, name: 'INSTAR', symbol: 'INSTAR', mc: '$173.5K MC', price: 0.00173, change: -2.86 },
      { rank: 3, name: 'STONK', symbol: 'STONK', mc: '$5.86M MC', price: 0.0586, change: 8.06 }
    ]
  };

  const LIVE_TRADES_FEED = [
    { symbol: 'XRP', side: 'LONG', lev: 20, detail: '20x Long', sec: 30, role: 'Top Trader · 58% win rate', size: '$979.47', badgeType: 'crown' },
    { symbol: 'VVV', side: 'SHORT', lev: 3, detail: '3x Short', sec: 36, role: 'Top Trader · 64% win rate', size: '$638.58', badgeType: 'crown' },
    { symbol: 'LIT', side: 'SHORT', lev: 5, detail: '5x Short', sec: 40, role: 'Shark · 52% win rate', size: '$1.49K', badgeType: 'target' }
  ];

  const TOP_TRADERS = [
    { rank: 1, handle: '@tibbirholder69', baseFollowers: 2830, pnl: '+$69,090.19', pct: '+5%', winRate: '68%', topPos: { market: 'SOL-PERP', side: 'LONG', lev: 10, roe: '+84.2%' } },
    { rank: 2, handle: '@shadowshadowsh...', baseFollowers: 7400, pnl: '+$26,627.64', pct: '+62%', winRate: '74%', topPos: { market: 'BTC-PERP', side: 'LONG', lev: 15, roe: '+62.0%' } },
    { rank: 3, handle: '@Coccinella4444', baseFollowers: 157, pnl: '+$26,623.89', pct: '+14%', winRate: '61%', topPos: { market: 'ETH-PERP', side: 'SHORT', lev: 8, roe: '+29.4%' } }
  ];

  const MEMES_CARDS = [
    { name: 'STONK', symbol: 'STONK', price: 0.0586, changeText: '+8.06%', positive: true, seed: 11 },
    { name: 'Qavvi', symbol: 'QAVVI', price: 0.000774, changeText: '+34.93K%', positive: true, seed: 29 },
    { name: 'WIF', symbol: 'WIF', price: 0.1090, changeText: '+4.81%', positive: true, seed: 47 }
  ];

  const EARNINGS_CARDS = [
    { symbol: 'MU', name: 'Micron Technology (xStock)', price: 94.20, changeNum: -0.76, change: '-0.76%', positive: false, status: 'Beat 1.11%', statusType: 'beat', epsEst: '$1.42', epsAct: '$1.58', rev: '$8.71B', nextDate: 'Reported Q1' },
    { symbol: 'TSM', name: 'TSMC ADR (xStock)', price: 198.50, changeNum: 0.40, change: '+0.40%', positive: true, status: 'January 14', statusType: 'date', epsEst: '$2.18', epsAct: 'Upcoming', rev: '$26.3B Est', nextDate: 'Jan 14, 2027' },
    { symbol: 'INTC', name: 'Intel Corp (xStock)', price: 21.85, changeNum: 1.18, change: '+1.18%', positive: true, status: 'January 22', statusType: 'date', epsEst: '$0.14', epsAct: 'Upcoming', rev: '$13.8B Est', nextDate: 'Jan 22, 2027' }
  ];

  let newsFeedItems = [
    { id: 'nw1', headline: 'Unidentified Wallet Transfers 9,493 Bitcoin Worth $443.2 Million', source: 'Tokenpost · 24m ago', ticker: 'BTC', change: 3.16, summary: 'On-chain whale trackers flagged a massive transfer of 9,493 BTC between unknown cold storage wallets, sparking speculation of institutional OTC settlement.', url: 'https://cointelegraph.com/tags/bitcoin', imageUrl: '' },
    { id: 'nw2', headline: "Ondo sets its sights on Japan's $843 billion ETF market", source: 'Crypto news · 31m ago', ticker: 'ONDO', change: 5.68, summary: 'Tokenized real-world asset protocol Ondo Finance is expanding institutional tokenized treasury access across Asia-Pacific financial hubs.', url: 'https://cointelegraph.com/tags/rwa', imageUrl: '' },
    { id: 'nw3', headline: 'U.S. Crude Oil Supplies Post Weekly Increase', source: 'WSJ · 32m ago', ticker: 'CL', change: -3.65, summary: 'Commercial crude oil inventories rose more than expected this week according to EIA figures, pressuring energy commodity futures.', url: 'https://www.wsj.com/news/markets/oil-gold-commodities-futures', imageUrl: '' }
  ];

  const PREDICT_CATEGORIES = [
    {
      catKey: 'SPORTS',
      sectionTitle: 'Soccer',
      viewAllLabel: 'View All Soccer',
      events: [
        {
          id: 'ev_epl1', league: 'EPL', date: 'Dec 26', title: 'Aston Villa vs Leeds United', extra: '3 Markets',
          outcomes: [
            { name: 'Aston Villa', pct: 44, barColor: '#BE4B7B', iconType: 'soccer', iconBg: '#5A1634' },
            { name: 'Leeds United', pct: 29, barColor: '#3B82F6', iconType: 'soccer', iconBg: '#1D4ED8' }
          ]
        },
        {
          id: 'ev_epl2', league: 'EPL', date: 'Dec 27', title: 'Arsenal vs Chelsea', extra: '5 Markets', hiddenByDefault: true,
          outcomes: [
            { name: 'Arsenal', pct: 58, barColor: '#EF4444', iconType: 'soccer', iconBg: '#991B1B' },
            { name: 'Chelsea', pct: 24, barColor: '#3B82F6', iconType: 'soccer', iconBg: '#1E3A8A' }
          ]
        }
      ]
    },
    {
      catKey: 'SPORTS',
      sectionTitle: 'Boxing',
      viewAllLabel: '',
      events: [
        {
          id: 'ev_box1', league: 'Boxing', date: 'Dec 25', title: 'Jake Paul vs Cedric Doumbe', extra: '',
          outcomes: [
            { name: 'Jake Paul', pct: 70, barColor: '#EAB308', iconType: 'flag', flagCode: 'US' },
            { name: 'Cedric Doumbe wins', pct: 31, barColor: '#3B82F6', iconType: 'flag', flagCode: 'FR' }
          ]
        }
      ]
    },
    {
      catKey: 'CRYPTO',
      sectionTitle: 'Crypto',
      viewAllLabel: '',
      events: [
        {
          id: 'ev_btc1h', league: 'Up or Down', date: '09:23', title: 'Bitcoin 1h Target $46,587.00', dynamicBtcTarget: true, extra: '',
          outcomes: [
            { name: 'Up', pct: 98, barColor: '#31D870', iconType: 'up-tri' },
            { name: 'Down', pct: 2, barColor: '#F2495E', iconType: 'down-tri' }
          ]
        },
        {
          id: 'ev_sol24h', league: 'Up or Down', date: '23:59', title: 'Solana Above $60.00 Midnight UTC?', extra: '',
          outcomes: [
            { name: 'Up', pct: 54, barColor: '#31D870', iconType: 'up-tri' },
            { name: 'Down', pct: 46, barColor: '#F2495E', iconType: 'down-tri' }
          ]
        }
      ]
    },
    {
      catKey: 'SPORTS',
      sectionTitle: 'Basketball',
      viewAllLabel: 'View All Basketball',
      events: [
        {
          id: 'ev_bb1', league: 'College Basketball (M)', date: 'Dec 24', title: 'Ohio vs Robert Morris', extra: '',
          outcomes: [
            { name: 'Ohio', pct: 72, barColor: '#D4D4DC', iconType: 'basketball', iconBg: '#14532D' },
            { name: 'Robert Morris', pct: 29, barColor: '#60A5FA', iconType: 'basketball', iconBg: '#1E3A8A' }
          ]
        },
        {
          id: 'ev_bb2', league: 'College Basketball (M)', date: 'Dec 24', title: 'New Mexico vs Boise State', extra: '',
          outcomes: [
            { name: 'New Mexico', pct: 61, barColor: '#F87171', iconType: 'basketball', iconBg: '#991B1B' },
            { name: 'Boise State', pct: 41, barColor: '#3B82F6', iconType: 'basketball', iconBg: '#1D4ED8' }
          ]
        },
        {
          id: 'ev_bb3', league: 'Pro Basketball (M)', date: 'Dec 24', title: 'SA Spurs vs BKN Nets', extra: '',
          outcomes: [
            { name: 'SA Spurs', pct: 83, barColor: '#E4E4EA', iconType: 'basketball', iconBg: '#52525B' },
            { name: 'BKN Nets', pct: 17, barColor: '#F2495E', iconType: 'basketball', iconBg: '#18181B' }
          ]
        },
        {
          id: 'ev_bb4', league: 'Pro Basketball (M)', date: 'Dec 25', title: 'LA Lakers vs GS Warriors', extra: '', hiddenByDefault: true,
          outcomes: [
            { name: 'LA Lakers', pct: 55, barColor: '#FACC15', iconType: 'basketball', iconBg: '#581C87' },
            { name: 'GS Warriors', pct: 45, barColor: '#3B82F6', iconType: 'basketball', iconBg: '#1D4ED8' }
          ]
        }
      ]
    },
    {
      catKey: 'SPORTS',
      sectionTitle: 'American Football',
      viewAllLabel: 'View All Football',
      events: [
        {
          id: 'ev_fb1', league: 'NCAA Football', date: 'Dec 24', title: 'Louisiana vs Jacksonville St.', extra: '',
          outcomes: [
            { name: 'Louisiana', pct: 66, barColor: '#DC2626', iconType: 'football', iconBg: '#B91C1C' },
            { name: 'Jacksonville St.', pct: 35, barColor: '#9CA3AF', iconType: 'football', iconBg: '#27272A' }
          ]
        },
        {
          id: 'ev_fb2', league: 'Pro Football', date: 'Dec 25', title: 'KC Chiefs vs PIT Steelers', extra: '', hiddenByDefault: true,
          outcomes: [
            { name: 'KC Chiefs', pct: 64, barColor: '#EF4444', iconType: 'football', iconBg: '#991B1B' },
            { name: 'PIT Steelers', pct: 36, barColor: '#FACC15', iconType: 'football', iconBg: '#18181B' }
          ]
        }
      ]
    },
    {
      catKey: 'POLITICS',
      sectionTitle: 'Politics & Economics',
      viewAllLabel: '',
      events: [
        {
          id: 'ev_pol1', league: 'Macro', date: 'Jan 28', title: 'Fed Rate Cut in Q1 2027?', extra: '4 Markets',
          outcomes: [
            { name: 'Yes', pct: 62, barColor: '#31D870', iconType: 'up-tri' },
            { name: 'No', pct: 38, barColor: '#F2495E', iconType: 'down-tri' }
          ]
        }
      ]
    },
    {
      catKey: 'ENTERTAINMENT',
      sectionTitle: 'Entertainment',
      viewAllLabel: '',
      events: [
        {
          id: 'ev_ent1', league: 'Gaming', date: 'Q2 2027', title: 'GTA VI PC Port Announced Before June?', extra: '2 Markets',
          outcomes: [
            { name: 'Yes', pct: 48, barColor: '#31D870', iconType: 'up-tri' },
            { name: 'No', pct: 52, barColor: '#F2495E', iconType: 'down-tri' }
          ]
        }
      ]
    }
  ];

  const DAPPS = [
    { name: 'Jupiter', cat: 'DEX Aggregator', bg: '#162822', url: 'https://jup.ag', action: 'swap' },
    { name: 'Pump.fun', cat: 'Memecoins', bg: '#15261D', url: 'https://pump.fun', action: 'memes' },
    { name: 'Hyperliquid', cat: 'Perps DEX', bg: '#102422', url: 'https://app.hyperliquid.xyz', action: 'perps' },
    { name: 'Magic Eden', cat: 'NFT Market', bg: '#2B1524', url: 'https://magiceden.io', action: 'nfts' },
    { name: 'Tensor', cat: 'Pro NFT Trade', bg: '#142230', url: 'https://www.tensor.trade', action: 'nfts' },
    { name: 'Polymarket', cat: 'Predictions', bg: '#172033', url: 'https://polymarket.com', action: 'predict' }
  ];

  const PRESETS = {
    exact: {
      name: 'Account 1', handle: '@account1', avatar: '', cashBalance: 0.00, pnlOverrideDollar: null, pnlOverridePct: null,
      tokens: [{ id: 'sol', name: 'Solana', symbol: 'SOL', chain: 'sol', balance: 0.00065, price: 58.70, change24h: 2.11, verified: true, color: '#9945FF' }],
      perps: []
    },
    degen: {
      name: 'Account 1', handle: '@degen', avatar: 'degen', cashBalance: 850.00, pnlOverrideDollar: null, pnlOverridePct: null,
      tokens: [
        { id: 'sol', name: 'Solana', symbol: 'SOL', chain: 'sol', balance: 245.5, price: 58.70, change24h: 2.11, verified: true, color: '#9945FF' },
        { id: 'wif', name: 'dogwifhat', symbol: 'WIF', chain: 'sol', balance: 8500, price: 0.109, change24h: 4.81, verified: true, color: '#D49B6A' },
        { id: 'usdc', name: 'USD Coin', symbol: 'USDC', chain: 'sol', balance: 2210, price: 1.00, change24h: 0.01, verified: true, color: '#2775CA' }
      ],
      perps: [{ id: 'pd1', market: 'WIF-PERP', side: 'LONG', leverage: 15, margin: 1400, entryPrice: 0.102, markPrice: 0.109 }]
    },
    whale: {
      name: 'Account 1', handle: '@solwhale', avatar: 'whale', cashBalance: 38500.00, pnlOverrideDollar: null, pnlOverridePct: null,
      tokens: [
        { id: 'sol', name: 'Solana', symbol: 'SOL', chain: 'sol', balance: 5950, price: 58.70, change24h: 2.11, verified: true, color: '#9945FF' },
        { id: 'usdc', name: 'USD Coin', symbol: 'USDC', chain: 'sol', balance: 66500, price: 1.00, change24h: 0.01, verified: true, color: '#2775CA' },
        { id: 'jup', name: 'Jupiter', symbol: 'JUP', chain: 'sol', balance: 82000, price: 0.1902, change24h: 2.15, verified: true, color: '#19D18C' },
        { id: 'wif', name: 'dogwifhat', symbol: 'WIF', chain: 'sol', balance: 45000, price: 0.109, change24h: 4.81, verified: true, color: '#D49B6A' }
      ],
      perps: [{ id: 'pw1', market: 'SOL-PERP', side: 'LONG', leverage: 10, margin: 15000, entryPrice: 54.00, markPrice: 58.70 }]
    },
    millionaire: {
      name: 'Cold Vault 1', handle: '@him', avatar: 'crown', cashBalance: 245000.00, pnlOverrideDollar: null, pnlOverridePct: null,
      tokens: [
        { id: 'sol', name: 'Solana', symbol: 'SOL', chain: 'sol', balance: 44500, price: 58.70, change24h: 2.11, verified: true, color: '#9945FF' },
        { id: 'usdc', name: 'USD Coin', symbol: 'USDC', chain: 'sol', balance: 940000, price: 1.00, change24h: 0.01, verified: true, color: '#2775CA' },
        { id: 'btc', name: 'Bitcoin', symbol: 'BTC', chain: 'btc', balance: 6.5, price: 46809.21, change24h: 3.08, verified: true, color: '#F7931A' },
        { id: 'eth', name: 'Ethereum', symbol: 'ETH', chain: 'eth', balance: 55, price: 1505.14, change24h: 2.36, verified: true, color: '#627EEA' }
      ],
      perps: [
        { id: 'pm1', market: 'SOL-PERP', side: 'LONG', leverage: 10, margin: 40000, entryPrice: 53.00, markPrice: 58.70 },
        { id: 'pm2', market: 'BTC-PERP', side: 'LONG', leverage: 5, margin: 60000, entryPrice: 44000, markPrice: 46809.21 }
      ]
    },
    rekt: {
      name: 'Account 1', handle: '@liquidated', avatar: 'rekt', cashBalance: 120.00, pnlOverrideDollar: -64210.50, pnlOverridePct: -78.42,
      tokens: [
        { id: 'sol', name: 'Solana', symbol: 'SOL', chain: 'sol', balance: 62.4, price: 58.70, change24h: -19.4, verified: true, color: '#9945FF' },
        { id: 'wif', name: 'dogwifhat', symbol: 'WIF', chain: 'sol', balance: 1900, price: 0.109, change24h: -34.2, verified: true, color: '#D49B6A' },
        { id: 'usdc', name: 'USD Coin', symbol: 'USDC', chain: 'sol', balance: 1620, price: 1.00, change24h: 0.00, verified: true, color: '#2775CA' }
      ],
      perps: [{ id: 'prk1', market: 'SOL-PERP', side: 'LONG', leverage: 20, margin: 3500, entryPrice: 64.50, markPrice: 58.70 }]
    }
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.accounts) || parsed.accounts.length === 0) {
        return structuredClone(DEFAULT_STATE);
      }
      const merged = { ...structuredClone(DEFAULT_STATE), ...parsed };
      if (!Array.isArray(merged.watchlist) || !merged.watchlist.length) {
        merged.watchlist = structuredClone(DEFAULT_STATE.watchlist);
      }
      for (const acc of merged.accounts) {
        if (!Array.isArray(acc.predictions)) acc.predictions = [];
        if (!Array.isArray(acc.perps)) acc.perps = [];
        if (!Array.isArray(acc.activities)) acc.activities = [];
        if (!Array.isArray(acc.nfts)) acc.nfts = [];
        if (!Array.isArray(acc.recentRecipients)) acc.recentRecipients = [];
        if (typeof acc.stakedSol !== 'number') acc.stakedSol = 0;
        if (!acc.stakeValidator) acc.stakeValidator = 'Phantom Validator';
        for (const t of (acc.tokens || [])) {
          if (!Number.isFinite(t.avgEntry) || t.avgEntry <= 0) {
            t.avgEntry = +(t.price * (t.change24h ? (1 / (1 + t.change24h / 100)) : 1)).toFixed(6);
          }
          if (!Number.isFinite(t.realizedPnl)) t.realizedPnl = 0;
        }
      }
      if (!Array.isArray(merged.hiddenTokens)) merged.hiddenTokens = [];
      if (!CURRENCY_CONFIG[merged.currency]) merged.currency = 'USD';
      return merged;
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  let state = loadState();
  let liveTickTimer = null;
  let marketPollTimer = null;
  let activeWs = null;
  let wsReconnectTimer = null;
  let wsRenderQueued = false;
  let activeTradeFilter = 'Trending';
  let activePredictCat = 'ALL';
  let expandedSportBlocks = new Set();
  let marketStatus = { state: 'connecting', label: 'Connecting...' };
  let pendingNewTokenMeta = null;
  let secondsElapsed = 0;
  let searchDebounceTimer = null;
  let lastLiveSearchResults = [];
  let supportChatHistory = [
    { sender: 'bot', text: 'Hi! Welcome to Phantom Support. Ask me anything about Swaps, Deposits, Perps, Phantom Cash, or Predictions.' }
  ];

  const liveMarketCache = new Map();

  const getActiveAccount = () =>
    state.accounts.find(a => a.id === state.activeAccountId) || state.accounts[0];

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch { return false; }
  }

  // Formatting Helpers (Multi-Currency + Privacy Mode aware)
  const getCurCfg = () => CURRENCY_CONFIG[state.currency] || CURRENCY_CONFIG.USD;

  const fmtUSD = (n, signed = false, ignorePrivacy = false) => {
    if (!ignorePrivacy && state.hideBalances) return '•••••';
    const cfg = getCurCfg();
    const conv = n * cfg.rate;
    const abs = Math.abs(conv);
    if (signed && cfg.decimals > 0 && abs > 0 && abs < 0.01) {
      return `${conv >= 0 ? '+' : '-'}<${cfg.symbol}0.01`;
    }
    const str = abs.toLocaleString(cfg.locale, {
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals
    });
    if (signed) return `${conv >= 0 ? '+' : '-'}${cfg.symbol}${str}`;
    return `${conv < 0 ? '-' : ''}${cfg.symbol}${str}`;
  };

  const fmtRawUSD = (n, signed = false) => {
    const abs = Math.abs(n);
    if (signed && abs > 0 && abs < 0.01) return `${n >= 0 ? '+' : '-'}<$0.01`;
    const str = abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (signed) return `${n >= 0 ? '+' : '-'}$${str}`;
    return `${n < 0 ? '-' : ''}$${str}`;
  };

  const fmtCompactMC = (n) => {
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T MC`;
    if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B MC`;
    if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M MC`;
    if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K MC`;
    return `$${n.toFixed(0)} MC`;
  };

  const fmtTokenAmount = (n) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (n >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
    if (n >= 1) return n.toLocaleString('en-US', { maximumFractionDigits: 4 });
    return n.toLocaleString('en-US', { maximumFractionDigits: 6 });
  };

  const fmtPrice = (p) => {
    if (!Number.isFinite(p)) return '$0.00';
    const cfg = getCurCfg();
    const conv = p * cfg.rate;
    if (cfg.decimals === 0 && conv >= 1) {
      return `${cfg.symbol}${Math.round(conv).toLocaleString(cfg.locale)}`;
    }
    if (conv < 0.001) return `${cfg.symbol}${conv.toFixed(8).replace(/0+$/, '')}`;
    if (conv < 0.01) return `${cfg.symbol}${conv.toFixed(6)}`;
    if (conv < 1) return `${cfg.symbol}${conv.toFixed(4)}`;
    return `${cfg.symbol}${conv.toLocaleString(cfg.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const fmtMMSS = (secTotal) => {
    const s = ((secTotal % 300) + 300) % 300;
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  const shortAddr = (addr) => addr && addr.length > 12 ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : (addr || '');
  const midAddr = (addr) => addr && addr.length > 14 ? `${addr.slice(0, 6)}...${addr.slice(-6)}` : (addr || '');

  function randomBase58(len = 44) {
    const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let s = '';
    for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function deriveChainAddress(solAddr, chain) {
    const s = solAddr || DEFAULT_STATE.accounts[0].walletAddress;
    let hash = 0;
    for (let i = 0; i < s.length; i++) hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
    const hexChars = '0123456789abcdef';
    const c = (chain || 'sol').toLowerCase();
    if (c === 'eth' || c === 'base' || c === 'bnb' || c === 'polygon' || c === 'arc' || c === 'robinhood' || c === 'hyperevm') {
      let h = '0x';
      for (let i = 0; i < 40; i++) h += hexChars[Math.abs((hash + i * 31 + s.charCodeAt(i % s.length)) % 16)];
      return h;
    }
    if (c === 'btc_taproot') {
      const b32 = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
      let b = 'bc1p';
      for (let i = 0; i < 58; i++) b += b32[Math.abs((hash + i * 23 + s.charCodeAt(i % s.length)) % 32)];
      return b;
    }
    if (c === 'btc' || c === 'btc_segwit') {
      const b32 = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
      let b = 'bc1q';
      for (let i = 0; i < 38; i++) b += b32[Math.abs((hash + i * 19 + s.charCodeAt(i % s.length)) % 32)];
      return b;
    }
    return s;
  }

  async function syncLiveFxRates() {
    try {
      const data = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD', 4500);
      const r = data?.rates;
      if (r) {
        for (const code of ['IDR', 'EUR', 'GBP', 'SGD', 'JPY']) {
          if (r[code] > 0) CURRENCY_CONFIG[code].rate = r[code];
        }
        if (state.currency !== 'USD') renderAll();
      }
    } catch { /* fallback rates remain active */ }
  }

  function avatarMarkup(avatarVal) {
    return Icons.avatarHTML(avatarVal);
  }

  function getCatalogPrice(sym) {
    const s = (sym || '').toUpperCase();
    if (STABLECOINS.has(s)) return 1.00;
    if (liveMarketCache.has(s)) return liveMarketCache.get(s).price;
    const cat = MARKET_CATALOG.find(x => x.symbol === s);
    if (cat) return cat.price;
    for (const list of Object.values(TRADE_MARKETS_BY_FILTER)) {
      const found = list.find(x => x.symbol === s);
      if (found) return found.price;
    }
    return 1.00;
  }

  function ensureTokenInAccount(acc, meta) {
    const sym = (meta.symbol || '').toUpperCase();
    let tok = acc.tokens.find(t => t.symbol.toUpperCase() === sym);
    if (!tok) {
      const cat = MARKET_CATALOG.find(x => x.symbol === sym);
      const live = liveMarketCache.get(sym);
      tok = {
        id: 'tok_' + sym.toLowerCase() + '_' + Date.now(),
        name: meta.name || cat?.name || sym,
        symbol: sym,
        chain: meta.chain || cat?.chain || 'sol',
        balance: 0,
        price: live?.price || meta.price || cat?.price || 1,
        change24h: live?.change24h ?? meta.change24h ?? cat?.change24h ?? 0,
        verified: true,
        color: '#B4A7FA',
        address: meta.address || '',
        logoUrl: meta.logoUrl || '',
        avgEntry: live?.price || meta.price || cat?.price || 1,
        realizedPnl: 0
      };
      acc.tokens.push(tok);
    }
    return tok;
  }

  function updateTokenAvgEntryOnBuy(tok, addedQty, buyPrice) {
    if (!tok || addedQty <= 0 || !(buyPrice > 0)) return;
    const prevQty = Math.max(0, tok.balance);
    const prevAvg = Number.isFinite(tok.avgEntry) && tok.avgEntry > 0 ? tok.avgEntry : buyPrice;
    const newQty = prevQty + addedQty;
    tok.avgEntry = newQty > 0 ? +(((prevQty * prevAvg) + (addedQty * buyPrice)) / newQty).toFixed(6) : buyPrice;
  }

  function deductUsdPayment(acc, usdNeeded, source) {
    if (source === 'cash') {
      if ((acc.cashBalance || 0) + 1e-6 < usdNeeded) return { ok: false, reason: 'Insufficient Cash balance' };
      acc.cashBalance = Math.max(0, acc.cashBalance - usdNeeded);
      return { ok: true, label: 'Cash' };
    }
    if (source === 'usdc') {
      const usdc = acc.tokens.find(t => t.symbol.toUpperCase() === 'USDC');
      if (!usdc || usdc.balance + 1e-6 < usdNeeded) return { ok: false, reason: 'Insufficient USDC balance' };
      usdc.balance = Math.max(0, usdc.balance - usdNeeded);
      return { ok: true, label: 'USDC' };
    }
    if (source === 'sol') {
      const sol = acc.tokens.find(t => t.symbol.toUpperCase() === 'SOL');
      const solPrice = sol?.price || getCatalogPrice('SOL');
      const solNeeded = usdNeeded / (solPrice || 1);
      if (!sol || sol.balance + 1e-9 < solNeeded) return { ok: false, reason: 'Insufficient SOL balance' };
      sol.balance = Math.max(0, sol.balance - solNeeded);
      return { ok: true, label: `${fmtTokenAmount(solNeeded)} SOL` };
    }
    if (source === 'gpay') {
      return { ok: true, label: 'Google Pay' };
    }
    return { ok: false, reason: 'Invalid payment method' };
  }

  function calcPerpStats(p) {
    const sizeUsd = p.margin * p.leverage;
    const entry = p.entryPrice || 1;
    const pctMove = (p.markPrice - entry) / entry;
    const signedMove = p.side === 'SHORT' ? -pctMove : pctMove;
    const pnlUsd = sizeUsd * signedMove;
    const roePct = p.margin > 0 ? (pnlUsd / p.margin) * 100 : 0;
    const equity = Math.max(0, p.margin + pnlUsd);
    const liqPrice = p.side === 'SHORT'
      ? entry * (1 + 0.9 / Math.max(1, p.leverage))
      : Math.max(0.000001, entry * (1 - 0.9 / Math.max(1, p.leverage)));
    return { sizeUsd, pnlUsd, roePct, equity, liqPrice };
  }

  function calcPredPositionValue(pos) {
    let curPct = pos.entryPct;
    if (pos.symbol && liveMarketCache.has(pos.symbol)) {
      const curPx = liveMarketCache.get(pos.symbol).price;
      const movePct = ((curPx - (pos.refPrice || curPx)) / (pos.refPrice || 1)) * 100;
      const shift = Math.max(-25, Math.min(25, movePct * 12));
      curPct = pos.choice.toLowerCase() === 'up' || pos.choice.toLowerCase() === 'yes'
        ? Math.max(2, Math.min(98, pos.entryPct + shift))
        : Math.max(2, Math.min(98, pos.entryPct - shift));
    }
    const curValue = pos.shares * (curPct / 100);
    const pnl = curValue - pos.stake;
    return { curPct, curValue, pnl };
  }

  function computeAccountPortfolio(acc) {
    let tokenTotal = 0;
    let prevTokenTotal = 0;
    for (const t of (acc.tokens || [])) {
      const val = t.balance * t.price;
      tokenTotal += val;
      const denom = 1 + (t.change24h / 100);
      prevTokenTotal += denom > 0 ? val / denom : val;
    }

    let perpsEquity = 0;
    let perpsPnl = 0;
    for (const p of (acc.perps || [])) {
      const s = calcPerpStats(p);
      perpsEquity += s.equity;
      perpsPnl += s.pnlUsd;
    }

    let predsEquity = 0;
    let predsPnl = 0;
    for (const pr of (acc.predictions || [])) {
      const v = calcPredPositionValue(pr);
      predsEquity += v.curValue;
      predsPnl += v.pnl;
    }

    const solPrice = acc.tokens.find(t => t.symbol.toUpperCase() === 'SOL')?.price || getCatalogPrice('SOL');
    const stakedSolUsd = (Number(acc.stakedSol) || 0) * solPrice;
    const cash = Number(acc.cashBalance) || 0;
    const total = tokenTotal + stakedSolUsd + cash + perpsEquity + predsEquity;

    const autoDollar = (tokenTotal - prevTokenTotal) + perpsPnl + predsPnl;
    const basePrev = prevTokenTotal + stakedSolUsd + cash + (perpsEquity - perpsPnl) + (predsEquity - predsPnl);
    const autoPct = basePrev > 0 ? (autoDollar / basePrev) * 100 : 0;

    const pnlDollar = acc.pnlOverrideDollar !== null && acc.pnlOverrideDollar !== ''
      ? Number(acc.pnlOverrideDollar)
      : autoDollar;
    const pnlPct = acc.pnlOverridePct !== null && acc.pnlOverridePct !== ''
      ? Number(acc.pnlOverridePct)
      : autoPct;

    return { total, tokenTotal, cash, perpsEquity, perpsPnl, predsEquity, pnlDollar, pnlPct };
  }

  function chainBadgeHTML(tok) {
    const sym = (tok.symbol || '').toUpperCase();
    const c = (tok.chain || 'sol').toLowerCase();
    if ((sym === 'SOL' && c === 'sol') || (sym === 'ETH' && c === 'eth') || (sym === 'BTC' && c === 'btc')) {
      return '';
    }
    if (c === 'eth') {
      return `<span class="chain-badge eth"><svg width="8" height="8" viewBox="0 0 24 24" fill="#fff"><path d="M12 2L5.5 12.2 12 16l6.5-3.8L12 2zm0 15.5L5.5 13.7 12 22l6.5-8.3L12 17.5z"/></svg></span>`;
    }
    if (c === 'base') {
      return `<span class="chain-badge base"><span style="width:6px;height:6px;border-radius:50%;background:#fff;display:block;"></span></span>`;
    }
    if (c === 'btc') {
      return `<span class="chain-badge btc">₿</span>`;
    }
    return '';
  }

  function tokenIconSVG(tok, showChain = true, size = 42) {
    const sym = (tok.symbol || '').toUpperCase();
    let inner = '';
    if (tok.logoUrl) {
      inner = `<div class="token-icon" style="width:${size}px;height:${size}px;background:#111114;"><img src="${tok.logoUrl}" alt="${sym}" loading="lazy" /></div>`;
    } else {
      inner = Icons.brandTokenSVG(sym, size);
    }
    return `<div class="token-icon-wrap" style="width:${size}px;height:${size}px;">${inner}${showChain ? chainBadgeHTML(tok) : ''}</div>`;
  }

  // DOM References
  const el = {
    appContent: document.getElementById('appContent'),
    ptrIndicator: document.getElementById('ptrIndicator'),
    androidStatusBar: document.getElementById('androidStatusBar'),
    statusTime: document.getElementById('statusTime'),
    headerAvatar: document.getElementById('headerAvatar'),
    portfolioHero: document.getElementById('portfolioHero'),
    accountTrigger: document.getElementById('accountTrigger'),
    accountName: document.getElementById('accountName'),
    totalBalance: document.getElementById('totalBalance'),
    pnlRow: document.getElementById('pnlRow'),
    pnlDollar: document.getElementById('pnlDollar'),
    pnlPercent: document.getElementById('pnlPercent'),
    homeCashCard: document.getElementById('homeCashCard'),
    cashApyLabel: document.getElementById('cashApyLabel'),
    homeCashBalance: document.getElementById('homeCashBalance'),
    targetsCard: document.getElementById('targetsCard'),
    tokenList: document.getElementById('tokenList'),
    homePerpsList: document.getElementById('homePerpsList'),
    homePerpsStrip: document.getElementById('homePerpsStrip'),
    homePredictionsStrip: document.getElementById('homePredictionsStrip'),
    watchlistRows: document.getElementById('watchlistRows'),
    tradeForYouStrip: document.getElementById('tradeForYouStrip'),
    tradeExploreList: document.getElementById('tradeExploreList'),
    tradeLiveList: document.getElementById('tradeLiveList'),
    tradeTopTradersList: document.getElementById('tradeTopTradersList'),
    tradeMemesStrip: document.getElementById('tradeMemesStrip'),
    tradeEarningsStrip: document.getElementById('tradeEarningsStrip'),
    tradeNewsList: document.getElementById('tradeNewsList'),
    predictActivePositionsWrap: document.getElementById('predictActivePositionsWrap'),
    predictFeaturedWrap: document.getElementById('predictFeaturedWrap'),
    predict5mSection: document.getElementById('predict5mSection'),
    predict5mStrip: document.getElementById('predict5mStrip'),
    predictUpcomingSection: document.getElementById('predictUpcomingSection'),
    predictUpcomingStrip: document.getElementById('predictUpcomingStrip'),
    predictCategoriesContainer: document.getElementById('predictCategoriesContainer'),
    searchResultsHeading: document.getElementById('searchResultsHeading'),
    trendingList: document.getElementById('trendingList'),
    dappGrid: document.getElementById('dappGrid'),
    searchOverlay: document.getElementById('searchOverlay'),
    exploreSearchInput: document.getElementById('exploreSearchInput'),
    drawerBackdrop: document.getElementById('drawerBackdrop'),
    accountDrawer: document.getElementById('accountDrawer'),
    drawerAccountsList: document.getElementById('drawerAccountsList'),
    drawerAllTotal: document.getElementById('drawerAllTotal'),
    sheetBackdrop: document.getElementById('sheetBackdrop'),
    modalSheet: document.getElementById('modalSheet'),
    modalSheetContent: document.getElementById('modalSheetContent'),
    larpSheet: document.getElementById('larpSheet'),
    marketStatusPill: document.getElementById('marketStatusPill'),
    toast: document.getElementById('toast'),
    pushNotif: document.getElementById('pushNotif'),
    pushNotifIcon: document.getElementById('pushNotifIcon'),
    pushNotifTitle: document.getElementById('pushNotifTitle'),
    pushNotifMsg: document.getElementById('pushNotifMsg'),
    fullOverlay: document.getElementById('fullOverlay'),
    txConfirmOverlay: document.getElementById('txConfirmOverlay'),
    lockScreenOverlay: document.getElementById('lockScreenOverlay')
  };

  if (el.pushNotifIcon) el.pushNotifIcon.innerHTML = Icons.phantomGhostSVG(36);

  let toastTimer = null;
  function showToast(msg, duration = 2300) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), duration);
  }

  function showPushBanner(title, msg) {
    el.pushNotifTitle.textContent = title;
    el.pushNotifMsg.textContent = msg;
    el.pushNotif.setAttribute('aria-hidden', 'false');
    el.pushNotif.classList.add('show');
    clearTimeout(showPushBanner.timer);
    showPushBanner.timer = setTimeout(() => {
      el.pushNotif.classList.remove('show');
      el.pushNotif.setAttribute('aria-hidden', 'true');
    }, 4500);
  }

  function setMarketStatus(stateName, label) {
    marketStatus = { state: stateName, label };
    if (el.marketStatusPill) {
      el.marketStatusPill.innerHTML = `<span class="status-dot ${stateName}"></span><span>${label}</span>`;
      el.marketStatusPill.classList.toggle('live', stateName === 'live');
    }
  }

  function updateClock() {
    const now = new Date();
    el.statusTime.textContent = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  function pushActivity(acc, { type, title, subtitle, amountText, positive }) {
    const now = new Date();
    const entry = {
      id: 'a' + Date.now() + Math.floor(Math.random() * 999),
      dateGroup: 'Today',
      type,
      title,
      subtitle,
      amountText,
      positive,
      time: `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`,
      sig: randomBase58(44)
    };
    acc.activities.unshift(entry);
    return entry;
  }

  // =========================================================================
  // REALTIME MARKET ENGINE + LIVE NEWS + LIVE DEXSCREENER SEARCH
  // =========================================================================
  async function fetchWithTimeout(url, ms = 4800) {
    const ctrl = new AbortController();
    const id = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(id);
    }
  }

  function collectTrackedSymbols() {
    const syms = new Set(['SOL', 'BTC', 'ETH', 'ZEC', 'ONDO', 'JUP', 'WIF', 'BONK', 'PENGU', 'HYPE', 'FART', 'XRP', 'POPCAT', 'PEPE', 'TRUMP']);
    for (const w of (state.watchlist || [])) if (w.symbol) syms.add(w.symbol.toUpperCase());
    for (const acc of state.accounts) {
      for (const t of (acc.tokens || [])) if (t.symbol) syms.add(t.symbol.toUpperCase());
      for (const p of (acc.perps || [])) {
        const base = (p.market || '').split('-')[0].toUpperCase();
        if (base) syms.add(base);
      }
    }
    return [...syms].filter(s => !STABLECOINS.has(s));
  }

  function applyLivePriceUpdate(sym, price, change24h, mcNum) {
    const key = sym.toUpperCase();
    if (!Number.isFinite(price) || price <= 0) return;

    const prev = liveMarketCache.get(key) || {};
    const finalChg = Number.isFinite(change24h) ? change24h : (prev.change24h ?? 0);
    const finalMc = Number.isFinite(mcNum) && mcNum > 0 ? fmtCompactMC(mcNum) : (prev.mc || '');
    liveMarketCache.set(key, { price, change24h: finalChg, mc: finalMc });

    if (!state.realtimeMarket) return;

    for (const cat of MARKET_CATALOG) {
      if (cat.symbol === key) {
        cat.price = price;
        if (Number.isFinite(change24h)) cat.change24h = change24h;
        if (finalMc) cat.mc = finalMc;
      }
    }

    for (const acc of state.accounts) {
      for (const t of (acc.tokens || [])) {
        const tSym = (t.symbol || '').toUpperCase();
        if (STABLECOINS.has(tSym)) continue;
        if (tSym === key) {
          t.price = price;
          if (Number.isFinite(change24h)) t.change24h = change24h;
        }
      }
      for (const p of (acc.perps || [])) {
        const base = (p.market || '').split('-')[0].toUpperCase();
        if (base === key) p.markPrice = price;
      }
    }

    for (const w of (state.watchlist || [])) {
      if (w.symbol.toUpperCase() === key) {
        w.price = price;
        if (Number.isFinite(change24h)) w.change24h = change24h;
        if (finalMc) w.mc = finalMc;
      }
    }

    for (const hp of HOME_PERP_CARDS) {
      if (hp.symbol === key) hp.price = price;
    }

    for (const list of Object.values(TRADE_MARKETS_BY_FILTER)) {
      for (const item of list) {
        if (item.symbol === key && !item.changeText) {
          item.price = price;
          if (Number.isFinite(change24h)) item.change = change24h;
          if (finalMc && !item.isPerp) item.mc = finalMc;
        }
      }
    }
    for (const fy of TRADE_FOR_YOU) {
      if (fy.symbol === key) {
        fy.price = price;
        if (Number.isFinite(change24h)) fy.change = change24h;
        if (finalMc) fy.mc = finalMc;
      }
    }
    for (const m of MEMES_CARDS) {
      if (m.symbol === key) {
        m.price = price;
        if (Number.isFinite(change24h)) {
          m.changeText = `${change24h >= 0 ? '+' : ''}${change24h.toFixed(2)}%`;
          m.positive = change24h >= 0;
        }
      }
    }
    for (const n of newsFeedItems) {
      if (n.ticker === key && Number.isFinite(change24h)) {
        n.change = change24h;
      }
    }
  }

  function scheduleLiveRender() {
    if (wsRenderQueued) return;
    wsRenderQueued = true;
    requestAnimationFrame(() => {
      wsRenderQueued = false;
      renderHome();
      renderTrade();
      if (document.getElementById('tab-predict').classList.contains('active')) {
        renderActivePredictionsSection();
      }
    });
  }

  async function searchDexScreenerMany(query) {
    const q = (query || '').trim();
    if (!q) return [];
    try {
      const isAddress = q.length >= 30 && !q.includes(' ');
      const url = isAddress
        ? `https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(q)}`
        : `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(q)}`;
      const data = await fetchWithTimeout(url, 5000);
      const pairs = Array.isArray(data?.pairs) ? data.pairs : [];
      const chainMap = { solana: 'sol', ethereum: 'eth', base: 'base', bitcoin: 'btc' };
      const byAddr = new Map();

      for (const p of pairs) {
        const px = parseFloat(p.priceUsd);
        if (!(px > 0) || !p.baseToken?.symbol) continue;
        const key = `${p.chainId}:${p.baseToken.address}`;
        const liq = p.liquidity?.usd || 0;
        if (!byAddr.has(key) || liq > (byAddr.get(key).liq || 0)) {
          byAddr.set(key, {
            name: p.baseToken.name || p.baseToken.symbol,
            symbol: p.baseToken.symbol.toUpperCase(),
            address: p.baseToken.address || '',
            chain: chainMap[p.chainId] || 'sol',
            price: px,
            change24h: parseFloat(p.priceChange?.h24 ?? 0),
            mc: fmtCompactMC(p.marketCap || p.fdv || 0) || `${p.chainId.toUpperCase()}`,
            logoUrl: p.info?.imageUrl || '',
            liq
          });
        }
      }
      return [...byAddr.values()].sort((a, b) => b.liq - a.liq).slice(0, 10);
    } catch {
      return [];
    }
  }

  async function lookupDexScreenerToken(query) {
    const list = await searchDexScreenerMany(query);
    if (!list.length) return null;
    const qUpper = (query || '').trim().toUpperCase();
    return list.find(x => x.symbol === qUpper) || list[0];
  }

  async function syncLiveCryptoNews() {
    try {
      const data = await fetchWithTimeout('https://api.rss2json.com/v1/api.json?rss_url=https://cointelegraph.com/rss', 5500);
      if (data?.status !== 'ok' || !Array.isArray(data.items) || !data.items.length) return;

      const detectTicker = (txt) => {
        const u = txt.toUpperCase();
        if (u.includes('SOLANA') || /\bSOL\b/.test(u)) return 'SOL';
        if (u.includes('ETHEREUM') || /\bETH\b/.test(u)) return 'ETH';
        if (u.includes('XRP') || u.includes('RIPPLE')) return 'XRP';
        if (u.includes('ONDO') || u.includes('RWA')) return 'ONDO';
        if (u.includes('DOGE')) return 'DOGE';
        return 'BTC';
      };

      const parsed = data.items.slice(0, 6).map((item, idx) => {
        const imgMatch = (item.description || '').match(/<img[^>]+src="([^"]+)"/i);
        const cleanDesc = (item.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const ticker = detectTicker(item.title + ' ' + cleanDesc);
        const liveChg = liveMarketCache.get(ticker)?.change24h ?? (idx % 2 === 0 ? 3.16 : -1.42);
        const pub = item.pubDate ? new Date(item.pubDate.replace(' ', 'T') + 'Z') : null;
        const minsAgo = pub && !isNaN(pub) ? Math.max(2, Math.round((Date.now() - pub.getTime()) / 60000)) : (18 + idx * 9);
        const timeStr = minsAgo >= 60 ? `${Math.floor(minsAgo / 60)}h ago` : `${minsAgo}m ago`;

        return {
          id: 'live_nw_' + idx,
          headline: item.title,
          source: `Cointelegraph · ${timeStr}`,
          ticker,
          change: liveChg,
          summary: cleanDesc.slice(0, 320) || item.title,
          url: item.link || 'https://cointelegraph.com',
          imageUrl: item.thumbnail || (imgMatch ? imgMatch[1] : '')
        };
      });

      if (parsed.length >= 3) {
        newsFeedItems = parsed;
        renderTrade();
      }
    } catch { /* keep clean built-in news fallback */ }
  }

  async function syncRealtimePricesREST(showToastOnDone = false) {
    if (!state.realtimeMarket) {
      setMarketStatus('manual', 'Manual Mode');
      return;
    }

    const symbols = collectTrackedSymbols();
    const resolved = new Set();
    let sourceUsed = '';

    // 1. CoinGecko /coins/markets for real Prices + real Market Caps!
    const cgSymbols = symbols.filter(s => COINGECKO_MAP[s]);
    if (cgSymbols.length) {
      try {
        const ids = [...new Set(cgSymbols.map(s => COINGECKO_MAP[s]))].join(',');
        const cgList = await fetchWithTimeout(
          `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${encodeURIComponent(ids)}&sparkline=false`,
          5000
        );
        if (Array.isArray(cgList)) {
          for (const row of cgList) {
            const sym = (row.symbol || '').toUpperCase();
            if (Number(row.current_price) > 0) {
              applyLivePriceUpdate(sym, Number(row.current_price), Number(row.price_change_percentage_24h ?? 0), Number(row.market_cap ?? 0));
              resolved.add(sym);
            }
          }
          if (resolved.size > 0) sourceUsed = 'CoinGecko';
        }
      } catch { /* fallback to Binance */ }
    }

    // 2. Binance 24hr REST for super-fresh spot ticks
    const binanceList = symbols.filter(s => BINANCE_SYMBOLS.has(s));
    if (binanceList.length) {
      try {
        const pairJson = encodeURIComponent(JSON.stringify(binanceList.map(s => `${s}USDT`)));
        const data = await fetchWithTimeout(`https://api.binance.com/api/v3/ticker/24hr?symbols=${pairJson}`, 4200);
        if (Array.isArray(data)) {
          for (const item of data) {
            const sym = item.symbol.replace(/USDT$/, '');
            const price = parseFloat(item.lastPrice);
            const chg = parseFloat(item.priceChangePercent);
            if (price > 0) {
              applyLivePriceUpdate(sym, price, chg);
              resolved.add(sym);
            }
          }
          sourceUsed = 'Binance';
        }
      } catch { /* fallback */ }
    }

    // 3. DexScreener for custom tokens / CAs
    const allCustom = [
      ...state.accounts.flatMap(a => a.tokens || []),
      ...(state.watchlist || [])
    ];
    const uniqueCustom = new Map();
    for (const t of allCustom) {
      const s = (t.symbol || '').toUpperCase();
      if (!STABLECOINS.has(s) && (t.address || !resolved.has(s))) {
        const key = t.address || s;
        if (!uniqueCustom.has(key)) uniqueCustom.set(key, t);
      }
    }

    if (uniqueCustom.size > 0) {
      await Promise.allSettled([...uniqueCustom.values()].slice(0, 6).map(async (tok) => {
        const info = await lookupDexScreenerToken(tok.address || tok.symbol);
        if (info && info.price > 0) {
          applyLivePriceUpdate(tok.symbol, info.price, info.change24h);
          if (info.logoUrl && !tok.logoUrl) tok.logoUrl = info.logoUrl;
          resolved.add(tok.symbol.toUpperCase());
          if (!sourceUsed) sourceUsed = 'DexScreener';
        }
      }));
    }

    if (resolved.size > 0) {
      const wsActive = activeWs && activeWs.readyState === WebSocket.OPEN;
      setMarketStatus('live', wsActive ? `Live (${sourceUsed} WS)` : `Live (${sourceUsed})`);
      saveState();
      renderAll();
      if (showToastOnDone) showToast(`Market synced (${sourceUsed})`);
    } else {
      setMarketStatus('offline', 'Offline / Cached');
      if (showToastOnDone) showToast('Unable to reach price server');
    }
  }

  function closeMarketSocket() {
    clearTimeout(wsReconnectTimer);
    if (activeWs) {
      try {
        activeWs.onclose = null;
        activeWs.onerror = null;
        activeWs.close();
      } catch { /* ignore */ }
      activeWs = null;
    }
  }

  function connectMarketWebSocket(useOkxFallback = false) {
    closeMarketSocket();
    if (!state.realtimeMarket) return;

    const tracked = collectTrackedSymbols().filter(s => BINANCE_SYMBOLS.has(s)).slice(0, 20);
    if (!tracked.length) return;

    if (!useOkxFallback) {
      const streams = tracked.map(s => `${s.toLowerCase()}usdt@miniTicker`).join('/');
      try {
        const ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`);
        activeWs = ws;
        let receivedAny = false;

        const failTimer = setTimeout(() => {
          if (!receivedAny && activeWs === ws) connectMarketWebSocket(true);
        }, 4500);

        ws.onopen = () => setMarketStatus('live', 'Live (Binance WS)');

        ws.onmessage = (evt) => {
          receivedAny = true;
          clearTimeout(failTimer);
          try {
            const msg = JSON.parse(evt.data);
            const d = msg?.data;
            if (!d || !d.s) return;
            const sym = d.s.replace(/USDT$/, '');
            const closePrice = parseFloat(d.c);
            const openPrice = parseFloat(d.o);
            const chg = openPrice > 0 ? ((closePrice - openPrice) / openPrice) * 100 : undefined;
            applyLivePriceUpdate(sym, closePrice, chg);
            scheduleLiveRender();
          } catch { /* ignore */ }
        };

        ws.onerror = () => {
          clearTimeout(failTimer);
          if (activeWs === ws) connectMarketWebSocket(true);
        };

        ws.onclose = () => {
          clearTimeout(failTimer);
          if (state.realtimeMarket && activeWs === ws) {
            wsReconnectTimer = setTimeout(() => connectMarketWebSocket(false), 6000);
          }
        };
      } catch {
        connectMarketWebSocket(true);
      }
    } else {
      try {
        const ws = new WebSocket('wss://ws.okx.com:8443/ws/v5/public');
        activeWs = ws;
        ws.onopen = () => {
          const args = tracked.slice(0, 12).map(s => ({ channel: 'tickers', instId: `${s}-USDT` }));
          ws.send(JSON.stringify({ op: 'subscribe', args }));
          setMarketStatus('live', 'Live (OKX WS)');
        };
        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data);
            const row = msg?.data?.[0];
            if (!row || !row.instId) return;
            const sym = row.instId.replace(/-USDT$/, '');
            const last = parseFloat(row.last);
            const open24 = parseFloat(row.open24h);
            const chg = open24 > 0 ? ((last - open24) / open24) * 100 : undefined;
            applyLivePriceUpdate(sym, last, chg);
            scheduleLiveRender();
          } catch { /* ignore */ }
        };
        ws.onclose = () => {
          if (state.realtimeMarket && activeWs === ws) {
            wsReconnectTimer = setTimeout(() => connectMarketWebSocket(true), 8000);
          }
        };
      } catch { /* REST polling continues */ }
    }
  }

  // ==================== LIVE ECOSYSTEM FEEDS (HYPERLIQUID PERPS, BINANCE 5M, POLYMARKET, DEXSCREENER) ====================
  const live5mOpenMap = new Map();
  let livePolymarketEvents = [];
  let ecosystemPollTimer = null;

  function fmtCompactUsd(val) {
    if (!Number.isFinite(val) || val <= 0) return '$0';
    if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
    if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
    if (val >= 1e3) return `$${(val / 1e3).toFixed(2)}K`;
    return `$${val.toFixed(0)}`;
  }

  async function syncLiveHyperliquidPerps() {
    try {
      const res = await fetch('https://api.hyperliquid.xyz/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'metaAndAssetCtxs' })
      });
      if (!res.ok) return;
      const data = await res.json();
      const universe = data?.[0]?.universe || [];
      const ctxs = data?.[1] || [];
      const byName = new Map();
      for (let i = 0; i < universe.length; i++) {
        const coin = (universe[i]?.name || '').toUpperCase();
        const c = ctxs[i];
        if (!coin || !c) continue;
        const markPx = parseFloat(c.markPx || c.midPx || '0');
        const prevPx = parseFloat(c.prevDayPx || '0');
        const oiCoins = parseFloat(c.openInterest || '0');
        const funding = parseFloat(c.funding || '0');
        const chg24 = prevPx > 0 ? ((markPx - prevPx) / prevPx) * 100 : 0;
        const oiUsd = oiCoins * markPx;
        byName.set(coin, { markPx, chg24, oiUsd, funding });
        if (coin === 'HYPE' && markPx > 0) {
          applyLivePriceUpdate('HYPE', markPx, chg24);
          if (!live5mOpenMap.has('HYPE')) live5mOpenMap.set('HYPE', markPx);
        }
      }

      // Update Home Perps Sentiment Strip with real Hyperliquid OI & Funding sentiment
      for (const card of HOME_PERP_CARDS) {
        const info = byName.get(card.symbol.toUpperCase());
        if (!info || !info.markPx) continue;
        card.price = info.markPx;
        const score = (info.funding * 18000) + (info.chg24 * 3.2);
        const longPct = Math.max(14, Math.min(86, Math.round(50 + score)));
        const shortPct = 100 - longPct;
        card.longPct = longPct;
        card.shortPct = shortPct;
        if (shortPct >= 66) card.sentiment = 'Very Bearish';
        else if (shortPct >= 52) card.sentiment = 'Bearish';
        else if (longPct >= 66) card.sentiment = 'Very Bullish';
        else card.sentiment = 'Bullish';
        const sideLbl = shortPct > longPct ? 'Shorts' : 'Longs';
        card.oiText = `${fmtCompactUsd(info.oiUsd)} ${sideLbl}`;
      }

      // Update Trade -> Explore Markets -> Perps with real Hyperliquid OI & Mark Price
      for (const row of (TRADE_MARKETS_BY_FILTER.Perps || [])) {
        const info = byName.get((row.symbol || '').toUpperCase());
        if (!info || !info.markPx) continue;
        row.price = info.markPx;
        row.change = info.chg24;
        row.mc = `${fmtCompactUsd(info.oiUsd)} OI`;
      }
      scheduleLiveRender();
    } catch { /* keep cached defaults */ }
  }

  async function syncLive5mCandleOpens() {
    const syms = ['BTC', 'SOL', 'ETH'];
    await Promise.all(syms.map(async (sym) => {
      try {
        const res = await fetch(`https://api.binance.com/api/v3/klines?symbol=${sym}USDT&interval=5m&limit=1`);
        if (!res.ok) return;
        const arr = await res.json();
        const openPx = parseFloat(arr?.[0]?.[1] || '0');
        const closePx = parseFloat(arr?.[0]?.[4] || '0');
        if (openPx > 0) live5mOpenMap.set(sym, openPx);
        if (closePx > 0 && !liveMarketCache.has(sym)) applyLivePriceUpdate(sym, closePx);
      } catch { /* ignore */ }
    }));
    const hypeLive = liveMarketCache.get('HYPE')?.price;
    if (hypeLive > 0) live5mOpenMap.set('HYPE', hypeLive);
  }

  async function syncLivePolymarketEvents() {
    try {
      const res = await fetch('https://gamma-api.polymarket.com/events?active=true&closed=false&limit=10&order=volume24hr&ascending=false');
      if (!res.ok) return;
      const events = await res.json();
      if (!Array.isArray(events) || !events.length) return;
      const parsed = [];
      for (const ev of events) {
        const m = ev?.markets?.[0];
        if (!m || !m.outcomePrices) continue;
        let prices = [];
        let outs = [];
        try { prices = typeof m.outcomePrices === 'string' ? JSON.parse(m.outcomePrices) : m.outcomePrices; } catch {}
        try { outs = typeof m.outcomes === 'string' ? JSON.parse(m.outcomes) : (m.outcomes || ['Yes', 'No']); } catch {}
        const p0 = Math.max(1, Math.min(99, Math.round(parseFloat(prices[0] || '0.5') * 100)));
        const p1 = Math.max(1, Math.min(99, Math.round(parseFloat(prices[1] || String(1 - p0 / 100)) * 100)));
        parsed.push({
          title: (ev.title || m.question || '').slice(0, 44),
          category: (ev.tags?.[0]?.label || 'Live').toUpperCase(),
          outA: String(outs[0] || 'Yes').slice(0, 18),
          outB: String(outs[1] || 'No').slice(0, 18),
          pctA: p0,
          pctB: p1
        });
      }
      if (parsed.length) {
        livePolymarketEvents = parsed;
        renderHome();
        renderPredict();
      }
    } catch { /* ignore */ }
  }

  async function syncLiveDexTrending() {
    try {
      const res = await fetch('https://api.dexscreener.com/token-boosts/top/v1');
      if (!res.ok) return;
      const boosts = await res.json();
      if (!Array.isArray(boosts) || !boosts.length) return;
      const solAddrs = [];
      const seen = new Set();
      for (const b of boosts) {
        if (b.chainId === 'solana' && b.tokenAddress && !seen.has(b.tokenAddress)) {
          seen.add(b.tokenAddress);
          solAddrs.push(b.tokenAddress);
          if (solAddrs.length >= 10) break;
        }
      }
      if (!solAddrs.length) return;
      const pRes = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${solAddrs.join(',')}`);
      if (!pRes.ok) return;
      const pData = await pRes.json();
      const pairs = pData?.pairs || [];
      const bestByAddr = new Map();
      for (const p of pairs) {
        const addr = p?.baseToken?.address;
        if (!addr) continue;
        const liq = Number(p?.liquidity?.usd || 0);
        const cur = bestByAddr.get(addr);
        if (!cur || liq > Number(cur?.liquidity?.usd || 0)) bestByAddr.set(addr, p);
      }
      const liveRows = [];
      let rank = 1;
      for (const addr of solAddrs) {
        const p = bestByAddr.get(addr);
        if (!p || !p.baseToken?.symbol) continue;
        const px = parseFloat(p.priceUsd || '0');
        const chg = parseFloat(p.priceChange?.h24 || '0');
        const mcVal = parseFloat(p.marketCap || p.fdv || '0');
        if (!(px > 0)) continue;
        const symUp = p.baseToken.symbol.toUpperCase();
        const logo = p.info?.imageUrl || '';
        const mcStr = mcVal > 0 ? `${fmtCompactUsd(mcVal)} MC` : 'Solana DEX';
        liveMarketCache.set(symUp, { price: px, change24h: chg, mc: mcStr, logoUrl: logo });
        liveRows.push({
          rank: rank <= 3 ? rank : 0,
          name: symUp,
          symbol: symUp,
          mc: mcStr,
          price: px,
          change: chg,
          logoUrl: logo,
          address: addr
        });
        rank++;
        if (liveRows.length >= 6) break;
      }
      if (liveRows.length >= 3) {
        TRADE_MARKETS_BY_FILTER.Trending = liveRows;
        TRADE_MARKETS_BY_FILTER.Memes = liveRows.map((r, i) => ({ ...r, rank: i < 3 ? i + 1 : 0 }));
        const avatarKeys = ['default', 'whale', 'degen'];
        for (let i = 0; i < Math.min(3, liveRows.length); i++) {
          const r = liveRows[i];
          TRADE_FOR_YOU[i] = {
            name: r.name,
            symbol: r.symbol,
            mc: r.mc,
            change: r.change,
            viewers: Math.max(2, Math.round(Math.abs(r.change) * 0.6) + (i * 5 + 3)),
            viewerKey: avatarKeys[i % avatarKeys.length],
            price: r.price,
            logoUrl: r.logoUrl,
            address: r.address
          };
        }
        renderTrade();
      }
    } catch { /* keep defaults */ }
  }

  function syncLivePhantomEcosystem() {
    syncLiveHyperliquidPerps();
    syncLive5mCandleOpens();
    syncLivePolymarketEvents();
    syncLiveDexTrending();
  }

  function setupMarketEngine() {
    clearInterval(marketPollTimer);
    clearInterval(ecosystemPollTimer);
    clearInterval(liveTickTimer);
    closeMarketSocket();

    if (state.realtimeMarket) {
      setMarketStatus('connecting', 'Syncing...');
      syncRealtimePricesREST(false);
      syncLiveCryptoNews();
      syncLivePhantomEcosystem();
      connectMarketWebSocket(false);
      marketPollTimer = setInterval(() => syncRealtimePricesREST(false), 20000);
      ecosystemPollTimer = setInterval(() => syncLivePhantomEcosystem(), 45000);
    } else {
      setMarketStatus('manual', 'Manual Mode');
      if (state.liveTick) {
        liveTickTimer = setInterval(() => {
          const acc = getActiveAccount();
          for (const t of acc.tokens) {
            if (STABLECOINS.has((t.symbol || '').toUpperCase())) continue;
            const delta = (Math.random() - 0.49) * 0.0022;
            t.price = Math.max(0.000001, t.price * (1 + delta));
          }
          for (const p of (acc.perps || [])) {
            const delta = (Math.random() - 0.49) * 0.0025;
            p.markPrice = Math.max(0.000001, p.markPrice * (1 + delta));
          }
          renderHome();
        }, 2600);
      }
    }
  }

  function generateSparklinePoints(positive, seed, count = 28, basePrice = 100) {
    const values = [];
    let cur = basePrice * (positive ? 0.94 : 1.06);
    for (let i = 0; i < count; i++) {
      const progress = i / (count - 1);
      const target = basePrice * (positive ? (0.94 + 0.06 * progress) : (1.06 - 0.06 * progress));
      const noise = (Math.sin(i * 0.7 + seed) * 0.012 + Math.cos(i * 1.4 + seed) * 0.008) * basePrice;
      cur = target + noise;
      values.push(Math.max(0.0000001, cur));
    }
    values[values.length - 1] = basePrice;
    return values;
  }

  function pointsToPath(values, w = 320, h = 100) {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const pts = values.map((val, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = (h - 10) - ((val - min) / span) * (h - 22);
      return { x, y, val };
    });
    const d = `M ${pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')}`;
    return { d, pts, min, max };
  }

  function generateSparklinePath(positive, seed, w = 320, h = 100) {
    return pointsToPath(generateSparklinePoints(positive, seed, 28, 100), w, h).d;
  }

  async function fetchTokenOhlcData(symbol, tfIdx, fallbackPositive, currentPrice, intervalOverride) {
    const sym = (symbol || '').toUpperCase();
    const tfMap = [
      { interval: '1m', limit: 60 },
      { interval: '15m', limit: 48 },
      { interval: '1h', limit: 48 },
      { interval: '4h', limit: 48 },
      { interval: '1d', limit: 48 },
      { interval: '1w', limit: 52 }
    ];
    const cfg = tfMap[tfIdx] || tfMap[0];
    const iv = intervalOverride || cfg.interval;

    if (state.realtimeMarket && !STABLECOINS.has(sym) && BINANCE_SYMBOLS.has(sym)) {
      try {
        const klines = await fetchWithTimeout(
          `https://api.binance.com/api/v3/klines?symbol=${sym}USDT&interval=${iv}&limit=${cfg.limit}`,
          3800
        );
        if (Array.isArray(klines) && klines.length >= 4) {
          return klines.map(k => ({
            t: Number(k[0]),
            o: parseFloat(k[1]),
            h: parseFloat(k[2]),
            l: parseFloat(k[3]),
            c: parseFloat(k[4])
          }));
        }
      } catch { /* fallback */ }
    }

    const base = currentPrice || 1;
    const vals = generateSparklinePoints(fallbackPositive, sym.charCodeAt(0) + tfIdx * 3.7, 42, base);
    const now = Date.now();
    const stepMs = tfIdx === 0 ? 60_000 : tfIdx === 1 ? 1800_000 : tfIdx === 2 ? 14_400_000 : 86_400_000;
    return vals.map((c, i) => {
      const o = i === 0 ? c * 0.998 : vals[i - 1];
      const spread = Math.abs(c - o) + base * 0.0025;
      return {
        t: now - (vals.length - 1 - i) * stepMs,
        o,
        h: Math.max(o, c) + spread * 0.45,
        l: Math.max(0.0000001, Math.min(o, c) - spread * 0.45),
        c
      };
    });
  }

  async function fetchTokenChartData(symbol, tfIdx, fallbackPositive, currentPrice) {
    const ohlc = await fetchTokenOhlcData(symbol, tfIdx, fallbackPositive, currentPrice);
    return pointsToPath(ohlc.map(k => k.c), 320, 100);
  }

  // ==================== RENDERERS ====================
  function renderHeader() {
    const acc = getActiveAccount();
    el.headerAvatar.innerHTML = avatarMarkup(acc.avatar);
    el.accountName.textContent = acc.name || 'Account 1';
    el.androidStatusBar.classList.toggle('hidden', !state.showStatusBar);
  }

  function renderDrawer() {
    const acc = getActiveAccount();
    const avEl = document.getElementById('drawerAvatar');
    const hEl = document.getElementById('drawerHandleName');
    if (avEl) avEl.innerHTML = avatarMarkup(acc.avatar);
    if (hEl) hEl.textContent = acc.handle || `@${(acc.name || 'account1').toLowerCase().replace(/\s+/g, '')}`;
  }

  // Real Phantom Account Switcher Bottom Sheet (Tap "Account 1 v" — Matches real_03_accounts.png 1:1!)
  function openAccountSwitcherSheet() {
    const activeAcc = getActiveAccount();
    const renderSwitcher = () => {
      const curAcc = getActiveAccount();
      const handleTxt = curAcc.handle || '@account1';
      openModal(`
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;">
          <h3 style="font-size:24px;font-weight:700;letter-spacing:-0.02em;">${handleTxt}</h3>
          <button class="fs-icon-btn" id="btnAccSwAdd" aria-label="Add Account" style="width:40px;height:40px;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
        </div>

        <div class="acc-switcher-card" style="margin-bottom:22px;">
          <button class="acc-switcher-left" id="btnAccSwCash">
            ${Icons.networkIconSVG('cash', 44)}
            <div>
              <div style="font-size:17px;font-weight:600;color:#FFFFFF;">Cash</div>
              <div style="font-size:14.5px;color:#8E8E98;margin-top:2px;">${fmtUSD(curAcc.cashBalance)}</div>
            </div>
          </button>
          <button class="acc-switcher-btn" id="btnAccSwCashQr" aria-label="Receive Cash QR">${QR_MINI_SVG}</button>
        </div>

        <div style="font-size:18px;font-weight:700;margin-bottom:12px;">Accounts</div>
        <div>
          ${state.accounts.map((acc, idx) => {
            const port = computeAccountPortfolio(acc);
            const isAct = acc.id === state.activeAccountId;
            const initials = acc.name.startsWith('Account ') ? `A${acc.name.replace('Account ', '').slice(0, 2)}` : acc.name.slice(0, 2).toUpperCase();
            return `
              <div class="acc-switcher-card">
                <button class="acc-switcher-left" data-sw-acc="${acc.id}">
                  <div class="acc-init-circle">
                    <span>${initials || `A${idx + 1}`}</span>
                    ${isAct ? `<span class="acc-active-check">✓</span>` : ''}
                  </div>
                  <div style="min-width:0;">
                    <div style="font-size:17px;font-weight:600;color:#FFFFFF;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${acc.name}</div>
                    <div style="font-size:14.5px;color:#8E8E98;margin-top:2px;">${fmtUSD(port.total)}</div>
                  </div>
                </button>
                <div style="display:flex;align-items:center;gap:8px;">
                  <button class="acc-switcher-btn" data-sw-qr="${acc.id}" aria-label="Receive QR">${QR_MINI_SVG}</button>
                  <button class="acc-switcher-btn" data-sw-more="${acc.id}" aria-label="Manage Account">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `);

      document.getElementById('btnAccSwAdd').onclick = () => { nativeHaptic('tick'); openWalletManagerSheet(); };
      document.getElementById('btnAccSwCash').onclick = () => { closeAllSheets(); openCashSheet(); };
      document.getElementById('btnAccSwCashQr').onclick = () => { closeAllSheets(); openReceiveQrScreen('cash', true); };
      el.modalSheetContent.querySelectorAll('[data-sw-acc]').forEach(btn => {
        btn.onclick = () => {
          nativeHaptic('tick');
          state.activeAccountId = btn.dataset.swAcc;
          saveState();
          renderAll();
          closeAllSheets();
          showToast(`Switched to ${getActiveAccount().name}`);
        };
      });
      el.modalSheetContent.querySelectorAll('[data-sw-qr]').forEach(btn => {
        btn.onclick = () => {
          state.activeAccountId = btn.dataset.swQr;
          saveState();
          renderAll();
          closeAllSheets();
          openReceiveModal();
        };
      });
      el.modalSheetContent.querySelectorAll('[data-sw-more]').forEach(btn => {
        btn.onclick = () => {
          state.activeAccountId = btn.dataset.swMore;
          saveState();
          renderAll();
          openWalletManagerSheet();
        };
      });
    };
    renderSwitcher();
  }

  const ODO_DIGITS_COL = '<span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span>';

  function buildOdoPercentHTML(val, roleAttr = '') {
    const n = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
    const h = Math.floor(n / 100);
    const t = Math.floor((n % 100) / 10);
    const o = n % 10;
    const hCol = n < 100 ? ' collapsed' : '';
    const tCol = n < 10 ? ' collapsed' : '';
    return `<span class="odo-num" ${roleAttr} data-odo-val="${n}">` +
      `<span class="odo-digit-slot${hCol}" data-slot="h"><span class="odo-col" style="transform:translateY(-${h * 10}%);">${ODO_DIGITS_COL}</span></span>` +
      `<span class="odo-digit-slot${tCol}" data-slot="t"><span class="odo-col" style="transform:translateY(-${t * 10}%);">${ODO_DIGITS_COL}</span></span>` +
      `<span class="odo-digit-slot" data-slot="o"><span class="odo-col" style="transform:translateY(-${o * 10}%);">${ODO_DIGITS_COL}</span></span>` +
      `<span class="odo-suffix">%</span></span>`;
  }

  function updateOdoPercentEl(odoEl, newVal) {
    if (!odoEl) return;
    const n = Math.max(0, Math.min(100, Math.round(Number(newVal) || 0)));
    if (Number(odoEl.dataset.odoVal) === n) return;
    odoEl.dataset.odoVal = String(n);
    const h = Math.floor(n / 100);
    const t = Math.floor((n % 100) / 10);
    const o = n % 10;
    const slotH = odoEl.querySelector('[data-slot="h"]');
    const slotT = odoEl.querySelector('[data-slot="t"]');
    const slotO = odoEl.querySelector('[data-slot="o"]');
    if (slotH) {
      slotH.classList.toggle('collapsed', n < 100);
      const col = slotH.querySelector('.odo-col');
      if (col) col.style.transform = `translateY(-${h * 10}%)`;
    }
    if (slotT) {
      slotT.classList.toggle('collapsed', n < 10);
      const col = slotT.querySelector('.odo-col');
      if (col) {
        col.style.transitionDelay = '35ms';
        col.style.transform = `translateY(-${t * 10}%)`;
      }
    }
    if (slotO) {
      const col = slotO.querySelector('.odo-col');
      if (col) {
        col.style.transitionDelay = '0ms';
        col.style.transform = `translateY(-${o * 10}%)`;
      }
    }
  }

  function fiveMinCardHTML(fm) {
    const remaining = 300 - (Math.floor(Date.now() / 1000) % 300);
    const isUpFav = fm.upPct >= fm.downPct;
    const winPayout = Math.round(100 / (Math.max(1, isUpFav ? fm.upPct : fm.downPct) / 100));
    const payoutLabel = isUpFav ? `If Up wins: $100 → $${winPayout}` : `If Down wins: $100 → $${winPayout}`;
    return `
      <button class="five-min-card" data-5m-id="${fm.id}">
        <div class="five-min-head">
          <div class="five-min-title">
            ${Icons.brandTokenSVG(fm.symbol, 22)}
            <span>${fm.title}</span>
          </div>
          <span class="five-min-timer" data-timer-base="${fm.secOffset}">${fmtMMSS(remaining)}</span>
        </div>
        <div class="five-min-odds">
          <div class="five-min-up">
            <span class="odds-lbl">Up</span>
            <span class="odds-pct-up">${buildOdoPercentHTML(fm.upPct, 'data-odo-role="up"')}</span>
          </div>
          <div class="five-min-down">
            <span class="odds-pct-down">${buildOdoPercentHTML(fm.downPct, 'data-odo-role="down"')}</span>
            <span class="odds-lbl">Down</span>
          </div>
        </div>
        <div class="five-min-split-bar">
          <div class="split-up" style="width:${fm.upPct}%"></div>
          <div class="split-down" style="width:${fm.downPct}%"></div>
        </div>
        <div class="five-min-payout">
          <span class="green-dot"></span>
          <span class="five-min-payout-text">${payoutLabel}</span>
        </div>
      </button>
    `;
  }

  function renderHome() {
    const acc = getActiveAccount();
    const { total, cash, pnlDollar, pnlPct } = computeAccountPortfolio(acc);

    const balanceLabel = fmtUSD(total);
    el.totalBalance.textContent = balanceLabel;
    el.totalBalance.style.setProperty('--balance-length', balanceLabel.length);

    const isPos = pnlDollar >= 0;
    el.pnlRow.className = `pnl-row ${isPos ? 'positive' : 'negative'}`;
    el.pnlDollar.textContent = fmtUSD(pnlDollar, true);
    el.pnlPercent.textContent = `${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%`;

    el.homeCashCard.classList.toggle('hidden', !state.showCashCard);
    el.homeCashBalance.textContent = fmtUSD(cash);
    el.cashApyLabel.textContent = acc.cashApyText || 'Earning 6% APY';
    el.cashApyLabel.style.display = cash > 0 ? '' : 'none';
    el.targetsCard.classList.toggle('hidden', !state.showTargetsCard);

    const hiddenSet = new Set((state.hiddenTokens || []).map(x => x.toUpperCase()));
    const visibleToks = acc.tokens.filter(t => !hiddenSet.has((t.symbol || '').toUpperCase()));
    const sorted = [...(visibleToks.length ? visibleToks : acc.tokens)].sort((a, b) => (b.balance * b.price) - (a.balance * a.price));
    el.tokenList.innerHTML = sorted.map((t) => {
      const usdVal = t.balance * t.price;
      const prevVal = (1 + t.change24h / 100) > 0 ? usdVal / (1 + t.change24h / 100) : usdVal;
      const diffUsd = usdVal - prevVal;
      const pos = diffUsd >= 0;
      const balStr = state.hideBalances ? '•••••' : `${fmtTokenAmount(t.balance)} ${t.symbol}`;
      return `
        <button class="token-row" data-token-id="${t.id}">
          <div class="token-left">
            ${tokenIconSVG(t)}
            <div class="token-info">
              <div class="token-name">${t.name}</div>
              <div class="token-balance-sub">${balStr}</div>
            </div>
          </div>
          <div class="token-right">
            <div class="token-usd">${fmtUSD(usdVal)}</div>
            <div class="token-change ${pos ? 'positive' : 'negative'}">${fmtUSD(diffUsd, true)}</div>
          </div>
        </button>
      `;
    }).join('');

    const perps = acc.perps || [];
    el.homePerpsList.innerHTML = perps.map(p => {
      const s = calcPerpStats(p);
      const pos = s.pnlUsd >= 0;
      return `
        <button class="perp-card" data-perp-id="${p.id}">
          <div class="perp-card-top">
            <div class="perp-title-wrap">
              <span class="perp-market-name">${p.market}</span>
              <span class="perp-side-badge ${p.side.toLowerCase()}">${p.side} ${p.leverage}x</span>
            </div>
            <div class="perp-pnl-right">
              <div class="perp-pnl-usd ${pos ? 'text-green' : 'text-red'}">${fmtUSD(s.pnlUsd, true)}</div>
              <div class="perp-pnl-pct ${pos ? 'text-green' : 'text-red'}">${s.roePct >= 0 ? '+' : ''}${s.roePct.toFixed(1)}%</div>
            </div>
          </div>
          <div class="perp-meta-grid">
            <div><div class="perp-meta-label">Size</div><div class="perp-meta-val">${fmtUSD(s.sizeUsd)}</div></div>
            <div><div class="perp-meta-label">Entry</div><div class="perp-meta-val">${fmtPrice(p.entryPrice)}</div></div>
            <div style="text-align:right;"><div class="perp-meta-label">Mark</div><div class="perp-meta-val">${fmtPrice(p.markPrice)}</div></div>
          </div>
        </button>
      `;
    }).join('');

    el.homePerpsStrip.innerHTML = HOME_PERP_CARDS.map(m => {
      const isBear = /bearish/i.test(m.sentiment);
      return `
        <button class="perp-sentiment-card" data-strip-perp="${m.market}">
          <div class="perp-sent-top">
            <div class="perp-sent-left">
              ${Icons.brandTokenSVG(m.symbol, 34)}
              <div class="perp-sent-info">
                <div class="perp-sent-sym">${m.symbol}</div>
                <div class="perp-sent-oi">${m.oiText}</div>
              </div>
            </div>
            <span class="sentiment-pill ${isBear ? 'bearish' : 'bullish'}">${m.sentiment} ${isBear ? '↘' : '↗'}</span>
          </div>
          <div class="perp-sent-bar-row">
            <span class="perp-long-lbl ${!isBear ? 'dom' : ''}">${m.longPct}% Long</span>
            <div class="perp-bar-track ${isBear ? 'bearish' : 'bullish'}">
              ${isBear
                ? `<div style="width:${m.longPct}%"></div><div class="perp-bar-fill-red" style="width:${m.shortPct}%"></div>`
                : `<div class="perp-bar-fill-green" style="width:${m.longPct}%"></div>`
              }
            </div>
            <span class="perp-short-lbl ${!isBear ? 'muted' : ''}">${m.shortPct}% Short</span>
          </div>
        </button>
      `;
    }).join('');

    const liveHomeEv = livePolymarketEvents[0];
    const homeMidPredCard = liveHomeEv ? `
      <button class="upcoming-mini-card" data-goto-predict="ALL">
        <div class="upcoming-mini-top"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:136px;">${liveHomeEv.title}</span><span style="color:#FF1C35;font-weight:600;">● Live</span></div>
        <div class="upcoming-mini-teams">
          <div class="upcoming-team-row">${Icons.sportIconSVG('basketball', '#3B82F6', true)}<span>${liveHomeEv.outA} · ${liveHomeEv.pctA}%</span></div>
          <div class="upcoming-team-row">${Icons.sportIconSVG('basketball', '#FF1C35', true)}<span>${liveHomeEv.outB} · ${liveHomeEv.pctB}%</span></div>
        </div>
      </button>
    ` : `
      <button class="upcoming-mini-card" data-goto-predict="SPORTS">
        <div class="upcoming-mini-top"><span>Boxing</span><span>Dec 25</span></div>
        <div class="upcoming-mini-teams">
          <div class="upcoming-team-row">${Icons.flagSVG('US', 26)}<span>Jake Paul</span></div>
          <div class="upcoming-team-row">${Icons.flagSVG('FR', 26)}<span>Cedric Doumbe</span></div>
        </div>
      </button>
    `;

    el.homePredictionsStrip.innerHTML = `
      ${fiveMinCardHTML(FIVE_MIN_MARKETS[2])}
      ${homeMidPredCard}
      ${fiveMinCardHTML(FIVE_MIN_MARKETS[0])}
    `;

    el.watchlistRows.innerHTML = (state.watchlist || []).map(w => {
      const pos = w.change24h >= 0;
      return `
        <button class="flat-row-item" data-watch-sym="${w.symbol}">
          <div class="token-left">
            ${tokenIconSVG(w, false)}
            <div class="token-info">
              <div style="display:flex;align-items:center;gap:5px;">
                <span class="token-name">${w.symbol}</span>
                ${VERIFIED_BADGE_SVG}
              </div>
              <div class="token-balance-sub">${w.mc || 'Spot Market'}</div>
            </div>
          </div>
          <div class="token-right">
            <div class="token-usd">${fmtPrice(w.price)}</div>
            <div class="token-change ${pos ? 'positive' : 'negative'}">${pos ? '+' : ''}${Number(w.change24h).toFixed(2)}%</div>
          </div>
        </button>
      `;
    }).join('') || `<div class="empty-state">Watchlist is empty. Tap the heart icon on a token to add it.</div>`;
  }

  function renderTrade() {
    el.tradeForYouStrip.innerHTML = TRADE_FOR_YOU.map(item => {
      const pos = item.change >= 0;
      const iconHtml = item.logoUrl
        ? `<div class="token-icon" style="width:38px;height:38px;"><img src="${item.logoUrl}" alt="${item.symbol}"/></div>`
        : Icons.brandTokenSVG(item.symbol, 38);
      return `
        <button class="for-you-card" data-trade-sym="${item.symbol}" data-trade-name="${item.name}" data-trade-price="${item.price}" data-trade-chg="${item.change}" data-trade-mc="${item.mc || ''}" data-trade-logo="${item.logoUrl || ''}" data-trade-addr="${item.address || ''}">
          <div class="for-you-top">
            <div class="token-left">
              ${iconHtml}
              <div>
                <div class="token-name" style="font-size:15.5px;">${item.name}</div>
                <div class="token-balance-sub" style="font-size:13.5px;">${item.mc}</div>
              </div>
            </div>
            <span class="for-you-pct ${pos ? 'pos' : 'neg'}">${pos ? '+' : ''}${Number(item.change).toFixed(2)}%</span>
          </div>
          <div class="for-you-foot">
            <span class="for-you-viewers"><span class="green-dot"></span><strong>${item.viewers}</strong> people viewing</span>
            <span class="tiny-viewer-avatar">${Icons.avatarHTML(item.viewerKey)}</span>
          </div>
        </button>
      `;
    }).join('');

    let rows = [];
    if (activeTradeFilter === 'Favorites') {
      rows = (state.watchlist || []).map(w => ({
        rank: 0, name: w.name || w.symbol, symbol: w.symbol, mc: w.mc || 'Watchlist', price: w.price, change: w.change24h, logoUrl: w.logoUrl
      }));
    } else {
      rows = TRADE_MARKETS_BY_FILTER[activeTradeFilter] || TRADE_MARKETS_BY_FILTER.Trending;
    }

    el.tradeExploreList.innerHTML = rows.map(r => {
      const pos = r.change >= 0;
      const pctText = r.changeText || `${pos ? '+' : ''}${Number(r.change).toFixed(2)}%`;
      const medal = r.rank >= 1 && r.rank <= 3 ? `<span class="rank-medal r${r.rank}">${r.rank}</span>` : '';
      return `
        <button class="flat-row-item" data-trade-sym="${r.symbol}" data-trade-name="${r.name}" data-trade-price="${r.price}" data-trade-chg="${r.change}" data-trade-mc="${r.mc || ''}" data-trade-logo="${r.logoUrl || ''}" data-trade-addr="${r.address || ''}" data-is-perp="${r.isPerp ? '1' : ''}">
          <div class="token-left">
            <div class="token-icon-wrap">
              ${r.logoUrl ? `<div class="token-icon"><img src="${r.logoUrl}" alt="${r.symbol}"/></div>` : Icons.brandTokenSVG(r.symbol, 42)}
              ${medal}
            </div>
            <div class="token-info">
              <div class="token-name">${r.name}</div>
              <div class="token-balance-sub">${r.mc}</div>
            </div>
          </div>
          <div class="token-right">
            <div class="token-usd">${fmtPrice(r.price)}</div>
            <div class="token-change ${pos ? 'positive' : 'negative'}">${pctText}</div>
          </div>
        </button>
      `;
    }).join('') || `<div class="empty-state">No favorite tokens yet. Tap the heart icon on a token detail page.</div>`;

    el.tradeLiveList.innerHTML = LIVE_TRADES_FEED.map((lt, idx) => `
      <button class="flat-row-item" data-live-idx="${idx}">
        <div class="token-left">
          <div class="token-icon-wrap">
            ${Icons.brandTokenSVG(lt.symbol, 42)}
            <span class="live-badge-mini">${lt.badgeType === 'crown' ? Icons.CROWN_BADGE_SVG : Icons.TARGET_BADGE_SVG}</span>
          </div>
          <div class="token-info">
            <div class="live-trade-head">${lt.symbol}<span class="live-trade-meta">${lt.detail} · <span data-lt-sec="${idx}">${lt.sec + (secondsElapsed % 30)}s</span></span></div>
            <div class="token-balance-sub">${lt.role}</div>
          </div>
        </div>
        <div class="token-right">
          <div class="token-usd" style="font-weight:600;">${lt.size}</div>
          <div class="token-balance-sub">Size</div>
        </div>
      </button>
    `).join('');

    el.tradeTopTradersList.innerHTML = TOP_TRADERS.map((tr, idx) => {
      const isFollowing = (state.followedTraders || []).includes(tr.handle);
      const count = tr.baseFollowers + (isFollowing ? 1 : 0);
      const fStr = count >= 1000 ? `${(count / 1000).toFixed(2)}K Followers` : `${count} Followers`;
      return `
        <button class="flat-row-item" data-trader-idx="${idx}">
          <div class="token-left">
            <div class="token-icon-wrap">
              <div class="token-icon" style="overflow:hidden;">${Icons.traderAvatarSVG(idx)}</div>
              <span class="rank-medal r${tr.rank}">${tr.rank}</span>
            </div>
            <div class="token-info">
              <div class="token-name">${tr.handle}</div>
              <div class="token-balance-sub">${fStr}${isFollowing ? ' · Following' : ''}</div>
            </div>
          </div>
          <div class="token-right">
            <div class="token-usd text-green">${tr.pnl}</div>
            <div class="token-balance-sub">${tr.pct}</div>
          </div>
        </button>
      `;
    }).join('');

    el.tradeMemesStrip.innerHTML = MEMES_CARDS.map(m => {
      const pathD = generateSparklinePath(m.positive, m.seed, 140, 56);
      const stroke = m.positive ? '#31D870' : '#F2495E';
      return `
        <button class="meme-spark-card" data-trade-sym="${m.symbol}" data-trade-name="${m.name}" data-trade-price="${m.price}" data-trade-chg="${m.change || (m.positive ? 12.4 : -6.2)}" data-trade-mc="${m.mc || ''}" data-trade-logo="${m.logoUrl || ''}">
          <div class="meme-card-top">
            ${Icons.brandTokenSVG(m.symbol, 24)}
            <span>${m.name}</span>
          </div>
          <svg viewBox="0 0 140 60" width="100%" height="58" preserveAspectRatio="none">
            <line x1="0" y1="42" x2="140" y2="42" stroke="rgba(255,255,255,0.14)" stroke-dasharray="2 3" stroke-width="1"/>
            <path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <div>
            <div class="meme-price-val">${fmtPrice(m.price)}</div>
            <div class="meme-pct-val ${m.positive ? 'text-green' : 'text-red'}">${m.changeText}</div>
          </div>
        </button>
      `;
    }).join('');

    const clockIconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`;
    const beatIconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="8 7 17 7 17 16"/></svg>`;
    el.tradeEarningsStrip.innerHTML = EARNINGS_CARDS.map((e, idx) => `
      <button class="earnings-card" data-earnings-idx="${idx}">
        ${Icons.earningsLogoSVG(e.symbol)}
        <div>
          <div class="earnings-sym">${e.symbol}</div>
          <div class="earnings-chg ${e.positive ? 'text-green' : 'text-red'}">${e.change}</div>
        </div>
        <div class="earnings-foot">
          ${e.statusType === 'beat' ? beatIconSVG : clockIconSVG}
          <span>${e.status}</span>
        </div>
      </button>
    `).join('');

    el.tradeNewsList.innerHTML = newsFeedItems.slice(0, 4).map((n, idx) => {
      const pos = n.change >= 0;
      const thumb = n.imageUrl
        ? `<img src="${n.imageUrl}" alt="${n.ticker}" class="news-thumb-img" loading="lazy" onerror="this.style.display='none'" />`
        : Icons.brandTokenSVG(n.ticker, 54);
      return `
        <button class="news-item" data-news-idx="${idx}">
          <div class="news-row-top">
            <div>
              <div class="news-headline">${n.headline}</div>
              <div class="news-source">${n.source}</div>
            </div>
            ${thumb}
          </div>
          <span class="news-ticker-pill">
            <span>${n.ticker}</span>
            <span class="${pos ? 'text-green' : 'text-red'}">${pos ? '+' : ''}${Number(n.change).toFixed(2)}%</span>
          </span>
        </button>
      `;
    }).join('');
  }

  function renderActivePredictionsSection() {
    const acc = getActiveAccount();
    const preds = acc.predictions || [];
    if (!preds.length) {
      el.predictActivePositionsWrap.innerHTML = '';
      return;
    }
    el.predictActivePositionsWrap.innerHTML = `
      <div class="home-section" style="margin-bottom:18px;">
        <div class="section-static-head" style="font-size:18px;margin-bottom:10px;">Your Positions (${preds.length})</div>
        ${preds.map(pr => {
          const v = calcPredPositionValue(pr);
          const pos = v.pnl >= 0;
          return `
            <div class="active-pred-card">
              <div style="min-width:0;">
                <div style="font-size:14.5px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${pr.title}</div>
                <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">
                  <strong style="color:var(--accent);">${pr.choice}</strong> · ${pr.shares} shares · Value <span class="${pos ? 'text-green' : 'text-red'}">${fmtUSD(v.curValue)} (${fmtUSD(v.pnl, true)})</span>
                </div>
              </div>
              <button class="cashout-pill-btn" data-cashout-pred="${pr.id}">Cash Out</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderPredict() {
    renderActivePredictionsSection();

    const showAll = activePredictCat === 'ALL';
    const showCrypto = showAll || activePredictCat === 'CRYPTO';
    const showSports = showAll || activePredictCat === 'SPORTS';

    if (showSports) {
      const feat = livePolymarketEvents[0];
      if (feat) {
        const yA = Math.round(64 - (feat.pctA / 100) * 52);
        const yB = Math.round(64 - (feat.pctB / 100) * 52);
        el.predictFeaturedWrap.innerHTML = `
          <div class="featured-predict-card">
            <div class="featured-top-meta"><span>${feat.category || 'Live Market'}</span><span>Today</span></div>
            <div class="featured-vs-grid">
              <div class="featured-team-col">
                ${Icons.sportIconSVG('basketball', '#D4D4DC', true)}
                <div class="featured-team-name" style="color:#E4E4EA;">${feat.outA}</div>
              </div>
              <div>
                <div class="featured-date-big">Today</div>
                <div class="featured-time-sub">Live</div>
              </div>
              <div class="featured-team-col">
                ${Icons.sportIconSVG('basketball', '#FF1C35', true)}
                <div class="featured-team-name" style="color:#FF1C35;">${feat.outB}</div>
              </div>
            </div>
            <div class="featured-chart-box">
              <svg viewBox="0 0 320 74" width="100%" height="74" preserveAspectRatio="none">
                <path d="M 0 ${Math.min(68, yA + 4)} L 70 ${Math.max(8, yA - 2)} L 150 ${Math.min(68, yA + 2)} L 230 ${yA} L 310 ${yA}" fill="none" stroke="#E4E4EA" stroke-width="2.2" stroke-linecap="round"/>
                <circle cx="310" cy="${yA}" r="3.6" fill="#E4E4EA"/>
                <path d="M 0 ${Math.max(8, yB - 4)} L 70 ${Math.min(68, yB + 2)} L 150 ${Math.max(8, yB - 2)} L 230 ${yB} L 310 ${yB}" fill="none" stroke="#FF1C35" stroke-width="2.2" stroke-linecap="round"/>
                <circle cx="310" cy="${yB}" r="3.6" fill="#FF1C35"/>
              </svg>
            </div>
            <div class="featured-bet-row">
              <button class="featured-bet-pill" data-bet-title="${feat.title}" data-bet-choice="${feat.outA}" data-bet-pct="${feat.pctA}" data-bet-alt="${feat.outB}" data-bet-alt-pct="${feat.pctB}">
                <span>${feat.outA}</span><span style="color:#FFFFFF;">${feat.pctA}%</span>
              </button>
              <button class="featured-bet-pill" data-bet-title="${feat.title}" data-bet-choice="${feat.outB}" data-bet-pct="${feat.pctB}" data-bet-alt="${feat.outA}" data-bet-alt-pct="${feat.pctA}">
                <span>${feat.outB}</span><span style="color:#FF1C35;">${feat.pctB}%</span>
              </button>
            </div>
          </div>
        `;
      } else {
        el.predictFeaturedWrap.innerHTML = `
          <div class="featured-predict-card">
            <div class="featured-top-meta"><span>EPL</span><span>Dec 27</span></div>
            <div class="featured-vs-grid">
              <div class="featured-team-col">
                ${Icons.sportIconSVG('soccer', '#F59E0B', true)}
                <div class="featured-team-name" style="color:#F59E0B;">Hull City</div>
              </div>
              <div>
                <div class="featured-date-big">Dec 27</div>
                <div class="featured-time-sub">12:30 AM</div>
              </div>
              <div class="featured-team-col">
                ${Icons.sportIconSVG('soccer', '#DC2626', true)}
                <div class="featured-team-name" style="color:#FF1C35;">Liverpool</div>
              </div>
            </div>
            <div class="featured-chart-box">
              <svg viewBox="0 0 320 74" width="100%" height="74" preserveAspectRatio="none">
                <path d="M 0 18 L 60 17 L 120 15 L 180 16 L 245 15 L 310 15" fill="none" stroke="#FF1C35" stroke-width="2.2" stroke-linecap="round"/>
                <circle cx="310" cy="15" r="3.6" fill="#FF1C35"/>
                <path d="M 0 54 L 70 55 L 150 56 L 240 55 L 310 55" fill="none" stroke="#6B7280" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="310" cy="55" r="3.2" fill="#6B7280"/>
                <path d="M 0 58 L 80 59 L 170 61 L 250 61 L 310 61" fill="none" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/>
                <circle cx="310" cy="61" r="3.4" fill="#F59E0B"/>
              </svg>
            </div>
            <div class="featured-bet-row">
              <button class="featured-bet-pill" data-bet-title="Hull City vs Liverpool" data-bet-choice="Hull City" data-bet-pct="16" data-bet-alt="Liverpool" data-bet-alt-pct="64">
                <span>Hull City</span><span style="color:#F59E0B;">16%</span>
              </button>
              <button class="featured-bet-pill" data-bet-title="Hull City vs Liverpool" data-bet-choice="Liverpool" data-bet-pct="64" data-bet-alt="Hull City" data-bet-alt-pct="16">
                <span>Liverpool</span><span style="color:#FF1C35;">64%</span>
              </button>
            </div>
          </div>
        `;
      }
    } else {
      el.predictFeaturedWrap.innerHTML = '';
    }

    el.predict5mSection.style.display = showCrypto ? 'block' : 'none';
    if (showCrypto) {
      el.predict5mStrip.innerHTML = FIVE_MIN_MARKETS.map(fiveMinCardHTML).join('');
    }

    // Live > Section (Matches real_01_home.png with red status indicator!)
    const liveSec = document.getElementById('predictLiveSection');
    const liveList = document.getElementById('predictLiveList');
    if (liveSec && liveList) {
      const liveRows = livePolymarketEvents.slice(0, 3);
      if (showAll && liveRows.length > 0) {
        liveSec.classList.remove('hidden');
        liveList.innerHTML = liveRows.map((ev, idx) => `
          <button class="live-event-row" data-bet-title="${ev.title}" data-bet-choice="${ev.outA}" data-bet-pct="${ev.pctA}" data-bet-alt="${ev.outB}" data-bet-alt-pct="${ev.pctB}">
            <div class="live-event-top">
              <span>${ev.category || 'LIVE MARKET'}</span>
              <span class="live-status-red"><span class="live-pulse-dot"></span><span>LIVE · Q${(idx % 4) + 1}</span></span>
            </div>
            <div class="live-event-title">${ev.title}</div>
            <div class="live-event-odds">
              <span class="live-odd-chip"><span>${ev.outA}</span><span style="color:#2ED866;">${ev.pctA}%</span></span>
              <span class="live-odd-chip"><span>${ev.outB}</span><span style="color:#FF1C35;">${ev.pctB}%</span></span>
            </div>
          </button>
        `).join('');
      } else {
        liveSec.classList.add('hidden');
      }
    }

    el.predictUpcomingSection.style.display = showSports ? 'block' : 'none';
    if (showSports) {
      const liveUp = livePolymarketEvents.slice(1, 5);
      if (liveUp.length) {
        el.predictUpcomingStrip.innerHTML = liveUp.map(ev => `
          <button class="upcoming-mini-card" data-bet-title="${ev.title}" data-bet-choice="${ev.outA}" data-bet-pct="${ev.pctA}" data-bet-alt="${ev.outB}" data-bet-alt-pct="${ev.pctB}">
            <div class="upcoming-mini-top"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:136px;">${ev.title}</span><span>Live</span></div>
            <div class="upcoming-mini-teams">
              <div class="upcoming-team-row">${Icons.sportIconSVG('basketball', '#3B82F6', true)}<span>${ev.outA} · ${ev.pctA}%</span></div>
              <div class="upcoming-team-row">${Icons.sportIconSVG('basketball', '#FF1C35', true)}<span>${ev.outB} · ${ev.pctB}%</span></div>
            </div>
          </button>
        `).join('');
      } else {
        el.predictUpcomingStrip.innerHTML = `
          <button class="upcoming-mini-card" data-bet-title="Jake Paul vs Cedric Doumbe" data-bet-choice="Jake Paul" data-bet-pct="70" data-bet-alt="Cedric Doumbe" data-bet-alt-pct="31">
            <div class="upcoming-mini-top"><span>Boxing</span><span>Dec 25</span></div>
            <div class="upcoming-mini-teams">
              <div class="upcoming-team-row">${Icons.flagSVG('US', 26)}<span>Jake Paul</span></div>
              <div class="upcoming-team-row">${Icons.flagSVG('FR', 26)}<span>Cedric Doumbe</span></div>
            </div>
          </button>
          <button class="upcoming-mini-card" data-bet-title="Hull City vs Liverpool" data-bet-choice="Liverpool" data-bet-pct="64" data-bet-alt="Hull City" data-bet-alt-pct="16">
            <div class="upcoming-mini-top"><span>EPL</span><span>Dec 27</span></div>
            <div class="upcoming-mini-teams">
              <div class="upcoming-team-row">${Icons.sportIconSVG('soccer', '#F59E0B', true)}<span>Hull City</span></div>
              <div class="upcoming-team-row">${Icons.sportIconSVG('soccer', '#DC2626', true)}<span>Liverpool</span></div>
            </div>
          </button>
        `;
      }
    }

    const btcLive = getCatalogPrice('BTC');
    const btcTargetVal = Math.floor(btcLive / 100) * 100 - 200;

    const blocks = PREDICT_CATEGORIES.filter(b =>
      showAll || b.catKey === activePredictCat || (activePredictCat === 'ECONOMICS' && b.catKey === 'POLITICS')
    );

    el.predictCategoriesContainer.innerHTML = blocks.map(block => {
      const isExpanded = expandedSportBlocks.has(block.sectionTitle);
      const visibleEvents = block.events.filter(ev => !ev.hiddenByDefault || isExpanded);
      return `
        <div class="predict-cat-block">
          <button class="section-link-head" data-toggle-sport="${block.sectionTitle}">
            <span>${block.sectionTitle}</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
          ${visibleEvents.map(ev => {
            const title = ev.dynamicBtcTarget ? `Bitcoin 1h Target ${fmtPrice(btcTargetVal)}` : ev.title;
            const o0 = ev.outcomes[0];
            const o1 = ev.outcomes[1] || o0;
            return `
              <div class="predict-event-item">
                <div class="predict-event-meta"><span>${ev.league}</span><span>${ev.date}</span></div>
                <div class="predict-event-title">${title}</div>
                <div class="predict-outcomes">
                  ${ev.outcomes.map((o, idx) => {
                    const alt = idx === 0 ? o1 : o0;
                    let iconHtml = '';
                    if (o.iconType === 'up-tri') {
                      iconHtml = `<div class="outcome-icon-circle up-tri"><svg width="13" height="13" viewBox="0 0 24 24" fill="#FFFFFF"><path d="M12 5l9 14H3z"/></svg></div>`;
                    } else if (o.iconType === 'down-tri') {
                      iconHtml = `<div class="outcome-icon-circle down-tri"><svg width="13" height="13" viewBox="0 0 24 24" fill="#FFFFFF"><path d="M12 19L3 5h18z"/></svg></div>`;
                    } else if (o.iconType === 'flag') {
                      iconHtml = Icons.flagSVG(o.flagCode, 30);
                    } else {
                      iconHtml = Icons.sportIconSVG(o.iconType, o.iconBg, false);
                    }
                    return `
                      <button class="predict-outcome-row"
                        data-bet-title="${title}"
                        data-bet-choice="${o.name}"
                        data-bet-pct="${o.pct}"
                        data-bet-alt="${alt.name}"
                        data-bet-alt-pct="${alt.pct}"
                        data-bet-sym="${ev.dynamicBtcTarget ? 'BTC' : (ev.id === 'ev_sol24h' ? 'SOL' : '')}">
                        ${iconHtml}
                        <div class="outcome-mid">
                          <div class="outcome-name">${o.name}</div>
                          <div class="outcome-bar-wrap">
                            <div class="outcome-bar-line" style="width:${Math.max(4, o.pct)}%;background:${o.barColor};"></div>
                          </div>
                        </div>
                        <span class="outcome-pct-pill">${o.pct}%</span>
                      </button>
                    `;
                  }).join('')}
                </div>
                ${ev.extra ? `<div class="predict-event-extra">${ev.extra}</div>` : ''}
              </div>
            `;
          }).join('')}
          ${block.viewAllLabel ? `<button class="view-all-outline-btn" data-toggle-sport="${block.sectionTitle}">${isExpanded ? `Show Less ${block.sectionTitle}` : block.viewAllLabel}</button>` : ''}
        </div>
      `;
    }).join('');
  }

  function renderSearchRows(list) {
    lastLiveSearchResults = list;
    el.trendingList.innerHTML = list.slice(0, 10).map((t, idx) => {
      const chg = t.change24h ?? t.change ?? 0;
      const pos = chg >= 0;
      return `
        <button class="token-row" data-search-idx="${idx}">
          <div class="token-left">
            ${tokenIconSVG(t, false)}
            <div class="token-info">
              <div class="token-name">${t.name}</div>
              <div class="token-balance-sub">${t.symbol}${t.mc ? ` · ${t.mc}` : ''}</div>
            </div>
          </div>
          <div class="token-right">
            <div class="token-usd">${fmtPrice(t.price)}</div>
            <div class="token-change ${pos ? 'positive' : 'negative'}">${t.changeText || `${pos ? '+' : ''}${Number(chg).toFixed(2)}%`}</div>
          </div>
        </button>
      `;
    }).join('') || `<div style="color:var(--text-muted);font-size:13.5px;padding:8px;">No tokens found</div>`;
  }

  function renderSearch(filter = '') {
    const q = filter.trim().toLowerCase();
    const pool = [...(state.watchlist || []), ...MARKET_CATALOG, ...TRADE_MARKETS_BY_FILTER.Trending, ...TRADE_MARKETS_BY_FILTER.Memes];
    const seen = new Set();
    const localMatches = pool.filter(x => {
      const sym = (x.symbol || '').toUpperCase();
      if (seen.has(sym)) return false;
      seen.add(sym);
      return !q || (x.name || '').toLowerCase().includes(q) || sym.toLowerCase().includes(q);
    });

    el.searchResultsHeading.textContent = q ? `Tokens matching "${filter.trim()}"` : 'Trending Tokens';
    renderSearchRows(localMatches);

    // Live DexScreener query when user types 2+ chars
    clearTimeout(searchDebounceTimer);
    if (q.length >= 2) {
      searchDebounceTimer = setTimeout(async () => {
        if (el.exploreSearchInput.value.trim().toLowerCase() !== q) return;
        const liveHits = await searchDexScreenerMany(filter.trim());
        if (liveHits.length && el.exploreSearchInput.value.trim().toLowerCase() === q) {
          const merged = [...localMatches];
          const existingSyms = new Set(merged.map(m => m.symbol.toUpperCase()));
          for (const h of liveHits) {
            if (!existingSyms.has(h.symbol)) {
              merged.push(h);
              existingSyms.add(h.symbol);
            }
          }
          el.searchResultsHeading.textContent = `Live Market Results (${merged.length})`;
          renderSearchRows(merged);
        }
      }, 320);
    }

    const filteredDapps = DAPPS.filter(d =>
      !q || d.name.toLowerCase().includes(q) || d.cat.toLowerCase().includes(q)
    );
    el.dappGrid.innerHTML = filteredDapps.map((d, idx) => `
      <button class="dapp-card" data-dapp-idx="${idx}">
        <div class="dapp-icon" style="background:${d.bg}">${Icons.dappIconSVG(d.name)}</div>
        <div>
          <div class="dapp-name">${d.name}</div>
          <div class="dapp-cat">${d.cat}</div>
        </div>
      </button>
    `).join('');
  }

  // Live 1-second timer tick (Wall-Clock 5m Sync + Live Binance/Hyperliquid 5m Odds + Auto-settlement!)
  setInterval(() => {
    secondsElapsed++;
    const wallRem5m = 300 - (Math.floor(Date.now() / 1000) % 300);
    if (wallRem5m === 300 && state.realtimeMarket) {
      syncLive5mCandleOpens();
    }
    document.querySelectorAll('[data-timer-base]').forEach(node => {
      node.textContent = fmtMMSS(wallRem5m);
    });
    document.querySelectorAll('[data-lt-sec]').forEach(node => {
      const idx = Number(node.dataset.ltSec);
      const base = LIVE_TRADES_FEED[idx]?.sec || 30;
      node.textContent = `${base + (secondsElapsed % 30)}s`;
    });

    // Live rolling odometer animation on 5-Minute Prediction cards EVERY SECOND anchored to real 5m candle!
    const timeFactor = Math.max(0.28, Math.sqrt(wallRem5m / 300));
    for (const fm of FIVE_MIN_MARKETS) {
      const sym = (fm.symbol || '').toUpperCase();
      const open5m = live5mOpenMap.get(sym);
      const livePx = liveMarketCache.get(sym)?.price;
      let nextUp = fm.upPct;
      if (state.realtimeMarket && open5m > 0 && livePx > 0) {
        const pctMove = ((livePx - open5m) / open5m) * 100;
        const z = (pctMove / (0.14 * timeFactor)) + (Math.random() - 0.5) * 0.22;
        const prob = 1 / (1 + Math.exp(-z));
        nextUp = Math.max(2, Math.min(98, Math.round(prob * 100)));
      } else {
        const step = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 9));
        nextUp = Math.max(2, Math.min(98, fm.upPct + step));
      }
      if (nextUp === fm.upPct) {
        nextUp = Math.max(2, Math.min(98, nextUp + (Math.random() < 0.5 ? 1 : -1)));
      }
      fm.upPct = nextUp;
      fm.downPct = 100 - nextUp;
      const isUpFav = fm.upPct >= fm.downPct;
      const winPayout = Math.round(100 / (Math.max(1, isUpFav ? fm.upPct : fm.downPct) / 100));
      const payoutLabel = isUpFav ? `If Up wins: $100 → $${winPayout}` : `If Down wins: $100 → $${winPayout}`;

      document.querySelectorAll(`.five-min-card[data-5m-id="${fm.id}"]`).forEach(card => {
        updateOdoPercentEl(card.querySelector('[data-odo-role="up"]'), fm.upPct);
        updateOdoPercentEl(card.querySelector('[data-odo-role="down"]'), fm.downPct);
        const upBar = card.querySelector('.split-up');
        const dnBar = card.querySelector('.split-down');
        if (upBar) upBar.style.width = `${fm.upPct}%`;
        if (dnBar) dnBar.style.width = `${fm.downPct}%`;
        const payEl = card.querySelector('.five-min-payout-text');
        if (payEl) payEl.textContent = payoutLabel;
      });
    }

    // Check 5-minute market round settlements for active bets
    const acc = getActiveAccount();
    if (acc.predictions && acc.predictions.length) {
      let settledAny = false;
      const remainingPreds = [];
      for (const pr of acc.predictions) {
        if (pr.expiresAt && Date.now() >= pr.expiresAt) {
          settledAny = true;
          const curPx = getCatalogPrice(pr.symbol || 'BTC');
          const wentUp = curPx >= (pr.refPrice || curPx);
          const won = (pr.choice === 'Up' && wentUp) || (pr.choice === 'Down' && !wentUp);
          const payout = won ? pr.shares : 0;
          if (won) acc.cashBalance = (acc.cashBalance || 0) + payout;
          pushActivity(acc, {
            type: won ? 'received' : 'sent',
            title: won ? `Won ${pr.title}` : `Settled ${pr.title}`,
            subtitle: `${pr.choice} · Close ${fmtPrice(curPx)}`,
            amountText: won ? `+${fmtUSD(payout)}` : `-${fmtUSD(pr.stake)}`,
            positive: won
          });
          showPushBanner(
            won ? `Prediction Won! +${fmtUSD(payout)}` : `${pr.title} Ended`,
            won ? `${pr.title} (${pr.choice}) settled into Cash` : `${pr.title} settled out of the money`
          );
        } else {
          remainingPreds.push(pr);
        }
      }
      if (settledAny) {
        acc.predictions = remainingPreds;
        saveState();
        renderAll();
      }
    }
  }, 1000);

  // ==================== OVERLAYS, DRAWER & WORKING FEATURE SHEETS ====================
  function openSearchOverlay() {
    renderSearch(el.exploreSearchInput.value);
    el.searchOverlay.classList.add('show');
    el.searchOverlay.setAttribute('aria-hidden', 'false');
    setTimeout(() => el.exploreSearchInput.focus(), 140);
  }

  function closeSearchOverlay() {
    el.searchOverlay.classList.remove('show');
    el.searchOverlay.setAttribute('aria-hidden', 'true');
  }

  function openDrawer() {
    closeAllSheets();
    renderDrawer();
    el.drawerBackdrop.classList.add('show');
    el.accountDrawer.classList.add('show');
    el.accountDrawer.setAttribute('aria-hidden', 'false');
  }

  function closeDrawer() {
    el.drawerBackdrop.classList.remove('show');
    el.accountDrawer.classList.remove('show');
    el.accountDrawer.setAttribute('aria-hidden', 'true');
  }

  function openModal(html) {
    closeDrawer();
    el.modalSheetContent.innerHTML = html;
    el.modalSheetContent.scrollTop = 0;
    el.modalSheetContent.scrollLeft = 0;
    el.sheetBackdrop.classList.add('show');
    el.modalSheet.classList.add('show');
    el.modalSheet.setAttribute('aria-hidden', 'false');
  }

  function closeAllSheets() {
    el.sheetBackdrop.classList.remove('show');
    el.modalSheet.classList.remove('show');
    el.larpSheet.classList.remove('show');
    el.modalSheet.style.transform = '';
    el.modalSheet.classList.remove('swap-fullscreen');
    el.larpSheet.style.transform = '';
    el.modalSheet.setAttribute('aria-hidden', 'true');
    el.larpSheet.setAttribute('aria-hidden', 'true');
  }

  // ==================== FULL-SCREEN NATIVE FLOW STACK & TX ANIMATION ====================
  let fullViewStack = [];
  let lastStackDepth = 0;

  function renderTopFullView() {
    const bd = document.getElementById('fullOverlayBackdrop');
    if (!fullViewStack.length) {
      lastStackDepth = 0;
      el.fullOverlay.classList.remove('show', 'sheet-mode', 'step-push');
      if (bd) bd.classList.remove('show');
      el.fullOverlay.setAttribute('aria-hidden', 'true');
      setTimeout(() => {
        if (!fullViewStack.length) el.fullOverlay.innerHTML = '';
      }, 280);
      return;
    }
    const top = fullViewStack[fullViewStack.length - 1];
    const isStepPush = fullViewStack.length > 1 && fullViewStack.length > lastStackDepth;
    lastStackDepth = fullViewStack.length;
    el.fullOverlay.innerHTML = '';
    el.fullOverlay.classList.toggle('sheet-mode', !!top.sheetMode);
    el.fullOverlay.classList.remove('step-push');
    if (isStepPush) {
      void el.fullOverlay.offsetWidth;
      el.fullOverlay.classList.add('step-push');
    }
    if (bd) bd.classList.toggle('show', !!top.sheetMode);
    el.fullOverlay.classList.add('show');
    el.fullOverlay.setAttribute('aria-hidden', 'false');
    top.render(el.fullOverlay);
  }

  function pushFullView(renderFn, replace = false, sheetMode = false) {
    closeDrawer();
    closeAllSheets();
    const inheritSheet = !sheetMode && fullViewStack.length > 0 && !!fullViewStack[fullViewStack.length - 1].sheetMode;
    if (replace && fullViewStack.length) fullViewStack.pop();
    fullViewStack.push({ render: renderFn, sheetMode: sheetMode || inheritSheet });
    renderTopFullView();
  }

  function popFullView() {
    nativeHaptic('tick');
    if (fullViewStack.length) fullViewStack.pop();
    renderTopFullView();
  }

  function closeFullOverlay() {
    fullViewStack = [];
    renderTopFullView();
  }

  function runTxConfirmation({ pendingTitle = 'Confirming...', pendingSub = 'Broadcasting to Solana Mainnet', doneTitle = 'Confirmed!', doneSub = '', onDone }) {
    nativeHaptic('click');
    el.txConfirmOverlay.innerHTML = `
      <div class="tx-ring-spinner"></div>
      <div class="tx-confirm-title">${pendingTitle}</div>
      <div class="tx-confirm-sub">${pendingSub}</div>
    `;
    el.txConfirmOverlay.classList.add('show');
    el.txConfirmOverlay.setAttribute('aria-hidden', 'false');

    setTimeout(() => {
      nativeHaptic('heavy');
      el.txConfirmOverlay.innerHTML = `
        <div class="tx-check-circle">
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#31D870" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <div class="tx-confirm-title">${doneTitle}</div>
        <div class="tx-confirm-sub">${doneSub}</div>
      `;
      setTimeout(() => {
        el.txConfirmOverlay.classList.remove('show');
        el.txConfirmOverlay.setAttribute('aria-hidden', 'true');
        if (onDone) onDone();
      }, 780);
    }, 880);
  }

  function buildNumpadHTML() {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];
    return `<div class="numpad-grid">${keys.map(k =>
      k === 'back'
        ? `<button type="button" class="numpad-key" data-nk="back" aria-label="Backspace"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></button>`
        : `<button type="button" class="numpad-key" data-nk="${k}">${k}</button>`
    ).join('')}</div>`;
  }

  function applyNumpadKey(curStr, key, maxDecimals = 6) {
    let s = String(curStr || '');
    if (key === 'back') return s.length > 1 ? s.slice(0, -1) : '';
    if (key === '.') {
      if (s.includes('.')) return s;
      return s === '' ? '0.' : s + '.';
    }
    if (s === '0') s = '';
    if (s.includes('.')) {
      const dec = s.split('.')[1];
      if (dec.length >= maxDecimals) return s;
    }
    if (s.replace('.', '').length >= 10) return s;
    return s + key;
  }

  function formatNumpadUsd(str) {
    if (!str) return '$0';
    const [intPart, decPart] = str.split('.');
    const num = Number(intPart || '0');
    const intFmt = Number.isFinite(num) ? num.toLocaleString('en-US') : '0';
    return decPart !== undefined ? `$${intFmt}.${decPart}` : `$${intFmt}`;
  }

  const CLOSE_X_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
  const BACK_CHEV_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;
  const QR_MINI_SVG = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="7.2" cy="7.2" r="3.1"/><circle cx="16.8" cy="7.2" r="3.1"/><circle cx="7.2" cy="16.8" r="3.1"/><path d="M14.2 14.2h2.2v2.2M19.6 14.2v5.4h-5.4"/></svg>`;
  const COPY_MINI_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

  function closeFabSpeedDial() {
    const bd = document.getElementById('fabBackdrop');
    const sd = document.getElementById('fabSpeedDial');
    const btn = document.getElementById('btnOpenPlus');
    if (bd) bd.classList.remove('show');
    if (sd) { sd.classList.remove('show'); sd.setAttribute('aria-hidden', 'true'); }
    if (btn) btn.classList.remove('is-open');
  }

  function openPlusMenu() {
    nativeHaptic('tick');
    const sd = document.getElementById('fabSpeedDial');
    const bd = document.getElementById('fabBackdrop');
    const btn = document.getElementById('btnOpenPlus');
    if (!sd) return;
    const willOpen = !sd.classList.contains('show');
    if (willOpen) {
      closeDrawer();
      closeAllSheets();
      bd?.classList.add('show');
      sd.classList.add('show');
      sd.setAttribute('aria-hidden', 'false');
      btn?.classList.add('is-open');
    } else {
      closeFabSpeedDial();
    }
  }

  // Universal Swap Sheet (Swap between ANY owned token & ANY market token!)
  function openSwapSheet(preselectPaySym, preselectRecSym, extraTokMeta) {
    const acc = getActiveAccount();
    const universeMap = new Map();
    for (const t of acc.tokens) {
      universeMap.set(t.symbol.toUpperCase(), { symbol: t.symbol.toUpperCase(), name: t.name, price: t.price, balance: t.balance, chain: t.chain, logoUrl: t.logoUrl });
    }
    for (const m of MARKET_CATALOG) {
      if (!universeMap.has(m.symbol)) {
        const owned = acc.tokens.find(t => t.symbol.toUpperCase() === m.symbol);
        universeMap.set(m.symbol, { symbol: m.symbol, name: m.name, price: getCatalogPrice(m.symbol), balance: owned?.balance || 0, chain: m.chain });
      }
    }
    if (extraTokMeta && extraTokMeta.symbol && !universeMap.has(extraTokMeta.symbol.toUpperCase())) {
      const s = extraTokMeta.symbol.toUpperCase();
      universeMap.set(s, { symbol: s, name: extraTokMeta.name || s, price: extraTokMeta.price || getCatalogPrice(s), balance: 0, chain: extraTokMeta.chain || 'sol', logoUrl: extraTokMeta.logoUrl || '' });
    }

    const universe = [...universeMap.values()];
    const opts = universe.map(u => `<option value="${u.symbol}">${u.symbol} (${fmtTokenAmount(u.balance)})</option>`).join('');

    openModal(`
      <div class="sheet-title-row" style="margin-bottom:14px;">
        <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
        <h3 style="position:absolute;left:50%;transform:translateX(-50%);font-size:18px;">Swap</h3>
        <button class="sheet-close-btn" id="msTradeSettings" aria-label="Swap settings">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </button>
      </div>

      <div class="ph-swap-card">
        <div class="ph-swap-head">
          <span>You Pay</span>
          <span id="msPayAvail">0</span>
        </div>
        <div class="ph-swap-main">
          <select class="swap-select swap-select-hidden" id="msPaySel">${opts}</select>
          <button type="button" class="ph-swap-tok-btn" id="msPayPicker">SOL</button>
          <input type="text" inputmode="none" class="ph-swap-amt" id="msPayAmt" placeholder="0" readonly />
        </div>
        <div class="ph-swap-foot">
          <div style="display:flex;gap:6px;">
            <button type="button" class="quick-chip-btn" style="padding:3px 9px;font-size:12px;" data-ms-pct="0.25">25%</button>
            <button type="button" class="quick-chip-btn" style="padding:3px 9px;font-size:12px;" data-ms-pct="0.5">50%</button>
            <button type="button" class="quick-chip-btn" style="padding:3px 9px;font-size:12px;" data-ms-pct="1">Max</button>
          </div>
          <span id="msPayUsd">$0.00</span>
        </div>
      </div>

      <div class="swap-mid-divider">
        <button type="button" class="swap-flip-circle" id="msFlipBtn" aria-label="Flip tokens">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="7 10 12 5 17 10"/><line x1="12" y1="5" x2="12" y2="19"/><polyline points="17 14 12 19 7 14"/>
          </svg>
        </button>
      </div>

      <div class="ph-swap-card">
        <div class="ph-swap-head">
          <span>You Receive</span>
          <span id="msRecAvail">0</span>
        </div>
        <div class="ph-swap-main">
          <select class="swap-select swap-select-hidden" id="msRecSel">${opts}</select>
          <button type="button" class="ph-swap-tok-btn" id="msRecPicker">USDC</button>
          <input type="text" class="ph-swap-amt" id="msRecAmt" placeholder="0" readonly />
        </div>
        <div class="ph-swap-foot">
          <span id="msRate">-</span>
          <span id="msRecUsd">$0.00</span>
        </div>
      </div>

      <div class="swap-details" style="margin-top:10px;">
        <div class="swap-detail-row"><span>Provider</span><span class="text-white">Jupiter · Best Price</span></div>
        <div class="swap-detail-row"><span>Price Impact</span><span class="text-green">&lt; 0.01%</span></div>
        <div class="swap-detail-row"><span>Slippage</span><span class="text-white" id="msSlipLabel">Auto (${state.slippagePct}%)</span></div>
        <div class="swap-detail-row"><span>Network Fee</span><span class="text-white">~$0.0008</span></div>
      </div>
      <div class="swap-keypad">${buildNumpadHTML()}</div>
      <button class="primary-btn" id="msExecSwap" disabled>Swap Now</button>
    `);
    el.modalSheet.classList.add('swap-fullscreen');

    const paySel = document.getElementById('msPaySel');
    const recSel = document.getElementById('msRecSel');
    const payAmt = document.getElementById('msPayAmt');
    const recAmt = document.getElementById('msRecAmt');
    const payPicker = document.getElementById('msPayPicker');
    const recPicker = document.getElementById('msRecPicker');

    const defaultPay = preselectPaySym?.toUpperCase() || acc.tokens.find(t => t.balance > 0)?.symbol.toUpperCase() || 'SOL';
    paySel.value = universe.some(u => u.symbol === defaultPay) ? defaultPay : universe[0].symbol;

    const defaultRec = preselectRecSym?.toUpperCase() || (paySel.value === 'USDC' ? 'SOL' : 'USDC');
    recSel.value = (universe.some(u => u.symbol === defaultRec) && defaultRec !== paySel.value)
      ? defaultRec
      : (universe.find(u => u.symbol !== paySel.value)?.symbol || universe[0].symbol);

    const refreshPickerLabels = () => {
      const p = universeMap.get(paySel.value);
      const r = universeMap.get(recSel.value);
      const chev = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9A9AA6" stroke-width="2.3" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>`;
      payPicker.innerHTML = `${p ? tokenIconSVG(p, false, 24) : ''}<span>${paySel.value}</span>${chev}`;
      recPicker.innerHTML = `${r ? tokenIconSVG(r, false, 24) : ''}<span>${recSel.value}</span>${chev}`;
    };

    const openTokenPicker = (targetSelect, title) => {
      const render = (query = '', chain = 'All') => {
        const q = query.trim().toLowerCase();
        const filtered = universe.filter(u => {
          const chainCode = String(u.chain || '').toLowerCase();
          const normalizedChain = chainCode === 'sol' ? 'solana' : chainCode === 'eth' ? 'ethereum' : chainCode === 'btc' ? 'bitcoin' : chainCode;
          const chainMatch = chain === 'All' || normalizedChain === chain.toLowerCase();
          return chainMatch && (!q || u.symbol.toLowerCase().includes(q) || u.name.toLowerCase().includes(q));
        });
        el.modalSheetContent.innerHTML = `
          <div class="sheet-title-row"><button class="sheet-close-btn" id="tokenPickerClose">${CLOSE_X_SVG}</button><h3>${title}</h3><span style="width:32px"></span></div>
          <input class="token-picker-search" id="tokenPickerSearch" placeholder="Search" autocomplete="off" />
          <div class="token-picker-filters">${['All', 'Solana', 'Ethereum', 'Bitcoin'].map(c => `<button type="button" class="chain-filter-pill ${chain === c ? 'active' : ''}" data-picker-chain="${c}">${c}</button>`).join('')}</div>
          <div class="token-picker-list">${filtered.map(u => `<button type="button" class="token-picker-row" data-picker-symbol="${u.symbol}"><span><strong>${u.symbol}</strong><small>${u.name} · ${fmtTokenAmount(u.balance)}</small></span>${targetSelect.value === u.symbol ? '<b>✓</b>' : ''}</button>`).join('') || '<div class="empty-state">No assets found</div>'}</div>`;
        document.getElementById('tokenPickerClose').onclick = closeAllSheets;
        document.getElementById('tokenPickerSearch').oninput = e => render(e.target.value, chain);
        el.modalSheetContent.querySelectorAll('[data-picker-chain]').forEach(btn => btn.onclick = () => render(query, btn.dataset.pickerChain));
        el.modalSheetContent.querySelectorAll('[data-picker-symbol]').forEach(btn => btn.onclick = () => { targetSelect.value = btn.dataset.pickerSymbol; refreshPickerLabels(); closeAllSheets(); recalc(); });
        document.getElementById('tokenPickerSearch').focus();
      };
      render();
    };

    const recalc = () => {
      const p = universeMap.get(paySel.value);
      const r = universeMap.get(recSel.value);
      if (!p || !r) return;
      document.getElementById('msPayAvail').textContent = `Max: ${fmtTokenAmount(p.balance)} ${p.symbol}`;
      document.getElementById('msRecAvail').textContent = `Balance: ${fmtTokenAmount(r.balance)} ${r.symbol}`;
      const rate = p.price / (r.price || 1);
      document.getElementById('msRate').textContent = `1 ${p.symbol} ≈ ${fmtTokenAmount(rate)} ${r.symbol}`;
      const amt = parseFloat(payAmt.value) || 0;
      const out = amt * rate;
      recAmt.value = amt > 0 ? fmtTokenAmount(out) : '';
      document.getElementById('msPayUsd').textContent = fmtUSD(amt * p.price);
      document.getElementById('msRecUsd').textContent = fmtUSD(out * r.price);
      document.getElementById('msExecSwap').disabled = amt <= 0 || amt > p.balance || p.symbol === r.symbol;
      refreshPickerLabels();
    };

    paySel.onchange = recalc;
    recSel.onchange = recalc;
    payPicker.onclick = () => openTokenPicker(paySel, 'You Pay');
    recPicker.onclick = () => openTokenPicker(recSel, 'You Receive');
    payAmt.oninput = recalc;
    el.modalSheetContent.querySelectorAll('.swap-keypad [data-nk]').forEach(btn => {
      btn.onclick = () => {
        nativeHaptic('tick');
        payAmt.value = applyNumpadKey(payAmt.value, btn.dataset.nk, 6);
        recalc();
      };
    });
    document.getElementById('msTradeSettings').onclick = () => {
      openModal(`
        <div class="sheet-title-row"><button class="sheet-close-btn" id="tradeSettingsClose">${CLOSE_X_SVG}</button><h3>Swap Settings</h3><span style="width:32px"></span></div>
        <div class="sub-heading">Max Slippage</div>
        <div class="quick-chip-row" style="margin-bottom:16px;">
          ${[0.5, 1.0, 2.5].map(v => `<button type="button" class="quick-chip-btn ${state.slippagePct === v ? 'active' : ''}" data-set-slip="${v}" style="flex:1;padding:10px 0;">${v === 0.5 ? 'Auto (0.5%)' : `${v}%`}</button>`).join('')}
        </div>
        <div class="trade-settings-list">
          <div class="swap-detail-row" style="padding:10px 0;"><span>Priority Fee</span><strong class="text-white">Auto (Turbo)</strong></div>
          <div class="swap-detail-row" style="padding:10px 0;"><span>MEV Protection</span><strong class="text-green">Enabled</strong></div>
        </div>`);
      document.getElementById('tradeSettingsClose').onclick = () => openSwapSheet(paySel.value, recSel.value, extraTokMeta);
      el.modalSheetContent.querySelectorAll('[data-set-slip]').forEach(b => {
        b.onclick = () => {
          state.slippagePct = parseFloat(b.dataset.setSlip) || 0.5;
          saveState();
          openSwapSheet(paySel.value, recSel.value, extraTokMeta);
        };
      });
    };
    document.getElementById('msFlipBtn').onclick = () => {
      const tmp = paySel.value;
      paySel.value = recSel.value;
      recSel.value = tmp;
      recalc();
    };
    el.modalSheetContent.querySelectorAll('[data-ms-pct]').forEach(btn => {
      btn.onclick = () => {
        const p = universeMap.get(paySel.value);
        if (!p) return;
        const pct = parseFloat(btn.dataset.msPct);
        const maxBal = p.symbol === 'SOL' && pct === 1 ? Math.max(0, p.balance - 0.000005) : p.balance * pct;
        payAmt.value = +maxBal.toFixed(6);
        recalc();
      };
    });
    recalc();

    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('msExecSwap').onclick = () => {
      const pMeta = universeMap.get(paySel.value);
      const rMeta = universeMap.get(recSel.value);
      const amt = parseFloat(payAmt.value) || 0;
      if (!pMeta || !rMeta || pMeta.symbol === rMeta.symbol) {
        showToast('Select two different tokens');
        return;
      }
      const payOwned = acc.tokens.find(t => t.symbol.toUpperCase() === pMeta.symbol);
      if (!payOwned || amt <= 0 || amt > payOwned.balance + 1e-9) {
        showToast(`Insufficient ${pMeta.symbol} balance`);
        return;
      }
      const out = (amt * pMeta.price) / (rMeta.price || 1);
      // Track realized PnL on sold token & weighted avg entry on received token
      const soldAvg = Number.isFinite(payOwned.avgEntry) && payOwned.avgEntry > 0 ? payOwned.avgEntry : pMeta.price;
      payOwned.realizedPnl = (payOwned.realizedPnl || 0) + (amt * (pMeta.price - soldAvg));
      payOwned.balance = Math.max(0, payOwned.balance - amt);
      const recOwned = ensureTokenInAccount(acc, rMeta);
      updateTokenAvgEntryOnBuy(recOwned, out, rMeta.price);
      recOwned.balance += out;

      const act = pushActivity(acc, {
        type: 'swapped',
        title: 'Swapped',
        subtitle: `${fmtTokenAmount(amt)} ${pMeta.symbol} → ${rMeta.symbol} · Jupiter`,
        amountText: `+${fmtTokenAmount(out)} ${rMeta.symbol}`,
        positive: true
      });
      saveState();
      closeAllSheets();
      runTxConfirmation({
        pendingTitle: 'Swapping...',
        pendingSub: `${fmtTokenAmount(amt)} ${pMeta.symbol} → ${fmtTokenAmount(out)} ${rMeta.symbol} via Jupiter`,
        doneTitle: 'Swap Confirmed',
        doneSub: `Received ${fmtTokenAmount(out)} ${rMeta.symbol}`,
        onDone: () => {
          renderAll();
          openActivityDetail(act.id);
        }
      });
    };
  }

  // ==================== + DEPOSIT 3-OPTION BOTTOM SHEET (VIDEO 00:16, 00:30, 00:44) ====================
  function openDepositSheet() {
    nativeHaptic('click');
    openModal(`
      <div class="sheet-title-row" style="margin-bottom:14px;">
        <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
        <h3 style="position:absolute;left:50%;transform:translateX(-50%);font-size:18px;">Deposit</h3>
        <span style="width:32px;"></span>
      </div>
      <div class="deposit-sheet-list">
        <button class="deposit-opt-row" id="depOptAddCash">
          <div class="deposit-opt-icon">
            <svg width="21" height="17" viewBox="0 0 24 18" fill="none">
              <rect x="1.5" y="1.5" width="21" height="15" rx="3" stroke="currentColor" stroke-width="2.1"/>
              <line x1="2" y1="6.5" x2="22" y2="6.5" stroke="currentColor" stroke-width="2.1"/>
              <line x1="5.5" y1="12" x2="10" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
          <div>
            <div class="deposit-opt-title">Add Cash</div>
            <div class="deposit-opt-sub">With Google Pay, debit, or credit card</div>
          </div>
        </button>
        <button class="deposit-opt-row" id="depOptBuyCrypto">
          <div class="deposit-opt-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <circle cx="9.5" cy="10.5" r="5.5" stroke="currentColor" stroke-width="2.1"/>
              <circle cx="14.5" cy="13.5" r="5.5" fill="#B4A7FA" stroke="currentColor" stroke-width="2.1"/>
            </svg>
          </div>
          <div>
            <div class="deposit-opt-title">Buy Crypto</div>
            <div class="deposit-opt-sub">Top trending tokens with Google Pay</div>
          </div>
        </button>
        <button class="deposit-opt-row" id="depOptReceive">
          <div class="deposit-opt-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
              <circle cx="7.2" cy="7.2" r="3.1"/>
              <circle cx="16.8" cy="7.2" r="3.1"/>
              <circle cx="7.2" cy="16.8" r="3.1"/>
              <path d="M14.2 14.2h2.2v2.2M19.6 14.2v5.4h-5.4"/>
            </svg>
          </div>
          <div>
            <div class="deposit-opt-title">Receive Crypto</div>
            <div class="deposit-opt-sub">Transfer crypto and cash</div>
          </div>
        </button>
      </div>
    `);

    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('depOptAddCash').onclick = () => { closeAllSheets(); openAddCashScreen(); };
    document.getElementById('depOptBuyCrypto').onclick = () => { closeAllSheets(); openBuyModal(); };
    document.getElementById('depOptReceive').onclick = () => { closeAllSheets(); openReceiveModal(); };
  }

  function bindFullSheetSwipeClose(handleEl) {
    if (!handleEl) return;
    const overlay = el.fullOverlay;
    let startY = 0;
    let curDy = 0;
    let dragging = false;

    const beginDrag = (clientY) => {
      startY = clientY;
      curDy = 0;
      dragging = true;
      if (overlay) overlay.style.transition = 'none';
    };

    const moveDrag = (clientY) => {
      if (!dragging || !overlay) return;
      curDy = Math.max(0, clientY - startY);
      overlay.style.transform = `translateY(${curDy}px)`;
    };

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (overlay) {
        overlay.style.transition = '';
        overlay.style.transform = '';
      }
      if (curDy > 82) {
        nativeHaptic('tick');
        popFullView();
      }
      curDy = 0;
    };

    const dragZone = overlay?.querySelector('.fs-header, .pos-header');
    const targets = dragZone ? [handleEl, dragZone] : [handleEl];
    targets.forEach(t => {
      t.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button, input, select, textarea') && t !== handleEl) return;
        beginDrag(e.clientY);
        try { t.setPointerCapture(e.pointerId); } catch (_) {}
      });
      t.addEventListener('pointermove', (e) => moveDrag(e.clientY));
      t.addEventListener('pointerup', endDrag);
      t.addEventListener('pointercancel', endDrag);
    });

    // Also allow pulling down when .fs-scroll is at scrollTop <= 0!
    const scroller = overlay?.querySelector('.fs-scroll');
    if (scroller) {
      let scStartY = 0, scPull = false;
      scroller.addEventListener('touchstart', (e) => {
        if (scroller.scrollTop <= 1 && e.touches.length === 1) {
          scStartY = e.touches[0].clientY;
          scPull = true;
        } else {
          scPull = false;
        }
      }, { passive: true });
      scroller.addEventListener('touchmove', (e) => {
        if (!scPull || !e.touches.length) return;
        const dy = e.touches[0].clientY - scStartY;
        if (dy > 10 && scroller.scrollTop <= 0) {
          if (!dragging) beginDrag(scStartY + 10);
          moveDrag(e.touches[0].clientY);
        } else if (dy < -4) {
          scPull = false;
        }
      }, { passive: true });
      scroller.addEventListener('touchend', () => { scPull = false; endDrag(); });
      scroller.addEventListener('touchcancel', () => { scPull = false; endDrag(); });
    }

    handleEl.addEventListener('click', () => {
      if (curDy < 8) {
        nativeHaptic('tick');
        popFullView();
      }
    });
  }

  // Native-feel finger-tracking drag-to-dismiss for Bottom Sheets (#modalSheet & #larpSheet)
  (function initBottomSheetDrag() {
    [el.modalSheet, el.larpSheet].forEach((sheet) => {
      if (!sheet) return;
      const handle = sheet.querySelector('.sheet-handle');
      if (!handle) return;
      let startY = 0, curDy = 0, dragging = false;
      handle.addEventListener('pointerdown', (e) => {
        startY = e.clientY;
        curDy = 0;
        dragging = true;
        sheet.style.transition = 'none';
        try { handle.setPointerCapture(e.pointerId); } catch (_) {}
      });
      handle.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        curDy = Math.max(0, e.clientY - startY);
        sheet.style.transform = `translateY(${curDy}px)`;
      });
      const finish = () => {
        if (!dragging) return;
        dragging = false;
        sheet.style.transition = '';
        sheet.style.transform = '';
        if (curDy > 72) {
          nativeHaptic('tick');
          closeAllSheets();
        }
        curDy = 0;
      };
      handle.addEventListener('pointerup', finish);
      handle.addEventListener('pointercancel', finish);
    });
  })();

  // ==================== RECEIVE MULTI-CHAIN LIST & DARK DOTTED QR (1:1 REAL PHANTOM) ====================
  function openReceiveModal(directNetId) {
    if (directNetId) {
      openReceiveQrScreen(directNetId, directNetId === 'cash');
      return;
    }
    const acc = getActiveAccount();
    pushFullView((container) => {
      container.innerHTML = `
        <div class="fs-drag-handle-wrap" id="fsRecDragHandle"><div class="fs-drag-handle"></div></div>
        <div class="fs-header" style="padding-top:4px;padding-bottom:10px;">
          <div class="fs-header-left">
            <div class="fs-title" style="font-size:23px;font-weight:700;">Receive</div>
          </div>
        </div>
        <div class="fs-scroll">
          <div class="receive-net-list">
            ${RECEIVE_NETWORKS.map(net => {
              const addr = net.isCash ? acc.walletAddress : deriveChainAddress(acc.walletAddress, net.chainKey);
              const sub = net.isCash ? 'Stablecoins only ⓘ' : shortAddr(addr);
              return `
                <div class="receive-net-card">
                  <button class="receive-net-left" data-open-qr="${net.id}">
                    ${Icons.networkIconSVG(net.id === 'cash' ? 'cash' : net.qrIcon, 44, 'light')}
                    <div style="min-width:0;">
                      <div class="receive-net-name">
                        <span>${net.name}</span>
                        ${net.subTag ? `<span class="receive-net-tag">${net.subTag}</span>` : ''}
                      </div>
                      <div class="receive-net-addr">${sub}</div>
                    </div>
                  </button>
                  <div class="receive-net-actions">
                    <button class="receive-mini-btn" data-open-qr="${net.id}" aria-label="Show QR">${QR_MINI_SVG}</button>
                    <button class="receive-mini-btn" data-copy-net="${net.id}" aria-label="Copy address">${COPY_MINI_SVG}</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      bindFullSheetSwipeClose(container.querySelector('#fsRecDragHandle'));
      container.querySelectorAll('[data-open-qr]').forEach(btn => {
        btn.onclick = () => {
          nativeHaptic('tick');
          openReceiveQrScreen(btn.dataset.openQr, btn.dataset.openQr === 'cash');
        };
      });
      container.querySelectorAll('[data-copy-net]').forEach(btn => {
        btn.onclick = () => {
          const net = RECEIVE_NETWORKS.find(n => n.id === btn.dataset.copyNet);
          if (!net) return;
          const addr = net.isCash ? acc.walletAddress : deriveChainAddress(acc.walletAddress, net.chainKey);
          nativeHaptic('click');
          nativeCopy(addr);
          showToast(`${net.name} address copied`);
        };
      });
    }, false, true);
  }

  function openReceiveQrScreen(initialNetId = 'sol', isCashMode = false) {
    const acc = getActiveAccount();
    let curNetId = initialNetId;

    pushFullView((container) => {
      const renderQr = () => {
        const net = RECEIVE_NETWORKS.find(n => n.id === curNetId) || RECEIVE_NETWORKS[1];
        const addr = net.isCash ? acc.walletAddress : deriveChainAddress(acc.walletAddress, net.chainKey);
        const qrSvg = QR ? QR.toPhantomDarkSVG(addr, 330) : '';
        const centerLogo = Icons.networkIconSVG(net.qrIcon, 52, 'dark');
        const fullLabel = net.subTag ? `${net.name} <span style="color:#8E8E98;font-weight:500;">${net.subTag}</span>` : net.name;

        container.innerHTML = `
          <div class="fs-drag-handle-wrap" id="fsQrDragHandle"><div class="fs-drag-handle"></div></div>
          <div class="fs-header">
            <div class="fs-header-left">
              <button class="fs-icon-btn" id="fsQrBack">${BACK_CHEV_SVG}</button>
              <div>
                <div class="fs-title">${isCashMode || net.isCash ? 'Receive Cash' : 'Receive'}</div>
                ${isCashMode || net.isCash ? `<div class="fs-subtitle">Stablecoins • Arrives as Cash</div>` : ''}
              </div>
            </div>
            ${isCashMode || net.isCash ? `<button class="fs-icon-btn" id="fsQrHelp" aria-label="Help">?</button>` : `<span style="width:36px;"></span>`}
          </div>

          <div class="dark-qr-stage">
            <div class="dark-qr-card">
              ${qrSvg}
              <div class="dark-qr-center-logo">${centerLogo}</div>
            </div>

            ${!(isCashMode || net.isCash) ? `
              <button class="qr-net-switcher" id="btnSwitchQrNet">
                <span class="qr-net-switcher-left">
                  <strong style="color:#FFFFFF;font-weight:600;">${fullLabel}</strong>
                  <span style="color:#7E7E8A;">•</span>
                  <span style="color:#9A9AA6;font-family:ui-monospace,monospace;">${midAddr(addr)}</span>
                </span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9A9AA6" stroke-width="2" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
            ` : `
              <div class="qr-net-switcher" style="pointer-events:none;">
                <span class="qr-net-switcher-left">
                  <strong style="color:#FFFFFF;font-weight:600;">Solana</strong>
                  <span style="color:#7E7E8A;">•</span>
                  <span style="color:#9A9AA6;font-family:ui-monospace,monospace;">${midAddr(addr)}</span>
                </span>
              </div>
            `}
          </div>

          <div class="qr-bottom-actions">
            <button class="qr-btn-primary" id="btnQrCopyAddr">Copy Address</button>
            <button class="qr-btn-secondary" id="btnQrShareAddr">Share</button>
          </div>
        `;

        bindFullSheetSwipeClose(container.querySelector('#fsQrDragHandle'));
        container.querySelector('#fsQrBack').onclick = popFullView;
        container.querySelector('#btnQrCopyAddr').onclick = () => {
          nativeHaptic('click');
          nativeCopy(addr);
          showToast(`${net.name} address copied`);
        };
        container.querySelector('#btnQrShareAddr').onclick = () => {
          nativeHaptic('click');
          nativeShare(`My ${net.name} Address`, addr);
        };
        const helpBtn = container.querySelector('#fsQrHelp');
        if (helpBtn) {
          helpBtn.onclick = () => openFundCashInfoSheet();
        }
        const switchBtn = container.querySelector('#btnSwitchQrNet');
        if (switchBtn) {
          switchBtn.onclick = () => {
            openModal(`
              <div class="sheet-title-row" style="margin-bottom:12px;">
                <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
                <h3 style="position:absolute;left:50%;transform:translateX(-50%);font-size:17px;">Change Network</h3>
                <span style="width:32px;"></span>
              </div>
              <div style="display:flex;flex-direction:column;gap:4px;">
                ${RECEIVE_NETWORKS.filter(n => !n.isCash).map(n => `
                  <button class="send-asset-row" data-pick-net="${n.id}" style="padding:10px 8px;">
                    <div class="token-left">
                      ${Icons.networkIconSVG(n.qrIcon, 36, 'light')}
                      <div class="receive-net-name">
                        <span>${n.name}</span>
                        ${n.subTag ? `<span class="receive-net-tag">${n.subTag}</span>` : ''}
                      </div>
                    </div>
                    ${n.id === curNetId ? `<span style="color:var(--accent);font-weight:700;">✓</span>` : ''}
                  </button>
                `).join('')}
              </div>
            `);
            document.getElementById('closeModalBtn').onclick = closeAllSheets;
            el.modalSheetContent.querySelectorAll('[data-pick-net]').forEach(b => {
              b.onclick = () => {
                nativeHaptic('tick');
                curNetId = b.dataset.pickNet;
                closeAllSheets();
                renderQr();
              };
            });
          };
        }
      };

      renderQr();
      if (isCashMode) setTimeout(() => openFundCashInfoSheet(), 180);
    }, false, true);
  }

  function openFundCashInfoSheet() {
    openModal(`
      <div style="padding:4px 0 8px;">
        <div style="width:44px;height:44px;border-radius:50%;background:rgba(180,167,250,0.16);color:#B4A7FA;display:flex;align-items:center;justify-content:center;margin-bottom:14px;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9.5" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/></svg>
        </div>
        <h3 style="font-size:20px;margin-bottom:6px;">Fund your account</h3>
        <p style="font-size:14.5px;line-height:1.45;color:var(--text-muted);margin-bottom:20px;">Send USDC, Tether, or PYUSD. Funds arrive as Cash and earn 6% APY automatically.</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button class="larp-secondary-btn" style="height:48px;border-radius:999px;font-size:15.5px;" id="btnFundLearn">Learn More</button>
          <button class="primary-btn" style="margin-top:0;height:48px;border-radius:999px;font-size:15.5px;" id="btnFundOkay">Okay</button>
        </div>
      </div>
    `);
    document.getElementById('btnFundOkay').onclick = closeAllSheets;
    document.getElementById('btnFundLearn').onclick = () => { closeAllSheets(); openFaqSheet(); };
  }

  // ==================== FULL-SCREEN 3-STEP SEND FLOW (VIDEO 00:02 - 00:14) ====================
  function openSendModal(preselectId) {
    const acc = getActiveAccount();
    if (preselectId) {
      const tok = acc.tokens.find(t => t.id === preselectId);
      if (tok) { openSendRecipientStep(tok); return; }
    }

    let activeChain = 'All';
    let searchQ = '';
    const chains = ['All', 'Solana', 'Ethereum', 'Bitcoin', 'Robinhood Chain', 'BNB Chain', 'Arc', 'Base', 'Polygon'];
    const chainMap = { Solana: 'sol', Ethereum: 'eth', Bitcoin: 'btc', Base: 'base', 'BNB Chain': 'bnb', Polygon: 'polygon', Arc: 'arc', 'Robinhood Chain': 'robinhood' };

    pushFullView((container) => {
      const renderSendList = () => {
        const q = searchQ.trim().toLowerCase();
        const showCash = (activeChain === 'All' || activeChain === 'Solana') && (!q || 'cash'.includes(q) || 'usd'.includes(q));
        const filteredToks = acc.tokens.filter(t => {
          const matchChain = activeChain === 'All' || (t.chain || 'sol').toLowerCase() === (chainMap[activeChain] || '');
          const matchQ = !q || t.name.toLowerCase().includes(q) || t.symbol.toLowerCase().includes(q);
          return matchChain && matchQ;
        });

        const listEl = container.querySelector('#sendAssetsList');
        if (!showCash && !filteredToks.length) {
          listEl.innerHTML = `<div class="send-empty-box" style="padding-top:90px;"><div class="send-empty-sub" style="font-size:15px;">No Assets</div></div>`;
          return;
        }
        listEl.innerHTML = `
          ${showCash ? `
            <button class="send-asset-row" data-send-pick="__cash__">
              <div class="token-left">
                <div class="token-icon" style="width:42px;height:42px;background:#B4A7FA;">
                  <svg width="26" height="26" viewBox="0 0 128 128" fill="none">
                    <path d="M104 58c0-23-18.5-41-42-41-22.5 0-40.8 17.5-42 39.8-.6 12.2-1 28-1 40.6 0 4.9 5.5 7.8 9.5 4.9 5.3-3.8 11.2-7.2 17.9-7.2 8.6 0 13.1 5.5 21.6 5.5 9.5 0 15.8-6.6 23.7-6.6 3.7 0 7 1.1 9.7 2.8 2.4 1.5 5.5-.2 5.5-3.1V58h-2.9z" fill="#FFFFFF" stroke="#111115" stroke-width="7" stroke-linejoin="round"/>
                    <ellipse cx="56" cy="58" rx="5.5" ry="7.2" fill="#111115"/>
                    <ellipse cx="78" cy="58" rx="5.5" ry="7.2" fill="#111115"/>
                  </svg>
                </div>
                <div>
                  <div class="token-name">Cash</div>
                  <div class="token-balance-sub">${fmtUSD(acc.cashBalance)}</div>
                </div>
              </div>
            </button>
          ` : ''}
          ${filteredToks.map(t => `
            <button class="send-asset-row" data-send-pick="${t.id}">
              <div class="token-left">
                ${tokenIconSVG(t)}
                <div>
                  <div class="token-name">${t.symbol} <span style="color:#8E8E98;font-weight:500;">${t.name}</span></div>
                  <div class="token-balance-sub">${fmtUSD(t.balance * t.price)} · ${fmtTokenAmount(t.balance)} ${t.symbol}</div>
                </div>
              </div>
            </button>
          `).join('')}
        `;

        listEl.querySelectorAll('[data-send-pick]').forEach(btn => {
          btn.onclick = () => {
            nativeHaptic('tick');
            const pick = btn.dataset.sendPick;
            if (pick === '__cash__') {
              openSendRecipientStep({ id: '__cash__', name: 'Cash', symbol: 'CASH', price: 1, balance: acc.cashBalance, isCash: true });
            } else {
              const tok = acc.tokens.find(t => t.id === pick);
              if (tok) openSendRecipientStep(tok);
            }
          };
        });
      };

      container.innerHTML = `
        <div class="fs-header">
          <div class="fs-header-left">
            <button class="fs-icon-btn" id="fsSendClose">${CLOSE_X_SVG}</button>
            <div class="fs-title">Send</div>
          </div>
        </div>
        <div class="chain-pill-strip" id="sendChainStrip">
          ${chains.map(c => `<button class="chain-filter-pill ${c === activeChain ? 'active' : ''}" data-sc="${c}">${c}</button>`).join('')}
        </div>
        <div class="fs-scroll" id="sendAssetsList"></div>
        <div class="send-bottom-bar">
          <div class="send-search-pill">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#7E7E88" stroke-width="2.1" stroke-linecap="round"><circle cx="11" cy="11" r="7.5"/><line x1="20.5" y1="20.5" x2="16.4" y2="16.4"/></svg>
            <input type="text" id="sendAssetSearchIn" placeholder="Search" autocomplete="off" />
          </div>
        </div>
      `;

      container.querySelector('#fsSendClose').onclick = popFullView;
      container.querySelectorAll('[data-sc]').forEach(btn => {
        btn.onclick = () => {
          nativeHaptic('tick');
          activeChain = btn.dataset.sc;
          container.querySelectorAll('[data-sc]').forEach(b => b.classList.toggle('active', b === btn));
          renderSendList();
        };
      });
      container.querySelector('#sendAssetSearchIn').oninput = (e) => {
        searchQ = e.target.value;
        renderSendList();
      };
      renderSendList();
    });
  }

  function openSendRecipientStep(asset) {
    const acc = getActiveAccount();
    pushFullView((container) => {
      const renderBody = (val = '') => {
        const q = val.trim();
        const bodyEl = container.querySelector('#sendRecipBody');
        const recents = acc.recentRecipients || [];

        if (q.length >= 3) {
          bodyEl.innerHTML = `
            <button class="recent-contact-row" id="btnUseTypedRecip">
              <div class="token-left">
                <div class="token-icon" style="width:40px;height:40px;background:#262338;color:#B4A7FA;font-weight:700;">${q.slice(0, 2).toUpperCase()}</div>
                <div style="min-width:0;">
                  <div class="token-name" style="overflow:hidden;text-overflow:ellipsis;max-width:210px;">${q}</div>
                  <div class="token-balance-sub">${q.includes('.') || q.startsWith('@') ? 'Resolved Phantom / Domain' : 'Wallet Address'}</div>
                </div>
              </div>
              <span style="color:var(--accent);font-weight:600;font-size:14px;">Next ›</span>
            </button>
          `;
          bodyEl.querySelector('#btnUseTypedRecip').onclick = () => openSendAmountStep(asset, q);
          return;
        }

        if (recents.length) {
          bodyEl.innerHTML = `
            <div style="font-size:13px;font-weight:600;color:#8E8E98;margin:6px 0 10px;">Recent</div>
            ${recents.map((r, i) => `
              <button class="recent-contact-row" data-rec-idx="${i}">
                <div class="token-left">
                  <div class="token-icon" style="width:38px;height:38px;background:#22222A;color:#B4A7FA;font-weight:700;">${r.slice(0, 2).toUpperCase()}</div>
                  <div>
                    <div class="token-name">${shortAddr(r)}</div>
                    <div class="token-balance-sub">Recent recipient</div>
                  </div>
                </div>
                <span style="color:#8E8E98;">›</span>
              </button>
            `).join('')}
          `;
          bodyEl.querySelectorAll('[data-rec-idx]').forEach(b => {
            b.onclick = () => openSendAmountStep(asset, recents[Number(b.dataset.recIdx)]);
          });
        } else {
          bodyEl.innerHTML = `
            <div class="send-empty-box">
              ${Icons.sendEmptyIllustrationSVG()}
              <div class="send-empty-title">No recent sends</div>
              <div class="send-empty-sub">You can search a username and wallet or create a contact or bank account.</div>
            </div>
          `;
        }
      };

      container.innerHTML = `
        <div class="fs-header">
          <div class="fs-header-left">
            <button class="fs-icon-btn" id="fsRecipBack">${BACK_CHEV_SVG}</button>
            <div class="fs-title">Send ${asset.symbol}</div>
          </div>
          <button class="fs-icon-btn" id="fsRecipAddContact" aria-label="New Contact">+</button>
        </div>
        <div class="fs-scroll" id="sendRecipBody"></div>
        <div class="send-bottom-bar">
          <div class="send-search-pill">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#7E7E88" stroke-width="2.1" stroke-linecap="round"><circle cx="11" cy="11" r="7.5"/><line x1="20.5" y1="20.5" x2="16.4" y2="16.4"/></svg>
            <input type="text" id="sendRecipInput" placeholder="@username or wallet" autocomplete="off" />
            <button class="fs-icon-btn" style="width:32px;height:32px;background:transparent;" id="btnScanQrSend" aria-label="Scan QR">${QR_MINI_SVG}</button>
            <button class="send-paste-btn" id="btnPasteRecip">Paste</button>
          </div>
        </div>
      `;

      const inp = container.querySelector('#sendRecipInput');
      container.querySelector('#fsRecipBack').onclick = popFullView;
      container.querySelector('#fsRecipAddContact').onclick = () => {
        inp.focus();
        showToast('Enter @username or wallet address');
      };
      inp.oninput = () => renderBody(inp.value);
      inp.onkeydown = (e) => {
        if (e.key === 'Enter' && inp.value.trim().length >= 3) {
          openSendAmountStep(asset, inp.value.trim());
        }
      };
      container.querySelector('#btnPasteRecip').onclick = async () => {
        nativeHaptic('click');
        const txt = (await nativeReadClipboard()).trim();
        if (txt) {
          inp.value = txt;
          renderBody(txt);
          showToast('Address pasted from your clipboard');
        } else {
          showToast('Clipboard is empty');
        }
      };
      container.querySelector('#btnScanQrSend').onclick = () => {
        openQrScannerModal((scanned) => {
          inp.value = scanned;
          renderBody(scanned);
          showToast('Scanned wallet address');
        });
      };
      renderBody('');
    });
  }

  function openQrScannerModal(onScanned) {
    openModal(`
      <div class="sheet-title-row">
        <h3>Scan QR Code</h3>
        <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
      </div>
      <div style="position:relative;width:100%;aspect-ratio:1;background:#0D0D10;border-radius:20px;overflow:hidden;margin-bottom:12px;display:flex;align-items:center;justify-content:center;">
        <video id="qrCamVideo" playsinline autoplay muted style="width:100%;height:100%;object-fit:cover;display:none;"></video>
        <div id="qrCamPlaceholder" style="text-align:center;padding:24px;color:var(--text-muted);font-size:13.5px;">
          Starting camera...
        </div>
        <div style="position:absolute;width:68%;height:68%;border:2px solid rgba(180,167,250,0.8);border-radius:20px;pointer-events:none;"></div>
      </div>
      <button class="larp-secondary-btn" style="width:100%;" id="btnQrDemoScan">Paste Clipboard Address Instead</button>
    `);

    let stream = null;
    let rafId = null;
    const stopCam = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach(t => t.stop());
    };

    document.getElementById('closeModalBtn').onclick = () => { stopCam(); closeAllSheets(); };
    document.getElementById('btnQrDemoScan').onclick = async () => {
      stopCam();
      const txt = (await nativeReadClipboard()).trim() || 'toly.sol';
      closeAllSheets();
      onScanned(txt);
    };

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s => {
        stream = s;
        const vid = document.getElementById('qrCamVideo');
        const ph = document.getElementById('qrCamPlaceholder');
        if (!vid) { stopCam(); return; }
        vid.srcObject = s;
        vid.style.display = 'block';
        if (ph) ph.style.display = 'none';
        if ('BarcodeDetector' in window) {
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          const tick = async () => {
            try {
              const codes = await detector.detect(vid);
              if (codes.length && codes[0].rawValue) {
                stopCam();
                closeAllSheets();
                onScanned(codes[0].rawValue.replace(/^solana:/i, '').split('?')[0]);
                return;
              }
            } catch { /* ignore */ }
            rafId = requestAnimationFrame(tick);
          };
          rafId = requestAnimationFrame(tick);
        }
      }).catch(() => {
        const ph = document.getElementById('qrCamPlaceholder');
        if (ph) ph.textContent = 'Camera permission not granted. You can paste an address below.';
      });
    } else {
      const ph = document.getElementById('qrCamPlaceholder');
      if (ph) ph.textContent = 'Camera unavailable in this browser. Paste an address below.';
    }
  }

  function openSendAmountStep(asset, recipient) {
    const acc = getActiveAccount();
    let amtStr = '';
    let inputInUsd = !!asset.isCash;

    pushFullView((container) => {
      const renderAmt = () => {
        const valNum = parseFloat(amtStr) || 0;
        const tokQty = inputInUsd ? (asset.price > 0 ? valNum / asset.price : 0) : valNum;
        const usdVal = inputInUsd ? valNum : valNum * asset.price;
        const avail = asset.isCash ? acc.cashBalance : asset.balance;
        const over = tokQty > avail + 1e-9;

        const bigEl = container.querySelector('#sendAmtBig');
        const subEl = container.querySelector('#sendAmtSub');
        const btnEl = container.querySelector('#btnSendNext');

        bigEl.textContent = inputInUsd
          ? formatNumpadUsd(amtStr)
          : `${amtStr || '0'} ${asset.symbol}`;
        bigEl.classList.toggle('is-zero', !amtStr || valNum === 0);
        subEl.classList.toggle('error', over);
        subEl.textContent = over
          ? `Insufficient ${asset.symbol} balance`
          : (inputInUsd ? `${fmtTokenAmount(tokQty)} ${asset.symbol}` : fmtUSD(usdVal));
        btnEl.disabled = valNum <= 0 || over;
      };

      container.innerHTML = `
        <div class="fs-header">
          <div class="fs-header-left">
            <button class="fs-icon-btn" id="fsAmtBack">${BACK_CHEV_SVG}</button>
            <div>
              <div class="fs-title">Send ${asset.symbol}</div>
              <div class="fs-subtitle">To ${shortAddr(recipient)}</div>
            </div>
          </div>
          <button class="quick-chip-btn" id="btnSendToggleUnit">${inputInUsd ? asset.symbol : 'USD'}</button>
        </div>

        <div class="numpad-screen">
          <div class="numpad-display-area">
            <div class="numpad-big-amount is-zero" id="sendAmtBig">0</div>
            <div class="numpad-sub-meta" id="sendAmtSub">$0.00</div>
            <div style="margin-top:14px;display:flex;align-items:center;gap:10px;">
              <span style="font-size:13px;color:#8E8E98;">Available: ${asset.isCash ? fmtUSD(acc.cashBalance) : `${fmtTokenAmount(asset.balance)} ${asset.symbol}`}</span>
              <button class="quick-chip-btn" id="btnSendNumpadMax">Max</button>
            </div>
          </div>
          <div>
            <button class="numpad-cta-btn" id="btnSendNext" disabled>Send Now</button>
            ${buildNumpadHTML()}
          </div>
        </div>
      `;

      container.querySelector('#fsAmtBack').onclick = popFullView;
      container.querySelector('#btnSendToggleUnit').onclick = () => {
        if (asset.isCash) return;
        inputInUsd = !inputInUsd;
        amtStr = '';
        container.querySelector('#btnSendToggleUnit').textContent = inputInUsd ? asset.symbol : 'USD';
        renderAmt();
      };
      container.querySelector('#btnSendNumpadMax').onclick = () => {
        nativeHaptic('tick');
        if (asset.isCash) {
          amtStr = String(+acc.cashBalance.toFixed(2));
        } else {
          const maxQty = asset.symbol === 'SOL' ? Math.max(0, asset.balance - 0.000005) : asset.balance;
          amtStr = inputInUsd ? String(+(maxQty * asset.price).toFixed(2)) : String(+maxQty.toFixed(6));
        }
        renderAmt();
      };
      container.querySelectorAll('[data-nk]').forEach(btn => {
        btn.onclick = () => {
          nativeHaptic('tick');
          amtStr = applyNumpadKey(amtStr, btn.dataset.nk, inputInUsd ? 2 : 6);
          renderAmt();
        };
      });
      container.querySelector('#btnSendNext').onclick = () => {
        const valNum = parseFloat(amtStr) || 0;
        const tokQty = inputInUsd ? (asset.price > 0 ? valNum / asset.price : 0) : valNum;
        if (tokQty <= 0) return;

        if (asset.isCash) {
          acc.cashBalance = Math.max(0, acc.cashBalance - tokQty);
        } else {
          const tok = acc.tokens.find(t => t.id === asset.id);
          if (!tok || tokQty > tok.balance + 1e-9) return;
          tok.balance = Math.max(0, tok.balance - tokQty);
          const solTok = acc.tokens.find(t => t.symbol === 'SOL');
          if (solTok && solTok.balance >= 0.000005) solTok.balance -= 0.000005;
        }

        acc.recentRecipients = [recipient, ...(acc.recentRecipients || []).filter(x => x !== recipient)].slice(0, 6);
        const act = pushActivity(acc, {
          type: 'sent',
          title: 'Sent',
          subtitle: `To ${shortAddr(recipient)}`,
          amountText: asset.isCash ? `-${fmtRawUSD(tokQty)}` : `-${fmtTokenAmount(tokQty)} ${asset.symbol}`,
          positive: false
        });
        saveState();
        closeFullOverlay();
        runTxConfirmation({
          pendingTitle: 'Sending...',
          pendingSub: `${asset.isCash ? fmtRawUSD(tokQty) : `${fmtTokenAmount(tokQty)} ${asset.symbol}`} to ${shortAddr(recipient)}`,
          doneTitle: 'Sent!',
          doneSub: `Confirmed to ${shortAddr(recipient)}`,
          onDone: () => {
            renderAll();
            openActivityDetail(act.id);
          }
        });
      };
      renderAmt();
    });
  }

  // ==================== FULL-SCREEN ADD CASH NUMPAD & REVIEW (VIDEO 00:20 - 00:28, 00:58) ====================
  function openAddCashScreen() {
    const acc = getActiveAccount();
    let amtStr = '';
    let payMethod = 'Google Pay';

    pushFullView((container) => {
      const renderInput = () => {
        const num = parseFloat(amtStr) || 0;
        const bigEl = container.querySelector('#acBigAmt');
        const presetsEl = container.querySelector('#acPresets');
        const reviewEl = container.querySelector('#acReviewBtn');
        const methodLbl = container.querySelector('#acMethodLabel');

        bigEl.textContent = formatNumpadUsd(amtStr);
        bigEl.classList.toggle('is-zero', num === 0);
        methodLbl.textContent = payMethod;
        presetsEl.style.display = num === 0 ? 'grid' : 'none';
        reviewEl.style.display = num > 0 ? 'block' : 'none';
        reviewEl.disabled = num <= 0;
      };

      container.innerHTML = `
        <div class="fs-header">
          <div class="fs-header-left">
            <button class="fs-icon-btn" id="acClose">${CLOSE_X_SVG}</button>
            <div class="fs-title">Add Cash</div>
          </div>
        </div>
        <div class="numpad-screen">
          <div class="numpad-display-area">
            <div class="numpad-big-amount is-zero" id="acBigAmt">$0</div>
          </div>
          <div>
            <button class="numpad-method-row" id="acPickMethod">
              <span id="acMethodLabel">Google Pay</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <div class="numpad-presets-row" id="acPresets">
              <button class="numpad-preset-pill" data-acp="25">$25</button>
              <button class="numpad-preset-pill" data-acp="50">$50</button>
              <button class="numpad-preset-pill" data-acp="100">$100</button>
            </div>
            <button class="numpad-cta-btn" id="acReviewBtn" style="display:none;">Review</button>
            ${buildNumpadHTML()}
          </div>
        </div>
      `;

      container.querySelector('#acClose').onclick = popFullView;
      container.querySelectorAll('[data-acp]').forEach(b => {
        b.onclick = () => {
          nativeHaptic('tick');
          amtStr = b.dataset.acp;
          renderInput();
        };
      });
      container.querySelectorAll('[data-nk]').forEach(b => {
        b.onclick = () => {
          nativeHaptic('tick');
          amtStr = applyNumpadKey(amtStr, b.dataset.nk, 2);
          renderInput();
        };
      });
      container.querySelector('#acPickMethod').onclick = () => {
        openModal(`
          <div class="sheet-title-row" style="margin-bottom:14px;">
            <h3 style="width:100%;text-align:center;">Payment Methods</h3>
          </div>
          <div class="deposit-sheet-list">
            <button class="deposit-opt-row" data-pm="Google Pay" style="justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:12px;">
                <div style="width:36px;height:26px;border-radius:6px;background:#111;border:1px solid #333;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;">G Pay</div>
                <div><div class="deposit-opt-title">Google Pay</div><div class="deposit-opt-sub">Debit card required</div></div>
              </div>
              ${payMethod === 'Google Pay' ? `<span style="color:var(--accent);font-weight:700;">✓</span>` : ''}
            </button>
            <button class="deposit-opt-row" data-pm="Card" style="justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:12px;">
                <div style="width:36px;height:26px;border-radius:6px;background:#26262E;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;">VISA</div>
                <div><div class="deposit-opt-title">Card</div><div class="deposit-opt-sub">Instant debit or credit card</div></div>
              </div>
              ${payMethod === 'Card' ? `<span style="color:var(--accent);font-weight:700;">✓</span>` : ''}
            </button>
          </div>
        `);
        el.modalSheetContent.querySelectorAll('[data-pm]').forEach(b => {
          b.onclick = () => {
            nativeHaptic('tick');
            payMethod = b.dataset.pm;
            closeAllSheets();
            renderInput();
          };
        });
      };
      container.querySelector('#acReviewBtn').onclick = () => {
        const amount = parseFloat(amtStr) || 0;
        if (amount <= 0) return;
        openAddCashReviewStep(amount, payMethod);
      };
      renderInput();
    });
  }

  function openAddCashReviewStep(amount, payMethod) {
    const acc = getActiveAccount();
    const fee = +(amount * 0.0204).toFixed(2);
    pushFullView((container) => {
      container.innerHTML = `
        <div class="fs-header">
          <div class="fs-header-left">
            <button class="fs-icon-btn" id="acrBack">${BACK_CHEV_SVG}</button>
            <div class="fs-title">Add Cash</div>
          </div>
        </div>
        <div class="numpad-screen">
          <div class="numpad-display-area">
            <div class="numpad-big-amount">${formatNumpadUsd(String(amount))}</div>
          </div>
          <div>
            <div class="review-detail-list">
              <div class="review-detail-item">
                <div>
                  <div class="review-detail-label">Add</div>
                  <div class="review-detail-val">${amount.toLocaleString('en-US')} CASH</div>
                </div>
              </div>
              <div class="review-detail-item">
                <div>
                  <div class="review-detail-label">Payment</div>
                  <div class="review-detail-val">${payMethod} <span style="color:#8E8E98;font-weight:500;">• $${fee.toFixed(2)} Fee</span></div>
                </div>
                <span style="color:#8E8E98;">⌄</span>
              </div>
              <div class="review-detail-item">
                <div>
                  <div class="review-detail-label">Delivery</div>
                  <div class="review-detail-val">MoonPay</div>
                </div>
                <span style="color:#8E8E98;">⌄</span>
              </div>
            </div>
            <button class="numpad-cta-btn" id="acrConfirmBtn">Confirm</button>
          </div>
        </div>
      `;

      container.querySelector('#acrBack').onclick = popFullView;
      container.querySelector('#acrConfirmBtn').onclick = () => {
        acc.cashBalance = (acc.cashBalance || 0) + amount;
        const act = pushActivity(acc, {
          type: 'received',
          title: 'Cash Deposit',
          subtitle: `${payMethod} · MoonPay`,
          amountText: `+${fmtRawUSD(amount)}`,
          positive: true
        });
        saveState();
        closeFullOverlay();
        runTxConfirmation({
          pendingTitle: 'Funding Cash...',
          pendingSub: `Buying ${amount.toLocaleString('en-US')} USDC via MoonPay`,
          doneTitle: 'Cash Added!',
          doneSub: `+${fmtUSD(amount)} now earning 6% APY`,
          onDone: () => {
            renderAll();
            openActivityDetail(act.id);
          }
        });
      };
    });
  }

  // ==================== FULL-SCREEN BUY CRYPTO LIST & NUMPAD (VIDEO 00:32 - 00:42) ====================
  function openBuyModal(preselectSym, extraMeta) {
    if (preselectSym) {
      const s = preselectSym.toUpperCase();
      const cat = MARKET_CATALOG.find(m => m.symbol === s);
      const tokMeta = extraMeta || {
        symbol: s,
        name: cat?.name || s,
        price: getCatalogPrice(s),
        change24h: liveMarketCache.get(s)?.change24h ?? cat?.change24h ?? 2.1,
        chain: cat?.chain || 'sol'
      };
      openBuyNumpadScreen(tokMeta);
      return;
    }

    pushFullView((container) => {
      container.innerHTML = `
        <div class="fs-header">
          <div class="fs-header-left">
            <button class="fs-icon-btn" id="bcClose">${CLOSE_X_SVG}</button>
          </div>
        </div>
        <div class="fs-scroll">
          <h2 style="font-size:30px;font-weight:700;letter-spacing:-0.025em;margin-bottom:6px;">Buy Crypto</h2>
          <p style="font-size:15px;color:var(--text-muted);line-height:1.4;margin-bottom:18px;">Buy top tokens like PENGU and WIF instantly with Google Pay.</p>
          <div id="bcListWrap">
            ${Array.from({ length: 7 }).map(() => `
              <div class="skel-row">
                <div style="display:flex;align-items:center;gap:12px;">
                  <div class="skel-circle"></div>
                  <div><div class="skel-bar" style="width:90px;margin-bottom:6px;"></div><div class="skel-bar" style="width:65px;height:10px;"></div></div>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;">
                  <div class="skel-bar" style="width:62px;margin-bottom:6px;"></div>
                  <div class="skel-bar" style="width:44px;height:10px;"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      container.querySelector('#bcClose').onclick = popFullView;
      setTimeout(() => {
        const listEl = container.querySelector('#bcListWrap');
        if (!listEl) return;
        const pool = MARKET_CATALOG.filter(m => m.symbol !== 'USDC');
        listEl.innerHTML = pool.map(m => {
          const px = getCatalogPrice(m.symbol);
          const chg = liveMarketCache.get(m.symbol)?.change24h ?? m.change24h;
          const pos = chg >= 0;
          return `
            <button class="flat-row-item" data-buy-tok="${m.symbol}">
              <div class="token-left">
                ${Icons.brandTokenSVG(m.symbol, 42)}
                <div class="token-info">
                  <div class="token-name">${m.symbol}</div>
                  <div class="token-balance-sub">${liveMarketCache.get(m.symbol)?.mc || m.mc}</div>
                </div>
              </div>
              <div class="token-right">
                <div class="token-usd">${fmtPrice(px)}</div>
                <div class="token-change ${pos ? 'positive' : 'negative'}">${pos ? '+' : ''}${Number(chg).toFixed(2)}%</div>
              </div>
            </button>
          `;
        }).join('');

        listEl.querySelectorAll('[data-buy-tok]').forEach(btn => {
          btn.onclick = () => {
            nativeHaptic('tick');
            const m = MARKET_CATALOG.find(x => x.symbol === btn.dataset.buyTok);
            if (m) openBuyNumpadScreen({ ...m, price: getCatalogPrice(m.symbol) });
          };
        });
      }, 240);
    });
  }

  function openBuyNumpadScreen(meta) {
    const acc = getActiveAccount();
    const sym = (meta.symbol || 'SOL').toUpperCase();
    const px = meta.price || getCatalogPrice(sym);
    let amtStr = '';
    let paySource = acc.cashBalance >= 25 ? 'cash' : 'gpay';

    pushFullView((container) => {
      const renderBuyPad = () => {
        const usd = parseFloat(amtStr) || 0;
        const outQty = px > 0 ? usd / px : 0;
        const insufficientCash = paySource === 'cash' && usd > acc.cashBalance + 1e-6;
        const overLimit = paySource === 'gpay' && usd > 50000;
        const bigEl = container.querySelector('#bnBigAmt');
        const subEl = container.querySelector('#bnSub');
        const ctaEl = container.querySelector('#bnContinue');
        const methEl = container.querySelector('#bnMethodLbl');

        bigEl.textContent = formatNumpadUsd(amtStr);
        bigEl.classList.toggle('is-zero', usd === 0);
        methEl.textContent = paySource === 'cash'
          ? `Cash (${fmtUSD(acc.cashBalance)})`
          : 'Google Pay';

        subEl.classList.toggle('error', insufficientCash || overLimit);
        if (insufficientCash) subEl.textContent = 'Insufficient Cash balance';
        else if (overLimit) subEl.textContent = 'Purchase limit amount exceeded.';
        else subEl.textContent = usd > 0 ? `You get ≈ ${fmtTokenAmount(outQty)} ${sym}` : `You get 0 ${sym}`;

        ctaEl.disabled = usd <= 0 || insufficientCash || overLimit;
      };

      container.innerHTML = `
        <div class="fs-header">
          <div class="fs-header-left">
            <button class="fs-icon-btn" id="bnClose">${CLOSE_X_SVG}</button>
            <div>
              <div class="fs-title">Buy ${sym}</div>
              <div class="fs-subtitle">${fmtPrice(px)} ⇆ Price</div>
            </div>
          </div>
        </div>
        <div class="numpad-screen">
          <div class="numpad-display-area">
            <div class="numpad-big-amount is-zero" id="bnBigAmt">$0</div>
            <div class="numpad-sub-meta" id="bnSub">You get 0 ${sym}</div>
          </div>
          <div>
            <button class="numpad-method-row" id="bnMethodBtn">
              <span id="bnMethodLbl">Google Pay</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <div class="numpad-presets-row">
              <button class="numpad-preset-pill" data-bnp="25">$25</button>
              <button class="numpad-preset-pill" data-bnp="50">$50</button>
              <button class="numpad-preset-pill" data-bnp="100">$100</button>
            </div>
            <button class="numpad-cta-btn" id="bnContinue" disabled>Continue</button>
            ${buildNumpadHTML()}
          </div>
        </div>
      `;

      container.querySelector('#bnClose').onclick = popFullView;
      container.querySelectorAll('[data-bnp]').forEach(b => {
        b.onclick = () => { nativeHaptic('tick'); amtStr = b.dataset.bnp; renderBuyPad(); };
      });
      container.querySelectorAll('[data-nk]').forEach(b => {
        b.onclick = () => { nativeHaptic('tick'); amtStr = applyNumpadKey(amtStr, b.dataset.nk, 2); renderBuyPad(); };
      });
      container.querySelector('#bnMethodBtn').onclick = () => {
        openModal(`
          <div class="sheet-title-row"><h3 style="width:100%;text-align:center;">Pay With</h3></div>
          <div class="deposit-sheet-list">
            <button class="deposit-opt-row" data-bpm="gpay" style="justify-content:space-between;">
              <div><div class="deposit-opt-title">Google Pay</div><div class="deposit-opt-sub">Instant via MoonPay</div></div>
              ${paySource === 'gpay' ? `<span style="color:var(--accent);font-weight:700;">✓</span>` : ''}
            </button>
            <button class="deposit-opt-row" data-bpm="cash" style="justify-content:space-between;">
              <div><div class="deposit-opt-title">Phantom Cash</div><div class="deposit-opt-sub">Available: ${fmtUSD(acc.cashBalance)}</div></div>
              ${paySource === 'cash' ? `<span style="color:var(--accent);font-weight:700;">✓</span>` : ''}
            </button>
          </div>
        `);
        el.modalSheetContent.querySelectorAll('[data-bpm]').forEach(b => {
          b.onclick = () => { paySource = b.dataset.bpm; closeAllSheets(); renderBuyPad(); };
        });
      };
      container.querySelector('#bnContinue').onclick = () => {
        const usd = parseFloat(amtStr) || 0;
        if (usd <= 0) return;
        const payRes = deductUsdPayment(acc, usd, paySource);
        if (!payRes.ok) { showToast(payRes.reason); return; }

        const tok = ensureTokenInAccount(acc, meta);
        const added = usd / (tok.price || px || 1);
        updateTokenAvgEntryOnBuy(tok, added, tok.price || px);
        tok.balance += added;

        const act = pushActivity(acc, {
          type: 'received',
          title: `Bought ${tok.symbol}`,
          subtitle: `${payRes.label} · ${fmtRawUSD(usd)}`,
          amountText: `+${fmtTokenAmount(added)} ${tok.symbol}`,
          positive: true
        });
        saveState();
        closeFullOverlay();
        runTxConfirmation({
          pendingTitle: `Buying ${tok.symbol}...`,
          pendingSub: `${fmtRawUSD(usd)} via ${payRes.label}`,
          doneTitle: `Bought ${tok.symbol}!`,
          doneSub: `+${fmtTokenAmount(added)} ${tok.symbol} added to ${acc.name}`,
          onDone: () => {
            renderAll();
            openActivityDetail(act.id);
          }
        });
      };
      renderBuyPad();
    });
  }

  // ==================== ROUNDED PHANTOM CASH SHEET (1:1 real_07_token_detail.png) ====================
  function openCashSheet() {
    const acc = getActiveAccount();
    pushFullView((container) => {
      const renderCashPage = () => {
        const hasCash = (acc.cashBalance || 0) > 0;
        const nextPayout = (acc.cashBalance * 0.06) / 365;
        const totalEarned = (acc.cashBalance * 0.06) / 12;
        container.innerHTML = `
          <div class="fs-drag-handle-wrap" id="cashDragHandle"><div class="fs-drag-handle"></div></div>
          <div class="fs-header" style="padding-top:2px;">
            <span></span>
            <button class="fs-icon-btn" id="cashMoreBtn" aria-label="Cash options">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
            </button>
          </div>
          <div class="fs-scroll">
            <div class="cash-hero-block">
              <div class="cash-hero-title">Cash</div>
              <div class="cash-hero-bal">${fmtUSD(acc.cashBalance)}</div>
              ${hasCash ? `
                <div class="cash-apy-line">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  <span>${acc.cashApyText || 'Earning 6% APY'}</span>
                </div>
              ` : ''}
            </div>

            <div style="font-size:19px;font-weight:700;margin-bottom:12px;display:flex;align-items:center;gap:5px;">Rewards <span style="color:#8E8E98;">›</span></div>
            <div class="cash-rewards-grid">
              <div class="cash-reward-card">
                <div class="cash-reward-label">${hasCash ? 'Next Payout' : 'Status'}</div>
                <div class="cash-reward-val">${hasCash ? fmtUSD(nextPayout) : 'Paused'}</div>
              </div>
              <div class="cash-reward-card">
                <div class="cash-reward-label">Total Earned</div>
                <div class="cash-reward-val">${fmtUSD(totalEarned)}</div>
              </div>
            </div>

            <div style="font-size:19px;font-weight:700;margin-bottom:10px;">Add Cash</div>
            <button class="cash-action-row" id="cashReceiveStableBtn">
              <div class="cash-action-icon" style="border-radius:50%;">
                <svg width="20" height="15" viewBox="0 0 24 18" fill="none"><rect x="1" y="1" width="22" height="16" rx="3.2" fill="#A2A2AE"/><circle cx="12" cy="9" r="2.8" fill="#1A1A1F"/><circle cx="5.2" cy="9" r="1.1" fill="#1A1A1F"/><circle cx="18.8" cy="9" r="1.1" fill="#1A1A1F"/></svg>
              </div>
              <div>
                <div class="deposit-opt-title">Receive Stablecoins</div>
                <div class="deposit-opt-sub">Transfer from another wallet</div>
              </div>
            </button>
            <button class="cash-action-row" id="cashBuyInstantBtn">
              <div class="cash-action-icon" style="border-radius:50%;">
                <svg width="20" height="16" viewBox="0 0 24 18" fill="none"><rect x="1.5" y="1.5" width="21" height="15" rx="3" fill="#A2A2AE"/><line x1="1.5" y1="6.5" x2="22.5" y2="6.5" stroke="#1A1A1F" stroke-width="2.4"/></svg>
              </div>
              <div>
                <div class="deposit-opt-title">Buy Instantly</div>
                <div class="deposit-opt-sub">Use a card, Google Pay, or ACH</div>
              </div>
            </button>
          </div>
        `;

        bindFullSheetSwipeClose(container.querySelector('#cashDragHandle'));
        container.querySelector('#cashReceiveStableBtn').onclick = () => openReceiveQrScreen('cash', true);
        container.querySelector('#cashBuyInstantBtn').onclick = () => openAddCashScreen();
        container.querySelector('#cashMoreBtn').onclick = () => openCashCardToolsModal(renderCashPage);
      };
      renderCashPage();
    }, false, true);
  }

  function openCashCardToolsModal(onUpdated) {
    const acc = getActiveAccount();
    let revealCard = false;
    const renderTools = () => {
      openModal(`
        <div class="sheet-title-row">
          <h3>Phantom Cash Card</h3>
          <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
        </div>
        <div class="phantom-debit-card">
          <div class="debit-card-top">
            <span style="display:inline-flex;align-items:center;gap:8px;">${Icons.phantomGhostSVG(20)} Phantom Cash</span>
            <span style="font-style:italic;opacity:0.85;">VISA</span>
          </div>
          <div class="debit-card-bal">${fmtUSD(acc.cashBalance)}</div>
          <div style="font-family:ui-monospace,monospace;font-size:13.5px;letter-spacing:0.06em;margin-bottom:12px;color:#E4E4EA;">
            ${revealCard ? '4532  8910  2401  4209   EXP 08/29   CVV 842' : '••••  ••••  ••••  4209'}
          </div>
          <div class="debit-card-bottom">
            <span>${acc.cashApyText || 'Earning 6% APY'}</span>
            <button type="button" class="quick-chip-btn" id="btnToggleCardNum">${revealCard ? 'Hide Details' : 'Card Details'}</button>
          </div>
        </div>
        <div class="form-field"><label>Amount (USD)</label><input type="number" inputmode="decimal" class="form-input" id="cashAmtInput" value="100" /></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button class="primary-btn" style="margin-top:0;" id="btnCashToUsdc">Convert → USDC</button>
          <button class="larp-secondary-btn" id="btnCashWdConfirm">Withdraw Bank</button>
        </div>
      `);
      document.getElementById('closeModalBtn').onclick = closeAllSheets;
      document.getElementById('btnToggleCardNum').onclick = () => { revealCard = !revealCard; renderTools(); };
      document.getElementById('btnCashWdConfirm').onclick = () => {
        const amt = parseFloat(document.getElementById('cashAmtInput').value) || 0;
        if (amt <= 0 || amt > acc.cashBalance) { showToast('Insufficient Cash balance'); return; }
        acc.cashBalance = Math.max(0, acc.cashBalance - amt);
        pushActivity(acc, { type: 'sent', title: 'Cash Withdraw', subtitle: 'Instant Bank Transfer', amountText: `-${fmtRawUSD(amt)}`, positive: false });
        saveState(); renderAll(); closeAllSheets(); if (onUpdated) onUpdated(); showToast(`Withdrew ${fmtUSD(amt)}`);
      };
      document.getElementById('btnCashToUsdc').onclick = () => {
        const amt = parseFloat(document.getElementById('cashAmtInput').value) || 0;
        if (amt <= 0 || amt > acc.cashBalance) { showToast('Insufficient Cash balance'); return; }
        acc.cashBalance = Math.max(0, acc.cashBalance - amt);
        const usdc = ensureTokenInAccount(acc, { symbol: 'USDC', name: 'USD Coin', price: 1.00, chain: 'sol' });
        usdc.balance += amt;
        pushActivity(acc, { type: 'swapped', title: 'Converted Cash → USDC', subtitle: 'Phantom Cash · 0 Fee', amountText: `+${fmtTokenAmount(amt)} USDC`, positive: true });
        saveState(); renderAll(); closeAllSheets(); if (onUpdated) onUpdated(); showToast(`Converted ${fmtUSD(amt)} → USDC`);
      };
    };
    renderTools();
  }

  // Activity List & Detailed Transaction Receipt
  function openActivityDetail(actId) {
    const acc = getActiveAccount();
    const act = (acc.activities || []).find(a => a.id === actId);
    if (!act) return;
    openModal(`
      <div class="sheet-title-row">
        <h3>${act.title}</h3>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <div style="text-align:center;padding:10px 0 18px;">
        <div style="font-size:28px;font-weight:700;color:${act.positive ? 'var(--green)' : '#fff'}">${act.amountText}</div>
        <div style="font-size:13.5px;color:var(--text-muted);margin-top:4px;">${act.subtitle}</div>
      </div>
      <div class="swap-details" style="margin-bottom:14px;">
        <div class="swap-detail-row"><span>Status</span><span class="text-green">Confirmed</span></div>
        <div class="swap-detail-row"><span>Time</span><span class="text-white">${act.dateGroup}, ${act.time}</span></div>
        <div class="swap-detail-row"><span>Network</span><span class="text-white">Solana Mainnet</span></div>
        <div class="swap-detail-row"><span>Network Fee</span><span class="text-white">0.000005 SOL</span></div>
        <div class="swap-detail-row"><span>Signature</span><span class="text-white">${shortAddr(act.sig)}</span></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button class="larp-secondary-btn" id="btnCopySig">Copy Signature</button>
        <button class="primary-btn" style="margin-top:0;" id="btnBackActList">All Activity</button>
      </div>
    `);
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('btnCopySig').onclick = () => {
      nativeCopy(act.sig);
      showToast('Transaction signature copied');
    };
    document.getElementById('btnBackActList').onclick = openActivitySheet;
  }

  function openActivitySheet() {
    const acc = getActiveAccount();
    const iconMap = { received: '↓', sent: '↑', swapped: '⇄' };
    openModal(`
      <div class="sheet-title-row">
        <h3>Recent Activity</h3>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <div class="activity-list" id="modalActList">
        ${(acc.activities || []).map(a => `
          <button class="activity-row" data-modal-act="${a.id}">
            <div class="activity-icon ${a.type}">${iconMap[a.type] || '•'}</div>
            <div class="activity-main">
              <div class="activity-title">${a.title}</div>
              <div class="activity-sub">${a.subtitle} · ${a.time}</div>
            </div>
            <div class="activity-amount ${a.positive ? 'positive' : 'negative'}">${a.amountText}</div>
          </button>
        `).join('') || `<div class="empty-state">No recent activity</div>`}
      </div>
    `);
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('modalActList').onclick = (e) => {
      const row = e.target.closest('[data-modal-act]');
      if (row) openActivityDetail(row.dataset.modalAct);
    };
  }

  // Interactive Collectibles Sheet (View, Send NFT, Instant Sell at Floor Price!)
  function openNftDetail(nftId) {
    const acc = getActiveAccount();
    const nft = (acc.nfts || []).find(n => n.id === nftId);
    if (!nft) return;
    const solPrice = getCatalogPrice('SOL');
    const floorSol = nft.floorSol || parseFloat(nft.floor) || 12.5;
    const floorUsd = floorSol * solPrice;

    openModal(`
      <div class="sheet-title-row">
        <h3>${nft.name}</h3>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <div style="border-radius:18px;overflow:hidden;aspect-ratio:1;max-height:220px;margin:0 auto 14px;">
        ${Icons.nftArtSVG(nft.id)}
      </div>
      <div class="swap-details" style="margin-bottom:14px;">
        <div class="swap-detail-row"><span>Collection</span><span class="text-white">${nft.collection}</span></div>
        <div class="swap-detail-row"><span>Instant Floor Bid</span><span class="text-green">${floorSol} SOL (${fmtUSD(floorUsd)})</span></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button class="primary-btn" style="margin-top:0;" id="btnSellNftFloor">Instant Sell (${floorSol} SOL)</button>
        <button class="larp-secondary-btn" id="btnSendNftOut">Send NFT</button>
      </div>
    `);
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('btnSellNftFloor').onclick = () => {
      acc.nfts = acc.nfts.filter(x => x.id !== nft.id);
      const sol = ensureTokenInAccount(acc, { symbol: 'SOL', name: 'Solana', price: solPrice, chain: 'sol' });
      sol.balance += floorSol;
      pushActivity(acc, { type: 'received', title: `Sold ${nft.name}`, subtitle: 'Tensor Instant Bid', amountText: `+${floorSol} SOL`, positive: true });
      saveState(); renderAll(); closeAllSheets();
      showToast(`Sold ${nft.name} for ${floorSol} SOL`);
    };
    document.getElementById('btnSendNftOut').onclick = () => {
      acc.nfts = acc.nfts.filter(x => x.id !== nft.id);
      pushActivity(acc, { type: 'sent', title: `Sent ${nft.name}`, subtitle: 'To 8xQe...3mPv', amountText: '-1 NFT', positive: false });
      saveState(); renderAll(); closeAllSheets();
      showToast(`Sent ${nft.name}`);
    };
  }

  function openCollectiblesSheet() {
    const acc = getActiveAccount();
    openModal(`
      <div class="sheet-title-row">
        <h3>Collectibles</h3>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <div class="nft-grid" id="modalNftGrid">
        ${(acc.nfts || []).map(n => `
          <button class="nft-card" data-modal-nft="${n.id}">
            <div class="nft-art" style="background:${n.bg}">${Icons.nftArtSVG(n.id)}${n.count > 1 ? `<span class="nft-badge">${n.count}</span>` : ''}</div>
            <div class="nft-meta"><div class="nft-title">${n.name}</div><div class="nft-floor">Floor ${n.floor}</div></div>
          </button>
        `).join('') || `<div class="empty-state" style="grid-column:span 2;">No collectibles in this wallet</div>`}
      </div>
    `);
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('modalNftGrid').onclick = (e) => {
      const card = e.target.closest('[data-modal-nft]');
      if (card) openNftDetail(card.dataset.modalNft);
    };
  }

  // Perp Position Detail (Live ROE, Liquidation Price, Add Margin, Close Position)
  function openPerpDetailModal(perpId) {
    const acc = getActiveAccount();
    const p = (acc.perps || []).find(x => x.id === perpId);
    if (!p) return;
    const s = calcPerpStats(p);
    const pos = s.pnlUsd >= 0;

    openModal(`
      <div class="sheet-title-row">
        <div style="display:flex;align-items:center;gap:8px;">
          <h3>${p.market}</h3>
          <span class="perp-side-badge ${p.side.toLowerCase()}">${p.side} ${p.leverage}x</span>
        </div>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <div style="text-align:center;padding:6px 0 14px;">
        <div style="font-size:32px;font-weight:700;" class="${pos ? 'text-green' : 'text-red'}">${fmtUSD(s.pnlUsd, true)}</div>
        <div style="font-size:14px;font-weight:600;margin-top:2px;" class="${pos ? 'text-green' : 'text-red'}">${s.roePct >= 0 ? '+' : ''}${s.roePct.toFixed(2)}% ROE</div>
      </div>
      <div class="detail-stat-grid" style="margin-bottom:14px;">
        <div class="detail-stat"><div class="detail-stat-label">Position Size</div><div class="detail-stat-val">${fmtUSD(s.sizeUsd)}</div></div>
        <div class="detail-stat"><div class="detail-stat-label">Margin</div><div class="detail-stat-val">${fmtUSD(p.margin)}</div></div>
        <div class="detail-stat"><div class="detail-stat-label">Entry Price</div><div class="detail-stat-val">${fmtPrice(p.entryPrice)}</div></div>
        <div class="detail-stat"><div class="detail-stat-label">Mark / Liq Price</div><div class="detail-stat-val">${fmtPrice(p.markPrice)} <span style="font-size:11.5px;color:var(--red);">/ ${fmtPrice(s.liqPrice)}</span></div></div>
      </div>
      <button class="larp-danger-btn" style="width:100%;padding:13px;" id="btnClosePerpPos">Close Position &amp; Settle (${fmtUSD(s.equity)})</button>
    `);

    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('btnClosePerpPos').onclick = () => {
      acc.perps = acc.perps.filter(x => x.id !== p.id);
      acc.cashBalance += s.equity;
      pushActivity(acc, { type: 'swapped', title: `Closed ${p.market}`, subtitle: `${p.side} ${p.leverage}x · Settled to Cash`, amountText: fmtUSD(s.pnlUsd, true), positive: pos });
      saveState(); renderAll(); closeAllSheets(); showToast(`Closed ${p.market} (${fmtUSD(s.pnlUsd, true)})`);
    };
  }

  // Open New Perp Position with Real Collateral Deduction & Liquidation Preview
  function openNewPerpModal(marketName, defaultSide = 'LONG', defaultLev = 10) {
    const acc = getActiveAccount();
    const base = marketName.split('-')[0].toUpperCase();
    const card = HOME_PERP_CARDS.find(x => x.market === marketName) || {
      market: `${base}-PERP`, symbol: base, price: getCatalogPrice(base), maxLev: 25
    };
    const usdcBal = acc.tokens.find(t => t.symbol.toUpperCase() === 'USDC')?.balance || 0;
    const solTok = acc.tokens.find(t => t.symbol.toUpperCase() === 'SOL');
    const solUsd = (solTok?.balance || 0) * (solTok?.price || getCatalogPrice('SOL'));

    openModal(`
      <div class="sheet-title-row">
        <h3>Trade ${card.market}</h3>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <div class="choice-toggle-grid">
        <button type="button" class="choice-toggle-btn ${defaultSide === 'LONG' ? 'active' : ''}" data-p-side="LONG">Long (Buy)</button>
        <button type="button" class="choice-toggle-btn ${defaultSide === 'SHORT' ? 'active' : ''}" data-p-side="SHORT">Short (Sell)</button>
      </div>
      <div class="form-field">
        <label>Collateral Source</label>
        <select class="form-input" id="openPerpSource">
          <option value="cash" ${acc.cashBalance >= 10 ? 'selected' : ''}>Cash (${fmtUSD(acc.cashBalance)})</option>
          <option value="usdc" ${acc.cashBalance < 10 && usdcBal >= 10 ? 'selected' : ''}>USDC (${fmtUSD(usdcBal)})</option>
          <option value="sol" ${acc.cashBalance < 10 && usdcBal < 10 && solUsd > 0 ? 'selected' : ''}>SOL (≈ ${fmtUSD(solUsd)})</option>
        </select>
      </div>
      <div class="form-field"><label>Margin (USD)</label><input type="number" inputmode="decimal" class="form-input" id="openPerpMargin" value="100" /></div>
      <div class="form-field"><label>Leverage (1x – ${card.maxLev}x)</label><input type="number" inputmode="numeric" class="form-input" id="openPerpLev" value="${Math.min(card.maxLev, defaultLev)}" min="1" max="${card.maxLev}" /></div>
      <div class="swap-details" style="margin-bottom:10px;">
        <div class="swap-detail-row"><span>Mark Price</span><span class="text-white">${fmtPrice(card.price)}</span></div>
        <div class="swap-detail-row"><span>Position Size</span><span class="text-white" id="perpPreviewSize">-</span></div>
        <div class="swap-detail-row"><span>Est. Liquidation</span><span class="text-red" id="perpPreviewLiq">-</span></div>
      </div>
      <button class="primary-btn" id="btnConfirmOpenPerp">Place Perp Order</button>
    `);

    let side = defaultSide;
    const marginIn = document.getElementById('openPerpMargin');
    const levIn = document.getElementById('openPerpLev');

    const upd = () => {
      const m = parseFloat(marginIn.value) || 0;
      const l = Math.max(1, Math.min(card.maxLev, parseInt(levIn.value, 10) || 1));
      const liq = side === 'SHORT'
        ? card.price * (1 + 0.9 / l)
        : Math.max(0.000001, card.price * (1 - 0.9 / l));
      document.getElementById('perpPreviewSize').textContent = fmtUSD(m * l);
      document.getElementById('perpPreviewLiq').textContent = fmtPrice(liq);
    };

    el.modalSheetContent.querySelectorAll('[data-p-side]').forEach(btn => {
      btn.onclick = () => {
        side = btn.dataset.pSide;
        el.modalSheetContent.querySelectorAll('[data-p-side]').forEach(b => b.classList.toggle('active', b === btn));
        upd();
      };
    });
    marginIn.oninput = upd;
    levIn.oninput = upd;
    upd();

    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('btnConfirmOpenPerp').onclick = () => {
      const margin = parseFloat(marginIn.value) || 0;
      const lev = Math.max(1, Math.min(card.maxLev, parseInt(levIn.value, 10) || 5));
      const source = document.getElementById('openPerpSource').value;
      if (margin <= 0) return;

      const payRes = deductUsdPayment(acc, margin, source);
      if (!payRes.ok) { showToast(`${payRes.reason}. Deposit or Buy first.`); return; }

      acc.perps.unshift({ id: 'p' + Date.now(), market: card.market, side, leverage: lev, margin, entryPrice: card.price, markPrice: card.price });
      pushActivity(acc, { type: 'swapped', title: `Opened ${card.market}`, subtitle: `${side} ${lev}x · Margin ${fmtUSD(margin)} (${payRes.label})`, amountText: fmtUSD(margin * lev), positive: true });
      saveState(); renderAll(); closeAllSheets(); showToast(`Opened ${side} ${lev}x ${card.market}`);
    };
  }

  // Interactive Prediction Order Sheet (Switch Outcomes, Real Payment Deduction & Portfolio Position Tracking!)
  function openPredictBetModal(opts) {
    const acc = getActiveAccount();
    const { title, choiceA, pctA, choiceB, pctB, initialChoice, symbol, durationSec } = opts;
    let activeChoice = initialChoice || choiceA;
    let activePct = activeChoice === choiceB ? pctB : pctA;

    const usdcBal = acc.tokens.find(t => t.symbol.toUpperCase() === 'USDC')?.balance || 0;
    const solTok = acc.tokens.find(t => t.symbol.toUpperCase() === 'SOL');
    const solUsd = (solTok?.balance || 0) * (solTok?.price || getCatalogPrice('SOL'));

    openModal(`
      <div class="sheet-title-row">
        <h3>Place Prediction</h3>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <p style="font-size:15px;font-weight:600;color:#fff;margin-bottom:12px;line-height:1.35;">${title}</p>
      <div class="choice-toggle-grid">
        <button type="button" class="choice-toggle-btn ${activeChoice === choiceA ? 'active' : ''}" data-pr-c="${choiceA}" data-pr-p="${pctA}">${choiceA} (${pctA}%)</button>
        ${choiceB ? `<button type="button" class="choice-toggle-btn ${activeChoice === choiceB ? 'active' : ''}" data-pr-c="${choiceB}" data-pr-p="${pctB}">${choiceB} (${pctB}%)</button>` : ''}
      </div>
      <div class="form-field">
        <label>Stake (USD)</label>
        <input type="number" inputmode="decimal" class="form-input" id="predStakeInput" value="50" />
        <div class="quick-chip-row" style="margin-top:8px;">
          ${[10, 50, 100, 250].map(v => `<button type="button" class="quick-chip-btn" data-pr-amt="${v}">$${v}</button>`).join('')}
        </div>
      </div>
      <div class="form-field">
        <label>Pay From</label>
        <select class="form-input" id="predPaySource">
          <option value="cash" ${acc.cashBalance >= 10 ? 'selected' : ''}>Cash (${fmtUSD(acc.cashBalance)})</option>
          <option value="usdc" ${acc.cashBalance < 10 && usdcBal >= 10 ? 'selected' : ''}>USDC (${fmtUSD(usdcBal)})</option>
          <option value="sol" ${acc.cashBalance < 10 && usdcBal < 10 && solUsd > 0 ? 'selected' : ''}>SOL (≈ ${fmtUSD(solUsd)})</option>
        </select>
      </div>
      <div class="swap-details" style="margin-bottom:12px;">
        <div class="swap-detail-row"><span>Share Price</span><span class="text-white" id="predSharePx">${activePct}¢</span></div>
        <div class="swap-detail-row"><span>If <span id="predWinName">${activeChoice}</span> Wins</span><span class="text-green" id="predPayoutOut">-</span></div>
      </div>
      <button class="primary-btn" id="btnConfirmPred">Buy ${activeChoice}</button>
    `);

    const stakeIn = document.getElementById('predStakeInput');
    const upd = () => {
      const pNum = Math.max(1, Math.min(99, Number(activePct) || 50));
      const v = parseFloat(stakeIn.value) || 0;
      document.getElementById('predSharePx').textContent = `${pNum}¢`;
      document.getElementById('predWinName').textContent = activeChoice;
      document.getElementById('predPayoutOut').textContent = fmtUSD(v / (pNum / 100));
      document.getElementById('btnConfirmPred').textContent = `Buy ${activeChoice} (${pNum}%)`;
    };

    el.modalSheetContent.querySelectorAll('[data-pr-c]').forEach(btn => {
      btn.onclick = () => {
        activeChoice = btn.dataset.prC;
        activePct = Number(btn.dataset.prP);
        el.modalSheetContent.querySelectorAll('[data-pr-c]').forEach(b => b.classList.toggle('active', b === btn));
        upd();
      };
    });
    el.modalSheetContent.querySelectorAll('[data-pr-amt]').forEach(btn => {
      btn.onclick = () => { stakeIn.value = btn.dataset.prAmt; upd(); };
    });
    stakeIn.oninput = upd;
    upd();

    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('btnConfirmPred').onclick = () => {
      const amt = parseFloat(stakeIn.value) || 0;
      const source = document.getElementById('predPaySource').value;
      const pNum = Math.max(1, Math.min(99, Number(activePct) || 50));
      if (amt <= 0) return;

      const payRes = deductUsdPayment(acc, amt, source);
      if (!payRes.ok) { showToast(`${payRes.reason}. Add Cash or Buy Crypto first.`); return; }

      const shares = +(amt / (pNum / 100)).toFixed(2);
      acc.predictions.unshift({
        id: 'pr_' + Date.now(),
        title,
        choice: activeChoice,
        entryPct: pNum,
        stake: amt,
        shares,
        symbol: symbol || '',
        refPrice: symbol ? getCatalogPrice(symbol) : 0,
        expiresAt: durationSec ? Date.now() + durationSec * 1000 : null
      });

      pushActivity(acc, {
        type: 'swapped',
        title: `Predict: ${activeChoice}`,
        subtitle: `${title.slice(0, 32)} · ${payRes.label}`,
        amountText: `${shares} shares`,
        positive: true
      });
      saveState();
      renderAll();
      closeAllSheets();
      switchTab('predict');
      showToast(`Bought ${shares} shares of ${activeChoice}`);
    };
  }

  // ==================== POSITION DETAIL SCREEN 1:1 (SCREENSHOT #3) + FLEX PnL SHARE CARD ====================
  const DEMO_HOLDERS = [
    ['Indigo', 2400000, 0.82], ['Cedar', 830000, 1.06], ['Delta', 460000, 0.76],
    ['Atlas', 290000, 0.89], ['Juniper', 180000, 1.12], ['Orbit', 95000, 0.91]
  ];

  function openTokenMarket(tok) {
    const sym = tok.symbol.toUpperCase();
    const info = liveMarketCache.get(sym) || {};
    const price = info.price || tok.price || getCatalogPrice(sym);
    const change = Number(info.change24h ?? tok.change24h ?? tok.change ?? 0);
    const marketCap = info.mc || tok.mc || MARKET_CATALOG.find(m => m.symbol === sym)?.mc || 'Unavailable';
    let timeframe = 0;

    pushFullView(container => {
      container.innerHTML = `
        <header class="fs-header market-heading">
          <button class="fs-icon-btn" data-back aria-label="Back">‹</button>
          <strong>Phantom / Market</strong>
          <button class="quick-chip-btn" data-watch></button>
        </header>
        <main class="fs-scroll lab-market">
          <section class="market-quote">
            <h2 data-name></h2><strong data-price></strong><span data-change></span>
            <svg viewBox="0 0 320 100" role="img" aria-label="Price chart"><path fill="none" stroke="currentColor" stroke-width="2.5"/></svg>
            <div class="pos-tf-group" aria-label="Chart range">
              ${['1H','1D','1W','1M','6M','1Y'].map((label,i) => `<button class="pos-tf-btn" data-range="${i}">${label}</button>`).join('')}
            </div>
          </section>
          <section class="holder-panel"><h3>Top Holders</h3><p>Simulated positions</p>
            <div data-holders></div><button class="quick-chip-btn" data-more>Show all 6</button>
          </section>
          <section class="holder-panel"><h3>Market details</h3>
            <div class="swap-detail-row"><span>Symbol</span><strong data-symbol></strong></div>
            <div class="swap-detail-row"><span>Market cap</span><strong data-cap></strong></div>
          </section>
        </main>
        <div class="pos-sticky-footer"><button class="primary-btn" data-trade>Trade</button></div>`;
      const find = selector => container.querySelector(selector);
      find('[data-name]').textContent = tok.name || sym;
      find('[data-price]').textContent = fmtPrice(price);
      find('[data-change]').textContent = `${change >= 0 ? '+' : ''}${change.toFixed(2)}% · 24h`;
      find('[data-symbol]').textContent = sym;
      find('[data-cap]').textContent = marketCap;
      find('[data-back]').onclick = popFullView;
      find('[data-trade]').onclick = () => openSwapSheet(sym === 'USDC' ? 'SOL' : 'USDC', sym, tok);

      const watch = find('[data-watch]');
      const saved = () => state.watchlist.some(w => w.symbol.toUpperCase() === sym);
      function renderWatch() {
        watch.textContent = saved() ? 'Watching' : '+ Watch';
        watch.setAttribute('aria-pressed', String(saved()));
      }
      watch.onclick = () => {
        if (saved()) state.watchlist = state.watchlist.filter(w => w.symbol.toUpperCase() !== sym);
        else state.watchlist.push({ ...tok, symbol: sym, price, change24h: change, mc: marketCap });
        saveState(); renderWatch(); renderHome(); renderTrade();
      };
      renderWatch();

      const path = find('.market-quote path');
      const ranges = container.querySelectorAll('[data-range]');
      async function draw(index) {
        timeframe = index;
        ranges.forEach((b,i) => b.classList.toggle('active', i === index));
        const chart = await fetchTokenChartData(sym, index, change >= 0, price);
        if (path.isConnected && timeframe === index) path.setAttribute('d', chart.d);
      }
      ranges.forEach((b,i) => b.onclick = () => draw(i));
      draw(timeframe);

      const list = find('[data-holders]');
      const more = find('[data-more]');
      let expanded = false;
      function renderHolders() {
        list.replaceChildren();
        DEMO_HOLDERS.slice(0, expanded ? DEMO_HOLDERS.length : 3).forEach(([name, quantity, entryFactor], i) => {
          const row = document.createElement('button');
          row.className = 'holder-row';
          const value = quantity * price;
          row.innerHTML = `<span class="holder-rank">${i + 1}</span><strong>${name}</strong><span>${fmtUSD(value, false, true)}</span>`;
          row.onclick = () => {
            openModal(`<div class="sheet-title-row"><h3>${name}</h3><button aria-label="Close" class="sheet-close-btn">${CLOSE_X_SVG}</button></div>
              <p class="fs-subtitle">Simulated position</p>
              <div class="swap-details">
                <div class="swap-detail-row"><span>Holdings</span><strong data-quantity></strong></div>
                <div class="swap-detail-row"><span>Avg. entry</span><strong>${fmtPrice(price * entryFactor)}</strong></div>
                <div class="swap-detail-row"><span>Unrealized return</span><strong>${fmtUSD(value * (1 - entryFactor), true, true)}</strong></div>
              </div>`);
            el.modalSheetContent.querySelector('[data-quantity]').textContent = fmtTokenAmount(quantity) + ' ' + sym;
            el.modalSheetContent.querySelector('.sheet-close-btn').onclick = closeAllSheets;
          };
          list.append(row);
        });
        more.textContent = expanded ? 'Show fewer' : 'Show all ' + DEMO_HOLDERS.length;
        more.setAttribute('aria-expanded', String(expanded));
      }
      more.onclick = () => { expanded = !expanded; renderHolders(); };
      renderHolders();
    });
  }

  function openTokenDetail(tokOrId) {
    const acc = getActiveAccount();
    const tok = typeof tokOrId === 'string'
      ? (acc.tokens.find(t => t.id === tokOrId) || acc.tokens.find(t => t.symbol.toUpperCase() === tokOrId.toUpperCase()))
      : tokOrId;
    if (!tok) return;

    const sym = (tok.symbol || '').toUpperCase();
    const liveInfo = liveMarketCache.get(sym);
    const livePrice = liveInfo?.price || tok.price || getCatalogPrice(sym);
    const chg = liveInfo?.change24h ?? tok.change24h ?? tok.change ?? 0;
    const mcText = liveInfo?.mc || tok.mc || MARKET_CATALOG.find(x => x.symbol === sym)?.mc || 'Spot Market';
    const owned = acc.tokens.find(t => t.symbol.toUpperCase() === sym);

    const qty = owned ? owned.balance : 0;
    const curVal = qty * livePrice;
    const avgEntry = (owned && Number.isFinite(owned.avgEntry) && owned.avgEntry > 0)
      ? owned.avgEntry
      : +(livePrice / (1 + chg / 100 || 1)).toFixed(6);
    const invested = qty * avgEntry;
    const unrealizedPnl = curVal - invested;
    const unrealizedPct = invested > 0 ? (unrealizedPnl / invested) * 100 : chg;
    const prev24Val = (1 + chg / 100) > 0 ? curVal / (1 + chg / 100) : curVal;
    const todayRet = curVal - prev24Val;
    const realized = owned?.realizedPnl || 0;

    let tfIdx = 0; // Default 1H like Screenshot #3
    let isCandleMode = false;
    let showEntryLine = true;
    let activeInterval = '1m';
    let currentOhlc = [];

    pushFullView((container) => {
      const renderPositionChart = (ohlc) => {
        const svgWrap = container.querySelector('#posChartSvgWrap');
        if (!svgWrap || !ohlc.length) return;
        const W = 360, H = 205, rightPad = 56, topPad = 18, botPad = 24;
        const plotW = W - rightPad;
        const plotH = H - topPad - botPad;

        const allVals = ohlc.flatMap(k => [k.h, k.l]);
        if (showEntryLine && avgEntry > 0) allVals.push(avgEntry);
        const minV = Math.min(...allVals);
        const maxV = Math.max(...allVals);
        const padSpan = (maxV - minV) * 0.08 || maxV * 0.01 || 1;
        const lo = minV - padSpan;
        const hi = maxV + padSpan;
        const span = hi - lo || 1;

        const yOf = (v) => topPad + plotH - ((v - lo) / span) * plotH;
        const xOf = (i) => 6 + (i / Math.max(1, ohlc.length - 1)) * (plotW - 14);

        const isUp = ohlc[ohlc.length - 1].c >= ohlc[0].o;
        const lineColor = isUp ? '#31D870' : '#F2495E';

        // Y-axis ticks (5 labels on right — skip any tick colliding with Entry pill!)
        const entryYPos = (showEntryLine && avgEntry > 0) ? Math.max(topPad, Math.min(topPad + plotH, yOf(avgEntry))) : -999;
        let axisHtml = '';
        for (let i = 0; i <= 4; i++) {
          const val = hi - (span * i) / 4;
          const y = yOf(val);
          if (Math.abs(y - entryYPos) < 15) continue;
          const lbl = val >= 100 ? val.toFixed(0) : val >= 1 ? val.toFixed(2) : Number(val.toFixed(4));
          axisHtml += `<text x="${W - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#8A8A96" font-size="11" font-family="Inter,sans-serif">${lbl}</text>`;
        }

        // X-axis time ticks (4 labels at bottom)
        const xIndices = [0, Math.floor(ohlc.length * 0.33), Math.floor(ohlc.length * 0.66), ohlc.length - 1];
        for (let k = 0; k < xIndices.length; k++) {
          const item = ohlc[xIndices[k]];
          if (!item) continue;
          const d = new Date(item.t);
          const lbl = k === 0
            ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            : `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
          axisHtml += `<text x="${xOf(xIndices[k]).toFixed(1)}" y="${H - 5}" text-anchor="${k === 0 ? 'start' : 'middle'}" fill="#8A8A96" font-size="11" font-family="Inter,sans-serif">${lbl}</text>`;
        }

        // Dashed Entry Price Line + Pills (matching Screenshot #3!)
        let entryHtml = '';
        if (showEntryLine && avgEntry > 0) {
          const ey = Math.max(topPad, Math.min(topPad + plotH, yOf(avgEntry)));
          const eLbl = avgEntry >= 1 ? avgEntry.toFixed(2) : avgEntry.toFixed(5);
          entryHtml = `
            <line x1="0" y1="${ey.toFixed(1)}" x2="${W}" y2="${ey.toFixed(1)}" stroke="rgba(255,255,255,0.28)" stroke-dasharray="4 4" stroke-width="1"/>
            <rect x="4" y="${(ey - 10).toFixed(1)}" width="44" height="20" rx="10" fill="#232329"/>
            <text x="26" y="${(ey + 3.5).toFixed(1)}" text-anchor="middle" fill="#D4D4DC" font-size="10.5" font-weight="600" font-family="Inter,sans-serif">Entry</text>
            <rect x="${W - 56}" y="${(ey - 10).toFixed(1)}" width="52" height="20" rx="10" fill="#232329"/>
            <text x="${W - 30}" y="${(ey + 3.5).toFixed(1)}" text-anchor="middle" fill="#FFFFFF" font-size="10.5" font-weight="600" font-family="Inter,sans-serif">${eLbl}</text>
          `;
        }

        // Main Series: Line OR Candlestick
        let seriesHtml = '';
        if (isCandleMode) {
          const cw = Math.max(3, Math.min(8, (plotW - 16) / ohlc.length * 0.65));
          seriesHtml = ohlc.map((k, i) => {
            const x = xOf(i);
            const cCol = k.c >= k.o ? '#31D870' : '#F2495E';
            const yTop = yOf(Math.max(k.o, k.c));
            const yBot = yOf(Math.min(k.o, k.c));
            const bh = Math.max(1.8, yBot - yTop);
            return `
              <line x1="${x.toFixed(1)}" y1="${yOf(k.h).toFixed(1)}" x2="${x.toFixed(1)}" y2="${yOf(k.l).toFixed(1)}" stroke="${cCol}" stroke-width="1.2"/>
              <rect x="${(x - cw / 2).toFixed(1)}" y="${yTop.toFixed(1)}" width="${cw.toFixed(1)}" height="${bh.toFixed(1)}" rx="1" fill="${cCol}"/>
            `;
          }).join('');
        } else {
          const pts = ohlc.map((k, i) => `${xOf(i).toFixed(1)},${yOf(k.c).toFixed(1)}`);
          const lastX = xOf(ohlc.length - 1).toFixed(1);
          const lastY = yOf(ohlc[ohlc.length - 1].c).toFixed(1);
          seriesHtml = `
            <path d="M ${pts.join(' L ')}" fill="none" stroke="${lineColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="${lastX}" cy="${lastY}" r="8" fill="${lineColor}" opacity="0.24"/>
            <circle cx="${lastX}" cy="${lastY}" r="4" fill="${lineColor}"/>
          `;
        }

        svgWrap.innerHTML = `
          <svg viewBox="0 0 ${W} ${H}" width="100%" height="205" id="posChartSvg">
            ${axisHtml}
            ${entryHtml}
            ${seriesHtml}
            <line id="posScrubLine" x1="0" y1="${topPad}" x2="0" y2="${topPad + plotH}" stroke="rgba(255,255,255,0.4)" stroke-width="1" style="display:none;"/>
            <circle id="posScrubDot" cx="0" cy="0" r="4.5" fill="${lineColor}" stroke="#FFFFFF" stroke-width="1.6" style="display:none;"/>
          </svg>
        `;

        const svgEl = container.querySelector('#posChartSvg');
        const scrubLine = container.querySelector('#posScrubLine');
        const scrubDot = container.querySelector('#posScrubDot');
        const headPx = container.querySelector('#posLivePxVal');
        let lastIdx = -1;

        const doScrub = (clientX) => {
          const rect = svgEl.getBoundingClientRect();
          const relX = ((clientX - rect.left) / (rect.width || 1)) * W;
          const ratio = Math.max(0, Math.min(1, (relX - 6) / (plotW - 14)));
          const idx = Math.round(ratio * (ohlc.length - 1));
          const k = ohlc[idx];
          if (!k) return;
          if (idx !== lastIdx) { lastIdx = idx; nativeHaptic('tick'); }
          const px = xOf(idx), py = yOf(k.c);
          scrubLine.setAttribute('x1', px); scrubLine.setAttribute('x2', px); scrubLine.style.display = 'block';
          scrubDot.setAttribute('cx', px); scrubDot.setAttribute('cy', py); scrubDot.style.display = 'block';
          if (headPx) headPx.textContent = fmtPrice(k.c);
        };
        const stopScrub = () => {
          lastIdx = -1;
          if (scrubLine) scrubLine.style.display = 'none';
          if (scrubDot) scrubDot.style.display = 'none';
          if (headPx) headPx.textContent = fmtPrice(livePrice);
        };
        svgEl.addEventListener('pointerdown', e => doScrub(e.clientX));
        svgEl.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') doScrub(e.clientX); });
        svgEl.addEventListener('pointerup', stopScrub);
        svgEl.addEventListener('pointerleave', stopScrub);
      };

      const loadChart = async () => {
        currentOhlc = await fetchTokenOhlcData(sym, tfIdx, chg >= 0, livePrice, tfIdx === 0 ? activeInterval : null);
        renderPositionChart(currentOhlc);
      };

      const posUp = unrealizedPnl > 0 || (unrealizedPnl === 0 && unrealizedPct >= 0);
      const todayUp = todayRet > 0 || (todayRet === 0 && chg >= 0);
      const realUp = realized >= 0;
      const chgPos = chg >= 0;
      const auraClass = posUp ? 'pos-aura-green' : 'pos-aura-red';

      const tokHist = (acc.activity || [])
        .filter(a => (a.amountText || '').toUpperCase().includes(sym) || (a.title || '').toUpperCase().includes(sym))
        .slice(0, 4);
      const displayHist = tokHist.length ? tokHist.map(a => ({
        title: a.type === 'received' ? (a.sub || `From ${shortAddr(acc.walletAddress)}`) : (a.title || 'Send'),
        date: a.time || 'Dec 20, 2026',
        amt: (a.amountText || '').replace(new RegExp(`\\s*${sym}`, 'i'), ''),
        pos: a.positive || a.type === 'received'
      })) : [
        { title: 'Send', date: 'Dec 20, 2026', amt: '-0.03', pos: false },
        { title: 'Send', date: 'Dec 20, 2026', amt: '-0.1', pos: false },
        { title: 'From 34ta...rqV6', date: 'Dec 20, 2026', amt: '+0.13', pos: true }
      ];
      const walletHistSvg = `<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M19 6H5a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V9a3 3 0 0 0-3-3zm-2 8.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM6 4h11a1 1 0 0 1 0 2H6a1 1 0 0 1 0-2z"/></svg>`;

      container.innerHTML = `
        <div class="fs-drag-handle-wrap" id="posDragHandle"><div class="fs-drag-handle"></div></div>
        <div class="pos-header">
          <div class="pos-head-left" id="posHeaderLeft">
            ${tokenIconSVG({ ...tok, symbol: sym }, false, 38)}
            <div>
              <div class="pos-tok-name">${tok.name || sym}</div>
              <button class="pos-view-link" id="posToggleWatchLink">
                <span>View ${sym}</span>
                <span>›</span>
              </button>
            </div>
          </div>
          <div class="pos-head-right">
            <div class="pos-live-px">
              <span style="font-size:13px;color:#8E8E98;">⇆</span>
              <span id="posLivePxVal">${fmtPrice(livePrice)}</span>
            </div>
            <div class="pos-live-chg ${chgPos ? 'text-green' : 'text-red'}">${chgPos ? '+' : ''}${Number(chg).toFixed(2)}%</div>
          </div>
        </div>

        <div class="fs-scroll" style="padding:0 16px 14px;">
          <div class="pos-chart-stage" id="posChartSvgWrap" style="margin:0 -16px;"></div>

          <div class="pos-chart-controls" style="margin:0 -14px;">
            <div class="pos-tf-group">
              ${['1H', '1D', '1W', '1M', '6M', '1Y'].map((tf, i) =>
                `<button class="pos-tf-btn ${i === tfIdx ? 'active' : ''}" data-ptf="${i}">${tf}</button>`
              ).join('')}
            </div>
            <div class="pos-chart-tools">
              <button class="pos-tool-btn round" id="posCandleToggle" aria-label="Toggle Candlestick">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <rect x="6" y="7" width="4" height="10" rx="1" fill="#F2495E"/><line x1="8" y1="3" x2="8" y2="21" stroke="#F2495E" stroke-width="1.6"/>
                  <rect x="14" y="5" width="4" height="11" rx="1" fill="#31D870"/><line x1="16" y1="2" x2="16" y2="20" stroke="#31D870" stroke-width="1.6"/>
                </svg>
              </button>
              <button class="pos-tool-btn" id="posIntervalBtn">${activeInterval} ⌄</button>
              <button class="pos-tool-btn round" id="posChartGear" aria-label="Chart settings">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              </button>
            </div>
          </div>

          <!-- Open Position Card (Matches Real Phantom 1:1!) -->
          <div class="pos-open-card ${auraClass}">
            <div class="pos-open-top">
              <div class="pos-open-sym">
                ${tokenIconSVG({ ...tok, symbol: sym }, false, 22)}
                <span>${sym}</span>
              </div>
              <span class="pos-open-badge">
                <span class="green-dot"></span>
                <span>Open</span>
              </span>
            </div>

            <div class="pos-open-hero">
              <div>
                <div class="pos-val-big">${fmtUSD(curVal)}</div>
                <div class="pos-amt-sub">${state.hideBalances ? '•••••' : `${fmtTokenAmount(qty)} ${sym}`}</div>
              </div>
              <div>
                <div class="pos-pnl-big ${posUp ? 'text-green' : 'text-red'}">${fmtUSD(unrealizedPnl, true)}</div>
                <div class="pos-pnl-pct ${posUp ? 'text-green' : 'text-red'}">${posUp ? '▲' : '▼'} ${unrealizedPct >= 0 ? '+' : ''}${unrealizedPct.toFixed(2)}%</div>
              </div>
            </div>

            <div class="pos-dashed-div"></div>

            <div class="pos-stat-rows">
              <div class="pos-stat-row">
                <span class="pos-stat-label">Today's Return</span>
                <span class="pos-stat-val ${todayUp ? 'text-green' : 'text-red'}">${fmtUSD(todayRet, true)} (${chgPos ? '+' : ''}${Number(chg).toFixed(2)}%)</span>
              </div>
              <div class="pos-stat-row">
                <span class="pos-stat-label">Amount Invested</span>
                <span class="pos-stat-val">${fmtUSD(invested)}</span>
              </div>
              <div class="pos-stat-row">
                <span class="pos-stat-label">Realized</span>
                <span class="pos-stat-val ${realUp ? 'text-green' : 'text-red'}">${realized === 0 ? fmtUSD(0) : fmtUSD(realized, true)}</span>
              </div>
              <div class="pos-stat-row">
                <span class="pos-stat-label">Avg. Entry</span>
                <span class="pos-stat-val">${fmtPrice(avgEntry)}</span>
              </div>
            </div>
          </div>

          <!-- 3 Action Cards: Send | Receive | Share -->
          <div class="pos-3-actions">
            <button class="pos-act-tile" id="posActSend">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M21.4 2.6a1.1 1.1 0 0 0-1.15-.26L2.72 8.7a1.1 1.1 0 0 0 .06 2.09l7.12 2.38 2.38 7.12a1.1 1.1 0 0 0 2.09.06l6.36-17.53a1.1 1.1 0 0 0-.33-1.22z"/></svg>
              <span>Send</span>
            </button>
            <button class="pos-act-tile" id="posActReceive">
              ${QR_MINI_SVG}
              <span>Receive</span>
            </button>
            <button class="pos-act-tile" id="posActShare">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M14 5v4C7 10 4 15 3 20c2.5-3.5 6-5.1 11-5.1V19l7-7-7-7z"/></svg>
              <span>Share</span>
            </button>
          </div>

          <!-- Social Thoughts Input Pill (Matches Real Phantom 1:1!) -->
          <button class="pos-thoughts-pill" id="posThoughtsBtn">
            <span class="pos-thoughts-av">${Icons.avatarHTML(acc.avatar)}</span>
            <span>Your thoughts on ${sym} ...</span>
          </button>

          <!-- Native SOL Staking Card (Only on SOL when staked) -->
          ${sym === 'SOL' && (acc.stakedSol || 0) > 0 ? `
            <div class="stake-card">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                <div>
                  <div style="font-size:15.5px;font-weight:700;">Your Stake</div>
                  <div style="font-size:13px;color:var(--accent-text);font-weight:600;">Earn up to 7.85% APY · ${acc.stakeValidator || 'Phantom Validator'}</div>
                </div>
                <button class="quick-chip-btn" style="background:rgba(180,167,250,0.16);color:#B4A7FA;" id="btnOpenStakeSol">Manage</button>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:13.5px;color:#A4A4B0;">
                <span>Staked Balance</span>
                <strong style="color:#FFFFFF;">${fmtTokenAmount(acc.stakedSol || 0)} SOL (${fmtUSD((acc.stakedSol || 0) * livePrice)})</strong>
              </div>
            </div>
          ` : ''}

          <!-- Token History Section (Matches Real Phantom 1:1!) -->
          <div class="pos-history-section">
            <button class="pos-history-head" id="posHistoryHead">
              <span>History</span>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#8E8E98" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
            <div class="pos-history-list">
              ${displayHist.map(h => `
                <div class="pos-history-row">
                  <div class="pos-history-left">
                    <div class="pos-history-icon">${walletHistSvg}</div>
                    <div>
                      <div class="pos-history-title">${h.title}</div>
                      <div class="pos-history-date">${h.date}</div>
                    </div>
                  </div>
                  <div class="pos-history-amt ${h.pos ? 'positive' : ''}">${h.amt}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="pos-sticky-footer">
          <button class="pos-sell-btn" id="posSellBtn">Sell</button>
          <button class="pos-buy-btn" id="posBuyMoreBtn">Buy More</button>
        </div>
      `;

      const metaObj = { mc: mcText, change24h: chg, symbol: sym, name: tok.name || sym, price: livePrice, chain: tok.chain || 'sol', logoUrl: tok.logoUrl || '', address: tok.address || '' };

      bindFullSheetSwipeClose(container.querySelector('#posDragHandle'));

      container.querySelector('#posToggleWatchLink').onclick = () => openTokenMarket(metaObj);

      container.querySelector('#posThoughtsBtn').onclick = () => {
        nativeHaptic('tick');
        openModal(`
          <div class="sheet-title-row" style="margin-bottom:12px;">
            <h3>Post about ${sym}</h3>
            <button class="sheet-close-btn" id="closeThoughtBtn">${CLOSE_X_SVG}</button>
          </div>
          <textarea id="thoughtInput" class="larp-input" rows="3" placeholder="Share your thoughts on ${sym}..." style="width:100%;resize:none;margin-bottom:12px;"></textarea>
          <button class="sheet-primary-btn" id="btnPostThought">Post</button>
        `);
        document.getElementById('closeThoughtBtn').onclick = closeAllSheets;
        document.getElementById('btnPostThought').onclick = () => {
          const v = (document.getElementById('thoughtInput').value || '').trim();
          closeAllSheets();
          showToast(v ? `Posted to ${sym} feed` : 'Empty post discarded');
        };
      };

      container.querySelector('#posHistoryHead').onclick = () => {
        nativeHaptic('tick');
        openActivitySheet();
      };

      container.querySelectorAll('[data-ptf]').forEach(btn => {
        btn.onclick = () => {
          nativeHaptic('tick');
          tfIdx = Number(btn.dataset.ptf);
          container.querySelectorAll('[data-ptf]').forEach(b => b.classList.toggle('active', b === btn));
          loadChart();
        };
      });

      container.querySelector('#posCandleToggle').onclick = (e) => {
        nativeHaptic('tick');
        isCandleMode = !isCandleMode;
        e.currentTarget.classList.toggle('active', isCandleMode);
        renderPositionChart(currentOhlc);
      };

      container.querySelector('#posIntervalBtn').onclick = () => {
        const ivs = ['1m', '5m', '15m', '1h', '4h'];
        activeInterval = ivs[(ivs.indexOf(activeInterval) + 1) % ivs.length];
        container.querySelector('#posIntervalBtn').textContent = `${activeInterval} ⌄`;
        nativeHaptic('tick');
        loadChart();
      };

      container.querySelector('#posChartGear').onclick = () => {
        showEntryLine = !showEntryLine;
        nativeHaptic('tick');
        renderPositionChart(currentOhlc);
        showToast(showEntryLine ? 'Entry price line shown' : 'Entry price line hidden');
      };

      container.querySelector('#posActSend').onclick = () => {
        if (owned) openSendModal(owned.id);
        else openSendModal();
      };
      container.querySelector('#posActReceive').onclick = () => {
        openReceiveQrScreen(tok.chain === 'eth' ? 'eth' : tok.chain === 'btc' ? 'btc_segwit' : tok.chain === 'base' ? 'base' : 'sol', false);
      };
      container.querySelector('#posActShare').onclick = () => {
        nativeHaptic('click');
        openSharePnlScreen({
          tok: metaObj,
          qty,
          curVal,
          avgEntry,
          livePrice,
          pnlUsd: unrealizedPnl,
          pnlPct: unrealizedPct,
          ohlc: currentOhlc
        });
      };

      container.querySelector('#posSellBtn').onclick = () => {
        if (owned && owned.balance > 0) openSwapSheet(sym, sym === 'USDC' ? 'SOL' : 'USDC', metaObj);
        else showToast(`No ${sym} balance to sell`);
      };
      container.querySelector('#posBuyMoreBtn').onclick = () => openBuyModal(sym, metaObj);

      const stakeBtn = container.querySelector('#btnOpenStakeSol');
      if (stakeBtn) stakeBtn.onclick = () => openStakeSolSheet(livePrice);

      loadChart();
    }, false, true);
  }

  function openStakeSolSheet(solPrice) {
    const acc = getActiveAccount();
    const solTok = acc.tokens.find(t => t.symbol.toUpperCase() === 'SOL');
    let selectedVal = acc.stakeValidator || VALIDATORS[0].name;

    const renderStake = () => {
      openModal(`
        <div class="sheet-title-row">
          <h3>Stake SOL</h3>
          <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
        </div>
        <div class="swap-details" style="margin-bottom:12px;">
          <div class="swap-detail-row"><span>Liquid SOL</span><span class="text-white">${fmtTokenAmount(solTok?.balance || 0)} SOL</span></div>
          <div class="swap-detail-row"><span>Currently Staked</span><span class="text-green">${fmtTokenAmount(acc.stakedSol || 0)} SOL (${fmtUSD((acc.stakedSol || 0) * solPrice)})</span></div>
        </div>
        <div class="form-field">
          <label>Validator</label>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${VALIDATORS.map(v => `
              <button type="button" class="recent-contact-row" data-pick-val="${v.name}" style="margin:0;${selectedVal === v.name ? 'border:1px solid var(--accent);' : ''}">
                <div><div class="token-name" style="font-size:14.5px;">${v.name}</div><div class="token-balance-sub">${v.fee}</div></div>
                <span class="text-green" style="font-weight:700;font-size:14px;">${v.apy}% APY</span>
              </button>
            `).join('')}
          </div>
        </div>
        <div class="form-field">
          <label>Amount (SOL)</label>
          <input type="number" inputmode="decimal" step="any" class="form-input" id="stakeSolAmt" placeholder="0.00" />
        </div>
        <div style="display:grid;grid-template-columns:1fr ${acc.stakedSol > 0 ? '1fr' : ''};gap:8px;">
          <button class="primary-btn" style="margin-top:0;" id="btnExecStake">Stake SOL</button>
          ${acc.stakedSol > 0 ? `<button class="larp-secondary-btn" id="btnExecUnstake">Unstake All</button>` : ''}
        </div>
      `);

      document.getElementById('closeModalBtn').onclick = closeAllSheets;
      el.modalSheetContent.querySelectorAll('[data-pick-val]').forEach(b => {
        b.onclick = () => { selectedVal = b.dataset.pickVal; renderStake(); };
      });
      document.getElementById('btnExecStake').onclick = () => {
        const amt = parseFloat(document.getElementById('stakeSolAmt').value) || 0;
        if (!solTok || amt <= 0 || amt > solTok.balance) { showToast('Insufficient SOL balance'); return; }
        solTok.balance = Math.max(0, solTok.balance - amt);
        acc.stakedSol = (acc.stakedSol || 0) + amt;
        acc.stakeValidator = selectedVal;
        pushActivity(acc, { type: 'swapped', title: 'Staked SOL', subtitle: selectedVal, amountText: `${fmtTokenAmount(amt)} SOL`, positive: true });
        saveState();
        closeAllSheets();
        runTxConfirmation({
          pendingTitle: 'Staking SOL...',
          pendingSub: `Delegating ${fmtTokenAmount(amt)} SOL to ${selectedVal}`,
          doneTitle: 'SOL Staked!',
          doneSub: `Earning native yield with ${selectedVal}`,
          onDone: () => { renderAll(); renderTopFullView(); }
        });
      };
      const unstBtn = document.getElementById('btnExecUnstake');
      if (unstBtn) {
        unstBtn.onclick = () => {
          const amt = acc.stakedSol || 0;
          if (amt <= 0) return;
          acc.stakedSol = 0;
          if (solTok) solTok.balance += amt;
          pushActivity(acc, { type: 'received', title: 'Unstaked SOL', subtitle: acc.stakeValidator, amountText: `+${fmtTokenAmount(amt)} SOL`, positive: true });
          saveState();
          closeAllSheets();
          renderAll();
          renderTopFullView();
          showToast(`Unstaked ${fmtTokenAmount(amt)} SOL`);
        };
      }
    };
    renderStake();
  }

  // ==================== PHANTOM FLEX PnL SHARE CARD (SCREENSHOTS #1 & #2) ====================
  function openSharePnlScreen(info) {
    const acc = getActiveAccount();
    const { tok, curVal, avgEntry, livePrice, pnlUsd, pnlPct, ohlc } = info;
    const sym = tok.symbol;
    const handleClean = (acc.handle || '@account1').replace(/^@/, '');
    const handleDisplay = `@${handleClean}`;
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const isPos = pnlUsd >= 0;
    const pnlColor = isPos ? '#31D870' : '#F2495E';
    const curveColor = '#31D870';

    let selectedBgId = 'none';
    let customBgDataUrl = '';
    let showDollarAmt = true;
    let showPricesRow = true;
    let showReferral = true;

    const series = (ohlc && ohlc.length >= 6)
      ? ohlc.map(k => k.c)
      : generateSparklinePoints(isPos, sym.charCodeAt(0) + 11, 32, livePrice || 1);

    // Find closest index to avgEntry for the green (+) Buy Entry Marker
    let entryIdx = Math.floor(series.length * 0.28);
    let bestDiff = Infinity;
    for (let i = 2; i < series.length - 3; i++) {
      const d = Math.abs(series[i] - avgEntry);
      if (d < bestDiff) { bestDiff = d; entryIdx = i; }
    }

    const buildCardChartSvg = () => {
      const W = 310, H = 104;
      const min = Math.min(...series), max = Math.max(...series);
      const span = max - min || 1;
      const pts = series.map((v, i) => ({
        x: 6 + (i / (series.length - 1)) * (W - 14),
        y: (H - 12) - ((v - min) / span) * (H - 24)
      }));
      const d = `M ${pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')}`;
      const ep = pts[entryIdx] || pts[0];
      const lp = pts[pts.length - 1];
      return `
        <svg viewBox="0 0 ${W} ${H}" width="100%" height="104" fill="none">
          <path d="${d}" stroke="${curveColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="${lp.x.toFixed(1)}" cy="${lp.y.toFixed(1)}" r="4" fill="${curveColor}"/>
          <circle cx="${ep.x.toFixed(1)}" cy="${ep.y.toFixed(1)}" r="8.5" fill="#31D870" stroke="#0B1F11" stroke-width="2"/>
          <path d="M${(ep.x - 3.6).toFixed(1)} ${ep.y.toFixed(1)}h7.2M${ep.x.toFixed(1)} ${(ep.y - 3.6).toFixed(1)}v7.2" stroke="#062110" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;
    };

    // High-Resolution 1080x1180 PNG Canvas Renderer for Real Share & Save to Gallery!
    const renderPnlCardToPngDataUrl = () => new Promise((resolve) => {
      const CW = 1080, CH = 1180;
      const canvas = document.createElement('canvas');
      canvas.width = CW;
      canvas.height = CH;
      const ctx = canvas.getContext('2d');

      const rrect = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      };

      const finishDraw = (bgImg) => {
        // Lavender outer frame
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, CW, CH);
        rrect(24, 24, CW - 48, CH - 48, 64);
        ctx.fillStyle = '#B4A7FA';
        ctx.fill();

        // Inner dark card
        const ix = 42, iy = 42, iw = CW - 84, ih = CH - 210;
        ctx.save();
        rrect(ix, iy, iw, ih, 50);
        ctx.clip();
        ctx.fillStyle = '#000000';
        ctx.fillRect(ix, iy, iw, ih);

        if (bgImg) {
          const scale = Math.max(iw / bgImg.width, ih / bgImg.height);
          const dw = bgImg.width * scale;
          const dh = bgImg.height * scale;
          ctx.globalAlpha = 0.84;
          ctx.drawImage(bgImg, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(ix, iy, iw, ih);
        }

        // Token circle & title
        ctx.fillStyle = '#141418';
        ctx.beginPath(); ctx.arc(ix + 88, iy + 88, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 30px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(sym.slice(0, 4), ix + 88, iy + 99);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 46px Inter, sans-serif';
        ctx.fillText(sym, ix + 154, iy + 84);
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.font = '500 34px Inter, sans-serif';
        ctx.fillText(tok.name || sym, ix + 154, iy + 128);

        // Date
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.font = '500 30px Inter, sans-serif';
        ctx.fillText(dateStr, ix + iw - 48, iy + 78);

        // Chart curve + green (+) entry dot
        const cx0 = ix + 52, cy0 = iy + 200, cw = iw - 104, ch = 260;
        const min = Math.min(...series), max = Math.max(...series);
        const span = max - min || 1;
        const pts = series.map((v, i) => ({
          x: cx0 + (i / (series.length - 1)) * cw,
          y: cy0 + ch - ((v - min) / span) * ch
        }));
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = curveColor;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        const lp = pts[pts.length - 1];
        ctx.fillStyle = curveColor;
        ctx.beginPath(); ctx.arc(lp.x, lp.y, 11, 0, Math.PI * 2); ctx.fill();

        const ep = pts[entryIdx] || pts[0];
        ctx.fillStyle = '#31D870';
        ctx.beginPath(); ctx.arc(ep.x, ep.y, 22, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#071F0E';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ep.x - 9, ep.y); ctx.lineTo(ep.x + 9, ep.y);
        ctx.moveTo(ep.x, ep.y - 9); ctx.lineTo(ep.x, ep.y + 9);
        ctx.stroke();

        // User handle & position value
        ctx.fillStyle = '#FFF2B8';
        ctx.beginPath(); ctx.arc(ix + 90, iy + 558, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F25C3B';
        ctx.beginPath(); ctx.arc(ix + 90, iy + 566, 28, 0, Math.PI * 2); ctx.fill();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 40px Inter, sans-serif';
        ctx.fillText(handleDisplay, ix + 154, iy + 550);
        if (showDollarAmt) {
          ctx.fillStyle = 'rgba(255,255,255,0.68)';
          ctx.font = '500 36px Inter, sans-serif';
          ctx.fillText(fmtUSD(curVal, false, true), ix + 154, iy + 594);
        }

        // Big PnL Number & %
        ctx.fillStyle = pnlColor;
        const bigStr = showDollarAmt ? fmtUSD(pnlUsd, true, true) : `${isPos ? '+' : ''}${pnlPct.toFixed(2)}%`;
        ctx.font = '700 94px Inter, sans-serif';
        ctx.fillText(bigStr, ix + 52, iy + 725);
        if (showDollarAmt) {
          const wBig = ctx.measureText(bigStr).width;
          ctx.font = '700 44px Inter, sans-serif';
          ctx.fillText(`${isPos ? '▲' : '▼'} ${isPos ? '+' : ''}${pnlPct.toFixed(2)}%`, ix + 86 + wBig, iy + 718);
        }

        // Entry & Current
        if (showPricesRow) {
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.font = '500 32px Inter, sans-serif';
          ctx.fillText('Entry', ix + 52, iy + 812);
          ctx.fillText('Current', ix + iw * 0.52, iy + 812);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 44px Inter, sans-serif';
          ctx.fillText(fmtPrice(avgEntry), ix + 52, iy + 868);
          ctx.fillText(fmtPrice(livePrice), ix + iw * 0.52, iy + 868);
        }
        ctx.restore();

        // Lavender Footer
        const fy = iy + ih + 82;
        ctx.fillStyle = '#111114';
        ctx.textAlign = 'left';
        ctx.font = '800 48px Inter, sans-serif';
        ctx.fillText('phantom', ix + 24, fy);

        if (showReferral) {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#1F1C2E';
          ctx.font = '500 28px Inter, sans-serif';
          ctx.fillText('10% off trading fees with code', ix + iw - 18, fy - 24);
          ctx.fillStyle = '#111114';
          ctx.font = '800 34px Inter, sans-serif';
          ctx.fillText(handleClean, ix + iw - 18, fy + 16);
        }

        resolve(canvas.toDataURL('image/png'));
      };

      const bgSrc = selectedBgId === 'custom' ? customBgDataUrl : Icons.pnlBgDataUrl(selectedBgId);
      if (bgSrc) {
        const img = new Image();
        img.onload = () => finishDraw(img);
        img.onerror = () => finishDraw(null);
        img.src = bgSrc;
      } else {
        finishDraw(null);
      }
    });

    pushFullView((container) => {
      const renderShareView = () => {
        const bgSrc = selectedBgId === 'custom' ? customBgDataUrl : Icons.pnlBgDataUrl(selectedBgId);
        const bigMain = showDollarAmt
          ? fmtUSD(pnlUsd, true, true)
          : `${isPos ? '+' : ''}${pnlPct.toFixed(2)}%`;

        container.innerHTML = `
          <div class="fs-header">
            <button class="fs-icon-btn" id="spCloseBtn">${CLOSE_X_SVG}</button>
            <button class="fs-icon-btn" id="spMoreBtn" aria-label="Card display options">•••</button>
          </div>

          <div class="share-pnl-screen">
            <div>
              <div class="pnl-frame-outer">
                <div class="pnl-card-inner">
                  ${bgSrc ? `<img class="pnl-card-bg-img" src="${bgSrc}" alt="" />` : ''}
                  <div class="pnl-card-content">
                    <div class="pnl-card-top">
                      <div class="pnl-card-tok">
                        ${tokenIconSVG(tok, false, 40)}
                        <div>
                          <div class="pnl-card-sym">
                            <span>${sym}</span>
                            ${VERIFIED_BADGE_SVG}
                          </div>
                          <div class="pnl-card-name">${tok.name || sym}</div>
                        </div>
                      </div>
                      <div class="pnl-card-date">${dateStr}</div>
                    </div>

                    <div class="pnl-card-chart">${buildCardChartSvg()}</div>

                    <div>
                      <div class="pnl-card-user">
                        <div class="pnl-card-avatar">${avatarMarkup(acc.avatar)}</div>
                        <div>
                          <div class="pnl-card-handle">${handleDisplay}</div>
                          ${showDollarAmt ? `<div class="pnl-card-posval">${fmtUSD(curVal, false, true)}</div>` : ''}
                        </div>
                      </div>

                      <div class="pnl-card-hero-row" style="color:${pnlColor};">
                        <span class="pnl-card-big-num">${bigMain}</span>
                        ${showDollarAmt ? `<span class="pnl-card-big-pct">${isPos ? '▲' : '▼'} ${isPos ? '+' : ''}${pnlPct.toFixed(2)}%</span>` : ''}
                      </div>

                      ${showPricesRow ? `
                        <div class="pnl-card-prices">
                          <div>
                            <div class="pnl-card-px-lbl">Entry</div>
                            <div class="pnl-card-px-val">${fmtPrice(avgEntry)}</div>
                          </div>
                          <div>
                            <div class="pnl-card-px-lbl">Current</div>
                            <div class="pnl-card-px-val">${fmtPrice(livePrice)}</div>
                          </div>
                        </div>
                      ` : ''}
                    </div>
                  </div>
                </div>

                <div class="pnl-frame-footer">
                  <div class="pnl-footer-brand">
                    <svg width="22" height="22" viewBox="0 0 128 128" fill="none">
                      <path d="M107 58c0-24.8-20.1-45-45-45C37.9 13 18.2 31.8 17 55.6c-.6 13.1-1 30.1-1 43.7 0 5.3 5.9 8.4 10.2 5.3 5.7-4.1 12-7.8 19.2-7.8 9.2 0 14.1 5.9 23.2 5.9 10.2 0 16.9-7.1 25.4-7.1 4 0 7.5 1.2 10.4 3 2.6 1.6 5.9-.2 5.9-3.3V58h-3.3z" fill="#111114"/>
                      <ellipse cx="52" cy="58" rx="6.2" ry="8.2" fill="#B4A7FA"/>
                      <ellipse cx="78" cy="58" rx="6.2" ry="8.2" fill="#B4A7FA"/>
                    </svg>
                    <span>phantom</span>
                  </div>
                  ${showReferral ? `
                    <div class="pnl-footer-ref">
                      <span>10% off trading fees with code</span>
                      <strong>${handleClean}</strong>
                    </div>
                  ` : ''}
                </div>
              </div>

              <!-- Background / Meme Selector Carousel (Screenshots #1 & #2) -->
              <div class="pnl-bg-carousel">
                ${Icons.PNL_BG_PRESETS.map(p => {
                  const thumbSrc = Icons.pnlBgDataUrl(p.id);
                  return `
                    <button class="pnl-bg-thumb ${selectedBgId === p.id ? 'active' : ''}" data-pbg="${p.id}" title="${p.label}">
                      ${p.id === 'none'
                        ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="3"/><line x1="9" y1="15" x2="15" y2="9"/></svg>`
                        : `<img src="${thumbSrc}" alt="${p.label}" />`
                      }
                    </button>
                  `;
                }).join('')}
                <button class="pnl-bg-thumb ${selectedBgId === 'custom' ? 'active' : ''}" id="spPickCustomBg" title="Upload Meme / Photo">
                  ${customBgDataUrl
                    ? `<img src="${customBgDataUrl}" alt="Custom" />`
                    : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`
                  }
                </button>
                <input type="file" id="spCustomBgInput" accept="image/*" style="display:none;" />
              </div>
            </div>

            <!-- Bottom 3 Action Buttons: Share | Copy link | Save Image -->
            <div class="pnl-share-actions">
              <button class="pnl-share-circle-btn" id="spBtnShare">
                <span class="pnl-share-circle primary">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M14 5v4C7 10 4 15 3 20c2.5-3.5 6-5.1 11-5.1V19l7-7-7-7z"/></svg>
                </span>
                <span>Share</span>
              </button>
              <button class="pnl-share-circle-btn" id="spBtnCopyLink">
                <span class="pnl-share-circle">
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                </span>
                <span>Copy link</span>
              </button>
              <button class="pnl-share-circle-btn" id="spBtnSaveImg">
                <span class="pnl-share-circle">
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                </span>
                <span>${selectedBgId === 'none' ? 'Copy Image' : 'Save Image'}</span>
              </button>
            </div>
          </div>
        `;

        container.querySelector('#spCloseBtn').onclick = popFullView;
        container.querySelector('#spMoreBtn').onclick = () => {
          openModal(`
            <div class="sheet-title-row">
              <h3>Card Options</h3>
              <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
            </div>
            <div class="larp-toggles">
              <label class="toggle-row"><span>Show Dollar Amount</span><input type="checkbox" id="spOptDol" ${showDollarAmt ? 'checked' : ''}/></label>
              <label class="toggle-row"><span>Show Entry &amp; Current Price</span><input type="checkbox" id="spOptPx" ${showPricesRow ? 'checked' : ''}/></label>
              <label class="toggle-row"><span>Show Referral Code</span><input type="checkbox" id="spOptRef" ${showReferral ? 'checked' : ''}/></label>
            </div>
          `);
          document.getElementById('closeModalBtn').onclick = closeAllSheets;
          document.getElementById('spOptDol').onchange = (e) => { showDollarAmt = e.target.checked; renderShareView(); };
          document.getElementById('spOptPx').onchange = (e) => { showPricesRow = e.target.checked; renderShareView(); };
          document.getElementById('spOptRef').onchange = (e) => { showReferral = e.target.checked; renderShareView(); };
        };

        container.querySelectorAll('[data-pbg]').forEach(btn => {
          btn.onclick = () => {
            nativeHaptic('tick');
            selectedBgId = btn.dataset.pbg;
            renderShareView();
          };
        });

        const fileIn = container.querySelector('#spCustomBgInput');
        container.querySelector('#spPickCustomBg').onclick = () => fileIn.click();
        fileIn.onchange = (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            customBgDataUrl = String(reader.result || '');
            selectedBgId = 'custom';
            renderShareView();
          };
          reader.readAsDataURL(file);
        };

        container.querySelector('#spBtnCopyLink').onclick = () => {
          nativeHaptic('click');
          const link = `https://phantom.com/tokens/solana/${tok.address || sym.toLowerCase()}?ref=${encodeURIComponent(handleClean)}`;
          nativeCopy(link);
          showToast('Referral link copied');
        };

        container.querySelector('#spBtnShare').onclick = async () => {
          nativeHaptic('click');
          const png = await renderPnlCardToPngDataUrl();
          nativeShareImage(png, `${sym} ${isPos ? '+' : ''}${pnlPct.toFixed(2)}% on Phantom — 10% off fees with code ${handleClean}`);
        };

        container.querySelector('#spBtnSaveImg').onclick = async () => {
          nativeHaptic('click');
          const png = await renderPnlCardToPngDataUrl();
          nativeSaveImage(png, `Phantom_${sym}_${Date.now()}.png`);
        };
      };
      renderShareView();
    });
  }

  // Top Trader Profile & Copy-Trade Sheet
  function openTraderProfileSheet(idx) {
    const tr = TOP_TRADERS[idx];
    if (!tr) return;
    const isFollowing = () => (state.followedTraders || []).includes(tr.handle);

    const renderProfile = () => {
      const count = tr.baseFollowers + (isFollowing() ? 1 : 0);
      openModal(`
        <div class="sheet-title-row">
          <div style="display:flex;align-items:center;gap:11px;">
            <div class="token-icon" style="overflow:hidden;">${Icons.traderAvatarSVG(idx)}</div>
            <div>
              <h3 style="font-size:17px;">${tr.handle}</h3>
              <span style="font-size:12.5px;color:var(--text-muted);">Rank #${tr.rank} · ${count.toLocaleString()} Followers</span>
            </div>
          </div>
          <button class="sheet-close-btn" id="closeModalBtn">✕</button>
        </div>
        <div class="detail-stat-grid" style="margin-bottom:14px;">
          <div class="detail-stat"><div class="detail-stat-label">30D Realized PnL</div><div class="detail-stat-val text-green">${tr.pnl} (${tr.pct})</div></div>
          <div class="detail-stat"><div class="detail-stat-label">Win Rate</div><div class="detail-stat-val">${tr.winRate}</div></div>
        </div>
        <div class="swap-details" style="margin-bottom:14px;">
          <div class="swap-detail-row"><span>Active Top Position</span><span class="text-white">${tr.topPos.market} · ${tr.topPos.side} ${tr.topPos.lev}x</span></div>
          <div class="swap-detail-row"><span>Current Position ROE</span><span class="text-green">${tr.topPos.roe}</span></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button class="primary-btn" style="margin-top:0;" id="btnCopyTraderPos">Copy Trade (${tr.topPos.market})</button>
          <button class="larp-secondary-btn" id="btnToggleFollowTrader">${isFollowing() ? 'Following ✓' : 'Follow Trader'}</button>
        </div>
      `);

      document.getElementById('closeModalBtn').onclick = closeAllSheets;
      document.getElementById('btnToggleFollowTrader').onclick = () => {
        if (isFollowing()) {
          state.followedTraders = state.followedTraders.filter(h => h !== tr.handle);
        } else {
          state.followedTraders.push(tr.handle);
        }
        saveState();
        renderTrade();
        renderProfile();
      };
      document.getElementById('btnCopyTraderPos').onclick = () => {
        openNewPerpModal(tr.topPos.market, tr.topPos.side, tr.topPos.lev);
      };
    };
    renderProfile();
  }

  function openOwnProfileSheet() {
    const acc = getActiveAccount();
    let profTab = 'open';
    const renderProfile = () => {
      const { total, pnlDollar, pnlPct } = computeAccountPortfolio(acc);
      const pos = pnlDollar >= 0;
      const openToks = (acc.tokens || []).filter(t => t.balance > 0);
      const openPerps = acc.perps || [];
      const closedActs = (acc.activities || []).filter(a => a.type === 'swapped' || a.type === 'sent').slice(0, 6);

      let tabBody = '';
      if (profTab === 'open') {
        if (!openToks.length && !openPerps.length) {
          tabBody = `<div class="profile-sim-empty">No open positions</div>`;
        } else {
          tabBody = `<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
            ${openToks.map(t => `
              <div class="token-row" style="padding:12px 14px;">
                <div class="token-left">${tokenIconSVG(t, false, 36)}<div><div class="token-name" style="font-size:15px;">${t.name}</div><div class="token-balance-sub">${fmtTokenAmount(t.balance)} ${t.symbol}</div></div></div>
                <div class="token-right"><div class="token-usd">${fmtUSD(t.balance * t.price)}</div><div class="token-change ${t.change24h >= 0 ? 'positive' : 'negative'}">${t.change24h >= 0 ? '+' : ''}${Number(t.change24h).toFixed(2)}%</div></div>
              </div>
            `).join('')}
            ${openPerps.map(p => {
              const s = calcPerpStats(p);
              return `<div class="token-row" style="padding:12px 14px;"><div class="token-left"><div><div class="token-name" style="font-size:15px;">${p.market} · ${p.side} ${p.leverage}x</div><div class="token-balance-sub">Entry ${fmtPrice(p.entryPrice)}</div></div></div><div class="token-right"><div class="token-usd ${s.pnlUsd >= 0 ? 'text-green' : 'text-red'}">${fmtUSD(s.pnlUsd, true)}</div></div></div>`;
            }).join('')}
          </div>`;
        }
      } else if (profTab === 'closed') {
        tabBody = closedActs.length ? `<div style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">
          ${closedActs.map(a => `<div class="swap-detail-row" style="padding:8px 2px;"><div><div style="font-weight:600;color:#fff;">${a.title}</div><div style="font-size:12.5px;color:#8E8E98;">${a.subtitle || ''}</div></div><strong class="text-white">${a.amountText || ''}</strong></div>`).join('')}
        </div>` : `<div class="profile-sim-empty">No closed trades yet</div>`;
      } else {
        tabBody = `<div class="profile-sim-empty">Tap "Your thoughts on ..." on any token to post a note</div>`;
      }

      openModal(`
        <div class="profile-sim-screen">
          <div class="sheet-title-row">
            <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
            <div class="profile-top-actions" style="display:flex;gap:8px;">
              <button class="larp-secondary-btn" id="btnProfManage" style="padding:6px 14px;border-radius:999px;">Manage</button>
              <button class="sheet-close-btn" id="btnProfShare" aria-label="Share Profile">↗</button>
            </div>
          </div>
          <div class="profile-sim-hero">
            <div class="profile-sim-avatar" style="width:68px;height:68px;border-radius:50%;overflow:hidden;">${Icons.avatarHTML(acc.avatar)}</div>
            <h1 style="margin-top:10px;" data-profile-name></h1>
            <div class="profile-sim-meta">${acc.xConnected ? `<span style="color:#B4A7FA;">𝕏 Connected</span> · ` : ''}<strong>${fmtUSD(total)}</strong> Portfolio</div>
            <div class="profile-sim-bio" style="color:#9A9AA6;"></div>
            <p class="fs-subtitle" data-profile-links></p>
          </div>
          <div class="profile-sim-value">
            <strong>${fmtUSD(total)}</strong>
            <span class="${pos ? 'text-green' : 'text-red'}">${fmtUSD(pnlDollar, true)} (${pos ? '+' : ''}${pnlPct.toFixed(2)}%) 24h</span>
          </div>
          <div class="profile-sim-tabs">
            <button class="${profTab === 'open' ? 'active' : ''}" data-ptab="open">Open (${openToks.length + openPerps.length})</button>
            <button class="${profTab === 'closed' ? 'active' : ''}" data-ptab="closed">Closed</button>
            <button class="${profTab === 'notes' ? 'active' : ''}" data-ptab="notes">Notes</button>
          </div>
          ${tabBody}
        </div>
      `);
      document.getElementById('closeModalBtn').onclick = closeAllSheets;
      el.modalSheetContent.querySelector('[data-profile-name]').textContent = acc.handle || '@account1';
      el.modalSheetContent.querySelector('.profile-sim-bio').textContent = acc.bio || '';
      el.modalSheetContent.querySelector('[data-profile-links]').textContent = [
        acc.profilePrivate ? 'Private profile' : 'Public profile',
        acc.xConnected && 'X ' + (acc.xHandle || acc.handle),
        acc.tiktokHandle && 'TikTok ' + acc.tiktokHandle
      ].filter(Boolean).join(' · ');
      document.getElementById('btnProfManage').onclick = () => openManageProfile(renderProfile);
      const share = document.getElementById('btnProfShare');
      share.disabled = !!acc.profilePrivate;
      share.onclick = () => nativeShare('Phantom profile', [acc.handle, acc.bio].filter(Boolean).join('\n'));
      el.modalSheetContent.querySelectorAll('[data-ptab]').forEach(b => {
        b.onclick = () => { profTab = b.dataset.ptab; renderProfile(); };
      });
    };
    renderProfile();
  }

  // Real Phantom Token & Community Chats Sheet (Sidebar -> Chats)
  const communityChatRooms = {
    SOL: [
      { user: '@sol_maxi', msg: 'SOL holding strong above key support today', ago: '1m' },
      { user: '@degen_ape', msg: 'Volume on Solana DEXs cooking right now', ago: '3m' }
    ],
    BTC: [
      { user: '@satoshi_v', msg: '5m market volatility is wild today', ago: '2m' }
    ]
  };

  function openCommunityChatsSheet(activeRoomSym) {
    const acc = getActiveAccount();
    const trendingRooms = [
      { symbol: 'SOL', name: 'Solana Lounge', online: 418 },
      { symbol: 'BTC', name: 'Bitcoin 5m Traders', online: 295 },
      ...(TRADE_MARKETS_BY_FILTER.Trending || []).slice(0, 3).map((r, i) => ({
        symbol: r.symbol,
        name: `${r.name} Holders`,
        online: 34 + i * 19,
        logoUrl: r.logoUrl
      }))
    ];

    if (!activeRoomSym) {
      openModal(`
        <div class="sheet-title-row">
          <h3>Chats</h3>
          <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
        </div>
        <p style="font-size:13.5px;color:#8E8E98;margin-bottom:14px;">Live token lounges &amp; holder chats</p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${trendingRooms.map(rm => `
            <button class="chat-room-row" data-open-room="${rm.symbol}">
              <div class="token-left">
                ${rm.logoUrl ? `<div class="token-icon" style="width:40px;height:40px;"><img src="${rm.logoUrl}" alt="${rm.symbol}"/></div>` : Icons.brandTokenSVG(rm.symbol, 40)}
                <div>
                  <div class="token-name" style="font-size:15.5px;">$${rm.symbol} · ${rm.name}</div>
                  <div class="token-balance-sub"><span style="color:#2ED866;">●</span> ${rm.online} online</div>
                </div>
              </div>
              <span style="color:#8E8E98;">›</span>
            </button>
          `).join('')}
        </div>
      `);
      document.getElementById('closeModalBtn').onclick = closeAllSheets;
      el.modalSheetContent.querySelectorAll('[data-open-room]').forEach(b => {
        b.onclick = () => { nativeHaptic('tick'); openCommunityChatsSheet(b.dataset.openRoom); };
      });
      return;
    }

    if (!communityChatRooms[activeRoomSym]) {
      communityChatRooms[activeRoomSym] = [
        { user: '@whale_alert', msg: `Watching $${activeRoomSym} orderflow closely`, ago: '1m' }
      ];
    }
    const msgs = communityChatRooms[activeRoomSym];
    openModal(`
      <div class="sheet-title-row">
        <button class="sheet-close-btn" id="backToRoomsBtn">${BACK_CHEV_SVG}</button>
        <h3>$${activeRoomSym} Chat</h3>
        <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;max-height:260px;overflow-y:auto;margin-bottom:12px;padding:4px 0;">
        ${msgs.map(m => `
          <div style="background:#141418;padding:10px 13px;border-radius:14px;">
            <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:3px;">
              <strong style="color:#B4A7FA;">${m.user}</strong>
              <span style="color:#6E6E7A;">${m.ago}</span>
            </div>
            <div style="font-size:14px;color:#EFEFF4;">${m.msg}</div>
          </div>
        `).join('')}
      </div>
      <div class="larp-inline-row">
        <input type="text" id="chatMsgInput" class="form-input" placeholder="Message $${activeRoomSym}..." />
        <button class="larp-accent-btn" id="btnSendRoomMsg">Send</button>
      </div>
    `);
    document.getElementById('backToRoomsBtn').onclick = () => openCommunityChatsSheet();
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('btnSendRoomMsg').onclick = () => {
      const v = (document.getElementById('chatMsgInput').value || '').trim();
      if (!v) return;
      communityChatRooms[activeRoomSym].push({ user: acc.handle || '@account1', msg: v, ago: 'now' });
      nativeHaptic('tick');
      openCommunityChatsSheet(activeRoomSym);
    };
  }

  function openManageProfile(onReturn = closeAllSheets, focusSocial = false) {
    const acc = getActiveAccount();
    const followers = Array.isArray(acc.followers) ? acc.followers : [];
    openModal(`
      <form class="manage-profile">
        <div class="sheet-title-row"><h3>Manage Profile</h3>
          <button type="button" class="sheet-close-btn" data-cancel aria-label="Cancel">${CLOSE_X_SVG}</button></div>
        <div class="profile-photo-tools">
          <span class="profile-photo-preview"></span>
          <button type="button" class="quick-chip-btn" data-photo>Change photo</button>
          <button type="button" class="quick-chip-btn" data-reset>Use default</button>
          <input type="file" name="photo" accept="image/*" hidden>
        </div>
        <fieldset><legend>About</legend>
          <label>Username<input class="form-input" name="username" required maxlength="31" pattern="@?[A-Za-z0-9_]{1,30}" title="Use 1–30 letters, numbers or underscores" autocapitalize="none"></label>
          <label>Bio<textarea class="form-input" name="bio" maxlength="160" rows="2"></textarea></label>
        </fieldset>
        <fieldset><legend>Social accounts</legend>
          <p class="fs-subtitle">Handles are saved on this device. Clear a handle to unlink it.</p>
          <label>X handle<input name="xHandle" class="form-input" placeholder="@username" maxlength="16" pattern="@?[A-Za-z0-9_]{1,15}" autocapitalize="none"></label>
          <label>TikTok handle<input name="tiktokHandle" class="form-input" placeholder="@username" maxlength="25" pattern="@?[A-Za-z0-9_.]{1,24}" autocapitalize="none"></label>
        </fieldset>
        <fieldset><legend>Audience</legend>
          <details><summary>Followers (${followers.length})</summary><ul data-followers></ul></details>
          <label>Profile privacy<select class="form-input" name="visibility"><option value="public">Public</option><option value="private">Private</option></select></label>
          <p class="fs-subtitle">Private profiles disable profile sharing.</p>
        </fieldset>
        <button class="primary-btn" type="submit">Save profile</button>
      </form>`);
    const form = el.modalSheetContent.querySelector('.manage-profile');
    const fields = form.elements;
    fields.username.value = acc.handle || '@account1';
    fields.bio.value = acc.bio || '';
    fields.xHandle.value = acc.xHandle || (acc.xConnected ? acc.handle : '') || '';
    fields.tiktokHandle.value = acc.tiktokHandle || '';
    fields.visibility.value = acc.profilePrivate ? 'private' : 'public';
    const list = form.querySelector('[data-followers]');
    for (const handle of followers.length ? followers : ['No followers yet']) {
      const item = document.createElement('li');
      item.textContent = handle;
      list.append(item);
    }
    let avatar = acc.avatar || '';
    const preview = form.querySelector('.profile-photo-preview');
    preview.innerHTML = avatarMarkup(avatar);
    const save = form.querySelector('[type="submit"]');
    form.querySelector('[data-cancel]').onclick = onReturn;
    form.querySelector('[data-photo]').onclick = () => fields.photo.click();
    const reset = form.querySelector('[data-reset]');
    reset.onclick = () => {
      avatar = '';
      fields.photo.value = '';
      preview.innerHTML = avatarMarkup(avatar);
    };
    fields.photo.onchange = async () => {
      const file = fields.photo.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      save.disabled = reset.disabled = form.querySelector('[data-photo]').disabled = true;
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const size = Math.min(img.naturalWidth, img.naturalHeight);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 192;
        canvas.getContext('2d').drawImage(img, (img.naturalWidth - size) / 2, (img.naturalHeight - size) / 2, size, size, 0, 0, 192, 192);
        avatar = canvas.toDataURL('image/jpeg', 0.84);
        preview.innerHTML = avatarMarkup(avatar);
      } catch { showToast('Could not read that photo'); }
      finally {
        URL.revokeObjectURL(url);
        save.disabled = reset.disabled = form.querySelector('[data-photo]').disabled = false;
      }
    };
    const handle = input => input.value ? '@' + input.value.replace(/^@/, '') : '';
    form.onsubmit = event => {
      event.preventDefault();
      if (save.disabled) return;
      const updates = { handle: handle(fields.username), bio: fields.bio.value.trim(), avatar,
        xHandle: handle(fields.xHandle), xConnected: !!fields.xHandle.value,
        tiktokHandle: handle(fields.tiktokHandle), profilePrivate: fields.visibility.value === 'private' };
      const previous = { ...acc };
      Object.assign(acc, updates);
      if (!saveState()) {
        for (const key of Object.keys(updates)) {
          if (Object.hasOwn(previous, key)) acc[key] = previous[key];
          else delete acc[key];
        }
        showToast('Storage is full or unavailable');
        return;
      }
      renderAll();
      onReturn();
      showToast('Profile saved');
    };
    if (focusSocial) fields.xHandle.focus();
  }

  function openEarnSheet() {
    const acc = getActiveAccount();
    const cleanH = (acc.handle || 'account1').replace(/^@/, '');
    const referral = `phantom.com/r/${cleanH}`;
    let active = 'referrals';
    openModal(`
      <div class="sheet-title-row">
        <h3>Earn</h3>
        <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
      </div>
      <div class="earn-tabs" role="tablist">
        <button class="active" data-earn-tab="referrals">Referrals</button>
        <button data-earn-tab="trader">Trader Rewards</button>
      </div>
      <div class="earn-panel" id="earnPanel"></div>
    `);
    const panel = document.getElementById('earnPanel');
    const render = () => {
      panel.innerHTML = active === 'referrals' ? `
        <h2>Earn with Phantom</h2>
        <p>Invite friends and earn 10% of their trading fees automatically.</p>
        <div class="earn-total">$0.00 <small>Total Earned</small></div>
        <div class="earn-stats"><div>Referrals<strong>0</strong></div><div>Next Payout<strong>$0.00</strong></div></div>
        <div class="earn-link"><span>${referral}</span><button id="earnCopy">${COPY_MINI_SVG}</button><button id="earnShare">↗</button></div>
        <button class="primary-btn" id="earnInvite">Invite Friends</button>
      ` : `
        <h2>Trader Rewards</h2>
        <p>Earn weekly rewards from your swaps and perp trading volume.</p>
        <div class="earn-total">$0.00 <small>Total Earned</small></div>
        <div class="earn-stats"><div>Eligible volume<strong>$0.00</strong></div><div>Next Payout<strong>$0.00</strong></div></div>
      `;
      document.querySelectorAll('[data-earn-tab]').forEach(b => b.classList.toggle('active', b.dataset.earnTab === active));
      document.getElementById('earnCopy')?.addEventListener('click', () => { nativeCopy(`https://${referral}`); showToast('Referral link copied'); });
      document.getElementById('earnShare')?.addEventListener('click', () => nativeShare('Join me on Phantom', `https://${referral}`));
      document.getElementById('earnInvite')?.addEventListener('click', () => nativeShare('Join me on Phantom', `https://${referral}`));
    };
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.querySelectorAll('[data-earn-tab]').forEach(b => b.onclick = () => { active = b.dataset.earnTab; render(); });
    render();
  }

  // Earnings & Tokenized Stock Detail Sheet
  function openEarningsDetailSheet(idx) {
    const e = EARNINGS_CARDS[idx];
    if (!e) return;
    openModal(`
      <div class="sheet-title-row">
        <div style="display:flex;align-items:center;gap:10px;">
          ${Icons.earningsLogoSVG(e.symbol)}
          <div>
            <h3 style="font-size:17px;">${e.name}</h3>
            <span style="font-size:12.5px;color:var(--text-muted);">${e.symbol} · Tokenized Equity</span>
          </div>
        </div>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <div style="margin:6px 0 12px;">
        <div style="font-size:30px;font-weight:700;">${fmtPrice(e.price)}</div>
        <div class="${e.positive ? 'text-green' : 'text-red'}" style="font-size:13.5px;">${e.change} Today · ${e.status}</div>
      </div>
      <div class="detail-stat-grid" style="margin-bottom:14px;">
        <div class="detail-stat"><div class="detail-stat-label">EPS Est / Actual</div><div class="detail-stat-val">${e.epsEst} / ${e.epsAct}</div></div>
        <div class="detail-stat"><div class="detail-stat-label">Quarterly Revenue</div><div class="detail-stat-val">${e.rev}</div></div>
      </div>
      <button class="primary-btn" id="btnBuyStockTok">Buy ${e.symbol} (xStock)</button>
    `);
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('btnBuyStockTok').onclick = () => {
      openBuyModal(e.symbol, { symbol: e.symbol, name: e.name, price: e.price, change24h: e.changeNum, chain: 'sol' });
    };
  }

  // In-App News Article Reader Sheet
  function openNewsArticleSheet(idx) {
    const n = newsFeedItems[idx];
    if (!n) return;
    const pos = n.change >= 0;
    openModal(`
      <div class="sheet-title-row">
        <span style="font-size:12.5px;color:var(--text-muted);font-weight:600;">${n.source}</span>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      ${n.imageUrl ? `<img src="${n.imageUrl}" alt="" style="width:100%;max-height:170px;object-fit:cover;border-radius:16px;margin-bottom:12px;" onerror="this.style.display='none'"/>` : ''}
      <h3 style="font-size:18px;line-height:1.35;margin-bottom:10px;">${n.headline}</h3>
      <p style="font-size:14px;line-height:1.55;color:#C4C4CE;margin-bottom:16px;">${n.summary}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button class="primary-btn" style="margin-top:0;" id="btnTradeNewsTicker">Trade ${n.ticker} (${pos ? '+' : ''}${Number(n.change).toFixed(2)}%)</button>
        <a href="${n.url}" target="_blank" rel="noopener noreferrer" class="larp-secondary-btn" style="text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center;">Full Article ↗</a>
      </div>
    `);
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('btnTradeNewsTicker').onclick = () => {
      openTokenDetail({ symbol: n.ticker, name: n.ticker, price: getCatalogPrice(n.ticker), change24h: n.change });
    };
  }

  // dApp Browser / Wallet Connect Sheet
  function openDappSheet(idx) {
    const d = DAPPS[idx];
    if (!d) return;
    const acc = getActiveAccount();
    const isConn = () => (state.connectedDapps || []).includes(d.name);

    const renderDapp = () => {
      openModal(`
        <div class="sheet-title-row">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="dapp-icon" style="background:${d.bg}">${Icons.dappIconSVG(d.name)}</div>
            <div>
              <h3 style="font-size:17px;">${d.name}</h3>
              <span style="font-size:12.5px;color:var(--text-muted);">${d.cat}</span>
            </div>
          </div>
          <button class="sheet-close-btn" id="closeModalBtn">✕</button>
        </div>
        <div class="swap-details" style="margin-bottom:14px;">
          <div class="swap-detail-row"><span>Wallet</span><span class="text-white">${acc.name} (${shortAddr(acc.walletAddress)})</span></div>
          <div class="swap-detail-row"><span>Connection Status</span><span class="${isConn() ? 'text-green' : ''}">${isConn() ? 'Connected · Auto-Confirm' : 'Disconnected'}</span></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button class="primary-btn" style="margin-top:0;" id="btnUseDappInApp">Launch in Phantom</button>
          <button class="larp-secondary-btn" id="btnToggleDappConn">${isConn() ? 'Disconnect' : 'Connect Wallet'}</button>
        </div>
        <a href="${d.url}" target="_blank" rel="noopener noreferrer" class="larp-secondary-btn" style="margin-top:8px;width:100%;display:flex;justify-content:center;text-decoration:none;">Open ${d.url.replace('https://', '')} ↗</a>
      `);

      document.getElementById('closeModalBtn').onclick = closeAllSheets;
      document.getElementById('btnToggleDappConn').onclick = () => {
        if (isConn()) state.connectedDapps = state.connectedDapps.filter(x => x !== d.name);
        else state.connectedDapps.push(d.name);
        saveState();
        renderDapp();
      };
      document.getElementById('btnUseDappInApp').onclick = () => {
        if (!isConn()) { state.connectedDapps.push(d.name); saveState(); }
        closeAllSheets();
        closeSearchOverlay();
        if (d.action === 'swap') openSwapSheet();
        else if (d.action === 'perps') {
          activeTradeFilter = 'Perps';
          document.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b.dataset.filter === 'Perps'));
          renderTrade(); switchTab('trade');
        } else if (d.action === 'memes') {
          activeTradeFilter = 'Memes';
          document.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b.dataset.filter === 'Memes'));
          renderTrade(); switchTab('trade');
        } else if (d.action === 'nfts') openCollectiblesSheet();
        else if (d.action === 'predict') switchTab('predict');
      };
    };
    renderDapp();
  }

  // Real Wallet Manager & Settings Sheets (No LARP Leak!)
  function openWalletManagerSheet() {
    const acc = getActiveAccount();
    openModal(`
      <div class="sheet-title-row">
        <h3>Manage Wallets</h3>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <div class="form-field">
        <label>Rename Active Account (${acc.name})</label>
        <div class="larp-inline-row">
          <input type="text" class="form-input" id="realAccRename" value="${acc.name}" />
          <button class="larp-accent-btn" id="btnSaveRealRename">Save</button>
        </div>
      </div>
      <div class="form-field">
        <label>Username / Handle (Used on Share PnL Card)</label>
        <div class="larp-inline-row">
          <input type="text" class="form-input" id="realAccHandle" value="${acc.handle || '@account1'}" />
          <button class="larp-accent-btn" id="btnSaveRealHandle">Save</button>
        </div>
      </div>
      <button class="primary-btn" id="btnCreateNewRealAcc">+ Create New Wallet Account</button>
      ${state.accounts.length > 1 ? `<button class="larp-danger-btn" style="width:100%;margin-top:8px;" id="btnRemoveRealAcc">Remove Current Account</button>` : ''}
    `);

    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('btnSaveRealRename').onclick = () => {
      const v = document.getElementById('realAccRename').value.trim();
      if (!v) return;
      acc.name = v;
      saveState(); renderAll(); closeAllSheets(); showToast(`Renamed to ${v}`);
    };
    document.getElementById('btnSaveRealHandle').onclick = () => {
      const raw = document.getElementById('realAccHandle').value.trim();
      if (!raw) return;
      acc.handle = raw.startsWith('@') ? raw : `@${raw}`;
      saveState(); renderAll(); closeAllSheets(); showToast(`Handle set to ${acc.handle}`);
    };
    document.getElementById('btnCreateNewRealAcc').onclick = () => {
      const num = state.accounts.length + 1;
      const newAcc = {
        id: 'acc_' + Date.now(),
        name: `Account ${num}`,
        handle: `@account${num}`,
        avatar: '',
        walletAddress: randomBase58(44),
        cashBalance: 0,
        cashApyText: 'Earning 6% APY',
        stakedSol: 0,
        stakeValidator: 'Phantom Validator',
        recentRecipients: [],
        pnlOverrideDollar: null,
        pnlOverridePct: null,
        tokens: [
          { id: 'sol', name: 'Solana', symbol: 'SOL', chain: 'sol', balance: 0, price: getCatalogPrice('SOL'), change24h: liveMarketCache.get('SOL')?.change24h ?? 2.11, avgEntry: getCatalogPrice('SOL'), realizedPnl: 0, verified: true, color: '#9945FF' }
        ],
        perps: [],
        predictions: [],
        nfts: [],
        activities: []
      };
      state.accounts.push(newAcc);
      state.activeAccountId = newAcc.id;
      saveState(); renderAll(); closeAllSheets();
      showToast(`Created ${newAcc.name}`);
    };
    const remBtn = document.getElementById('btnRemoveRealAcc');
    if (remBtn) {
      remBtn.onclick = () => {
        state.accounts = state.accounts.filter(a => a.id !== acc.id);
        state.activeAccountId = state.accounts[0].id;
        saveState(); renderAll(); closeAllSheets();
        showToast('Account removed');
      };
    }
  }

  function openQuickCopyAddressesSheet() {
    const acc = getActiveAccount();
    openModal(`
      <div class="sheet-title-row">
        <h3>Copy Wallet Address</h3>
        <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
      </div>
      <div class="receive-net-list">
        ${RECEIVE_NETWORKS.filter(n => !n.isCash).slice(0, 8).map(net => {
          const addr = deriveChainAddress(acc.walletAddress, net.chainKey);
          return `
            <button class="receive-net-card" data-qcopy="${addr}" data-qname="${net.name}" style="width:100%;text-align:left;">
              <div class="receive-net-left">
                ${Icons.networkIconSVG(net.qrIcon, 36)}
                <div>
                  <div class="receive-net-name">${net.name} ${net.subTag ? `<span class="receive-net-tag">${net.subTag}</span>` : ''}</div>
                  <div class="receive-net-addr">${shortAddr(addr)}</div>
                </div>
              </div>
              <span class="receive-mini-btn">${COPY_MINI_SVG}</span>
            </button>
          `;
        }).join('')}
      </div>
    `);
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    el.modalSheetContent.querySelectorAll('[data-qcopy]').forEach(b => {
      b.onclick = () => {
        nativeHaptic('click');
        nativeCopy(b.dataset.qcopy);
        showToast(`${b.dataset.qname} address copied`);
      };
    });
  }

  function openWalletSettingsSheet() {
    const acc = getActiveAccount();

    const renderSettings = () => {
      const hiddenSet = new Set((state.hiddenTokens || []).map(x => x.toUpperCase()));
      openModal(`
        <div class="sheet-title-row">
          <h3>Settings</h3>
          <button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button>
        </div>

        <button class="larp-secondary-btn" id="settingsManageProfile">Manage Profile</button>
        <div class="sub-heading">Preferences</div>
        <div class="swap-details" style="margin-bottom:14px;">
          <div class="swap-detail-row" style="align-items:center;">
            <span>Display Currency</span>
            <select id="setCurrencySel" class="quick-chip-btn" style="border:none;outline:none;">
              ${Object.keys(CURRENCY_CONFIG).map(c => `<option value="${c}" ${state.currency === c ? 'selected' : ''}>${c} (${CURRENCY_CONFIG[c].symbol})</option>`).join('')}
            </select>
          </div>
          <div class="swap-detail-row" style="align-items:center;">
            <span>Preferred Explorer</span>
            <select id="setExplorerSel" class="quick-chip-btn" style="border:none;outline:none;">
              ${['Solscan', 'Solana FM', 'XRAY'].map(ex => `<option value="${ex}" ${state.preferredExplorer === ex ? 'selected' : ''}>${ex}</option>`).join('')}
            </select>
          </div>
          <label class="swap-detail-row" style="align-items:center;cursor:pointer;">
            <span>Hide Balances (Privacy Mode)</span>
            <input type="checkbox" id="setHideBalChk" ${state.hideBalances ? 'checked' : ''}/>
          </label>
        </div>

        <div class="sub-heading">Security &amp; Privacy</div>
        <div class="swap-details" style="margin-bottom:14px;">
          <label class="swap-detail-row" style="align-items:center;cursor:pointer;">
            <span>Require Biometric / PIN Unlock</span>
            <input type="checkbox" id="setBioLockChk" ${state.biometricLock ? 'checked' : ''}/>
          </label>
          <div class="swap-detail-row" style="align-items:center;">
            <span>App PIN (${state.pinCode ? 'Set' : 'Not Set'})</span>
            <button type="button" class="quick-chip-btn" id="btnSetAppPin">${state.pinCode ? 'Change PIN' : 'Set 6-Digit PIN'}</button>
          </div>
          <div class="swap-detail-row" style="align-items:center;">
            <span>Auto-Lock Timer</span>
            <select id="setAutoLockSel" class="quick-chip-btn" style="border:none;outline:none;">
              ${[0, 1, 5, 15, 60].map(m => `<option value="${m}" ${state.autoLockMinutes === m ? 'selected' : ''}>${m === 0 ? 'Immediately' : `${m} min`}</option>`).join('')}
            </select>
          </div>
          <div class="swap-detail-row" style="align-items:center;">
            <span>Secret Recovery Phrase</span>
            <button type="button" class="quick-chip-btn" id="btnShowSeedPhrase">Reveal</button>
          </div>
        </div>

        <div class="sub-heading">Manage Token List (${acc.name})</div>
        <div class="swap-details" style="margin-bottom:14px;">
          ${acc.tokens.map(t => {
            const sym = t.symbol.toUpperCase();
            const isVis = !hiddenSet.has(sym);
            return `
              <label class="swap-detail-row" style="align-items:center;cursor:pointer;">
                <span>${t.name} (${sym})</span>
                <input type="checkbox" data-tok-vis="${sym}" ${isVis ? 'checked' : ''}/>
              </label>
            `;
          }).join('')}
        </div>

        <div class="sub-heading">Connected Apps (${(state.connectedDapps || []).length})</div>
        <div class="swap-details">
          ${(state.connectedDapps || []).map(name => `
            <div class="swap-detail-row" style="align-items:center;">
              <span class="text-white">${name}</span>
              <button type="button" class="quick-chip-btn" style="color:var(--red);" data-disc-dapp="${name}">Disconnect</button>
            </div>
          `).join('') || `<div class="swap-detail-row"><span>No connected dApps</span></div>`}
        </div>
      `);

      document.getElementById('closeModalBtn').onclick = closeAllSheets;
      document.getElementById('settingsManageProfile').onclick = () => openManageProfile(renderSettings);
      document.getElementById('setCurrencySel').onchange = (e) => {
        state.currency = e.target.value;
        saveState();
        renderAll();
        showToast(`Display currency: ${state.currency}`);
      };
      document.getElementById('setExplorerSel').onchange = (e) => {
        state.preferredExplorer = e.target.value;
        saveState();
      };
      document.getElementById('setHideBalChk').onchange = (e) => {
        state.hideBalances = e.target.checked;
        saveState();
        renderAll();
      };
      document.getElementById('setBioLockChk').onchange = (e) => {
        state.biometricLock = e.target.checked;
        if (state.biometricLock && !state.pinCode) state.pinCode = '123456';
        saveState();
        showToast(state.biometricLock ? 'Biometric / PIN lock enabled (default PIN 123456)' : 'App lock disabled');
        renderSettings();
      };
      document.getElementById('setAutoLockSel').onchange = (e) => {
        state.autoLockMinutes = Number(e.target.value);
        saveState();
      };
      document.getElementById('btnSetAppPin').onclick = () => {
        openModal(`
          <div class="sheet-title-row"><h3>Set 6-Digit PIN</h3><button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button></div>
          <div class="form-field">
            <label>Enter new 6-digit passcode</label>
            <input type="password" inputmode="numeric" maxlength="6" class="form-input" id="newPinInput" placeholder="••••••" />
          </div>
          <button class="primary-btn" id="btnSavePin">Save Passcode</button>
        `);
        document.getElementById('closeModalBtn').onclick = closeAllSheets;
        document.getElementById('btnSavePin').onclick = () => {
          const v = document.getElementById('newPinInput').value.replace(/\D/g, '').slice(0, 6);
          if (v.length !== 6) { showToast('PIN must be 6 digits'); return; }
          state.pinCode = v;
          state.biometricLock = true;
          saveState();
          showToast('6-digit PIN updated & lock enabled');
          renderSettings();
        };
      };
      document.getElementById('btnShowSeedPhrase').onclick = () => {
        let seedNum = 0;
        for (let i = 0; i < acc.walletAddress.length; i++) seedNum = (seedNum * 31 + acc.walletAddress.charCodeAt(i)) >>> 0;
        const words = Array.from({ length: 12 }, (_, i) => SEED_WORD_POOL[(seedNum + i * 7) % SEED_WORD_POOL.length]);
        openModal(`
          <div class="sheet-title-row"><h3>Secret Recovery Phrase</h3><button class="sheet-close-btn" id="closeModalBtn">${CLOSE_X_SVG}</button></div>
          <p style="font-size:13px;color:var(--red);line-height:1.45;margin-bottom:10px;">Do not share your Secret Recovery Phrase with anyone. Hold the button below to reveal.</p>
          <div class="seed-grid blurred" id="seedGridEl">
            ${words.map((w, i) => `<div class="seed-word"><span>${i + 1}.</span>${w}</div>`).join('')}
          </div>
          <button class="primary-btn" id="btnHoldRevealSeed">Hold to Reveal Phrase</button>
        `);
        document.getElementById('closeModalBtn').onclick = closeAllSheets;
        const grid = document.getElementById('seedGridEl');
        const holdBtn = document.getElementById('btnHoldRevealSeed');
        holdBtn.onpointerdown = () => { nativeHaptic('click'); grid.classList.remove('blurred'); };
        holdBtn.onpointerup = () => grid.classList.add('blurred');
        holdBtn.onpointerleave = () => grid.classList.add('blurred');
        holdBtn.onpointercancel = () => grid.classList.add('blurred');
      };
      el.modalSheetContent.querySelectorAll('[data-tok-vis]').forEach(chk => {
        chk.onchange = () => {
          const sym = chk.dataset.tokVis;
          if (chk.checked) state.hiddenTokens = (state.hiddenTokens || []).filter(x => x !== sym);
          else if (!(state.hiddenTokens || []).includes(sym)) state.hiddenTokens.push(sym);
          saveState();
          renderHome();
        };
      });
      el.modalSheetContent.querySelectorAll('[data-disc-dapp]').forEach(btn => {
        btn.onclick = () => {
          const name = btn.dataset.discDapp;
          state.connectedDapps = (state.connectedDapps || []).filter(x => x !== name);
          saveState();
          showToast(`Disconnected ${name}`);
          renderSettings();
        };
      });
    };
    renderSettings();
  }

  // ==================== BIOMETRIC / 6-DIGIT PIN LOCK SCREEN ====================
  let isAppLocked = false;

  function openLockScreen() {
    if (!state.biometricLock) return;
    isAppLocked = true;
    let entered = '';
    const targetPin = state.pinCode || '123456';

    const unlock = () => {
      isAppLocked = false;
      nativeHaptic('heavy');
      el.lockScreenOverlay.classList.remove('show');
      el.lockScreenOverlay.setAttribute('aria-hidden', 'true');
    };

    const renderLock = (isError = false) => {
      el.lockScreenOverlay.innerHTML = `
        <div style="text-align:center;margin-top:16px;">
          <div style="width:72px;height:72px;border-radius:22px;background:#AB9FF2;display:inline-flex;align-items:center;justify-content:center;margin-bottom:18px;">
            <svg width="46" height="46" viewBox="0 0 128 128" fill="none">
              <path d="M107 58c0-24.8-20.1-45-45-45C37.9 13 18.2 31.8 17 55.6c-.6 13.1-1 30.1-1 43.7 0 5.3 5.9 8.4 10.2 5.3 5.7-4.1 12-7.8 19.2-7.8 9.2 0 14.1 5.9 23.2 5.9 10.2 0 16.9-7.1 25.4-7.1 4 0 7.5 1.2 10.4 3 2.6 1.6 5.9-.2 5.9-3.3V58h-3.3z" fill="#FFFFFF"/>
              <ellipse cx="52" cy="58" rx="6.2" ry="8.2" fill="#141417"/>
              <ellipse cx="78" cy="58" rx="6.2" ry="8.2" fill="#141417"/>
            </svg>
          </div>
          <div style="font-size:22px;font-weight:700;margin-bottom:4px;">Unlock Phantom</div>
          <div style="font-size:13.5px;color:${isError ? 'var(--red)' : 'var(--text-muted)'};">${isError ? 'Incorrect passcode. Try again.' : 'Enter your 6-digit PIN or use Biometrics'}</div>
          <div class="pin-dots-row">
            ${Array.from({ length: 6 }, (_, i) => `<span class="pin-dot ${i < entered.length ? 'filled' : ''} ${isError ? 'error' : ''}"></span>`).join('')}
          </div>
        </div>
        <div style="width:100%;max-width:320px;">
          ${isNativeAndroid() ? `<button class="numpad-cta-btn" id="btnBioTrigger" style="margin-bottom:16px;">Unlock with Biometrics</button>` : ''}
          ${buildNumpadHTML()}
        </div>
      `;

      const bioBtn = el.lockScreenOverlay.querySelector('#btnBioTrigger');
      if (bioBtn) {
        bioBtn.onclick = () => nativeAuthenticateBiometric((ok) => { if (ok) unlock(); });
      }
      el.lockScreenOverlay.querySelectorAll('[data-nk]').forEach(btn => {
        btn.onclick = () => {
          const k = btn.dataset.nk;
          if (k === '.') return;
          nativeHaptic('tick');
          if (k === 'back') entered = entered.slice(0, -1);
          else if (entered.length < 6) entered += k;
          if (entered.length === 6) {
            if (entered === targetPin) { unlock(); return; }
            nativeHaptic('heavy');
            entered = '';
            renderLock(true);
            return;
          }
          renderLock(false);
        };
      });
    };

    renderLock(false);
    el.lockScreenOverlay.classList.add('show');
    el.lockScreenOverlay.setAttribute('aria-hidden', 'false');
    if (isNativeAndroid()) {
      setTimeout(() => nativeAuthenticateBiometric((ok) => { if (ok) unlock(); }), 260);
    }
  }

  window.__phantomAppResumed = (awayMs) => {
    if (!state.biometricLock || isAppLocked) return;
    const threshold = (state.autoLockMinutes || 0) * 60_000;
    if (awayMs >= threshold) openLockScreen();
  };

  // Real FAQ, Support Chat, and Legal Disclosures Sheets
  function openFaqSheet() {
    const faqs = [
      { q: 'How do I deposit crypto into Phantom?', a: 'Tap "+ Deposit" on the Home screen to view your Solana, Ethereum, Base, or Bitcoin QR code and address, or buy instantly with Google Pay.' },
      { q: 'How does Phantom Cash 6% APY work?', a: 'Phantom Cash yields 6% APY accrued daily on USD balances and can be spent via your virtual Visa card or converted 1:1 into USDC anytime.' },
      { q: 'How are Perps & 5-Minute Markets settled?', a: 'Perps are powered by Hyperliquid up to 40x leverage. 5-Minute Markets settle automatically into Phantom Cash when the 5-minute countdown expires.' },
      { q: 'Are swap rates live?', a: 'Yes — token prices, charts, and swap conversion rates track real-time market feeds via Jupiter Ultra.' }
    ];
    openModal(`
      <div class="sheet-title-row">
        <h3>Phantom Help &amp; FAQ</h3>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <div id="faqListWrap">
        ${faqs.map((f, i) => `
          <div class="faq-item ${i === 0 ? 'open' : ''}">
            <button type="button" class="faq-q"><span>${f.q}</span><span>⌄</span></button>
            <div class="faq-a">${f.a}</div>
          </div>
        `).join('')}
      </div>
    `);
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    el.modalSheetContent.querySelectorAll('.faq-item').forEach(item => {
      item.querySelector('.faq-q').onclick = () => item.classList.toggle('open');
    });
  }

  function openSupportChatSheet() {
    const renderChat = () => {
      openModal(`
        <div class="sheet-title-row">
          <h3>Phantom Support</h3>
          <button class="sheet-close-btn" id="closeModalBtn">✕</button>
        </div>
        <div class="chat-box" id="supportChatBox">
          ${supportChatHistory.map(m => `<div class="chat-msg ${m.sender}">${m.text}</div>`).join('')}
        </div>
        <form id="supportChatForm" class="larp-inline-row">
          <input type="text" class="form-input" id="supportChatIn" placeholder="Ask Phantom Support..." autocomplete="off" />
          <button type="submit" class="larp-accent-btn">Send</button>
        </form>
      `);

      const box = document.getElementById('supportChatBox');
      box.scrollTop = box.scrollHeight;
      document.getElementById('closeModalBtn').onclick = closeAllSheets;
      document.getElementById('supportChatForm').onsubmit = (e) => {
        e.preventDefault();
        const txt = document.getElementById('supportChatIn').value.trim();
        if (!txt) return;
        supportChatHistory.push({ sender: 'user', text: txt });
        const low = txt.toLowerCase();
        let reply = 'All Solana, Ethereum, Base, and Bitcoin nodes are currently operational (99.99% uptime). Let us know if you need help with a specific transaction signature!';
        if (low.includes('swap') || low.includes('jupiter')) reply = 'You can swap any token via the purple "+" button → Swap Tokens, or tap any token in Home/Trade and select Swap.';
        else if (low.includes('cash') || low.includes('apy') || low.includes('visa')) reply = 'Tap the Cash card on Home to add/withdraw USD, view your virtual Visa card details, or convert Cash 1:1 to USDC.';
        else if (low.includes('perp') || low.includes('leverage')) reply = 'Tap any Perps card on Home or Trade → Explore Markets → Perps to open Long or Short positions up to 40x leverage.';
        else if (low.includes('predict') || low.includes('5min')) reply = 'Open the Predict tab to trade Sports, Crypto targets, or 5-Minute Markets. You can Cash Out active positions anytime.';

        setTimeout(() => {
          supportChatHistory.push({ sender: 'bot', text: reply });
          if (el.modalSheet.classList.contains('show') && document.getElementById('supportChatBox')) renderChat();
        }, 350);
        renderChat();
      };
    };
    renderChat();
  }

  function openDisclosuresSheet() {
    openModal(`
      <div class="sheet-title-row">
        <h3>Market Disclosures</h3>
        <button class="sheet-close-btn" id="closeModalBtn">✕</button>
      </div>
      <p style="font-size:13.5px;line-height:1.55;color:var(--text-muted);margin-bottom:12px;">
        Digital asset prices, market capitalizations, and 24-hour percentage changes are streamed live from public market data aggregators. Perpetual futures and prediction markets involve substantial risk of loss and are not suitable for all users.
      </p>
      <p style="font-size:13.5px;line-height:1.55;color:var(--text-muted);margin-bottom:14px;">
        Phantom is a self-custodial wallet interface. Past performance is not indicative of future results. Always verify token contract addresses before trading.
      </p>
      <button class="primary-btn" id="btnCloseDisc">Got It</button>
    `);
    document.getElementById('closeModalBtn').onclick = closeAllSheets;
    document.getElementById('btnCloseDisc').onclick = closeAllSheets;
  }

  // ==================== SECRET LARP CONTROL PANEL (5-SECOND HOLD ONLY!) ====================
  function openLarpPanel() {
    closeDrawer();
    closeAllSheets();
    const acc = getActiveAccount();
    const port = computeAccountPortfolio(acc);

    document.getElementById('toggleRealtimeMarket').checked = !!state.realtimeMarket;
    setMarketStatus(marketStatus.state, marketStatus.label);
    document.getElementById('quickTargetUsd').value = port.total.toFixed(2);

    document.getElementById('larpName').value = acc.name;
    document.getElementById('larpHandle').value = acc.handle;
    document.getElementById('larpAvatar').value = acc.avatar || '';
    document.getElementById('larpAddress').value = acc.walletAddress;
    document.getElementById('toggleLiveTick').checked = !!state.liveTick;
    document.getElementById('toggleStatusBar').checked = !!state.showStatusBar;
    document.getElementById('toggleCashCard').checked = !!state.showCashCard;
    document.getElementById('toggleTargetsCard').checked = !!state.showTargetsCard;
    document.getElementById('larpCashBalance').value = acc.cashBalance ?? 0;
    document.getElementById('larpCashApy').value = acc.cashApyText || 'Earning 6% APY';
    document.getElementById('larpPnlDollar').value = acc.pnlOverrideDollar ?? '';
    document.getElementById('larpPnlPct').value = acc.pnlOverridePct ?? '';

    const depSel = document.getElementById('fakeDepSymbol');
    depSel.innerHTML = acc.tokens.map(t => `<option value="${t.id}">${t.symbol}</option>`).join('');

    renderLarpPerpsEditor();
    renderLarpTokenEditor();
    el.sheetBackdrop.classList.add('show');
    el.larpSheet.classList.add('show');
    el.larpSheet.setAttribute('aria-hidden', 'false');
  }

  function renderLarpPerpsEditor() {
    const acc = getActiveAccount();
    const container = document.getElementById('larpPerpsEditor');
    if (!acc.perps || acc.perps.length === 0) {
      container.innerHTML = `<div style="font-size:12px;color:var(--text-muted);padding:4px 0;">No active Perps positions yet.</div>`;
      return;
    }
    container.innerHTML = acc.perps.map((p, i) => `
      <div class="larp-token-item" data-perp-idx="${i}">
        <div class="larp-token-item-head">
          <span>${p.market} (${p.side} ${p.leverage}x)</span>
          <button class="larp-del-btn" data-del-perp="${i}">Delete</button>
        </div>
        <div class="larp-token-inputs">
          <div><span class="mini-label">Margin ($)</span><input type="number" step="any" class="larp-input perp-margin-in" value="${p.margin}" /></div>
          <div><span class="mini-label">Entry ($)</span><input type="number" step="any" class="larp-input perp-entry-in" value="${p.entryPrice}" /></div>
          <div><span class="mini-label">Mark ($)</span><input type="number" step="any" class="larp-input perp-mark-in" value="${p.markPrice}" /></div>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('[data-del-perp]').forEach(btn => {
      btn.onclick = () => {
        acc.perps.splice(Number(btn.dataset.delPerp), 1);
        saveState(); renderLarpPerpsEditor(); renderAll();
      };
    });
  }

  function renderLarpTokenEditor() {
    const acc = getActiveAccount();
    const container = document.getElementById('larpTokenEditor');
    container.innerHTML = acc.tokens.map((t, i) => `
      <div class="larp-token-item" data-tok-idx="${i}">
        <div class="larp-token-item-head">
          <span>${t.name} (${t.symbol}) • ${(t.chain || 'sol').toUpperCase()}</span>
          <button class="larp-del-btn" data-del-idx="${i}">Delete</button>
        </div>
        <div class="larp-token-inputs">
          <div><span class="mini-label">Balance</span><input type="number" step="any" class="larp-input tok-bal-in" value="${t.balance}" /></div>
          <div><span class="mini-label">Price ($)</span><input type="number" step="any" class="larp-input tok-price-in" value="${t.price}" data-orig-px="${t.price}" /></div>
          <div><span class="mini-label">24h %</span><input type="number" step="any" class="larp-input tok-chg-in" value="${Number(t.change24h).toFixed(2)}" /></div>
        </div>
        <div class="larp-grid-2" style="margin-top:6px;">
          <div><span class="mini-label">Avg. Entry ($)</span><input type="number" step="any" class="larp-input tok-entry-in" value="${Number.isFinite(t.avgEntry) ? t.avgEntry : t.price}" /></div>
          <div><span class="mini-label">Realized PnL ($)</span><input type="number" step="any" class="larp-input tok-real-in" value="${Number.isFinite(t.realizedPnl) ? t.realizedPnl : 0}" /></div>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('[data-del-idx]').forEach(btn => {
      btn.onclick = () => {
        if (acc.tokens.length <= 1) { showToast('Keep at least 1 token'); return; }
        acc.tokens.splice(Number(btn.dataset.delIdx), 1);
        saveState(); renderLarpTokenEditor(); renderAll();
      };
    });
  }

  function saveLarpChanges() {
    const acc = getActiveAccount();
    acc.name = document.getElementById('larpName').value.trim() || 'Account 1';
    acc.handle = document.getElementById('larpHandle').value.trim();
    acc.avatar = document.getElementById('larpAvatar').value.trim();
    acc.walletAddress = document.getElementById('larpAddress').value.trim() || DEFAULT_STATE.accounts[0].walletAddress;
    acc.cashBalance = Math.max(0, parseFloat(document.getElementById('larpCashBalance').value) || 0);
    acc.cashApyText = document.getElementById('larpCashApy').value.trim() || 'Earning 6% APY';

    const prevRealtime = state.realtimeMarket;
    state.realtimeMarket = document.getElementById('toggleRealtimeMarket').checked;
    state.liveTick = document.getElementById('toggleLiveTick').checked;
    state.showStatusBar = document.getElementById('toggleStatusBar').checked;
    state.showCashCard = document.getElementById('toggleCashCard').checked;
    state.showTargetsCard = document.getElementById('toggleTargetsCard').checked;

    const pDol = document.getElementById('larpPnlDollar').value.trim();
    const pPct = document.getElementById('larpPnlPct').value.trim();
    acc.pnlOverrideDollar = pDol === '' ? null : Number(pDol);
    acc.pnlOverridePct = pPct === '' ? null : Number(pPct);

    document.querySelectorAll('[data-perp-idx]').forEach(item => {
      const p = acc.perps[Number(item.dataset.perpIdx)];
      if (!p) return;
      p.margin = Math.max(0, parseFloat(item.querySelector('.perp-margin-in').value) || 0);
      p.entryPrice = Math.max(0.000001, parseFloat(item.querySelector('.perp-entry-in').value) || 1);
      p.markPrice = Math.max(0.000001, parseFloat(item.querySelector('.perp-mark-in').value) || 1);
    });

    document.querySelectorAll('[data-tok-idx]').forEach(item => {
      const tok = acc.tokens[Number(item.dataset.tokIdx)];
      if (!tok) return;
      tok.balance = Math.max(0, parseFloat(item.querySelector('.tok-bal-in').value) || 0);
      const pxEl = item.querySelector('.tok-price-in');
      const typedPx = parseFloat(pxEl.value);
      const origPx = parseFloat(pxEl.dataset.origPx);
      // Fix bug: don't overwrite live market price if user didn't edit price while Realtime is ON
      if (!state.realtimeMarket || Math.abs(typedPx - origPx) > 1e-9) {
        if (Number.isFinite(typedPx) && typedPx >= 0) tok.price = typedPx;
      }
      tok.change24h = parseFloat(item.querySelector('.tok-chg-in').value) || 0;
      const entVal = parseFloat(item.querySelector('.tok-entry-in')?.value);
      if (Number.isFinite(entVal) && entVal > 0) tok.avgEntry = entVal;
      const realVal = parseFloat(item.querySelector('.tok-real-in')?.value);
      if (Number.isFinite(realVal)) tok.realizedPnl = realVal;
    });

    saveState();
    if (prevRealtime !== state.realtimeMarket || !state.realtimeMarket) setupMarketEngine();
    renderAll();
    closeAllSheets();
    showToast('Updated!');
  }

  function applyQuickTargetUsd() {
    const target = parseFloat(document.getElementById('quickTargetUsd').value);
    if (!Number.isFinite(target) || target < 0) {
      showToast('Enter a valid USD amount');
      return;
    }
    const acc = getActiveAccount();
    let mainTok = acc.tokens.find(t => t.symbol.toUpperCase() === 'SOL') || acc.tokens[0];
    if (!mainTok) return;

    // Fix bug: honor newly typed Cash Balance input before computing target SOL!
    const typedCash = parseFloat(document.getElementById('larpCashBalance').value);
    if (Number.isFinite(typedCash) && typedCash >= 0) acc.cashBalance = typedCash;

    const solPrice = mainTok.price || getCatalogPrice('SOL');
    let otherUsd = (Number(acc.cashBalance) || 0) + ((Number(acc.stakedSol) || 0) * solPrice);
    for (const t of acc.tokens) if (t !== mainTok) otherUsd += t.balance * t.price;
    for (const p of (acc.perps || [])) otherUsd += calcPerpStats(p).equity;
    for (const pr of (acc.predictions || [])) otherUsd += calcPredPositionValue(pr).curValue;

    const neededForMain = target - otherUsd;
    if (neededForMain >= 0) {
      mainTok.balance = mainTok.price > 0 ? +(neededForMain / mainTok.price).toFixed(6) : 0;
    } else {
      acc.cashBalance = 0;
      acc.stakedSol = 0;
      acc.perps = [];
      acc.predictions = [];
      for (const t of acc.tokens) if (t !== mainTok) t.balance = 0;
      mainTok.balance = mainTok.price > 0 ? +(target / mainTok.price).toFixed(6) : 0;
    }

    saveState();
    renderAll();
    renderLarpTokenEditor();
    renderLarpPerpsEditor();
    document.getElementById('larpCashBalance').value = acc.cashBalance;
    showToast(`Total balance set to ${fmtRawUSD(target)}`);
  }

  function getFakeDepositNotification(acc, tok, amt) {
    const usdVal = amt * tok.price;
    return {
      title: `Received ${fmtTokenAmount(amt)} ${tok.symbol}`,
      message: `+${fmtUSD(usdVal, false, true)} deposited to ${acc.name}`
    };
  }

  function applyFakeDeposit(acc, tok, amt) {
    updateTokenAvgEntryOnBuy(tok, amt, tok.price);
    tok.balance += amt;
    pushActivity(acc, {
      type: 'received',
      title: 'Received',
      subtitle: 'From Binance Hot Wallet',
      amountText: `+${fmtTokenAmount(amt)} ${tok.symbol}`,
      positive: true
    });
    saveState();
    renderAll();
  }

  function triggerFakeDeposit() {
    const acc = getActiveAccount();
    const tokId = document.getElementById('fakeDepSymbol').value;
    const amt = parseFloat(document.getElementById('fakeDepAmount').value) || 0;
    const delayMs = parseInt(document.getElementById('fakeDepDelay')?.value || '5000', 10) || 5000;
    const useNativeOsPush = !!document.getElementById('toggleNativePush')?.checked;
    const tok = acc.tokens.find(t => t.id === tokId);
    if (!tok || amt <= 0) return;
    const { title, message } = getFakeDepositNotification(acc, tok, amt);
    closeAllSheets();
    showToast(`Notification arriving in ${Math.round(delayMs / 1000)}s...`, 1800);

    // Schedule real Android OS system notification so it fires even if app is minimized!
    const scheduledNative = useNativeOsPush && nativeShowSystemNotification(title, message, delayMs);

    setTimeout(() => {
      applyFakeDeposit(acc, tok, amt);
      if (!scheduledNative) showPushBanner(title, message);
      else nativeHaptic('heavy');
    }, delayMs);
  }

  let autoNotificationTimer = null;
  let autoNotificationRunning = false;
  let autoNotificationNative = false;
  let autoDepositContext = null;

  function setAutoNotificationStatus(running, message) {
    autoNotificationRunning = running;
    document.getElementById('btnStartAutoNotifications').disabled = running;
    document.getElementById('btnStopAutoNotifications').disabled = !running;
    document.getElementById('autoNotifStatus').textContent = message;
  }

  window.__phantomNotificationSequenceStatus = (status, sent, total) => {
    if (autoDepositContext) {
      while (autoDepositContext.applied < sent) {
        applyFakeDeposit(autoDepositContext.account, autoDepositContext.token, autoDepositContext.amount);
        autoDepositContext.applied++;
      }
    }
    if (status === 'permission') {
      setAutoNotificationStatus(true, `Waiting for ${nativeOsLabel()} notification permission...`);
    } else if (status === 'running') {
      setAutoNotificationStatus(true, `Deposited ${sent} of ${total}...`);
    } else if (status === 'completed') {
      autoNotificationNative = false;
      autoDepositContext = null;
      setAutoNotificationStatus(false, `Finished: deposited ${sent} times.`);
    } else if (status === 'stopped') {
      autoNotificationNative = false;
      autoDepositContext = null;
      setAutoNotificationStatus(false, `Stopped after ${sent} of ${total} deposits.`);
    } else if (status === 'denied') {
      autoNotificationNative = false;
      autoDepositContext = null;
      setAutoNotificationStatus(false, `Notification permission denied. Enable it in ${nativeOsLabel()} Settings.`);
    } else if (status === 'failed') {
      autoNotificationNative = false;
      autoDepositContext = null;
      setAutoNotificationStatus(false, 'Could not deliver the notification sequence.');
    }
  };

  function startAutoNotifications() {
    const acc = getActiveAccount();
    const tokId = document.getElementById('fakeDepSymbol').value;
    const amount = Number(document.getElementById('fakeDepAmount').value);
    const token = acc.tokens.find(t => t.id === tokId);
    const initialDelayMs = Number(document.getElementById('fakeDepDelay').value);
    const intervalSeconds = Number(document.getElementById('autoNotifInterval').value);
    const count = Number(document.getElementById('autoNotifCount').value);
    if (!token || !Number.isFinite(amount) || amount <= 0) {
      showToast('Choose a token and enter a deposit amount greater than zero'); return;
    }
    if (!Number.isInteger(intervalSeconds) || intervalSeconds < 1 || intervalSeconds > 3600) {
      showToast('Interval must be from 1 to 3600 seconds'); return;
    }
    if (!Number.isInteger(count) || count < 1 || count > 100) {
      showToast('Deposit count must be from 1 to 100'); return;
    }
    if (autoNotificationRunning) { showToast('An automatic notification sequence is already running'); return; }

    const { title, message } = getFakeDepositNotification(acc, token, amount);
    autoDepositContext = { account: acc, token, amount, applied: 0 };
    const intervalMs = intervalSeconds * 1000;
    if (isNativeApp() && document.getElementById('toggleNativePush').checked &&
        window.PhantomNative.startNotificationSequence) {
      try {
        const accepted = window.PhantomNative.startNotificationSequence(title, message, intervalMs, count, initialDelayMs);
        if (!accepted) {
          autoDepositContext = null;
          showToast(`Could not start the ${nativeOsLabel()} deposit sequence`); return;
        }
        autoNotificationNative = true;
        setAutoNotificationStatus(true, 'Starting automatic deposits...');
        return;
      } catch {
        autoDepositContext = null;
        showToast(`Could not start the ${nativeOsLabel()} deposit sequence`);
        return;
      }
    }

    let sent = 0;
    const sendNext = () => {
      applyFakeDeposit(acc, token, amount);
      autoDepositContext.applied++;
      showPushBanner(title, message);
      sent++;
      if (sent >= count) {
        autoNotificationTimer = null;
        autoDepositContext = null;
        setAutoNotificationStatus(false, `Finished: deposited ${sent} times.`);
        return;
      }
      document.getElementById('autoNotifStatus').textContent = `Deposited ${sent} of ${count}...`;
      autoNotificationTimer = setTimeout(sendNext, intervalMs);
    };
    autoNotificationNative = false;
    setAutoNotificationStatus(true, 'Starting automatic deposits...');
    autoNotificationTimer = setTimeout(sendNext, initialDelayMs);
  }

  function stopAutoNotifications() {
    if (!autoNotificationRunning) return;
    if (autoNotificationNative && window.PhantomNative?.stopNotificationSequence) {
      try {
        window.PhantomNative.stopNotificationSequence();
        return;
      } catch { /* stop local fallback below */ }
    }
    clearTimeout(autoNotificationTimer);
    autoNotificationTimer = null;
    autoNotificationNative = false;
    const sent = autoDepositContext?.applied || 0;
    autoDepositContext = null;
    setAutoNotificationStatus(false, `Stopped after ${sent} deposits.`);
  }

  // Navigation (Top Pills: Home | Trade | Predict)
  function switchTab(tabName) {
    nativeHaptic('tick');
    document.querySelectorAll('.tab-view').forEach(v => v.classList.toggle('active', v.id === `tab-${tabName}`));
    document.querySelectorAll('.top-pill').forEach(n => n.classList.toggle('active', n.dataset.tab === tabName));
    el.appContent.scrollTop = 0;
  }

  // Drag-to-Dismiss on Bottom Sheets (.sheet-handle)
  [el.modalSheet, el.larpSheet].forEach(sheet => {
    let dragging = false;
    let startY = 0;
    let curDy = 0;
    sheet.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.sheet-handle, .sheet-title-row, .larp-header')) return;
      dragging = true;
      startY = e.clientY;
      curDy = 0;
      sheet.classList.add('dragging');
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      curDy = Math.max(0, e.clientY - startY);
      sheet.style.transform = `translateY(${curDy}px)`;
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      sheet.classList.remove('dragging');
      if (curDy > 95) {
        nativeHaptic('tick');
        closeAllSheets();
      } else {
        sheet.style.transform = '';
      }
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  });

  function renderAll() {
    renderHeader();
    renderHome();
    renderTrade();
    renderPredict();
    if (el.searchOverlay.classList.contains('show')) {
      renderSearch(el.exploreSearchInput.value);
    }
  }

  // Pull-to-Refresh Touch Interaction
  let ptrStartY = 0;
  let ptrPulling = false;
  let ptrDistance = 0;

  el.appContent.addEventListener('touchstart', (e) => {
    if (el.appContent.scrollTop <= 0 && e.touches.length === 1) {
      ptrStartY = e.touches[0].clientY;
      ptrPulling = true;
      ptrDistance = 0;
    }
  }, { passive: true });

  el.appContent.addEventListener('touchmove', (e) => {
    if (!ptrPulling) return;
    const dy = e.touches[0].clientY - ptrStartY;
    if (dy > 8 && el.appContent.scrollTop <= 0) {
      ptrDistance = Math.min(72, dy * 0.48);
      el.ptrIndicator.classList.add('pulling');
      el.ptrIndicator.style.height = `${ptrDistance}px`;
      el.ptrIndicator.style.opacity = String(Math.min(1, ptrDistance / 48));
    }
  }, { passive: true });

  el.appContent.addEventListener('touchend', () => {
    if (!ptrPulling) return;
    ptrPulling = false;
    el.ptrIndicator.classList.remove('pulling');
    if (ptrDistance >= 46) {
      el.ptrIndicator.classList.add('refreshing');
      el.ptrIndicator.style.height = '';
      el.ptrIndicator.style.opacity = '';
      Promise.all([syncRealtimePricesREST(false), syncLiveCryptoNews()]).finally(() => {
        setTimeout(() => {
          el.ptrIndicator.classList.remove('refreshing');
          renderHome();
        }, 400);
      });
    } else {
      el.ptrIndicator.style.height = '0px';
      el.ptrIndicator.style.opacity = '0';
    }
  });

  // =========================================================================
  // STEALTH 3-SECOND HOLD ON ACCOUNT & BALANCE AREA (ONLY SECRET TRIGGER)
  // =========================================================================
  let heroHoldTimer = null;
  let heroHoldTriggered = false;
  let heroStartX = 0;
  let heroStartY = 0;

  function cancelHeroHold() {
    if (heroHoldTimer) {
      clearTimeout(heroHoldTimer);
      heroHoldTimer = null;
    }
  }

  el.portfolioHero.addEventListener('contextmenu', (e) => e.preventDefault());
  el.portfolioHero.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    heroHoldTriggered = false;
    heroStartX = e.clientX;
    heroStartY = e.clientY;
    cancelHeroHold();

    heroHoldTimer = setTimeout(() => {
      heroHoldTriggered = true;
      heroHoldTimer = null;
      nativeVibrate(45);
      openLarpPanel();
    }, HOLD_DURATION_MS);
  });

  el.portfolioHero.addEventListener('pointermove', (e) => {
    if (!heroHoldTimer) return;
    if (Math.abs(e.clientX - heroStartX) > 20 || Math.abs(e.clientY - heroStartY) > 20) {
      cancelHeroHold();
    }
  });

  el.portfolioHero.addEventListener('pointerup', cancelHeroHold);
  el.portfolioHero.addEventListener('pointercancel', cancelHeroHold);
  el.portfolioHero.addEventListener('pointerleave', cancelHeroHold);

  el.accountTrigger.addEventListener('click', (e) => {
    if (heroHoldTriggered) {
      e.preventDefault();
      heroHoldTriggered = false;
      return;
    }
    nativeHaptic('tick');
    openAccountSwitcherSheet();
  });

  // ==================== EVENT BINDINGS (100% REAL WORKING FEATURES) ====================
  document.querySelectorAll('.top-pill').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('btnHomeSend').addEventListener('click', () => { nativeHaptic('click'); openSendModal(); });
  document.getElementById('btnHomeDeposit').addEventListener('click', () => openDepositSheet());
  document.getElementById('homeCashCard').addEventListener('click', () => { nativeHaptic('click'); openCashSheet(); });

  document.getElementById('btnCloseTargets').addEventListener('click', (e) => {
    e.stopPropagation();
    state.showTargetsCard = false;
    saveState();
    renderHome();
  });
  document.getElementById('targetsCardBody').addEventListener('click', () => {
    activePredictCat = 'CRYPTO';
    document.querySelectorAll('.pcat-tab').forEach(b => b.classList.toggle('active', b.dataset.cat === 'CRYPTO'));
    renderPredict();
    switchTab('predict');
  });

  // Home Section Headers
  document.getElementById('btnTokensHeader').addEventListener('click', () => switchTab('trade'));
  document.getElementById('btnPerpsHeader').addEventListener('click', () => {
    activeTradeFilter = 'Perps';
    document.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b.dataset.filter === 'Perps'));
    renderTrade();
    switchTab('trade');
  });
  document.getElementById('btnHomePredictionsHeader').addEventListener('click', () => switchTab('predict'));
  document.getElementById('btnWatchlistHeader').addEventListener('click', () => {
    activeTradeFilter = 'Favorites';
    document.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b.dataset.filter === 'Favorites'));
    renderTrade();
    switchTab('trade');
  });

  // Support & Disclosures (Real Phantom Modals — Zero LARP leak!)
  document.getElementById('btnSupportFaq').addEventListener('click', openFaqSheet);
  document.getElementById('btnSupportChat').addEventListener('click', openSupportChatSheet);
  document.getElementById('btnManageTokens').addEventListener('click', openDisclosuresSheet);
  document.getElementById('btnTradeDisclosure').addEventListener('click', (e) => { e.preventDefault(); openDisclosuresSheet(); });

  // Trade Section Headers
  document.getElementById('btnExploreMarketsHead').addEventListener('click', openSearchOverlay);
  document.getElementById('btnLiveTradesHead').addEventListener('click', () => {
    activeTradeFilter = 'Perps';
    document.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b.dataset.filter === 'Perps'));
    renderTrade();
    el.appContent.scrollTo({ top: 180, behavior: 'smooth' });
  });
  document.getElementById('btnTopTradersHead').addEventListener('click', () => openTraderProfileSheet(0));
  document.getElementById('btnMemesHead').addEventListener('click', () => {
    activeTradeFilter = 'Memes';
    document.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b.dataset.filter === 'Memes'));
    renderTrade();
    el.appContent.scrollTo({ top: 180, behavior: 'smooth' });
  });
  document.getElementById('btnEarningsHead').addEventListener('click', () => openEarningsDetailSheet(0));
  document.getElementById('btnNewsHead').addEventListener('click', () => openNewsArticleSheet(0));

  // Floating Bottom Bar & Speed-Dial '+' Menu (Matches real_04_plus.png 1:1!)
  document.getElementById('btnOpenSearch').addEventListener('click', () => { closeFabSpeedDial(); openSearchOverlay(); });
  document.getElementById('btnSearchPaste')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    closeFabSpeedDial();
    nativeHaptic('tick');
    let clip = '';
    try {
      clip = (await nativeReadClipboard()) || '';
    } catch (_) {}
    openSearchOverlay();
    if (clip) {
      el.exploreSearchInput.value = clip.trim();
      renderSearch(clip.trim());
    } else {
      showToast('Paste a token address or ticker');
    }
  });
  document.getElementById('btnCloseSearch').addEventListener('click', closeSearchOverlay);
  document.getElementById('btnOpenPlus').addEventListener('click', openPlusMenu);
  document.getElementById('fabBackdrop')?.addEventListener('click', closeFabSpeedDial);
  document.getElementById('fabActSend')?.addEventListener('click', () => { closeFabSpeedDial(); openSendModal(); });
  document.getElementById('fabActReceive')?.addEventListener('click', () => { closeFabSpeedDial(); openReceiveModal(); });
  document.getElementById('fabActDeposit')?.addEventListener('click', () => { closeFabSpeedDial(); openDepositSheet(); });
  document.getElementById('fabActTrade')?.addEventListener('click', () => { closeFabSpeedDial(); openSwapSheet(); });
  el.exploreSearchInput.addEventListener('input', (e) => renderSearch(e.target.value));

  // Real Phantom Left Sidebar Menu (Tap Top-Left Avatar — Matches real_02_avatar.png 1:1!)
  document.getElementById('avatarTrigger').addEventListener('click', () => { closeFabSpeedDial(); nativeHaptic('tick'); openDrawer(); });
  el.drawerBackdrop.addEventListener('click', closeDrawer);
  document.getElementById('btnDrawerCopyQuick')?.addEventListener('click', () => {
    nativeHaptic('tick');
    closeDrawer();
    openQuickCopyAddressesSheet();
  });
  document.getElementById('btnDrawerConnectX')?.addEventListener('click', () => {
    nativeHaptic('tick');
    closeDrawer();
    openManageProfile(closeAllSheets, true);
  });
  document.getElementById('btnDrawerProfile')?.addEventListener('click', () => { closeDrawer(); openOwnProfileSheet(); });
  document.getElementById('btnDrawerChats')?.addEventListener('click', () => { closeDrawer(); openCommunityChatsSheet(); });
  document.getElementById('btnDrawerWatchlist')?.addEventListener('click', () => {
    closeDrawer();
    activeTradeFilter = 'Favorites';
    document.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b.dataset.filter === 'Favorites'));
    renderTrade();
    switchTab('trade');
  });
  document.getElementById('btnDrawerActivity')?.addEventListener('click', () => { closeDrawer(); openActivitySheet(); });
  document.getElementById('btnDrawerEarn')?.addEventListener('click', () => { closeDrawer(); openEarnSheet(); });
  document.getElementById('btnDrawerFeedback')?.addEventListener('click', () => { closeDrawer(); openSupportChatSheet(); });
  document.getElementById('btnDrawerHelp')?.addEventListener('click', () => { closeDrawer(); openFaqSheet(); });
  document.getElementById('btnDrawerSettings')?.addEventListener('click', () => { closeDrawer(); openWalletSettingsSheet(); });

  // Home List Delegations
  el.tokenList.addEventListener('click', (e) => {
    const row = e.target.closest('.token-row');
    if (row) openTokenDetail(row.dataset.tokenId);
  });
  el.homePerpsList.addEventListener('click', (e) => {
    const card = e.target.closest('.perp-card');
    if (card) openPerpDetailModal(card.dataset.perpId);
  });
  el.homePerpsStrip.addEventListener('click', (e) => {
    const card = e.target.closest('[data-strip-perp]');
    if (card) openNewPerpModal(card.dataset.stripPerp);
  });
  el.homePredictionsStrip.addEventListener('click', (e) => {
    const fm = e.target.closest('[data-5m-id]');
    if (fm) {
      const m = FIVE_MIN_MARKETS.find(x => x.id === fm.dataset['5mId']);
      if (m) {
        const rem = ((m.secOffset - secondsElapsed) % 300 + 300) % 300;
        openPredictBetModal({ title: m.title, choiceA: 'Up', pctA: m.upPct, choiceB: 'Down', pctB: m.downPct, initialChoice: m.upPct >= m.downPct ? 'Up' : 'Down', symbol: m.symbol, durationSec: rem || 60 });
      }
      return;
    }
    const gp = e.target.closest('[data-goto-predict]');
    if (gp) switchTab('predict');
  });
  el.watchlistRows.addEventListener('click', (e) => {
    const row = e.target.closest('[data-watch-sym]');
    if (!row) return;
    const w = (state.watchlist || []).find(x => x.symbol === row.dataset.watchSym);
    if (w) openTokenMarket(w);
  });

  // Trade Delegations
  document.getElementById('tradeMarketFilters').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-chip');
    if (!btn) return;
    activeTradeFilter = btn.dataset.filter;
    document.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b === btn));
    renderTrade();
  });

  const handleTradeTokenTap = (e) => {
    const item = e.target.closest('[data-trade-sym]');
    if (!item) return;
    const sym = item.dataset.tradeSym;
    if (item.dataset.isPerp === '1') {
      openNewPerpModal(`${sym}-PERP`);
    } else {
      const price = parseFloat(item.dataset.tradePrice) || getCatalogPrice(sym);
      const parsedChg = parseFloat(item.dataset.tradeChg);
      const chg = Number.isFinite(parsedChg) ? parsedChg : (liveMarketCache.get(sym)?.change24h ?? 4.2);
      const mc = item.dataset.tradeMc || liveMarketCache.get(sym)?.mc || '';
      const logoUrl = item.dataset.tradeLogo || liveMarketCache.get(sym)?.logoUrl || '';
      const address = item.dataset.tradeAddr || '';
      if (logoUrl || mc) {
        liveMarketCache.set(sym.toUpperCase(), { price, change24h: chg, mc, logoUrl });
      }
      openTokenMarket({ name: item.dataset.tradeName || sym, symbol: sym, price, change24h: chg, mc, logoUrl, address });
    }
  };
  el.tradeForYouStrip.addEventListener('click', handleTradeTokenTap);
  el.tradeExploreList.addEventListener('click', handleTradeTokenTap);
  el.tradeMemesStrip.addEventListener('click', handleTradeTokenTap);
  el.tradeLiveList.addEventListener('click', (e) => {
    const row = e.target.closest('[data-live-idx]');
    if (!row) return;
    const lt = LIVE_TRADES_FEED[Number(row.dataset.liveIdx)];
    if (lt) openNewPerpModal(`${lt.symbol}-PERP`, lt.side, lt.lev);
  });
  el.tradeTopTradersList.addEventListener('click', (e) => {
    const row = e.target.closest('[data-trader-idx]');
    if (row) openTraderProfileSheet(Number(row.dataset.traderIdx));
  });
  el.tradeEarningsStrip.addEventListener('click', (e) => {
    const card = e.target.closest('[data-earnings-idx]');
    if (card) openEarningsDetailSheet(Number(card.dataset.earningsIdx));
  });
  el.tradeNewsList.addEventListener('click', (e) => {
    const item = e.target.closest('[data-news-idx]');
    if (item) openNewsArticleSheet(Number(item.dataset.newsIdx));
  });

  // Search Delegations
  el.trendingList.addEventListener('click', (e) => {
    const row = e.target.closest('[data-search-idx]');
    if (!row) return;
    const item = lastLiveSearchResults[Number(row.dataset.searchIdx)];
    if (!item) return;
    closeSearchOverlay();
    openTokenMarket(item);
  });
  el.dappGrid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-dapp-idx]');
    if (card) openDappSheet(Number(card.dataset.dappIdx));
  });

  // Predict Delegations
  document.getElementById('predictCats').addEventListener('click', (e) => {
    const btn = e.target.closest('.pcat-tab');
    if (!btn) return;
    activePredictCat = btn.dataset.cat;
    document.querySelectorAll('.pcat-tab').forEach(b => b.classList.toggle('active', b === btn));
    renderPredict();
  });

  el.predictActivePositionsWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cashout-pred]');
    if (!btn) return;
    const acc = getActiveAccount();
    const pr = (acc.predictions || []).find(x => x.id === btn.dataset.cashoutPred);
    if (!pr) return;
    const v = calcPredPositionValue(pr);
    acc.predictions = acc.predictions.filter(x => x.id !== pr.id);
    acc.cashBalance = (acc.cashBalance || 0) + v.curValue;
    pushActivity(acc, {
      type: v.pnl >= 0 ? 'received' : 'swapped',
      title: `Cashed Out: ${pr.choice}`,
      subtitle: pr.title.slice(0, 32),
      amountText: `+${fmtUSD(v.curValue)}`,
      positive: v.pnl >= 0
    });
    saveState();
    renderAll();
    showToast(`Cashed out ${fmtUSD(v.curValue)} (${fmtUSD(v.pnl, true)})`);
  });

  const handlePredictClick = (e) => {
    const toggleBtn = e.target.closest('[data-toggle-sport]');
    if (toggleBtn) {
      const sec = toggleBtn.dataset.toggleSport;
      if (expandedSportBlocks.has(sec)) expandedSportBlocks.delete(sec);
      else expandedSportBlocks.add(sec);
      renderPredict();
      return;
    }
    const bet = e.target.closest('[data-bet-title]');
    if (bet) {
      openPredictBetModal({
        title: bet.dataset.betTitle,
        choiceA: bet.dataset.betChoice,
        pctA: Number(bet.dataset.betPct),
        choiceB: bet.dataset.betAlt || '',
        pctB: Number(bet.dataset.betAltPct || (100 - Number(bet.dataset.betPct))),
        initialChoice: bet.dataset.betChoice,
        symbol: bet.dataset.betSym || ''
      });
      return;
    }
    const fm = e.target.closest('[data-5m-id]');
    if (fm) {
      const m = FIVE_MIN_MARKETS.find(x => x.id === fm.dataset['5mId']);
      if (m) {
        const rem = ((m.secOffset - secondsElapsed) % 300 + 300) % 300;
        openPredictBetModal({ title: m.title, choiceA: 'Up', pctA: m.upPct, choiceB: 'Down', pctB: m.downPct, initialChoice: 'Up', symbol: m.symbol, durationSec: rem || 60 });
      }
    }
  };
  el.predictFeaturedWrap.addEventListener('click', handlePredictClick);
  el.predict5mStrip.addEventListener('click', handlePredictClick);
  el.predictUpcomingStrip.addEventListener('click', handlePredictClick);
  el.predictCategoriesContainer.addEventListener('click', handlePredictClick);
  document.getElementById('predictLiveList')?.addEventListener('click', handlePredictClick);
  document.getElementById('fullOverlayBackdrop')?.addEventListener('click', () => popFullView());

  // Horizontal Gestures: Left-Edge Swipe -> Sidebar, Horizontal Swipe -> Switch Home/Trade/Predict Tabs!
  (function initHorizontalGestures() {
    const tabOrder = ['home', 'trade', 'predict'];
    let gx = 0, gy = 0, gTime = 0, fromEdge = false, ignoreSwipe = false;
    el.appContent.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      gx = e.touches[0].clientX;
      gy = e.touches[0].clientY;
      gTime = Date.now();
      fromEdge = gx <= 26;
      ignoreSwipe = !fromEdge && !!e.target.closest('.hscroll-strip, .market-filter-row, .predict-cat-tabs, input, select, textarea');
    }, { passive: true });

    el.appContent.addEventListener('touchend', (e) => {
      if (ignoreSwipe || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - gx;
      const dy = e.changedTouches[0].clientY - gy;
      const dt = Date.now() - gTime;
      if (dt > 520 || Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      if (fromEdge && dx > 58) {
        nativeHaptic('tick');
        openDrawer();
        return;
      }
      const curBtn = document.querySelector('.top-pill.active');
      const curIdx = tabOrder.indexOf(curBtn?.dataset.tab || 'home');
      if (dx < -68 && curIdx < tabOrder.length - 1) {
        switchTab(tabOrder[curIdx + 1]);
      } else if (dx > 68 && curIdx > 0) {
        switchTab(tabOrder[curIdx - 1]);
      }
    }, { passive: true });
  })();

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      // Match Android's Back behavior: dismiss only the topmost layer.
      if (el.modalSheet.classList.contains('show') || el.larpSheet.classList.contains('show')) {
        closeAllSheets();
      } else if (fullViewStack.length > 0) {
        popFullView();
      } else if (el.accountDrawer.classList.contains('show')) {
        closeDrawer();
      } else if (el.searchOverlay.classList.contains('show')) {
        closeSearchOverlay();
      }
    }
  });

  // LARP Sheet Buttons
  el.sheetBackdrop.addEventListener('click', closeAllSheets);
  document.getElementById('btnCloseLarp').addEventListener('click', closeAllSheets);
  document.getElementById('btnSaveLarp').addEventListener('click', saveLarpChanges);
  document.getElementById('btnTriggerDeposit').addEventListener('click', triggerFakeDeposit);
  document.getElementById('btnStartAutoNotifications').addEventListener('click', startAutoNotifications);
  document.getElementById('btnStopAutoNotifications').addEventListener('click', stopAutoNotifications);
  document.getElementById('btnApplyTargetUsd').addEventListener('click', applyQuickTargetUsd);
  document.getElementById('btnSyncMarketNow').addEventListener('click', () => {
    state.realtimeMarket = true;
    document.getElementById('toggleRealtimeMarket').checked = true;
    syncRealtimePricesREST(true).then(() => {
      renderLarpTokenEditor();
      renderLarpPerpsEditor();
      document.getElementById('quickTargetUsd').value = computeAccountPortfolio(getActiveAccount()).total.toFixed(2);
    });
  });

  document.getElementById('btnLookupToken').addEventListener('click', async () => {
    const q = document.getElementById('newTokQuery').value.trim();
    if (!q) { showToast('Enter a symbol or Contract Address first'); return; }
    showToast(`Searching ${q}...`, 1800);
    const info = await lookupDexScreenerToken(q);
    if (!info) { showToast('Token not found on DexScreener'); return; }
    pendingNewTokenMeta = { address: info.address, logoUrl: info.logoUrl };
    document.getElementById('newTokName').value = info.name;
    document.getElementById('newTokSym').value = info.symbol;
    document.getElementById('newTokPrice').value = info.price;
    document.getElementById('newTokChange').value = info.change24h.toFixed(2);
    document.getElementById('newTokChain').value = info.chain;
    showToast(`Found: ${info.name} (${fmtPrice(info.price)})`);
  });

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      const acc = getActiveAccount();
      acc.name = p.name;
      acc.handle = p.handle;
      acc.avatar = p.avatar;
      acc.cashBalance = p.cashBalance;
      acc.pnlOverrideDollar = p.pnlOverrideDollar;
      acc.pnlOverridePct = p.pnlOverridePct;
      acc.tokens = structuredClone(p.tokens);
      acc.perps = structuredClone(p.perps);
      acc.predictions = [];
      if (state.realtimeMarket) {
        for (const t of acc.tokens) {
          const live = liveMarketCache.get(t.symbol.toUpperCase());
          if (live && !STABLECOINS.has(t.symbol.toUpperCase())) {
            t.price = live.price;
            t.change24h = live.change24h;
          }
        }
        for (const perp of acc.perps) {
          const base = perp.market.split('-')[0].toUpperCase();
          const live = liveMarketCache.get(base);
          if (live) perp.markPrice = live.price;
        }
      }
      saveState();
      renderAll();
      openLarpPanel();
      showToast(`Preset "${btn.textContent}" applied`);
    });
  });

  document.getElementById('btnAddPerp').addEventListener('click', () => {
    const acc = getActiveAccount();
    const market = document.getElementById('newPerpSym').value.trim().toUpperCase() || 'SOL-PERP';
    const base = market.split('-')[0];
    const live = liveMarketCache.get(base);
    const side = document.getElementById('newPerpSide').value;
    const leverage = Math.max(1, parseInt(document.getElementById('newPerpLev').value, 10) || 10);
    const margin = parseFloat(document.getElementById('newPerpMargin').value) || 2500;
    const markPrice = parseFloat(document.getElementById('newPerpMark').value) || live?.price || 58.70;
    const entryPrice = parseFloat(document.getElementById('newPerpEntry').value) || +(markPrice * 0.94).toFixed(4);

    acc.perps.push({ id: 'p_' + Date.now(), market, side, leverage, margin, entryPrice, markPrice });
    document.getElementById('newPerpSym').value = '';
    document.getElementById('newPerpMargin').value = '';
    document.getElementById('newPerpEntry').value = '';
    document.getElementById('newPerpMark').value = '';
    saveState(); renderLarpPerpsEditor(); renderAll();
    showToast(`${market} ${side} ${leverage}x added`);
  });

  document.getElementById('btnAddToken').addEventListener('click', async () => {
    const acc = getActiveAccount();
    const query = document.getElementById('newTokQuery').value.trim();
    let name = document.getElementById('newTokName').value.trim();
    let sym = document.getElementById('newTokSym').value.trim().toUpperCase();
    const bal = parseFloat(document.getElementById('newTokBal').value) || 0;
    let price = parseFloat(document.getElementById('newTokPrice').value);
    let chg = parseFloat(document.getElementById('newTokChange').value);
    let chain = document.getElementById('newTokChain').value || 'sol';

    if ((!Number.isFinite(price) || price <= 0) && (sym || query)) {
      const cached = liveMarketCache.get(sym || query.toUpperCase());
      if (cached) {
        price = cached.price;
        if (!Number.isFinite(chg)) chg = cached.change24h;
      } else {
        const info = await lookupDexScreenerToken(query || sym);
        if (info) {
          if (!name) name = info.name;
          if (!sym) sym = info.symbol;
          price = info.price;
          if (!Number.isFinite(chg)) chg = info.change24h;
          chain = info.chain;
          pendingNewTokenMeta = { address: info.address, logoUrl: info.logoUrl };
        }
      }
    }

    if (!name || !sym) { showToast('Enter token name & symbol (or tap Live Search)'); return; }

    acc.tokens.push({
      id: 'tok_' + Date.now(),
      name,
      symbol: sym,
      chain,
      balance: bal,
      price: Number.isFinite(price) ? price : 0,
      change24h: Number.isFinite(chg) ? chg : 0,
      verified: true,
      color: '#B4A7FA',
      address: pendingNewTokenMeta?.address || '',
      logoUrl: pendingNewTokenMeta?.logoUrl || ''
    });

    pendingNewTokenMeta = null;
    document.getElementById('newTokQuery').value = '';
    document.getElementById('newTokName').value = '';
    document.getElementById('newTokSym').value = '';
    document.getElementById('newTokBal').value = '';
    document.getElementById('newTokPrice').value = '';
    document.getElementById('newTokChange').value = '';
    saveState(); renderLarpTokenEditor(); renderAll();
    if (state.realtimeMarket) connectMarketWebSocket(false);
    showToast(`${sym} added`);
  });

  document.getElementById('btnResetLarp').addEventListener('click', () => {
    state = structuredClone(DEFAULT_STATE);
    saveState(); setupMarketEngine(); renderAll(); closeAllSheets();
    showToast('Reset to defaults');
  });

  // Hardware Back Button handler for Native Android APK
  window.__phantomHandleBack = () => {
    if (document.getElementById('fabSpeedDial')?.classList.contains('show')) {
      closeFabSpeedDial();
      return true;
    }
    if (el.modalSheet.classList.contains('show') || el.larpSheet.classList.contains('show')) {
      closeAllSheets();
      return true;
    }
    if (fullViewStack.length > 0) {
      popFullView();
      return true;
    }
    if (el.accountDrawer.classList.contains('show')) {
      closeDrawer();
      return true;
    }
    if (el.searchOverlay.classList.contains('show')) {
      closeSearchOverlay();
      return true;
    }
    const homeTab = document.getElementById('tab-home');
    if (homeTab && !homeTab.classList.contains('active')) {
      switchTab('home');
      return true;
    }
    return false;
  };

  // Init
  if (isNativeApp()) {
    document.documentElement.classList.add(isNativeIOS() ? 'native-ios' : 'native-android');
    state.showStatusBar = false;
  }
  updateClock();
  setInterval(updateClock, 15000);
  renderAll();
  setupMarketEngine();
  syncLiveFxRates();
  // Browser demo: show one realistic incoming deposit heads-up after the app settles.
  // Native Android keeps its own system notification flow and skips this preview banner.
  if (!isNativeAndroid()) {
    setTimeout(() => {
      showPushBanner('Received 250 SOL', '+$14,685.00 deposited to Account 1');
    }, 1200);
  }
  if (state.biometricLock) openLockScreen();
})();
