const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const LOGO_DIR = path.join(__dirname, 'src', 'assets', 'logos');
const ASSETS_DIR = path.join(__dirname, 'src', 'assets');
const DIST_ASSETS_DIR = path.join(__dirname, 'dist', 'assets');

/**
 * Supprime le fond blanc/clair par inondation (BFS) depuis les 4 bords
 */
async function removeWhiteBg(inputPath, threshold = 236) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const out = Buffer.from(data);
  const visited = new Uint8Array(W * H);
  const queue = [];

  function isBg(idx) {
    const r = data[idx * 4];
    const g = data[idx * 4 + 1];
    const b = data[idx * 4 + 2];
    return r >= threshold && g >= threshold && b >= threshold;
  }

  // Bords supérieur et inférieur
  for (let x = 0; x < W; x++) {
    if (isBg(x)) { visited[x] = 1; queue.push(x); }
    const bot = (H - 1) * W + x;
    if (isBg(bot)) { visited[bot] = 1; queue.push(bot); }
  }
  // Bords gauche et droit
  for (let y = 0; y < H; y++) {
    const l = y * W;
    if (isBg(l)) { visited[l] = 1; queue.push(l); }
    const r = y * W + (W - 1);
    if (isBg(r)) { visited[r] = 1; queue.push(r); }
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
      if (n >= 0 && !visited[n] && isBg(n)) {
        visited[n] = 1;
        queue.push(n);
      }
    }
  }

  // Rendre transparents les pixels visités + adoucissement léger
  for (let i = 0; i < W * H; i++) {
    if (visited[i]) {
      out[i * 4 + 3] = 0;
    }
  }

  return await sharp(out, {
    raw: { width: W, height: H, channels: 4 }
  }).png().toBuffer();
}

/**
 * Adoucit les bords externes d'une image rectangulaire (ex: booster pack LEDE)
 */
async function featherEdges(inputPath, featherPercent = 0.05) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const out = Buffer.from(data);
  const fx = Math.round(W * featherPercent);
  const fy = Math.round(H * featherPercent);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let factor = 1.0;
      if (x < fx) factor *= (x / fx);
      if (x > W - fx) factor *= ((W - x) / fx);
      if (y < fy) factor *= (y / fy);
      if (y > H - fy) factor *= ((H - y) / fy);

      const idx = (y * W + x) * 4;
      out[idx + 3] = Math.round(out[idx + 3] * factor);
    }
  }

  return await sharp(out, {
    raw: { width: W, height: H, channels: 4 }
  }).png().toBuffer();
}

const SET_CONFIGS = {
  'MP24': {
    file: 'mp24.png',
    type: 'whiteBg',
    threshold: 242,
    targetHeight: 330,
    xOffset: 750,
    yOffset: 200,
    theme: {
      bg1: '#050c18',
      bg2: '#0b1a36',
      bg3: '#132850',
      glow1: '#38bdf8',
      glow1Opacity: 0.55,
      glow2: '#fbbf24',
      glow2Opacity: 0.32
    }
  },
  'MP21': {
    file: 'mp21.png',
    type: 'whiteBg',
    threshold: 240,
    targetHeight: 330,
    xOffset: 750,
    yOffset: 200,
    theme: {
      bg1: '#120904',
      bg2: '#241207',
      bg3: '#361b0a',
      glow1: '#ffb703',
      glow1Opacity: 0.58,
      glow2: '#f59e0b',
      glow2Opacity: 0.40
    }
  },
  'RA02': {
    file: 'ra02.png',
    type: 'bannerCover',
    theme: {
      bg1: '#080c16',
      bg2: '#0f1728',
      bg3: '#18243c',
      glow1: '#38bdf8',
      glow1Opacity: 0.40,
      glow2: '#a78bfa',
      glow2Opacity: 0.35
    }
  },
  'LEDE': {
    file: 'lede.png',
    type: 'feathered',
    featherPercent: 0.04,
    targetHeight: 350,
    xOffset: 750,
    yOffset: 200,
    theme: {
      bg1: '#140404',
      bg2: '#260807',
      bg3: '#380c09',
      glow1: '#ef4444',
      glow1Opacity: 0.58,
      glow2: '#f97316',
      glow2Opacity: 0.42
    }
  },
  'SDLI': {
    file: 'SDLI.webp',
    type: 'panoramicComposite',
    cropBbox: { left: 78, top: 219, width: 814, height: 322 },
    logoCrop: { left: 274, top: 181, width: 272, height: 135 },
    logoWidth: 310,
    logoTop: 112,
    theme: {
      bg1: '#040b16',
      bg2: '#081424',
      bg3: '#0c1e34'
    }
  },
  'SDFC': {
    file: 'sdfc.png',
    type: 'whiteBg',
    threshold: 215,
    targetHeight: 345,
    xOffset: 750,
    yOffset: 200,
    theme: {
      bg1: '#040f1a',
      bg2: '#081f33',
      bg3: '#0d2e4c',
      glow1: '#22d3ee',
      glow1Opacity: 0.60,
      glow2: '#06b6d4',
      glow2Opacity: 0.42
    }
  },
  'YGLD': {
    file: 'ygld.png',
    type: 'whiteBg',
    threshold: 220,
    targetHeight: 320,
    xOffset: 750,
    yOffset: 200,
    theme: {
      bg1: '#10051e',
      bg2: '#1f0b38',
      bg3: '#2f1052',
      glow1: '#fbbf24',
      glow1Opacity: 0.60,
      glow2: '#c084fc',
      glow2Opacity: 0.38
    }
  },
  'MP25': {
    file: 'mp25.png',
    type: 'whiteBg',
    threshold: 240,
    targetHeight: 330,
    xOffset: 750,
    yOffset: 200,
    theme: {
      bg1: '#031310',
      bg2: '#06241f',
      bg3: '#0a362f',
      glow1: '#10b981',
      glow1Opacity: 0.55,
      glow2: '#2dd4bf',
      glow2Opacity: 0.40
    }
  }
};

