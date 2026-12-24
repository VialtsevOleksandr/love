import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const sourceConfig = JSON.parse(
  fs.readFileSync(path.join(root, 'private', 'album-source.json'), 'utf8'),
);
const processedDir = path.join(root, 'private', 'processed');
const encryptedDir = path.join(root, 'public', 'encrypted');
const imageDimsPath = path.join(processedDir, 'image-dims.json');
const imageDims = fs.existsSync(imageDimsPath)
  ? JSON.parse(fs.readFileSync(imageDimsPath, 'utf8'))
  : {};

fs.rmSync(encryptedDir, { recursive: true, force: true });
fs.mkdirSync(encryptedDir, { recursive: true });

// Normalize password to digits only (e.g. "15.10.2022" -> "15102022")
const passwordDigits = sourceConfig.password.replace(/\D/g, '');
if (passwordDigits.length !== 8) {
  throw new Error(`Expected 8-digit date password, got "${passwordDigits}"`);
}

const iterations = sourceConfig.iterations || 120000;
const salt = crypto.randomBytes(16);
const key = crypto.pbkdf2Sync(passwordDigits, salt, iterations, 32, 'sha256');

function encryptBuffer(plainBuf) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plainBuf), cipher.final()]);
  const authTag = cipher.getAuthTag(); // 16 bytes
  // Layout matches Web Crypto subtle.decrypt: [12-byte IV][ciphertext][16-byte authTag]
  return Buffer.concat([iv, ciphertext, authTag]);
}

const manifestItems = [];

for (const item of sourceConfig.items) {
  const encFile = `${item.id}.enc`;
  if (item.type === 'image') {
    const srcPath = path.join(processedDir, `${item.id}.webp`);
    const raw = fs.readFileSync(srcPath);
    fs.writeFileSync(path.join(encryptedDir, encFile), encryptBuffer(raw));
    const dims = imageDims[item.id] || { width: 1000, height: 1000 };
    manifestItems.push({
      id: item.id,
      type: 'image',
      file: encFile,
      mime: 'image/webp',
      width: dims.width,
      height: dims.height,
      location: item.location,
      displayLocation: item.displayLocation || item.location,
      date: item.date,
      dateLabel: item.dateLabel || item.date,
      caption: item.caption,
      objectPosition: item.objectPosition || 'center center',
      tilt: item.tilt ?? 0,
      tape: item.tape || 'kraft',
      stampVariant: item.stampVariant || 'circle',
      stampColor: item.stampColor || 'sepia',
    });
  } else if (item.type === 'video') {
    const srcVideo = path.join(processedDir, `${item.id}.mp4`);
    const srcPoster = path.join(processedDir, `${item.id}p.webp`);
    const posterEncFile = `${item.id}p.enc`;
    fs.writeFileSync(
      path.join(encryptedDir, encFile),
      encryptBuffer(fs.readFileSync(srcVideo)),
    );
    fs.writeFileSync(
      path.join(encryptedDir, posterEncFile),
      encryptBuffer(fs.readFileSync(srcPoster)),
    );
    manifestItems.push({
      id: item.id,
      type: 'video',
      file: encFile,
      mime: 'video/mp4',
      posterFile: posterEncFile,
      posterMime: 'image/webp',
      location: item.location,
      displayLocation: item.displayLocation || item.location,
      date: item.date,
      dateLabel: item.dateLabel || item.date,
      caption: item.caption,
      objectPosition: item.objectPosition || 'center center',
      tilt: item.tilt ?? 0,
      tape: item.tape || 'dots',
      stampVariant: item.stampVariant || 'airmail',
      stampColor: item.stampColor || 'terracotta',
    });
  }
  console.log(`Encrypted ${encFile}`);
}

const manifest = {
  version: 1,
  items: manifestItems,
};
const manifestBuf = Buffer.from(JSON.stringify(manifest), 'utf8');
fs.writeFileSync(
  path.join(encryptedDir, 'manifest.enc'),
  encryptBuffer(manifestBuf),
);

const meta = {
  version: 1,
  salt: salt.toString('base64'),
  iterations,
  count: manifestItems.length,
};
fs.writeFileSync(
  path.join(encryptedDir, 'meta.json'),
  JSON.stringify(meta, null, 2),
);

console.log(`Encrypted manifest.enc and wrote meta.json (${manifestItems.length} items)`);
