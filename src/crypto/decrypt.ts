import type { AlbumManifest, AlbumMeta } from '../types/album';

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function deriveKey(
  dateDigits: string,
  saltBase64: string,
  iterations: number,
): Promise<CryptoKey> {
  const normalized = dateDigits.replace(/\D/g, '');
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(normalized),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  );

  const salt = base64ToBytes(saltBase64);
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  );
}

export async function decryptBuffer(
  key: CryptoKey,
  encrypted: ArrayBuffer,
): Promise<ArrayBuffer> {
  if (encrypted.byteLength < 29) {
    throw new Error('Encrypted payload is too short');
  }
  const bytes = new Uint8Array(encrypted);
  const iv = bytes.slice(0, 12);
  const ciphertextAndTag = bytes.slice(12);
  return crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertextAndTag,
  );
}

export async function unlockAlbum(
  dateDigits: string,
): Promise<{ key: CryptoKey; manifest: AlbumManifest }> {
  const [metaRes, manifestRes] = await Promise.all([
    fetch('./encrypted/meta.json', { cache: 'no-store' }),
    fetch('./encrypted/manifest.enc', { cache: 'no-store' }),
  ]);

  if (!metaRes.ok || !manifestRes.ok) {
    throw new Error('Не вдалося завантажити дані альбому');
  }

  const meta = (await metaRes.json()) as AlbumMeta;
  const manifestEnc = await manifestRes.arrayBuffer();
  const key = await deriveKey(dateDigits, meta.salt, meta.iterations);
  const decrypted = await decryptBuffer(key, manifestEnc);
  const json = new TextDecoder('utf-8').decode(decrypted);
  const manifest = JSON.parse(json) as AlbumManifest;

  return { key, manifest };
}

const urlCache = new Map<string, string>();
const inflightCache = new Map<string, Promise<string>>();

export async function loadMediaUrl(
  key: CryptoKey,
  file: string,
  mime: string,
): Promise<string> {
  const existing = urlCache.get(file);
  if (existing) return existing;

  const inflight = inflightCache.get(file);
  if (inflight) return inflight;

  const promise = (async () => {
    const res = await fetch(`./encrypted/${file}`);
    if (!res.ok) {
      throw new Error(`Failed to fetch media ${file}`);
    }
    const encrypted = await res.arrayBuffer();
    const decrypted = await decryptBuffer(key, encrypted);
    const blob = new Blob([decrypted], { type: mime });
    const objectUrl = URL.createObjectURL(blob);
    // Warm the browser's image decoder cache so page turns don't flash blank
    if (mime.startsWith('image/')) {
      const img = new Image();
      img.src = objectUrl;
      void img.decode?.().catch(() => {});
    }
    urlCache.set(file, objectUrl);
    inflightCache.delete(file);
    return objectUrl;
  })().catch((err) => {
    inflightCache.delete(file);
    throw err;
  });

  inflightCache.set(file, promise);
  return promise;
}

export function clearMediaCache(): void {
  for (const url of urlCache.values()) {
    URL.revokeObjectURL(url);
  }
  urlCache.clear();
  inflightCache.clear();
}
