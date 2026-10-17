const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SET_CONFIGS = {
  '1': {
    file: 'set-1.jpg',
    targetHeight: 365,
    xOffset: 740,
    theme: {
      bg1: '#090717',
      bg2: '#160c2e',
      bg3: '#1e0f3e',
      glow1: '#9333ea',
      glow1Opacity: 0.45,
      glow2: '#ffd700',
      glow2Opacity: 0.28,
    }
  },
  '2': {
    file: 'set-2.jpg',
    targetHeight: 365,
    xOffset: 740,
    theme: {
      bg1: '#080816',
      bg2: '#150a26',
      bg3: '#200b2a',
      glow1: '#e11d48',
      glow1Opacity: 0.40,
      glow2: '#f59e0b',
      glow2Opacity: 0.28,
    }
  },
  '3': {
    file: 'set-3.jpg',
    targetHeight: 365,
    xOffset: 740,
    theme: {
      bg1: '#0b120c',
      bg2: '#181f0f',
      bg3: '#242612',
      glow1: '#10b981',
      glow1Opacity: 0.40,
      glow2: '#fbbf24',
      glow2Opacity: 0.32,
    }
  },
  '4': {
    file: 'set-4.jpg',
    targetHeight: 365,
    xOffset: 740,
    theme: {
      bg1: '#050c18',
      bg2: '#0d1029',
      bg3: '#170c2f',
      glow1: '#8b5cf6',
      glow1Opacity: 0.45,
      glow2: '#06b6d4',
      glow2Opacity: 0.32,
    }
  },
  '5': {
    file: 'set-5.jpg',
    targetHeight: 365,
    xOffset: 740,
    theme: {
      bg1: '#11071c',
      bg2: '#200b33',
      bg3: '#2d0f3d',
      glow1: '#ec4899',
      glow1Opacity: 0.45,
      glow2: '#f59e0b',
      glow2Opacity: 0.32,
    }
  },
  '6': {
    file: 'set-6.jpg',
    targetHeight: 365,
    xOffset: 740,
    theme: {
      bg1: '#030f1e',
      bg2: '#071f38',
      bg3: '#0b2b4d',
      glow1: '#0284c7',
      glow1Opacity: 0.50,
      glow2: '#38bdf8',
      glow2Opacity: 0.38,
    }
  },
  '7': {
    file: 'set-7.jpg',
    targetHeight: 365,
    xOffset: 740,
    theme: {
      bg1: '#061614',
      bg2: '#0b2720',
      bg3: '#10382e',
      glow1: '#10b981',
      glow1Opacity: 0.45,
      glow2: '#34d399',
      glow2Opacity: 0.35,
    }
  },
  'D23': {
    file: 'set-D23.jpg',
    targetHeight: 350,
    xOffset: 740,
    theme: {
      bg1: '#090807',
      bg2: '#161208',
      bg3: '#221a08',
      glow1: '#d97706',
      glow1Opacity: 0.50,
      glow2: '#fde047',
      glow2Opacity: 0.38,
    }
  },
  'P1': {
    file: 'set-P1.jpg',
    targetHeight: 360,
    xOffset: 740,
    isP1Feathered: true,
    theme: {
      bg1: '#070717',
      bg2: '#111029',
      bg3: '#1c153d',
      glow1: '#6366f1',
      glow1Opacity: 0.50,
      glow2: '#a855f7',
      glow2Opacity: 0.38,
    }
  }
};

