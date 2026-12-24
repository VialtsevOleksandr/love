import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { BokehBackground } from './components/BokehBackground';
import { AlbumCover } from './components/AlbumCover';
import { PageFlipBook } from './components/PageFlipBook';
import { PhotoLightbox } from './components/PhotoLightbox';
import { PerfOverlay } from './components/PerfOverlay';
import { DEBUG_ENABLED } from './utils/perfDebug';
import { clearMediaCache, loadMediaUrl, unlockAlbum } from './crypto/decrypt';
import { soundEngine } from './audio/soundEngine';
import type { AlbumItem } from './types/album';

type Stage = 'locked' | 'opening' | 'open';

export const App: React.FC = () => {
  const [stage, setStage] = useState<Stage>('locked');
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [muted, setMuted] = useState(false);
  const [videoMuted, setVideoMuted] = useState(true);
  const [items, setItems] = useState<AlbumItem[]>([]);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const [posterUrls, setPosterUrls] = useState<Record<string, string>>({});
  const [inspectedItem, setInspectedItem] = useState<AlbumItem | null>(null);
  const keyRef = useRef<CryptoKey | null>(null);
  const openTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      soundEngine.dispose();
      clearMediaCache();
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  const prefetchRange = useCallback(
    (centerIndex: number, list: AlbumItem[]) => {
      const cryptoKey = keyRef.current;
      if (!cryptoKey) return;

      const indices = [
        centerIndex,
        centerIndex + 1,
        centerIndex - 1,
        centerIndex + 2,
      ].filter((i) => i >= 0 && i < list.length);

      for (const idx of indices) {
        const it = list[idx];
        if (!it) continue;

        if (it.posterFile && !posterUrls[it.id]) {
          void loadMediaUrl(
            cryptoKey,
            it.posterFile,
            it.posterMime || 'image/webp',
          )
            .then((url) => {
              setPosterUrls((prev) => (prev[it.id] ? prev : { ...prev, [it.id]: url }));
            })
            .catch(() => {});
        }

        if (!mediaUrls[it.id]) {
          void loadMediaUrl(cryptoKey, it.file, it.mime)
            .then((url) => {
              setMediaUrls((prev) => (prev[it.id] ? prev : { ...prev, [it.id]: url }));
            })
            .catch(() => {});
        }
      }
    },
    [mediaUrls, posterUrls],
  );

  const handleAttemptUnlock = useCallback(
    async (dateDigits: string): Promise<boolean> => {
      // CRITICAL for iOS Safari: unlock Web Audio SYNCHRONOUSLY before any await!
      soundEngine.primeOnGesture();
      setUnlocking(true);
      setError(null);

      try {
        const { key, manifest } = await unlockAlbum(dateDigits);
        keyRef.current = key;
        setItems(manifest.items);

        // Tactile latch click + start soothing felt-piano instrumental
        soundEngine.playLockClick();
        soundEngine.startMusic();
        setStage('opening');

        // Start decrypting first pages immediately while cover opens
        prefetchRange(0, manifest.items);

        openTimerRef.current = window.setTimeout(() => {
          setStage('open');
        }, 780);
        return true;
      } catch {
        setError('Спробуй ще раз, це не та дата ✨');
        setShakeKey((k) => k + 1);
        setUnlocking(false);
        return false;
      }
    },
    [prefetchRange],
  );

  const handlePageChange = useCallback(
    (index: number) => {
      if (items.length === 0) return;
      prefetchRange(index, items);
      // Re-mute video & restore music volume whenever leaving the video page
      const current = items[index];
      if (!current || current.type !== 'video') {
        setVideoMuted(true);
        soundEngine.duck(false);
      }
    },
    [items, prefetchRange],
  );

  const handleToggleMusic = () => {
    const nowMuted = soundEngine.toggleMute();
    setMuted(nowMuted);
  };

  const handleToggleVideoMute = () => {
    setVideoMuted((prev) => {
      const next = !prev;
      soundEngine.duck(!next);
      return next;
    });
  };

  const handleCandleBlown = useCallback(() => {
    soundEngine.playCandleBlow();
  }, []);

  return (
    <div
      className="app-shell relative flex w-full flex-col items-center justify-between overflow-hidden"
      style={{
        paddingTop: 'max(10px, env(safe-area-inset-top))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <BokehBackground />

      {/* Minimal top floating audio toggle bar */}
      <header className="relative z-50 flex w-full max-w-[420px] items-center justify-end px-4 pt-1">
        {stage === 'open' && (
          <button
            type="button"
            onClick={handleToggleMusic}
            aria-label={muted ? 'Увімкнути музику' : 'Вимкнути музику'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e6c88e]/40 bg-[#2d1e15]/75 text-[#f5e0b4] shadow-lg backdrop-blur-md transition active:scale-90"
          >
            {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
          </button>
        )}
      </header>

      {/* Main stage */}
      <main className="relative z-20 flex w-full flex-1 items-center justify-center overflow-hidden">
        {stage !== 'open' ? (
          <AlbumCover
            onAttemptUnlock={handleAttemptUnlock}
            unlocking={unlocking}
            error={error}
            shakeKey={shakeKey}
            isOpening={stage === 'opening'}
          />
        ) : (
          <PageFlipBook
            items={items}
            mediaUrls={mediaUrls}
            posterUrls={posterUrls}
            onPageChange={handlePageChange}
            onCandleBlown={handleCandleBlown}
            videoMuted={videoMuted}
            onToggleVideoMute={handleToggleVideoMute}
            onInspectItem={setInspectedItem}
          />
        )}
      </main>

      {inspectedItem && mediaUrls[inspectedItem.id] && (
        <PhotoLightbox
          item={inspectedItem}
          mediaUrl={mediaUrls[inspectedItem.id]}
          posterUrl={inspectedItem.posterFile ? posterUrls[inspectedItem.id] : null}
          onClose={() => setInspectedItem(null)}
        />
      )}

      {DEBUG_ENABLED && <PerfOverlay />}
    </div>
  );
};

export default App;
