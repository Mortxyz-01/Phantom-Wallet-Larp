// Real Brand SVGs, Official Token Logos, Flags, Sports Badges & Illustrated Avatars (Zero Emojis)
window.PhantomIcons = (() => {
  let uid = 1;
  const nextId = (p = 'g') => `${p}${uid++}`;

  // Official verified high-res token image URLs (with automatic crisp SVG fallback on error)
  const TOKEN_IMAGE_URLS = {
    WIF: 'https://cdn.dexscreener.com/cms/images/c3788335fe7010d9c32ede4f211118f4a703e0b47fee61cd503c33cc9cde242a?width=256&height=256&quality=90&format=auto',
    BONK: 'https://cdn.dexscreener.com/cms/images/ba03c0370670d176dc33bbd212eb023337a460ad7edfa053ca96ae22f31c3dcf?width=256&height=256&quality=90&format=auto',
    FART: 'https://cdn.dexscreener.com/cms/images/9af5672845c89585e9ff1e3b26a640090324aa4d92222052d1043e60ef8182de?width=256&height=256&quality=90&format=auto',
    FARTCOIN: 'https://cdn.dexscreener.com/cms/images/9af5672845c89585e9ff1e3b26a640090324aa4d92222052d1043e60ef8182de?width=256&height=256&quality=90&format=auto',
    JUP: 'https://cdn.dexscreener.com/cms/images/4afaadf0f388adf44bd3a33cedfc601938f74ab7ede6d78e4063777bb0f64780?width=256&height=256&quality=90&format=auto',
    POPCAT: 'https://cdn.dexscreener.com/cms/images/Pp6Fvh41hc0bHGK8?width=256&height=256&quality=90&format=auto',
    TRUMP: 'https://cdn.dexscreener.com/cms/images/85a2613c51c8ded8e51b1b3910487ab66691cb60fecec7d0905481a603bba899?width=256&height=256&quality=90&format=auto',
    AI16Z: 'https://cdn.dexscreener.com/cms/images/f88abc595c9b7385c582d97f9a113c8339f51ffc46d4bf25b96e49723b30e2da?width=256&height=256&quality=90&format=auto',
    PEPE: 'https://assets.coingecko.com/coins/images/29850/standard/pepe-token.jpeg',
    DOGE: 'https://assets.coingecko.com/coins/images/5/standard/dogecoin.png',
    PENGU: 'https://assets.coingecko.com/coins/images/52622/standard/PUDGY_PENGUINS_PENGU_PFP.png',
    SUI: 'https://assets.coingecko.com/coins/images/26375/standard/sui-ocean-square.png',
    BRETT: 'https://assets.coingecko.com/coins/images/35529/standard/1000050750.png'
  };

  // Official Phantom Ghost Logo SVG
  const phantomGhostSVG = (size = 20) => `
    <svg width="${size}" height="${size}" viewBox="0 0 128 128" fill="none" aria-hidden="true">
      <path d="M107 58c0-24.8-20.1-45-45-45C37.9 13 18.2 31.8 17 55.6c-.6 13.1-1 30.1-1 43.7 0 5.3 5.9 8.4 10.2 5.3 5.7-4.1 12-7.8 19.2-7.8 9.2 0 14.1 5.9 23.2 5.9 10.2 0 16.9-7.1 25.4-7.1 4 0 7.5 1.2 10.4 3 2.6 1.6 5.9-.2 5.9-3.3V58h-3.3z" fill="#AB9FF2"/>
      <ellipse cx="52" cy="58" rx="6.2" ry="8.2" fill="#141417"/>
      <ellipse cx="78" cy="58" rx="6.2" ry="8.2" fill="#141417"/>
    </svg>
  `;

  // Account Illustrated Avatars (Default powered by Nano Banana 3D mascot!)
  const ACCOUNT_AVATARS = {
    default: `<img src="assets/avatar-default.jpg" alt="Avatar" style="width:100%;height:100%;object-fit:cover;display:block;border-radius:50%;"/>`,
    whale: `
      <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
        <rect width="64" height="64" fill="#1E293B"/>
        <circle cx="32" cy="36" r="20" fill="#38BDF8"/>
        <path d="M16 42 Q32 52 48 42 L48 56 L16 56 Z" fill="#E0F2FE"/>
        <circle cx="25" cy="33" r="3" fill="#0F172A"/>
        <circle cx="39" cy="33" r="3" fill="#0F172A"/>
        <path d="M29 14 Q32 8 35 14" stroke="#7DD3FC" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M32 18 L32 10" stroke="#7DD3FC" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    `,
    vault: `
      <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
        <rect width="64" height="64" fill="#1E1B4B"/>
        <rect x="14" y="16" width="36" height="32" rx="8" fill="#6366F1"/>
        <circle cx="32" cy="32" r="9" fill="#1E1B4B" stroke="#C7D2FE" stroke-width="2.5"/>
        <circle cx="32" cy="32" r="3" fill="#C7D2FE"/>
      </svg>
    `,
    degen: `
      <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
        <rect width="64" height="64" fill="#14532D"/>
        <circle cx="32" cy="38" r="19" fill="#4ADE80"/>
        <circle cx="24" cy="25" r="7" fill="#4ADE80"/>
        <circle cx="40" cy="25" r="7" fill="#4ADE80"/>
        <circle cx="24" cy="25" r="3.2" fill="#052E16"/>
        <circle cx="40" cy="25" r="3.2" fill="#052E16"/>
        <path d="M23 41 Q32 47 41 41" stroke="#052E16" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      </svg>
    `,
    crown: `
      <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
        <rect width="64" height="64" fill="#272013"/>
        <path d="M14 44 L18 22 L28 32 L32 18 L36 32 L46 22 L50 44 Z" fill="#FACC15"/>
        <rect x="14" y="45" width="36" height="5" rx="2.5" fill="#EAB308"/>
      </svg>
    `,
    rekt: `
      <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
        <rect width="64" height="64" fill="#2C1216"/>
        <path d="M12 22 L26 32 L34 26 L50 44" stroke="#F2495E" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M40 44 L50 44 L50 34" stroke="#F2495E" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `
  };

  function avatarHTML(avatarVal) {
    if (typeof avatarVal === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(avatarVal)) {
      return `<img src="${avatarVal}" alt="Profile photo" style="width:100%;height:100%;object-fit:cover;display:block;" />`;
    }
    const key = (avatarVal || '').trim().toLowerCase();
    if (!key) return ACCOUNT_AVATARS.default;
    if (ACCOUNT_AVATARS[key]) return ACCOUNT_AVATARS[key];
    if (key.startsWith('http://') || key.startsWith('https://')) {
      return `<img src="${avatarVal.trim()}" alt="avatar" style="width:100%;height:100%;object-fit:cover;" />`;
    }
    // Crisp monogram circle instead of raw emoji
    const initials = avatarVal.trim().slice(0, 2).toUpperCase();
    return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#AB9FF2"/><text x="32" y="40" text-anchor="middle" fill="#111113" font-family="Inter,sans-serif" font-weight="800" font-size="24">${initials}</text></svg>`;
  }

  // Bespoke Real Crypto & Market Token SVGs (Pixel-accurate to all 10 screenshots)
  function brandTokenSVG(sym, size = 42) {
    const s = (sym || '').toUpperCase();

    if (s === 'SOL') {
      const gid = nextId('sol');
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#08080A;">
        <svg width="${Math.round(size * 0.58)}" height="${Math.round(size * 0.58)}" viewBox="0 0 397 311" fill="none">
          <defs>
            <linearGradient id="${gid}" x1="0" y1="0" x2="397" y2="311" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#00FFA3"/>
              <stop offset="50%" stop-color="#03E1FF"/>
              <stop offset="100%" stop-color="#DC1FFF"/>
            </linearGradient>
          </defs>
          <path d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1l62.7-62.7z" fill="url(#${gid})"/>
          <path d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1L64.6 3.8z" fill="url(#${gid})"/>
          <path d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1l-62.7-62.7z" fill="url(#${gid})"/>
        </svg>
      </div>`;
    }

    if (s === 'BTC') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#F7931A;">
        <svg width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" viewBox="0 0 32 32" fill="none">
          <path d="M23.19 14.23c.35-2.34-1.43-3.6-3.87-4.44l.79-3.17-1.93-.48-.77 3.09c-.51-.13-1.03-.25-1.55-.37l.78-3.11-1.93-.48-.79 3.17c-.42-.1-.83-.19-1.23-.29l-2.66-.66-.51 2.06s1.43.33 1.4.35c.78.2.92.71.9 1.12l-.9 3.61c.05.01.12.03.2.06l-.2-.05-1.26 5.06c-.1.24-.34.6-.89.46.02.03-1.4-.35-1.4-.35l-.96 2.21 2.51.63c.47.12.93.24 1.38.35l-.8 3.21 1.93.48.79-3.17c.53.14 1.04.27 1.54.4l-.79 3.16 1.93.48.8-3.2c3.29.62 5.77.37 6.81-2.61.84-2.4-.04-3.78-1.77-4.68 1.26-.29 2.21-1.12 2.46-2.83zm-4.41 6.18c-.6 2.4-4.64 1.1-5.95.78l1.06-4.26c1.31.33 5.51.97 4.89 3.48zm.6-6.22c-.54 2.18-3.91 1.07-5 .8l.96-3.86c1.09.27 4.61.78 4.04 3.06z" fill="#FFFFFF"/>
        </svg>
      </div>`;
    }

    if (s === 'ETH') {
      return `<div class="token-icon eth-token-icon" style="width:${size}px;height:${size}px;background:#1C1C22;">
        <svg width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L5.8 12.2L12 15.8L18.2 12.2L12 2Z" fill="#9E9EA8"/>
          <path d="M12 2L12 15.8L18.2 12.2L12 2Z" fill="#5C5C66"/>
          <path d="M12 17.1L5.8 13.5L12 22L18.2 13.5L12 17.1Z" fill="#9E9EA8"/>
          <path d="M12 17.1L12 22L18.2 13.5L12 17.1Z" fill="#5C5C66"/>
        </svg>
      </div>`;
    }

    if (s === 'USDC') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#2775CA;">
        <svg width="${Math.round(size * 0.72)}" height="${Math.round(size * 0.72)}" viewBox="0 0 32 32" fill="none">
          <path d="M12.2 6.8C8.3 8.3 5.5 11.9 5.5 16c0 4.1 2.8 7.7 6.7 9.2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
          <path d="M19.8 6.8c3.9 1.5 6.7 5.1 6.7 9.2 0 4.1-2.8 7.7-6.7 9.2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
          <path d="M16 8.5v15M18.9 12.7c0-1.4-1.3-2.3-2.9-2.3-1.6 0-2.9.9-2.9 2.2 0 1.4 1.1 2 2.9 2.4 1.9.4 3.1 1.1 3.1 2.6 0 1.5-1.4 2.4-3.1 2.4-1.8 0-3.1-.9-3.2-2.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </div>`;
    }

    if (s === 'ZEC') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#F4B728;">
        <svg width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" viewBox="0 0 32 32" fill="none">
          <path d="M16 5v3.2M16 23.8V27M10 9.5h12l-11.5 13h11.5" stroke="#111113" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>`;
    }

    if (s === 'HYPE') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#0D1F1D;">
        <svg width="${Math.round(size * 0.64)}" height="${Math.round(size * 0.64)}" viewBox="0 0 32 32" fill="none">
          <path d="M6.5 16c0-4.2 3.2-7.2 6.8-4.5 2.4 1.8 3 4.5 5.4 6.2 3.6 2.5 6.8-.5 6.8-4.7 0 4.2-3.2 7.2-6.8 4.5-2.4-1.8-3-4.5-5.4-6.2C9.7 8.8 6.5 11.8 6.5 16z" fill="#50E3C2"/>
          <ellipse cx="10.5" cy="16" rx="4.6" ry="5.5" fill="#50E3C2"/>
          <ellipse cx="21.5" cy="16" rx="4.6" ry="5.5" fill="#50E3C2"/>
          <rect x="11" y="13.8" width="10" height="4.4" rx="2.2" fill="#50E3C2"/>
        </svg>
      </div>`;
    }

    if (s === 'XRP') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#0A2540;border:1.5px solid #38BDF8;">
        <svg width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" viewBox="0 0 32 32" fill="none">
          <path d="M7.5 8.5l5.4 5.2a4.4 4.4 0 0 0 6.2 0l5.4-5.2" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M7.5 23.5l5.4-5.2a4.4 4.4 0 0 1 6.2 0l5.4 5.2" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
        </svg>
      </div>`;
    }

    if (s === 'ONDO') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#0C0C10;border:1px solid #24242C;">
        <svg width="${Math.round(size * 0.66)}" height="${Math.round(size * 0.66)}" viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="11" stroke="#3F3F46" stroke-width="2"/>
          <circle cx="16" cy="16" r="7.5" stroke="#71717A" stroke-width="2"/>
          <circle cx="16" cy="16" r="4" stroke="#D4D4D8" stroke-width="2"/>
        </svg>
      </div>`;
    }

    if (s === 'CL') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;border-radius:14px;background:#14151B;">
        <svg width="${Math.round(size * 0.56)}" height="${Math.round(size * 0.56)}" viewBox="0 0 24 24" fill="none">
          <path d="M12 2.5C12 2.5 5.5 10.2 5.5 14.7C5.5 18.4 8.4 21.5 12 21.5C15.6 21.5 18.5 18.4 18.5 14.7C18.5 10.2 12 2.5 12 2.5Z" fill="#FFFFFF"/>
        </svg>
      </div>`;
    }

    if (s === 'KOMA') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#DC2626;">
        <svg viewBox="0 0 40 40" width="${size}" height="${size}">
          <polygon points="9,16 14,7 19,14" fill="#FDBA74"/>
          <polygon points="31,16 26,7 21,14" fill="#FDBA74"/>
          <ellipse cx="20" cy="23" rx="12" ry="10.5" fill="#FB923C"/>
          <ellipse cx="20" cy="26" rx="8.5" ry="6.5" fill="#FFF7ED"/>
          <circle cx="15.5" cy="21" r="1.7" fill="#18181B"/>
          <circle cx="24.5" cy="21" r="1.7" fill="#18181B"/>
          <ellipse cx="20" cy="24.5" rx="2.2" ry="1.5" fill="#18181B"/>
        </svg>
      </div>`;
    }

    if (s === 'BSB') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#F8FAFC;">
        <svg viewBox="0 0 40 40" width="${size}" height="${size}">
          <path d="M10 26 C10 14 20 8 28 14 C23 16 22 24 28 28 C20 33 10 31 10 26 Z" fill="#FB7185"/>
          <path d="M22 12 C28 12 32 18 30 25 C27 27 22 24 22 18 Z" fill="#60A5FA" opacity="0.9"/>
        </svg>
      </div>`;
    }

    if (s === 'REPPO') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#0B0B0E;border:1px solid #27272A;">
        <svg viewBox="0 0 36 36" width="${Math.round(size * 0.72)}" height="${Math.round(size * 0.72)}" fill="none">
          <path d="M11 12c3.5-3.5 10.5-3.5 14 0s3.5 10.5 0 14-10.5 3.5-14 0-3.5-10.5 0-14z" stroke="#fff" stroke-width="2.2"/>
          <path d="M13 23L23 13M13 13l10 10" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="18" cy="18" r="3" fill="#0B0B0E" stroke="#fff" stroke-width="2"/>
        </svg>
      </div>`;
    }

    if (s === 'QAVVI') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#D9F99D;">
        <svg viewBox="0 0 36 36" width="${Math.round(size * 0.72)}" height="${Math.round(size * 0.72)}" fill="none">
          <path d="M18 7a11 11 0 1 0 11 11" stroke="#14532D" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M18 11a7 7 0 1 0 7 7" stroke="#14532D" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="18" cy="18" r="3" fill="#14532D"/>
          <path d="M21 21l6 6" stroke="#14532D" stroke-width="2.6" stroke-linecap="round"/>
        </svg>
      </div>`;
    }

    if (s === 'DRV') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#1A130F;border:2px solid #F97316;">
        <svg viewBox="0 0 32 32" width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" fill="none">
          <path d="M9 22L15 10L23 14L19 22H9Z" fill="#F97316"/>
          <path d="M15 10L21 7L23 14" fill="#FB923C"/>
        </svg>
      </div>`;
    }

    if (s === 'VVV') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#16080A;border:1px solid #450A0A;">
        <svg viewBox="0 0 32 32" width="${Math.round(size * 0.68)}" height="${Math.round(size * 0.68)}" fill="none">
          <path d="M9 9l14 14M23 9L9 23" stroke="#EF4444" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="9.5" cy="9.5" r="2.2" stroke="#EF4444" stroke-width="1.6"/>
          <circle cx="22.5" cy="9.5" r="2.2" stroke="#EF4444" stroke-width="1.6"/>
        </svg>
      </div>`;
    }

    if (s === 'LIT') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#08080A;border:1px solid #27272A;">
        <svg viewBox="0 0 32 32" width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" fill="none">
          <path d="M11 7h4v13l6 4v-3l-2-1.5V7h-4" fill="#FFFFFF"/>
          <path d="M11 7v16h10v-3.5h-6V7h-4z" fill="#FFFFFF"/>
        </svg>
      </div>`;
    }

    if (s === 'STONK') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#0E5E6F;">
        <svg viewBox="0 0 40 40" width="${size}" height="${size}">
          <text x="20" y="23" text-anchor="middle" fill="#67E8F9" font-family="Inter,sans-serif" font-weight="800" font-size="10.5" letter-spacing="-0.03em">stonk</text>
        </svg>
      </div>`;
    }

    if (s === 'INSTAR') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#F97316;">
        <svg viewBox="0 0 40 40" width="${size}" height="${size}">
          <path d="M11 36 C11 26 29 26 29 36 Z" fill="#18181B"/>
          <circle cx="16.5" cy="31" r="1.4" fill="#FFFFFF"/>
          <circle cx="23.5" cy="31" r="1.4" fill="#FFFFFF"/>
          <path d="M15 26 L13 22 M25 26 L27 22" stroke="#18181B" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
      </div>`;
    }

    if (s === 'GRIZ') {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:linear-gradient(135deg,#93C5FD,#3B82F6);">
        <svg viewBox="0 0 40 40" width="${size}" height="${size}">
          <circle cx="13" cy="14" r="4" fill="#F8FAFC"/>
          <circle cx="27" cy="14" r="4" fill="#F8FAFC"/>
          <circle cx="20" cy="22" r="10.5" fill="#F8FAFC"/>
          <circle cx="16.5" cy="20.5" r="1.4" fill="#0F172A"/>
          <circle cx="23.5" cy="20.5" r="1.4" fill="#0F172A"/>
          <ellipse cx="20" cy="24.5" rx="2.4" ry="1.7" fill="#0F172A"/>
        </svg>
      </div>`;
    }

    // Real official image URL (WIF, BONK, FARTCOIN, JUP, POPCAT, PEPE, DOGE, PENGU, SUI, BRETT, TRUMP, AI16Z)
    const imgUrl = TOKEN_IMAGE_URLS[s];
    if (imgUrl) {
      return `<div class="token-icon" style="width:${size}px;height:${size}px;background:#18181C;">
        <img src="${imgUrl}" alt="${s}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
        <span style="display:none;width:100%;height:100%;align-items:center;justify-content:center;background:#2A2A32;color:#fff;font-size:${Math.round(size * 0.3)}px;font-weight:800;">${s.slice(0, 4)}</span>
      </div>`;
    }

    // Generic sleek vector monogram fallback (never emoji)
    const palette = ['#6366F1', '#8B5CF6', '#EC4899', '#14B8A6', '#F59E0B', '#3B82F6'];
    const bg = palette[(s.charCodeAt(0) || 0) % palette.length];
    return `<div class="token-icon" style="width:${size}px;height:${size}px;background:${bg};color:#FFFFFF;font-size:${Math.round(size * 0.3)}px;font-weight:800;">${s.slice(0, 4)}</div>`;
  }

  // Earnings Stock Logos (MU, TSM, INTC)
  function earningsLogoSVG(sym) {
    if (sym === 'MU') {
      return `<div class="earnings-logo" style="background:#1D0F38;">
        <svg viewBox="0 0 36 36" width="34" height="34">
          <ellipse cx="18" cy="18" rx="13" ry="7" transform="rotate(-24 18 18)" stroke="#A855F7" stroke-width="1.4" fill="none" opacity="0.7"/>
          <text x="18" y="23" text-anchor="middle" fill="#FFFFFF" font-family="Inter,sans-serif" font-weight="800" font-size="16">m</text>
        </svg>
      </div>`;
    }
    if (sym === 'TSM') {
      return `<div class="earnings-logo" style="background:#FFFFFF;">
        <svg viewBox="0 0 36 36" width="34" height="34">
          <circle cx="18" cy="18" r="14" stroke="#DC2626" stroke-width="1.6" stroke-dasharray="2 2" fill="none"/>
          <text x="18" y="21.5" text-anchor="middle" fill="#B91C1C" font-family="Inter,sans-serif" font-weight="800" font-size="9.2" letter-spacing="-0.03em">tsmc</text>
        </svg>
      </div>`;
    }
    return `<div class="earnings-logo" style="background:#0068B5;">
      <svg viewBox="0 0 36 36" width="34" height="34">
        <text x="18" y="21.5" text-anchor="middle" fill="#FFFFFF" font-family="Inter,sans-serif" font-weight="800" font-size="10.5">intel</text>
      </svg>
    </div>`;
  }

  // Sports Monochrome Ball SVGs (Matches Screenshots #1, #2, #3 1:1!)
  function sportIconSVG(type, bg, isSquare = false) {
    const rad = isSquare ? '10px' : '50%';
    let inner = '';
    if (type === 'soccer') {
      inner = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9.5" stroke="#FFFFFF" stroke-width="1.7"/>
        <polygon points="12,7.2 16,10.1 14.5,14.8 9.5,14.8 8,10.1" fill="#FFFFFF"/>
        <path d="M12 7.2V2.8M16 10.1l4.4-1.4M14.5 14.8l2.7 4.2M9.5 14.8L6.8 19M8 10.1L3.6 8.7" stroke="#FFFFFF" stroke-width="1.4"/>
      </svg>`;
    } else if (type === 'basketball') {
      inner = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9.2" stroke="#FFFFFF" stroke-width="1.7"/>
        <path d="M2.8 12h18.4M12 2.8v18.4M5.4 5.6c3.2 2.6 3.2 10.2 0 12.8M18.6 5.6c-3.2 2.6-3.2 10.2 0 12.8" stroke="#FFFFFF" stroke-width="1.4"/>
      </svg>`;
    } else if (type === 'football') {
      inner = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none">
        <ellipse cx="12" cy="12" rx="9" ry="5.5" transform="rotate(-35 12 12)" fill="#FFFFFF"/>
        <path d="M8.8 14.2l6.4-4.4M10.4 11.2l1.6 2.2M12.5 9.8l1.6 2.2" stroke="${bg}" stroke-width="1.5" stroke-linecap="round"/>
      </svg>`;
    }
    return `<div class="outcome-icon-circle" style="background:${bg};border-radius:${rad};">${inner}</div>`;
  }

  // Circular Vector Country Flags (USA & France - Matches Screenshots #2, #3, #9!)
  function flagSVG(code, size = 30) {
    const cid = nextId('flg');
    if (code === 'US') {
      return `<div class="outcome-icon-circle" style="width:${size}px;height:${size}px;overflow:hidden;background:#B91C1C;">
        <svg viewBox="0 0 32 32" width="${size}" height="${size}">
          <clipPath id="${cid}"><circle cx="16" cy="16" r="16"/></clipPath>
          <g clip-path="url(#${cid})">
            <rect width="32" height="32" fill="#FFFFFF"/>
            <rect y="0" width="32" height="3.2" fill="#DC2626"/>
            <rect y="6.4" width="32" height="3.2" fill="#DC2626"/>
            <rect y="12.8" width="32" height="3.2" fill="#DC2626"/>
            <rect y="19.2" width="32" height="3.2" fill="#DC2626"/>
            <rect y="25.6" width="32" height="3.2" fill="#DC2626"/>
            <rect width="16" height="16" fill="#1E3A8A"/>
            <circle cx="4" cy="4" r="1" fill="#fff"/><circle cx="8" cy="4" r="1" fill="#fff"/><circle cx="12" cy="4" r="1" fill="#fff"/>
            <circle cx="6" cy="8" r="1" fill="#fff"/><circle cx="10" cy="8" r="1" fill="#fff"/>
            <circle cx="4" cy="12" r="1" fill="#fff"/><circle cx="8" cy="12" r="1" fill="#fff"/><circle cx="12" cy="12" r="1" fill="#fff"/>
          </g>
        </svg>
      </div>`;
    }
    return `<div class="outcome-icon-circle" style="width:${size}px;height:${size}px;overflow:hidden;">
      <svg viewBox="0 0 32 32" width="${size}" height="${size}">
        <clipPath id="${cid}"><circle cx="16" cy="16" r="16"/></clipPath>
        <g clip-path="url(#${cid})">
          <rect x="0" width="11" height="32" fill="#1D4ED8"/>
          <rect x="11" width="10" height="32" fill="#FFFFFF"/>
          <rect x="21" width="11" height="32" fill="#DC2626"/>
        </g>
      </svg>
    </div>`;
  }

  // Live Trades Small Badge SVGs (Gold Crown / Crimson Bullseye - Screenshot #7)
  const CROWN_BADGE_SVG = `<svg width="10" height="10" viewBox="0 0 24 24" fill="#FACC15"><path d="M3 18h18v2H3v-2zm0-2l2-9 5 4 2-6 2 6 5-4 2 9H3z"/></svg>`;
  const TARGET_BADGE_SVG = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="#F43F5E" stroke-width="2.5"/><circle cx="12" cy="12" r="3" fill="#F43F5E"/></svg>`;

  // Top Traders Illustrated PFP SVGs (Matches Screenshot #7!)
  function traderAvatarSVG(idx) {
    if (idx === 0) {
      return `<svg viewBox="0 0 42 42" width="42" height="42">
        <rect width="42" height="42" fill="#DDD6FE"/>
        <path d="M11 22a10 10 0 0 1 20 0" stroke="#6D28D9" stroke-width="3.2" fill="none"/>
        <rect x="8.5" y="19" width="4.5" height="9" rx="2.2" fill="#4C1D95"/>
        <rect x="29" y="19" width="4.5" height="9" rx="2.2" fill="#4C1D95"/>
        <circle cx="21" cy="24" r="7.5" fill="#F5F3FF"/>
        <circle cx="18.5" cy="23.5" r="1.4" fill="#1E1B4B"/><circle cx="23.5" cy="23.5" r="1.4" fill="#1E1B4B"/>
      </svg>`;
    }
    if (idx === 1) {
      return `<svg viewBox="0 0 42 42" width="42" height="42">
        <rect width="42" height="42" fill="#1E3A5F"/>
        <path d="M12 42 C12 28 30 28 30 42 Z" fill="#0F172A"/>
        <circle cx="21" cy="19" r="8.5" fill="#F1F5F9"/>
        <path d="M12 18 C12 10 30 10 30 18 L28 15 L14 15 Z" fill="#09090B"/>
        <rect x="15.5" y="18" width="4.2" height="2.4" rx="1" fill="#09090B"/>
        <rect x="22.3" y="18" width="4.2" height="2.4" rx="1" fill="#09090B"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 42 42" width="42" height="42">
      <rect width="42" height="42" fill="#FBCFE8"/>
      <circle cx="21" cy="24" r="11" fill="#4ADE80"/>
      <path d="M10 22a11 11 0 0 1 22 0" fill="#15803D" opacity="0.25"/>
      <circle cx="17" cy="22" r="2" fill="#14532D"/><circle cx="25" cy="22" r="2" fill="#14532D"/>
      <path d="M17 28 Q21 31 25 28" stroke="#14532D" stroke-width="2" fill="none" stroke-linecap="round"/>
    </svg>`;
  }

  // dApp Real Brand SVGs (Search Overlay)
  function dappIconSVG(name) {
    const map = {
      Jupiter: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 14.5C7 10.5 14 8.5 20 10.5" stroke="#C7F284" stroke-width="2.4" stroke-linecap="round"/><path d="M5.5 18C9 14.5 14.5 13 19.5 14.8" stroke="#00BEF0" stroke-width="2.4" stroke-linecap="round"/><path d="M6.5 10C9.5 7 14 6 18 7" stroke="#19D18C" stroke-width="2.2" stroke-linecap="round"/></svg>`,
      'Pump.fun': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="4.5" y="8" width="15" height="8" rx="4" transform="rotate(-38 12 12)" fill="#4ADE80"/><path d="M9.8 14.2l5.8-4.6a4 4 0 0 0-5.6-.7l-2.6 2.1a4 4 0 0 0 2.4 3.2z" fill="#FFFFFF"/></svg>`,
      Hyperliquid: `<svg width="20" height="20" viewBox="0 0 32 32" fill="none"><ellipse cx="10.5" cy="16" rx="4.8" ry="5.6" fill="#50E3C2"/><ellipse cx="21.5" cy="16" rx="4.8" ry="5.6" fill="#50E3C2"/><rect x="11" y="13.8" width="10" height="4.4" rx="2.2" fill="#50E3C2"/></svg>`,
      'Magic Eden': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 17V7l5 5 3-3 3 3 5-5v10h-3.2v-5.2L15 14l-3-3-3 3-1.8-2.2V17H4z" fill="#E42575"/></svg>`,
      Tensor: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 7h16l-2.2 3.5H13.8V19h-3.6v-8.5H6.2L4 7z" fill="#38BDF8"/></svg>`,
      Polymarket: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 18V6h6.5a4.5 4.5 0 0 1 0 9H8.4v3H5zm3.4-6h3a1.5 1.5 0 0 0 0-3h-3v3z" fill="#60A5FA"/></svg>`
    };
    return map[name] || `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="#AB9FF2" stroke-width="2.2"/></svg>`;
  }

  // Stylized Vector Art for Collectibles (No Emojis)
  function nftArtSVG(id) {
    if (id === 'n1') {
      const gid = nextId('nf');
      return `<svg viewBox="0 0 120 120" width="100%" height="100%"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FF512F"/><stop offset="100%" stop-color="#DD2476"/></linearGradient></defs><rect width="120" height="120" fill="url(#${gid})"/><rect x="34" y="24" width="52" height="26" rx="4" fill="#18181B"/><rect x="24" y="48" width="72" height="8" rx="4" fill="#18181B"/><circle cx="60" cy="76" r="22" fill="#FDE68A"/><rect x="44" y="69" width="13" height="8" rx="3" fill="#18181B"/><rect x="63" y="69" width="13" height="8" rx="3" fill="#18181B"/></svg>`;
    }
    if (id === 'n2') {
      return `<svg viewBox="0 0 120 120" width="100%" height="100%"><defs><linearGradient id="nf2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1E3C72"/><stop offset="100%" stop-color="#2A5298"/></linearGradient></defs><rect width="120" height="120" fill="url(#nf2)"/><polygon points="60,18 96,54 60,102 24,54" fill="none" stroke="#38BDF8" stroke-width="4"/><polygon points="60,34 80,54 60,84 40,54" fill="#38BDF8" opacity="0.35"/><path d="M63 38L49 62h11l-3 20 14-24H61l2-20z" fill="#E0F2FE"/></svg>`;
    }
    return `<svg viewBox="0 0 120 120" width="100%" height="100%"><defs><linearGradient id="nf3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#11998E"/><stop offset="100%" stop-color="#38EF7D"/></linearGradient></defs><rect width="120" height="120" fill="url(#nf3)"/><rect x="30" y="30" width="60" height="60" rx="16" fill="#064E3B"/><circle cx="48" cy="56" r="6" fill="#A7F3D0"/><circle cx="72" cy="56" r="6" fill="#A7F3D0"/><rect x="46" y="72" width="28" height="6" rx="3" fill="#A7F3D0"/></svg>`;
  }

  // Receive Network Icons (11 Official Networks Matching Phantom Android Video 00:46 & 01:10)
  function networkIconSVG(netId, size = 40, variant = 'light') {
    const id = (netId || 'sol').toLowerCase();
    const isLight = variant === 'light';
    const bg = isLight ? '#FFFFFF' : '#18181C';
    const fg = isLight ? '#0B0B0D' : '#FFFFFF';
    const r = Math.round(size * 0.28);
    const border = isLight ? '' : 'border:1px solid rgba(255,255,255,0.08);';

    if (id === 'cash_pair') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:#141418;position:relative;">
        <svg width="${size}" height="${size}" viewBox="0 0 44 44" fill="none">
          <circle cx="17" cy="18" r="11" fill="#2775CA"/>
          <text x="17" y="22.5" text-anchor="middle" fill="#FFFFFF" font-family="Inter,sans-serif" font-weight="800" font-size="13">$</text>
          <circle cx="28" cy="27" r="11" fill="#26A17B" stroke="#141418" stroke-width="2"/>
          <text x="28" y="31.5" text-anchor="middle" fill="#FFFFFF" font-family="Inter,sans-serif" font-weight="800" font-size="12">T</text>
        </svg>
      </div>`;
    }
    if (id === 'cash') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};${border}">
        <svg width="${Math.round(size * 0.58)}" height="${Math.round(size * 0.44)}" viewBox="0 0 24 18" fill="none">
          <rect x="1" y="1" width="22" height="16" rx="3.4" fill="${fg}"/>
          <circle cx="12" cy="9" r="3" fill="${bg}"/>
          <circle cx="5" cy="9" r="1.2" fill="${bg}"/>
          <circle cx="19" cy="9" r="1.2" fill="${bg}"/>
        </svg>
      </div>`;
    }
    if (id === 'sol') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};${border}">
        <svg width="${Math.round(size * 0.54)}" height="${Math.round(size * 0.54)}" viewBox="0 0 397 311" fill="none">
          <path d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1l62.7-62.7z" fill="${fg}"/>
          <path d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1L64.6 3.8z" fill="${fg}"/>
          <path d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1l-62.7-62.7z" fill="${fg}"/>
        </svg>
      </div>`;
    }
    if (id === 'eth') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};${border}">
        <svg width="${Math.round(size * 0.56)}" height="${Math.round(size * 0.56)}" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L5.8 12.2L12 15.8L18.2 12.2L12 2Z" fill="${fg}"/>
          <path d="M12 17.1L5.8 13.5L12 22L18.2 13.5L12 17.1Z" fill="${fg}" opacity="0.72"/>
        </svg>
      </div>`;
    }
    if (id === 'btc' || id === 'btc_taproot' || id === 'btc_segwit') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};${border}">
        <svg width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" viewBox="0 0 32 32" fill="none">
          <path d="M23.19 14.23c.35-2.34-1.43-3.6-3.87-4.44l.79-3.17-1.93-.48-.77 3.09c-.51-.13-1.03-.25-1.55-.37l.78-3.11-1.93-.48-.79 3.17c-.42-.1-.83-.19-1.23-.29l-2.66-.66-.51 2.06s1.43.33 1.4.35c.78.2.92.71.9 1.12l-.9 3.61c.05.01.12.03.2.06l-.2-.05-1.26 5.06c-.1.24-.34.6-.89.46.02.03-1.4-.35-1.4-.35l-.96 2.21 2.51.63c.47.12.93.24 1.38.35l-.8 3.21 1.93.48.79-3.17c.53.14 1.04.27 1.54.4l-.79 3.16 1.93.48.8-3.2c3.29.62 5.77.37 6.81-2.61.84-2.4-.04-3.78-1.77-4.68 1.26-.29 2.21-1.12 2.46-2.83zm-4.41 6.18c-.6 2.4-4.64 1.1-5.95.78l1.06-4.26c1.31.33 5.51.97 4.89 3.48zm.6-6.22c-.54 2.18-3.91 1.07-5 .8l.96-3.86c1.09.27 4.61.78 4.04 3.06z" fill="${fg}"/>
        </svg>
      </div>`;
    }
    if (id === 'robinhood') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};${border}">
        <svg width="${Math.round(size * 0.58)}" height="${Math.round(size * 0.58)}" viewBox="0 0 24 24" fill="none">
          <path d="M19.5 3.5C14 4 8.5 8.5 7 15.5l-2.5 5 2-.5 2-3.5c4.5-.5 9.5-5 11-13z" fill="${fg}"/>
          <path d="M9 14l6-6" stroke="${bg}" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
      </div>`;
    }
    if (id === 'bnb') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};${border}">
        <svg width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" viewBox="0 0 32 32" fill="none">
          <path d="M16 4L9.2 7.9v3.6L16 7.6l6.8 3.9V7.9L16 4zM16 28l6.8-3.9v-3.6L16 24.4l-6.8-3.9v3.6L16 28zM5.6 10l3.2 1.8v8.4L5.6 22V10zm20.8 0v12l-3.2-1.8v-8.4L26.4 10zM16 11.4l4.1 2.3v4.6L16 20.6l-4.1-2.3v-4.6L16 11.4z" fill="${fg}"/>
        </svg>
      </div>`;
    }
    if (id === 'arc') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};${border}">
        <svg width="${Math.round(size * 0.58)}" height="${Math.round(size * 0.58)}" viewBox="0 0 24 24" fill="none">
          <path d="M5.5 18.5C6.5 10.5 9.2 5.5 12 5.5s5.5 5 6.5 13" stroke="${fg}" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M7.5 14.5c2.8-1.5 6.2-1.5 9 0" stroke="${fg}" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
      </div>`;
    }
    if (id === 'base') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};${border}">
        <svg width="${Math.round(size * 0.54)}" height="${Math.round(size * 0.54)}" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="4" width="16" height="16" rx="3.5" fill="${fg}"/>
        </svg>
      </div>`;
    }
    if (id === 'polygon') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};${border}">
        <svg width="${Math.round(size * 0.58)}" height="${Math.round(size * 0.58)}" viewBox="0 0 24 24" fill="none">
          <path d="M16.2 8.2l-2.7-1.6a1.5 1.5 0 0 0-1.5 0L9.3 8.2a1.5 1.5 0 0 0-.8 1.3v4.8l-2-1.1a.6.6 0 0 1-.3-.5v-2.2a.6.6 0 0 1 .3-.5l2-1.1v-1.8L5.3 9a1.5 1.5 0 0 0-.8 1.3v3.4c0 .5.3 1 .8 1.3l3.2 1.8a1.5 1.5 0 0 0 1.5 0l2.7-1.6a1.5 1.5 0 0 0 .8-1.3V9.1l2 1.1c.2.1.3.3.3.5v2.2c0 .2-.1.4-.3.5l-2 1.1v1.8l3.2-1.8c.5-.3.8-.8.8-1.3V9.5c0-.5-.3-1-.8-1.3z" fill="${fg}"/>
        </svg>
      </div>`;
    }
    if (id === 'hyperevm') {
      return `<div class="net-icon-box" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg};${border}">
        <svg width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" viewBox="0 0 32 32" fill="none">
          <ellipse cx="10.5" cy="16" rx="4.6" ry="5.5" fill="${fg}"/>
          <ellipse cx="21.5" cy="16" rx="4.6" ry="5.5" fill="${fg}"/>
          <rect x="11" y="13.8" width="10" height="4.4" rx="2.2" fill="${fg}"/>
        </svg>
      </div>`;
    }
    return brandTokenSVG(id, size);
  }

  // Send Empty State 3D Illustration (Powered by Nano Banana!)
  function sendEmptyIllustrationSVG() {
    return `<img src="assets/send-plane.jpg" alt="" style="width:154px;height:102px;object-fit:contain;display:block;mix-blend-mode:screen;" aria-hidden="true"/>`;
  }

  // Phantom Flex PnL Share Card Preset Meme / Art Backgrounds
  const PNL_BG_PRESETS = [
    { id: 'none', label: 'None', svg: '' },
    { id: 'cyber_aurora', label: 'Aurora 3D', imgUrl: 'assets/pnl-bg-cyber.jpg', svg: '' },
    {
      id: 'this_is_fine',
      label: 'This Is Fine',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
        <rect width="400" height="400" fill="#2D291C"/>
        <path d="M0 0h400v96c-30 22-60 22-90 4-35 24-75 20-108 0-36 24-76 22-112 2-32 18-62 18-90-4V0z" fill="#181610"/>
        <path d="M-10 400V210c25 22 40 60 55 92 8-48 25-92 48-124 22 40 30 96 36 135 20-34 45-64 68-86 12 40 16 74 16 173H-10z" fill="#855814" opacity="0.85"/>
        <path d="M180 400V250c25 26 42 54 55 85 18-45 40-88 68-120 26 45 45 92 60 128 18-28 32-52 47-72V400H180z" fill="#9A6816" opacity="0.82"/>
        <rect x="292" y="255" width="120" height="22" rx="11" fill="#3B2B1F"/>
        <rect x="330" y="275" width="18" height="125" fill="#2B1F16"/>
        <rect x="318" y="206" width="44" height="48" rx="6" fill="#7D7563"/>
        <path d="M362 216c14 0 14 26 0 26" stroke="#7D7563" stroke-width="6" fill="none"/>
        <rect x="148" y="278" width="106" height="14" rx="5" fill="#3E2A1A"/>
        <rect x="160" y="292" width="12" height="108" fill="#2F1F12"/>
        <rect x="230" y="292" width="12" height="108" fill="#2F1F12"/>
        <ellipse cx="204" cy="242" rx="52" ry="62" fill="#9D721E"/>
        <ellipse cx="198" cy="176" rx="44" ry="38" fill="#B58524"/>
        <ellipse cx="176" cy="182" rx="22" ry="18" fill="#C4932E"/>
        <ellipse cx="158" cy="180" rx="8" ry="6" fill="#1C1917"/>
        <circle cx="192" cy="170" r="14" fill="#E5E1D8" stroke="#1C1917" stroke-width="3"/>
        <circle cx="189" cy="170" r="6" fill="#1C1917"/>
        <circle cx="218" cy="170" r="12" fill="#E5E1D8" stroke="#1C1917" stroke-width="3"/>
        <circle cx="215" cy="170" r="5" fill="#1C1917"/>
        <ellipse cx="206" cy="140" rx="34" ry="7" fill="#4A3422"/>
        <path d="M182 140l6-24h36l6 24z" fill="#5C422B"/>
        <rect x="184" y="130" width="44" height="6" fill="#271B12"/>
        <rect width="400" height="400" fill="#000000" opacity="0.34"/>
      </svg>`
    },
    {
      id: 'moon_rocket',
      label: 'To The Moon',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
        <defs>
          <radialGradient id="mg" cx="72%" cy="28%" r="65%">
            <stop offset="0%" stop-color="#4C1D95"/>
            <stop offset="55%" stop-color="#140D2B"/>
            <stop offset="100%" stop-color="#05050A"/>
          </radialGradient>
        </defs>
        <rect width="400" height="400" fill="url(#mg)"/>
        <circle cx="305" cy="95" r="54" fill="#FDE68A" opacity="0.22"/>
        <circle cx="305" cy="95" r="42" fill="#FEF3C7" opacity="0.82"/>
        <circle cx="290" cy="84" r="8" fill="#FCD34D" opacity="0.45"/>
        <circle cx="322" cy="108" r="11" fill="#FCD34D" opacity="0.35"/>
        <circle cx="62" cy="70" r="2" fill="#fff"/><circle cx="130" cy="52" r="2.5" fill="#C4B5FD"/><circle cx="210" cy="40" r="2" fill="#fff"/><circle cx="88" cy="190" r="2" fill="#A7F3D0"/><circle cx="340" cy="240" r="2.5" fill="#fff"/>
        <g transform="translate(185,205) rotate(32)">
          <path d="M0-72 C22-40 24 10 18 46 L-18 46 C-24 10 -22-40 0-72Z" fill="#E2E8F0"/>
          <path d="M0-72 C10-55 15-42 17-28 L-17-28 C-15-42 -10-55 0-72Z" fill="#AB9FF2"/>
          <circle cx="0" cy="-4" r="11" fill="#38BDF8" stroke="#1E293B" stroke-width="3"/>
          <path d="M-18 22 L-38 52 L-16 46 Z" fill="#F43F5E"/>
          <path d="M18 22 L38 52 L16 46 Z" fill="#F43F5E"/>
          <path d="M-11 48 Q0 105 11 48 Z" fill="#F97316"/>
          <path d="M-6 48 Q0 82 6 48 Z" fill="#FACC15"/>
        </g>
        <rect width="400" height="400" fill="#000000" opacity="0.32"/>
      </svg>`
    },
    {
      id: 'solana_aura',
      label: 'Solana Aura',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
        <defs>
          <radialGradient id="sa1" cx="18%" cy="22%" r="60%"><stop offset="0%" stop-color="#00FFA3" stop-opacity="0.45"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></radialGradient>
          <radialGradient id="sa2" cx="85%" cy="75%" r="65%"><stop offset="0%" stop-color="#9945FF" stop-opacity="0.58"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="400" height="400" fill="#06070B"/>
        <rect width="400" height="400" fill="url(#sa1)"/>
        <rect width="400" height="400" fill="url(#sa2)"/>
        <path d="M-20 310 Q120 210 220 270 T430 160" stroke="#00FFA3" stroke-width="2" fill="none" opacity="0.3"/>
        <path d="M-20 345 Q150 250 250 300 T430 210" stroke="#AB9FF2" stroke-width="2" fill="none" opacity="0.3"/>
      </svg>`
    },
    {
      id: 'bull_green',
      label: 'Green Candle',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
        <rect width="400" height="400" fill="#04150B"/>
        <g opacity="0.35">
          <rect x="44" y="240" width="22" height="100" rx="4" fill="#22C55E"/><rect x="53" y="210" width="4" height="150" fill="#22C55E"/>
          <rect x="98" y="210" width="22" height="80" rx="4" fill="#EF4444"/><rect x="107" y="190" width="4" height="120" fill="#EF4444"/>
          <rect x="152" y="160" width="22" height="140" rx="4" fill="#22C55E"/><rect x="161" y="130" width="4" height="190" fill="#22C55E"/>
          <rect x="206" y="120" width="22" height="130" rx="4" fill="#22C55E"/><rect x="215" y="95" width="4" height="175" fill="#22C55E"/>
          <rect x="260" y="95" width="22" height="110" rx="4" fill="#31D870"/><rect x="269" y="60" width="4" height="165" fill="#31D870"/>
          <rect x="314" y="42" width="26" height="190" rx="5" fill="#31D870"/><rect x="325" y="18" width="4" height="235" fill="#31D870"/>
        </g>
        <rect width="400" height="400" fill="#000000" opacity="0.28"/>
      </svg>`
    },
    {
      id: 'diamond_hands',
      label: 'Diamond',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
        <defs>
          <linearGradient id="dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0F172A"/><stop offset="100%" stop-color="#1E1B4B"/></linearGradient>
        </defs>
        <rect width="400" height="400" fill="url(#dg)"/>
        <g opacity="0.48" transform="translate(200,205)">
          <polygon points="-95,-35 -52,-88 52,-88 95,-35 0,98" fill="#38BDF8" opacity="0.26" stroke="#7DD3FC" stroke-width="3"/>
          <polygon points="-52,-88 0,-35 52,-88" fill="#E0F2FE" opacity="0.32"/>
          <line x1="-95" y1="-35" x2="95" y2="-35" stroke="#7DD3FC" stroke-width="2.5"/>
          <line x1="-52" y1="-88" x2="-35" y2="-35" stroke="#7DD3FC" stroke-width="2"/>
          <line x1="52" y1="-88" x2="35" y2="-35" stroke="#7DD3FC" stroke-width="2"/>
          <line x1="-35" y1="-35" x2="0" y2="98" stroke="#7DD3FC" stroke-width="2"/>
          <line x1="35" y1="-35" x2="0" y2="98" stroke="#7DD3FC" stroke-width="2"/>
        </g>
        <rect width="400" height="400" fill="#000000" opacity="0.25"/>
      </svg>`
    },
    {
      id: 'phantom_grid',
      label: 'Phantom Mesh',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
        <rect width="400" height="400" fill="#120E24"/>
        <defs><pattern id="pg" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0v32" fill="none" stroke="#AB9FF2" stroke-opacity="0.14" stroke-width="1"/></pattern></defs>
        <rect width="400" height="400" fill="url(#pg)"/>
        <circle cx="200" cy="195" r="120" fill="#AB9FF2" opacity="0.12"/>
        <path d="M242 192c0-24-19-43-43-43-23 0-42 18-43 41-.6 12-1 28-1 41 0 5 6 8 10 5 5-4 11-7 18-7 9 0 13 6 22 6 10 0 16-7 24-7 4 0 7 1 10 3 2 1 6 0 6-3v-36h-3z" fill="#AB9FF2" opacity="0.24"/>
      </svg>`
    }
  ];

  function pnlBgDataUrl(id) {
    const p = PNL_BG_PRESETS.find(x => x.id === id);
    if (!p) return '';
    if (p.imgUrl) return p.imgUrl;
    if (!p.svg) return '';
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(p.svg)}`;
  }

  return {
    TOKEN_IMAGE_URLS,
    PNL_BG_PRESETS,
    phantomGhostSVG,
    avatarHTML,
    brandTokenSVG,
    earningsLogoSVG,
    sportIconSVG,
    flagSVG,
    CROWN_BADGE_SVG,
    TARGET_BADGE_SVG,
    traderAvatarSVG,
    dappIconSVG,
    nftArtSVG,
    networkIconSVG,
    sendEmptyIllustrationSVG,
    pnlBgDataUrl
  };
})();
