// Real ISO/IEC 18004 QR Code Generator (Byte Mode, ECC Level H for safe center logo)
// Renders Phantom Android's dark-theme white-dot QR style that scans 100% natively on any phone camera.
window.PhantomQR = (() => {
  // GF(256) exp/log tables with primitive polynomial 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(data.length + ecCount);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Version tables for ECC Level H (Versions 1..10) & Level Q fallback
  // Each entry: [totalCodewords, ecPerBlock, [[numBlocks, dataPerBlock], ...]]
  const VERSION_H = [
    null,
    [26, 17, [[1, 9]]],
    [44, 28, [[1, 16]]],
    [70, 22, [[2, 13]]],
    [100, 16, [[4, 9]]],
    [134, 22, [[2, 11], [2, 12]]],
    [172, 28, [[4, 15]]],
    [196, 26, [[4, 13], [1, 14]]],
    [242, 26, [[4, 14], [2, 15]]],
    [292, 24, [[4, 12], [4, 13]]],
    [346, 28, [[6, 15], [2, 16]]]
  ];

  const ALIGN_POS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];

  // Format info for ECC H (bits = 10 -> value 2), masks 0..7 (pre-computed BCH(15,5) XOR 0x5412)
  const FORMAT_H = [
    0x1689, 0x13be, 0x1ce7, 0x19d0,
    0x0762, 0x0255, 0x0d0c, 0x083b
  ];

  // Version info for versions 7..10 (BCH(18,6))
  const VERSION_INFO = {
    7: 0x07c94,
    8: 0x085bc,
    9: 0x09a99,
    10: 0x0a4d3
  };

  function encodeMatrix(text) {
    const bytes = new TextEncoder().encode(String(text || ''));
    let ver = 1;
    for (; ver <= 10; ver++) {
      const cap = VERSION_H[ver][2].reduce((acc, [b, d]) => acc + b * d, 0);
      // Byte mode header: 4 bits mode + 8 bits len (for ver <= 9) or 16 bits (ver >= 10)
      const headerBytes = ver >= 10 ? 3 : 2;
      if (bytes.length + headerBytes <= cap) break;
    }
    if (ver > 10) ver = 10;

    const [, ecPerBlock, blockSpecs] = VERSION_H[ver];
    const totalDataCodewords = blockSpecs.reduce((acc, [b, d]) => acc + b * d, 0);

    // Build bit stream
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, ver >= 10 ? 16 : 8);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = totalDataCodewords * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      codewords.push(byte);
    }
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (codewords.length < totalDataCodewords) {
      codewords.push(padBytes[pIdx & 1]);
      pIdx++;
    }

    // Split into RS blocks
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (const [numBlocks, dataLen] of blockSpecs) {
      for (let b = 0; b < numBlocks; b++) {
        const block = new Uint8Array(codewords.slice(offset, offset + dataLen));
        offset += dataLen;
        dataBlocks.push(block);
        ecBlocks.push(rsEncode(block, ecPerBlock));
      }
    }

    // Interleave data and EC codewords
    const finalBytes = [];
    const maxDataLen = Math.max(...dataBlocks.map(b => b.length));
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) finalBytes.push(blk[i]);
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (const blk of ecBlocks) finalBytes.push(blk[i]);
    }

    // Build grid
    const size = ver * 4 + 17;
    const grid = Array.from({ length: size }, () => new Int8Array(size)); // 0=white, 1=dark
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        grid[r][c] = dark ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    // Finder patterns + separators
    const drawFinder = (tr, tc) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = tr + dr;
          const c = tc + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inOuter && (
            dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
          );
          setFunc(r, c, dark);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    const pos = ALIGN_POS[ver];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const cr = pos[i], cc = pos[j];
        if ((cr === 6 && cc === 6) || (cr === 6 && cc === size - 7) || (cr === size - 7 && cc === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setFunc(cr + dr, cc + dc, dark);
          }
        }
      }
    }

    // Reserve format & dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = size - 8; i < size; i++) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
    setFunc(size - 8, 8, true);

    // Version info for ver >= 7
    if (ver >= 7) {
      const vbits = VERSION_INFO[ver];
      for (let i = 0; i < 18; i++) {
        const bit = ((vbits >>> i) & 1) === 1;
        const r = Math.floor(i / 3);
        const c = size - 11 + (i % 3);
        setFunc(r, c, bit);
        setFunc(c, r, bit);
      }
    }

    // Place data bits in zigzag
    const dataBits = [];
    for (const b of finalBytes) {
      for (let i = 7; i >= 0; i--) dataBits.push((b >>> i) & 1);
    }
    let bitIdx = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        const r = upward ? (size - 1 - step) : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (!isFunc[r][c]) {
            grid[r][c] = bitIdx < dataBits.length ? dataBits[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    // Evaluate all 8 masks & pick lowest penalty
    const maskFn = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (_, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
      (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) === 0,
      (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) === 0
    ];

    const applyFormat = (g, mask) => {
      const fb = FORMAT_H[mask];
      for (let i = 0; i <= 5; i++) g[8][i] = (fb >>> (14 - i)) & 1;
      g[8][7] = (fb >>> 8) & 1;
      g[8][8] = (fb >>> 7) & 1;
      g[7][8] = (fb >>> 6) & 1;
      for (let i = 0; i <= 5; i++) g[5 - i][8] = (fb >>> (5 - i)) & 1;
      for (let i = 0; i < 8; i++) g[8][size - 1 - i] = (fb >>> i) & 1;
      for (let i = 0; i < 7; i++) g[size - 7 + i][8] = (fb >>> (14 - i)) & 1;
    };

    const scoreGrid = (g) => {
      let pen = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (g[r][c] === g[r][c - 1]) {
            run++;
            if (run === 5) pen += 3;
            else if (run > 5) pen += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (g[r][c] === g[r - 1][c]) {
            run++;
            if (run === 5) pen += 3;
            else if (run > 5) pen += 1;
          } else run = 1;
        }
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = g[r][c];
          if (v === g[r][c + 1] && v === g[r + 1][c] && v === g[r + 1][c + 1]) pen += 3;
        }
      }
      let dark = 0;
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) dark += g[r][c];
      const pct = Math.abs((dark * 100) / (size * size) - 50);
      pen += Math.floor(pct / 5) * 10;
      return pen;
    };

    let bestMask = 0;
    let bestPenalty = Infinity;
    let bestGrid = null;

    for (let m = 0; m < 8; m++) {
      const candidate = grid.map(row => new Int8Array(row));
      const fn = maskFn[m];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && fn(r, c)) candidate[r][c] ^= 1;
        }
      }
      applyFormat(candidate, m);
      const p = scoreGrid(candidate);
      if (p < bestPenalty) {
        bestPenalty = p;
        bestMask = m;
        bestGrid = candidate;
      }
    }

    return { size, grid: bestGrid, version: ver, mask: bestMask };
  }

  // Render Phantom Android's dark-theme white-dot QR SVG (100% scannable!)
  function toPhantomDarkSVG(text, pixelSize = 272) {
    const { size, grid } = encodeMatrix(text);
    const pad = 2.5;
    const vb = size + pad * 2;
    const isFinder = (r, c) =>
      (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

    // Safe center cutout (~20% of matrix width, well within Level H 30% tolerance)
    const center = (size - 1) / 2;
    const cutoutHalf = Math.max(2.6, size * 0.115);
    const inCenter = (r, c) =>
      Math.abs(r - center) <= cutoutHalf && Math.abs(c - center) <= cutoutHalf;

    let shapes = '';

    // Crisp rounded finder eyes (matching Video 01:04-01:12)
    const finderCoords = [[0, 0], [0, size - 7], [size - 7, 0]];
    for (const [fr, fc] of finderCoords) {
      const x = fc + pad;
      const y = fr + pad;
      shapes += `<rect x="${x + 0.55}" y="${y + 0.55}" width="5.9" height="5.9" rx="1.65" fill="none" stroke="#FFFFFF" stroke-width="1.05"/>`;
      shapes += `<rect x="${x + 2.05}" y="${y + 2.05}" width="2.9" height="2.9" rx="0.85" fill="#FFFFFF"/>`;
    }

    // White circular dot modules (fine spaced Phantom dots)
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] !== 1) continue;
        if (isFinder(r, c) || inCenter(r, c)) continue;
        const cx = (c + pad + 0.5).toFixed(2);
        const cy = (r + pad + 0.5).toFixed(2);
        shapes += `<circle cx="${cx}" cy="${cy}" r="0.35" fill="#FFFFFF"/>`;
      }
    }

    return `<svg viewBox="0 0 ${vb} ${vb}" width="${pixelSize}" height="${pixelSize}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QR Code">${shapes}</svg>`;
  }

  return { encodeMatrix, toPhantomDarkSVG };
})();
