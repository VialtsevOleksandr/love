import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const sourceConfig = JSON.parse(
  fs.readFileSync(path.join(root, 'private', 'album-source.json'), 'utf8'),
);
const outDir = path.join(root, 'private', 'processed');
fs.mkdirSync(outDir, { recursive: true });

if (!ffmpegPath) {
  throw new Error('ffmpeg-static binary path not found');
}

for (const item of sourceConfig.items) {
  if (item.type !== 'video') continue;
  const inputPath = path.join(root, 'photos', item.source);
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Missing video: ${inputPath}`);
  }

  const outVideo = path.join(outDir, `${item.id}.mp4`);
  const outPosterJpg = path.join(outDir, `${item.id}p.jpg`);
  const outPosterWebp = path.join(outDir, `${item.id}p.webp`);

  console.log(`Compressing ${item.source} for iOS Safari -> ${item.id}.mp4`);
  execFileSync(
    ffmpegPath,
    [
      '-y',
      '-i',
      inputPath,
      '-vf',
      "scale='min(720,iw)':-2",
      '-c:v',
      'libx264',
      '-profile:v',
      'main',
      '-level',
      '3.1',
      '-preset',
      'medium',
      '-crf',
      '27',
      '-pix_fmt',
      'yuv420p',
      '-tag:v',
      'avc1',
      '-c:a',
      'aac',
      '-b:a',
      '96k',
      '-ac',
      '2',
      '-movflags',
      '+faststart',
      outVideo,
    ],
    { stdio: 'inherit' },
  );

  console.log(`Extracting poster frame -> ${item.id}p.jpg`);
  execFileSync(
    ffmpegPath,
    [
      '-y',
      '-ss',
      '0.5',
      '-i',
      outVideo,
      '-frames:v',
      '1',
      '-q:v',
      '3',
      outPosterJpg,
    ],
    { stdio: 'inherit' },
  );

  // Convert poster JPG to WebP using Python Pillow
  execFileSync(
    'python',
    [
      '-c',
      `from PIL import Image; im = Image.open(r'${outPosterJpg}').convert('RGB'); im.save(r'${outPosterWebp}', format='WEBP', quality=86, method=6)`,
    ],
    { stdio: 'inherit' },
  );
  fs.unlinkSync(outPosterJpg);

  const mb = (fs.statSync(outVideo).size / (1024 * 1024)).toFixed(2);
  const pkb = (fs.statSync(outPosterWebp).size / 1024).toFixed(1);
  console.log(`Done: ${item.id}.mp4 (${mb} MB), ${item.id}p.webp (${pkb} KB)`);
}
