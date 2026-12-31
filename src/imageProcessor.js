const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const sharp = require('sharp');
const { isSupabaseConfigured, uploadToSupabaseStorage } = require('./supabaseClient');

const UPLOADS_ROOT = process.env.VERCEL
  ? path.join('/tmp', 'okanagan-connect-uploads')
  : path.join(__dirname, '..', 'public', 'uploads');

for (const dir of ['logos', 'covers', 'gallery', 'promos']) {
  fs.mkdirSync(path.join(UPLOADS_ROOT, dir), { recursive: true });
}

function makeId(prefix = 'img') {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
}

/**
 * Checks whether an image is virtually blank (e.g. solid white or single-color frame).
 */
async function assertNotBlankImage(buffer) {
  const stats = await sharp(buffer).stats();
  const maxStdev = Math.max(...stats.channels.slice(0, 3).map((c) => c.stdev || 0));
  if (maxStdev < 1.5) {
    throw new Error(
      'Uploaded image appears completely blank or solid white. Please upload a valid logo or photo.'
    );
  }
}

/**
 * Persists a Sharp-optimized WebP buffer either to Supabase Storage (permanent CDN URL)
 * or to local disk when Supabase is not configured.
 */
async function persistWebp(folder, filename, buffer) {
  if (isSupabaseConfigured()) {
    const publicUrl = await uploadToSupabaseStorage(`${folder}/${filename}`, buffer, 'image/webp');
    return publicUrl;
  }
  const targetPath = path.join(UPLOADS_ROOT, folder, filename);
  fs.writeFileSync(targetPath, buffer);
  return `/uploads/${folder}/${filename}`;
}

/**
 * Automatically resizes, trims/crops, and optimizes business images into WebP.
 * Presets:
 *  - logo: auto-trim whitespace + uniform 400x400 square with clean padding
 *  - cover: 16:9 hero (1600x900) + 16:9 card thumbnail (800x450), optional crop box
 *  - gallery: max 1600px wide + 4:3 thumbnail (640x480)
 *  - promo: dedicated promotional flyer (max 1200px wide, preserves aspect ratio)
 */