async function buildAllBanners() {
  const width = 1400;
  const height = 400;

  for (const [code, cfg] of Object.entries(SET_CONFIGS)) {
    const inputPath = path.join(LOGO_DIR, cfg.file);
    if (!fs.existsSync(inputPath)) {
      console.warn(`File not found: ${inputPath}`);
      continue;
    }

    console.log(`Processing banner for ${code} with logo ${cfg.file}...`);
    const t = cfg.theme;

    if (cfg.type === 'bannerCover') {
      let srcImg = sharp(inputPath);
      if (cfg.cropBbox) {
        srcImg = srcImg.extract(cfg.cropBbox);
      }
      const resized = await srcImg
        .resize(width, height, { fit: 'cover', position: cfg.coverPosition || 'center' })
        .toBuffer();

      const fadeColor = t.fadeColor || '#080c16';
      const glowColor = t.glow || null;

      const svgOverlay = `
      <svg width="${width}" height="${height}">
        <defs>
          <linearGradient id="edgeFade" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${fadeColor}" stop-opacity="0.94"/>
            <stop offset="26%" stop-color="${fadeColor}" stop-opacity="0.78"/>
            <stop offset="45%" stop-color="${fadeColor}" stop-opacity="0.14"/>
            <stop offset="75%" stop-color="${fadeColor}" stop-opacity="0.10"/>
            <stop offset="92%" stop-color="${fadeColor}" stop-opacity="0.75"/>
            <stop offset="100%" stop-color="${fadeColor}" stop-opacity="0.94"/>
          </linearGradient>
          ${glowColor ? `
          <radialGradient id="bannerGlow" cx="68%" cy="45%" r="42%">
            <stop offset="0%" stop-color="${glowColor}" stop-opacity="0.22"/>
            <stop offset="60%" stop-color="${glowColor}" stop-opacity="0.04"/>
            <stop offset="100%" stop-color="${glowColor}" stop-opacity="0"/>
          </radialGradient>` : ''}
        </defs>
        ${glowColor ? `<rect width="${width}" height="${height}" fill="url(#bannerGlow)"/>` : ''}
        <rect width="${width}" height="${height}" fill="url(#edgeFade)"/>
      </svg>`;

      const outBannerPath = path.join(ASSETS_DIR, `ygo-banner-${code}.jpg`);
      await sharp(resized)
        .composite([{ input: Buffer.from(svgOverlay), top: 0, left: 0 }])
        .jpeg({ quality: 93 })
        .toFile(outBannerPath);

      console.log(`✓ Created ${outBannerPath}`);
      continue;
    }

    if (cfg.type === 'panoramicComposite') {
      const rawArt = await sharp(inputPath).extract(cfg.cropBbox).toBuffer();

      // Arrière-plan panoramique haute définition couvrant toute la bannière
      const scaledH = Math.round(cfg.cropBbox.height * (width / cfg.cropBbox.width));
      const bgCover = await sharp(rawArt)
        .resize(width, scaledH, { kernel: 'lanczos3' })
        .extract({ left: 0, top: 38, width: width, height: height })
        .sharpen({ sigma: 1.15, m1: 1.35, m2: 2.2 })
        .toBuffer();

      // Extraction du logo officiel intégral
      const rawLogo = await sharp(rawArt).extract(cfg.logoCrop).toBuffer();
      const targetLogoW = cfg.logoWidth || 310;
      const targetLogoH = Math.round(targetLogoW * (cfg.logoCrop.height / cfg.logoCrop.width));

      const resizedLogo = await sharp(rawLogo)
        .resize(targetLogoW, targetLogoH, { kernel: 'lanczos3' })
        .sharpen({ sigma: 1.25, m1: 1.45, m2: 2.5 })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const lW = resizedLogo.info.width;
      const lH = resizedLogo.info.height;
      const lData = Buffer.from(resizedLogo.data);

      // Adoucissement doux des bords du logo pour une incrustation parfaite
      for (let y = 0; y < lH; y++) {
        for (let x = 0; x < lW; x++) {
          let factor = 1.0;
          const fx = 18;
          const fy = 12;
          if (x < fx) factor *= (x / fx);
          if (x > lW - fx) factor *= ((lW - x) / fx);
          if (y < fy) factor *= (y / fy);
          if (y > lH - fy) factor *= ((lH - y) / fy);

          factor = factor * factor * (3 - 2 * factor);

          const idx = (y * lW + x) * 4;
          lData[idx + 3] = Math.round(lData[idx + 3] * factor);
        }
      }

      const featheredLogo = await sharp(lData, {
        raw: { width: lW, height: lH, channels: 4 }
      }).png().toBuffer();

      const logoLeft = Math.round((width - lW) / 2);
      const logoTop = cfg.logoTop || 115;

      const svgOverlay = `
      <svg width="${width}" height="${height}">
        <defs>
          <linearGradient id="edgeFade" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#040b16" stop-opacity="0.94"/>
            <stop offset="22%" stop-color="#040b16" stop-opacity="0.72"/>
            <stop offset="38%" stop-color="#040b16" stop-opacity="0.10"/>
            <stop offset="62%" stop-color="#040b16" stop-opacity="0.05"/>
            <stop offset="78%" stop-color="#040b16" stop-opacity="0.65"/>
            <stop offset="100%" stop-color="#040b16" stop-opacity="0.94"/>
          </linearGradient>

          <radialGradient id="logoHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffd700" stop-opacity="0.45"/>
            <stop offset="50%" stop-color="#f59e0b" stop-opacity="0.20"/>
            <stop offset="85%" stop-color="#b45309" stop-opacity="0.05"/>
            <stop offset="100%" stop-color="#040b16" stop-opacity="0"/>
          </radialGradient>

          <radialGradient id="spikeHider" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#040b16" stop-opacity="1.0"/>
            <stop offset="55%" stop-color="#040b16" stop-opacity="0.98"/>
            <stop offset="80%" stop-color="#040b16" stop-opacity="0.75"/>
            <stop offset="100%" stop-color="#040b16" stop-opacity="0"/>
          </radialGradient>

          <linearGradient id="bottomBorder" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#040b16" stop-opacity="0"/>
            <stop offset="70%" stop-color="#040b16" stop-opacity="0.5"/>
            <stop offset="100%" stop-color="#040b16" stop-opacity="0.95"/>
          </linearGradient>
        </defs>

        <ellipse cx="${width/2}" cy="${logoTop + lH/2}" rx="${targetLogoW * 0.75}" ry="${targetLogoH * 0.75}" fill="url(#logoHalo)"/>
        <ellipse cx="${width/2}" cy="335" rx="240" ry="65" fill="url(#spikeHider)"/>
        <rect width="${width}" height="${height}" fill="url(#bottomBorder)"/>
        <rect width="${width}" height="${height}" fill="url(#edgeFade)"/>
      </svg>`;

      const outBannerPath = path.join(ASSETS_DIR, `ygo-banner-${code}.jpg`);
      await sharp(bgCover)
        .composite([
          { input: Buffer.from(svgOverlay), left: 0, top: 0 },
          { input: featheredLogo, left: logoLeft, top: logoTop }
        ])
        .jpeg({ quality: 96 })
        .toFile(outBannerPath);

      console.log(`✓ Created ${outBannerPath} (full-bleed panoramic with 100% visible intact logo)`);
      continue;
    }

    // Traitement de l'image (détourage ou adoucissement)
    let processedImgBuffer;
    if (cfg.type === 'whiteBg') {
      processedImgBuffer = await removeWhiteBg(inputPath, cfg.threshold);
    } else {
      processedImgBuffer = await featherEdges(inputPath, cfg.featherPercent);
    }

    // Redimensionnement de l'élément visuel
    const resizedLogo = await sharp(processedImgBuffer)
      .resize({ height: cfg.targetHeight, fit: 'inside' })
      .toBuffer();

    const logoMeta = await sharp(resizedLogo).metadata();

    // Création du fond avec dégradé et auras lumineuses coordonnées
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
          <stop offset="50%" stop-color="${t.glow1}" stop-opacity="${t.glow1Opacity * 0.38}"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="accentAura" cx="50%" cy="48%" r="38%">
          <stop offset="0%" stop-color="${t.glow2}" stop-opacity="${t.glow2Opacity}"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
      <ellipse cx="${cfg.xOffset}" cy="${cfg.yOffset}" rx="460" ry="195" fill="url(#mainGlow)"/>
      <circle cx="${cfg.xOffset}" cy="${cfg.yOffset - 10}" r="220" fill="url(#accentAura)"/>
    </svg>`;

    const leftPos = Math.round(cfg.xOffset - (logoMeta.width / 2));
    const topPos = Math.round((height - logoMeta.height) / 2);

    const outBannerPath = path.join(ASSETS_DIR, `ygo-banner-${code}.jpg`);
    await sharp(Buffer.from(svgBg))
      .composite([
        {
          input: resizedLogo,
          top: topPos,
          left: leftPos
        }
      ])
      .jpeg({ quality: 93 })
      .toFile(outBannerPath);

    console.log(`✓ Created ${outBannerPath}`);
  }

  console.log('\nAll 8 banners generated successfully with user-provided logos!');
}

buildAllBanners().catch(console.error);