async function processImage(inputPath, isP1Feathered = false) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const out = Buffer.from(data);

  if (isP1Feathered) {
    // Soft feathering around outer rectangle edges of P1
    const featherX = Math.round(W * 0.08);
    const featherY = Math.round(H * 0.08);

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let alphaFactor = 1.0;
        if (x < featherX) alphaFactor *= (x / featherX);
        if (x > W - featherX) alphaFactor *= ((W - x) / featherX);
        if (y < featherY) alphaFactor *= (y / featherY);
        if (y > H - featherY) alphaFactor *= ((H - y) / featherY);

        const idx = (y * W + x) * 4;
        out[idx + 3] = Math.round(out[idx + 3] * alphaFactor);
      }
    }
  } else {
    // BFS white background removal
    const visited = new Uint8Array(W * H);
    const queue = [];

    function isWhite(idx) {
      const r = data[idx * 4];
      const g = data[idx * 4 + 1];
      const b = data[idx * 4 + 2];
      return r > 238 && g > 238 && b > 238;
    }

    // Seed borders
    for (let x = 0; x < W; x++) {
      if (isWhite(x)) { visited[x] = 1; queue.push(x); }
      const bottom = (H - 1) * W + x;
      if (isWhite(bottom)) { visited[bottom] = 1; queue.push(bottom); }
    }
    for (let y = 0; y < H; y++) {
      const left = y * W;
      if (isWhite(left)) { visited[left] = 1; queue.push(left); }
      const right = y * W + (W - 1);
      if (isWhite(right)) { visited[right] = 1; queue.push(right); }
    }

    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      const cx = curr % W;
      const cy = Math.floor(curr / W);

      const neighbors = [
        cy > 0 ? curr - W : -1,
        cy < H - 1 ? curr + W : -1,
        cx > 0 ? curr - 1 : -1,
        cx < W - 1 ? curr + 1 : -1
      ];

      for (const n of neighbors) {
        if (n >= 0 && !visited[n] && isWhite(n)) {
          visited[n] = 1;
          queue.push(n);
        }
      }
    }

    for (let i = 0; i < W * H; i++) {
      if (visited[i]) {
        out[i * 4 + 3] = 0;
      }
    }
  }

  return await sharp(out, {
    raw: { width: W, height: H, channels: 4 }
  })
  .png()
  .toBuffer();
}

async function generateAllBanners() {
  const width = 1400;
  const height = 400;

  for (const [setId, cfg] of Object.entries(SET_CONFIGS)) {
    const inputPath = path.join(__dirname, 'temp-lorcana-banners', cfg.file);
    if (!fs.existsSync(inputPath)) continue;

    console.log(`Processing Set ${setId}...`);
    const processedImg = await processImage(inputPath, !!cfg.isP1Feathered);

    const resizedImg = await sharp(processedImg)
      .resize({ height: cfg.targetHeight, fit: 'inside' })
      .toBuffer();

    const boxMeta = await sharp(resizedImg).metadata();

    const t = cfg.theme;
    const svgBg = `
    <svg width="${width}" height="${height}">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${t.bg1}"/>
          <stop offset="25%" stop-color="${t.bg2}"/>
          <stop offset="50%" stop-color="${t.bg3}"/>
          <stop offset="75%" stop-color="${t.bg2}"/>
          <stop offset="100%" stop-color="${t.bg1}"/>
        </linearGradient>
        <radialGradient id="mainGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${t.glow1}" stop-opacity="${t.glow1Opacity}"/>
          <stop offset="50%" stop-color="${t.glow1}" stop-opacity="${t.glow1Opacity * 0.4}"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="accentAura" cx="50%" cy="46%" r="35%">
          <stop offset="0%" stop-color="${t.glow2}" stop-opacity="${t.glow2Opacity}"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
      <ellipse cx="${cfg.xOffset}" cy="200" rx="440" ry="200" fill="url(#mainGlow)"/>
      <circle cx="${cfg.xOffset}" cy="185" r="230" fill="url(#accentAura)"/>
    </svg>`;

    const leftPos = Math.round(cfg.xOffset - (boxMeta.width / 2));
    const topPos = Math.round((height - boxMeta.height) / 2);

    const outBannerPath = path.join(__dirname, 'src', 'assets', `lorcana-banner-${setId}.jpg`);
    await sharp(Buffer.from(svgBg))
      .composite([
        {
          input: resizedImg,
          top: topPos,
          left: leftPos
        }
      ])
      .jpeg({ quality: 93 })
      .toFile(outBannerPath);

    console.log(`✓ Saved ${outBannerPath}`);
  }

  console.log('Finished updating Lorcana banners!');
}

generateAllBanners();