async function processImage(buffer, preset = 'cover', options = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('Empty image buffer');
  }

  const originalBytes = buffer.length;
  const baseImage = sharp(buffer, { failOn: 'none' }).rotate();
  const metadata = await baseImage.metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error('Unsupported or corrupted image file.');
  }

  if (!options.allowBlank) {
    await assertNotBlankImage(buffer);
  }

  const originalWidth = metadata.width;
  const originalHeight = metadata.height;

  if (preset === 'logo') {
    const filename = `${makeId('logo')}.webp`;

    let workingBuffer = await sharp(buffer, { failOn: 'none' })
      .rotate()
      .ensureAlpha()
      .png()
      .toBuffer();

    try {
      const trimmed = await sharp(workingBuffer)
        .trim({ threshold: 16 })
        .toBuffer({ resolveWithObject: true });
      if (trimmed.info.width >= 24 && trimmed.info.height >= 24) {
        workingBuffer = trimmed.data;
      }
    } catch {
      // Keep original if trim cannot find a uniform border
    }

    const resizedInner = await sharp(workingBuffer)
      .resize(352, 352, {
        fit: 'inside',
        withoutEnlargement: false,
        kernel: sharp.kernel.lanczos3,
      })
      .toBuffer();

    const { data: outBuf, info: outInfo } = await sharp({
      create: {
        width: 400,
        height: 400,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 0 },
      },
    })
      .composite([{ input: resizedInner, gravity: 'centre' }])
      .webp({ quality: 90, alphaQuality: 95 })
      .toBuffer({ resolveWithObject: true });

    const url = await persistWebp('logos', filename, outBuf);
    const savingsPercent = Math.max(
      0,
      Math.round((1 - outInfo.size / Math.max(originalBytes, 1)) * 100)
    );

    return {
      preset: 'logo',
      url,
      thumbUrl: url,
      originalWidth,
      originalHeight,
      originalBytes,
      width: outInfo.width,
      height: outInfo.height,
      bytes: outInfo.size,
      savingsPercent,
      storage: isSupabaseConfigured() ? 'supabase' : 'local',
      summary: `Auto-trimmed & resized ${originalWidth}×${originalHeight} → ${outInfo.width}×${outInfo.height} WebP (${formatBytes(outInfo.size)})`,
    };
  }

  if (preset === 'cover') {
    const id = makeId('cover');
    const heroFile = `${id}-1600x900.webp`;
    const thumbFile = `${id}-800x450.webp`;

    let pipeline = sharp(buffer, { failOn: 'none' }).rotate();

    if (
      options.crop &&
      typeof options.crop.x === 'number' &&
      typeof options.crop.y === 'number' &&
      typeof options.crop.width === 'number' &&
      typeof options.crop.height === 'number'
    ) {
      const orientedMeta = await sharp(buffer, { failOn: 'none' }).rotate().metadata();
      const w = orientedMeta.width || originalWidth;
      const h = orientedMeta.height || originalHeight;
      const left = Math.max(0, Math.min(w - 1, Math.round(options.crop.x * w)));
      const top = Math.max(0, Math.min(h - 1, Math.round(options.crop.y * h)));
      const width = Math.max(16, Math.min(w - left, Math.round(options.crop.width * w)));
      const height = Math.max(16, Math.min(h - top, Math.round(options.crop.height * h)));
      pipeline = pipeline.extract({ left, top, width, height });
    }

    const croppedBuffer = await pipeline.toBuffer();

    const [{ data: heroBuf, info: heroInfo }, { data: thumbBuf }] = await Promise.all([
      sharp(croppedBuffer)
        .resize(1600, 900, { fit: 'cover', position: 'attention' })
        .webp({ quality: 84 })
        .toBuffer({ resolveWithObject: true }),
      sharp(croppedBuffer)
        .resize(800, 450, { fit: 'cover', position: 'attention' })
        .webp({ quality: 82 })
        .toBuffer({ resolveWithObject: true }),
    ]);

    const [url, thumbUrl] = await Promise.all([
      persistWebp('covers', heroFile, heroBuf),
      persistWebp('covers', thumbFile, thumbBuf),
    ]);

    const savingsPercent = Math.max(
      0,
      Math.round((1 - heroInfo.size / Math.max(originalBytes, 1)) * 100)
    );

    return {
      preset: 'cover',
      url,
      thumbUrl,
      originalWidth,
      originalHeight,
      originalBytes,
      width: heroInfo.width,
      height: heroInfo.height,
      bytes: heroInfo.size,
      savingsPercent,
      storage: isSupabaseConfigured() ? 'supabase' : 'local',
      summary: `Auto-resized 16:9 cover ${originalWidth}×${originalHeight} → 1600×900 + 800×450 WebP (${formatBytes(heroInfo.size)})`,
    };
  }

  if (preset === 'gallery') {
    const id = makeId('gallery');
    const fullFile = `${id}-full.webp`;
    const thumbFile = `${id}-thumb.webp`;

    const [{ data: fullBuf, info: fullInfo }, { data: thumbBuf }] = await Promise.all([
      sharp(buffer, { failOn: 'none' })
        .rotate()
        .resize(1600, 1200, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer({ resolveWithObject: true }),
      sharp(buffer, { failOn: 'none' })
        .rotate()
        .resize(640, 480, { fit: 'cover', position: 'attention' })
        .webp({ quality: 80 })
        .toBuffer({ resolveWithObject: true }),
    ]);

    const [url, thumbUrl] = await Promise.all([
      persistWebp('gallery', fullFile, fullBuf),
      persistWebp('gallery', thumbFile, thumbBuf),
    ]);

    const savingsPercent = Math.max(
      0,
      Math.round((1 - fullInfo.size / Math.max(originalBytes, 1)) * 100)
    );

    return {
      preset: 'gallery',
      url,
      thumbUrl,
      originalWidth,
      originalHeight,
      originalBytes,
      width: fullInfo.width,
      height: fullInfo.height,
      bytes: fullInfo.size,
      savingsPercent,
      storage: isSupabaseConfigured() ? 'supabase' : 'local',
      summary: `Auto-resized gallery ${originalWidth}×${originalHeight} → ${fullInfo.width}×${fullInfo.height} + 4:3 thumb (${formatBytes(fullInfo.size)})`,
    };
  }

  const promoFile = `${makeId('promo')}.webp`;
  const { data: promoBuf, info: promoInfo } = await sharp(buffer, { failOn: 'none' })
    .rotate()
    .resize(1200, 1600, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer({ resolveWithObject: true });

  const url = await persistWebp('promos', promoFile, promoBuf);
  const savingsPercent = Math.max(
    0,
    Math.round((1 - promoInfo.size / Math.max(originalBytes, 1)) * 100)
  );

  return {
    preset: 'promo',
    url,
    thumbUrl: url,
    originalWidth,
    originalHeight,
    originalBytes,
    width: promoInfo.width,
    height: promoInfo.height,
    bytes: promoInfo.size,
    savingsPercent,
    storage: isSupabaseConfigured() ? 'supabase' : 'local',
    summary: `Auto-optimized promo flyer ${originalWidth}×${originalHeight} → ${promoInfo.width}×${promoInfo.height} WebP (${formatBytes(promoInfo.size)})`,
  };
}

async function createSeedLogo(initials, bgHex, accentHex, subtitle = '') {
  const safeInit = String(initials).slice(0, 3).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500" viewBox="0 0 500 500">
    <rect width="500" height="500" rx="84" fill="${bgHex}"/>
    <rect x="28" y="28" width="444" height="444" rx="64" fill="none" stroke="${accentHex}" stroke-width="10" opacity="0.65"/>
    <text x="250" y="${subtitle ? '248' : '285'}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="146" fill="#ffffff" letter-spacing="4">${safeInit}</text>
    ${subtitle ? `<text x="250" y="340" text-anchor="middle" font-family="Arial, sans-serif" font-weight="600" font-size="38" fill="${accentHex}" letter-spacing="5">${subtitle.toUpperCase()}</text>` : ''}
  </svg>`;
  return processImage(Buffer.from(svg), 'logo', { allowBlank: true });
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

module.exports = {
  processImage,
  createSeedLogo,
  formatBytes,
  UPLOADS_ROOT,
};
