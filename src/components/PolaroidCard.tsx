import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Maximize2, Play, Volume2, VolumeX } from 'lucide-react';
import type { AlbumItem, TapeStyle } from '../types/album';
import { TravelStamp } from './TravelStamp';

interface PolaroidCardProps {
  item: AlbumItem;
  mediaUrl: string | null;
  posterUrl: string | null;
  isActive: boolean;
  rotationDeg: number;
  onRotationChange: (deg: number) => void;
  videoMuted: boolean;
  onToggleVideoMute: () => void;
  disableTransition?: boolean;
  onInspect?: () => void;
  /** Suppress mounting <video> while a page curl is active to avoid mobile GPU lag */
  inCurl?: boolean;
}

const TAPE_CLASSES: Record<TapeStyle, string> = {
  kraft: 'washi-kraft',
  blush: 'washi-blush',
  dots: 'washi-dots',
  sage: 'washi-sage',
  stripe: 'washi-stripe',
};

export const PolaroidCard: React.FC<PolaroidCardProps> = ({
  item,
  mediaUrl,
  posterUrl,
  isActive,
  rotationDeg,
  onRotationChange,
  videoMuted,
  onToggleVideoMute,
  disableTransition = false,
  onInspect,
  inCurl = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const mediaBoxRef = useRef<HTMLDivElement | null>(null);
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false);
  const [dragDeg, setDragDeg] = useState<number | null>(null);
  const prevInCurlRef = useRef(inCurl);
  const [skipFlipTransition, setSkipFlipTransition] = useState(false);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    baseDeg: number;
    width: number;
    dragging: boolean;
    pointerId: number;
    startedInMedia: boolean;
  } | null>(null);

  const displayDeg = dragDeg !== null ? dragDeg : rotationDeg;
  const isBack = Math.abs(Math.round(rotationDeg / 180)) % 2 === 1;
  const isDragging = dragDeg !== null;
  const exitingCurl = prevInCurlRef.current && !inCurl;

  // Prevent re-flipping rotateY(0 -> 180) when coming out of flat inCurl mode
  useLayoutEffect(() => {
    if (prevInCurlRef.current && !inCurl) {
      setSkipFlipTransition(true);
    }
    prevInCurlRef.current = inCurl;
  }, [inCurl]);

  useEffect(() => {
    if (!skipFlipTransition) return;
    let id2 = 0;
    const id1 = requestAnimationFrame(() => {
      id2 = requestAnimationFrame(() => setSkipFlipTransition(false));
    });
    return () => {
      cancelAnimationFrame(id1);
      if (id2) cancelAnimationFrame(id2);
    };
  }, [skipFlipTransition]);

  const showLiveVideo = item.type === 'video' && !!mediaUrl && isActive && !inCurl && !isBack;

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !showLiveVideo) return;
    if (!isDragging) {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => setNeedsTapToPlay(false))
          .catch(() => setNeedsTapToPlay(true));
      }
    } else {
      el.pause();
    }
  }, [showLiveVideo, isDragging]);

  // Adaptive frame aspect ratio so EVERY photo (including wide meme m04) displays completely
  const isWide = item.width && item.height ? item.width / item.height > 1.8 : false;
  const frameAspect = (() => {
    if (item.type === 'video') return '4 / 3';
    if (item.width && item.height) {
      const ratio = item.width / item.height;
      if (ratio > 1.8) return `${ratio.toFixed(3)} / 1`;
      if (ratio >= 1.15) return `${Math.min(ratio, 1.48).toFixed(3)} / 1`;
      return `${Math.max(ratio, 0.8).toFixed(3)} / 1`;
    }
    return '4 / 4.2';
  })();

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isActive) return;
    e.stopPropagation(); // Keep swiping on the Polaroid separate from page turning!
    const rect = cardRef.current?.getBoundingClientRect();
    const downTarget = e.target as Node | null;
    const startedInMedia =
      !isBack &&
      !!downTarget &&
      !!mediaBoxRef.current?.contains(downTarget);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      baseDeg: rotationDeg,
      width: rect?.width || 320,
      dragging: false,
      pointerId: e.pointerId,
      startedInMedia,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || !isActive) return;
    e.stopPropagation();
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.dragging) {
      if (Math.abs(dx) < 8 || Math.abs(dy) > Math.abs(dx) * 1.1) return;
      drag.dragging = true;
    }

    const rawDeg = (dx / (drag.width * 0.72)) * 180;
    const clamped = Math.max(-180, Math.min(180, rawDeg));
    setDragDeg(drag.baseDeg + clamped);
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag) return;
    e.stopPropagation();
    dragRef.current = null;
    setDragDeg(null);

    if (cancelled || !isActive) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const elapsed = Math.max(16, performance.now() - drag.startTime);

    // Quick tap: tapping the front photo opens full-screen Lightbox zoom; tapping chin/back flips!
    // Uses `drag.startedInMedia` captured on pointerdown because setPointerCapture retargets pointerup's e.target.
    if (!drag.dragging && Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      if (drag.startedInMedia && !isBack && mediaUrl && onInspect) {
        onInspect();
        return;
      }
      const rect = cardRef.current?.getBoundingClientRect();
      const clickedLeft = rect ? e.clientX - rect.left < rect.width * 0.5 : false;
      onRotationChange(drag.baseDeg + (clickedLeft ? 180 : -180));
      return;
    }

    const movedDeg = (dx / (drag.width * 0.72)) * 180;
    const velocity = Math.abs(dx) / elapsed;
    if (Math.abs(movedDeg) > 42 || (Math.abs(dx) > 28 && velocity > 0.35)) {
      onRotationChange(drag.baseDeg + (dx < 0 ? -180 : 180));
    } else {
      onRotationChange(drag.baseDeg);
    }
  };

  const handleTapToPlay = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    el.play()
      .then(() => setNeedsTapToPlay(false))
      .catch(() => {});
  };

  // Smooth subtle lift in midair while dragging or turning
  const relativeAngle = Math.abs(displayDeg - (dragRef.current?.baseDeg ?? rotationDeg));
  const liftScale = isDragging
    ? 1 + Math.sin(Math.min(1, relativeAngle / 180) * Math.PI) * 0.055
    : 1;
  const matTilt = item.tilt >= 0 ? -3.2 : 3.0;

  return (
    <div
      ref={cardRef}
      className="relative mx-auto w-full"
      style={{
        maxWidth: 'min(354px, 40dvh)',
        ...(inCurl
          ? {}
          : {
              perspective: '1300px',
              WebkitPerspective: '1300px',
            }),
      }}
    >
      {/* Archival kraft paper backing mat peeking out behind Polaroid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 rounded-[4px] border border-[#c9b393]/60 shadow-[0_8px_18px_rgba(62,38,18,0.14)]"
        style={{
          transform: `rotate(${matTilt}deg)`,
          background:
            'linear-gradient(150deg, #e7d8be 0%, #dac7a6 55%, #cfba96 100%)',
        }}
      >
        <div
          className="h-full w-full opacity-35"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(112,82,50,0.08) 0px, rgba(112,82,50,0.08) 1px, transparent 1px, transparent 18px)',
          }}
        />
      </div>

      {/* Decorative semi-transparent washi tape */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-3.5 left-1/2 z-30 h-7 w-24 rounded-[2px] shadow-[0_2px_6px_rgba(52,32,14,0.2)] ${TAPE_CLASSES[item.tape]}`}
        style={{
          transform: `translateX(-50%) rotate(${item.tilt > 0 ? -2.4 : 2.6}deg)`,
        }}
      />

      {/* Tilted wrapper separate from preserve-3d flipper (NO mount transition to prevent goPrev twitch!) */}
      <div
        style={{
          transform: `rotate(${item.tilt}deg)`,
        }}
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishPointer(e, false)}
          onPointerCancel={(e) => finishPointer(e, true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (!isActive) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onRotationChange(rotationDeg - 180);
            }
          }}
          aria-label={
            isBack ? 'Повернути до фото' : 'Потягни або натисни фото, щоб перевернути'
          }
          className={
            inCurl
              ? 'relative w-full focus:outline-none'
              : 'polaroid-flipper relative w-full cursor-grab focus:outline-none active:cursor-grabbing'
          }
          style={
            inCurl
              ? { touchAction: 'pan-y', transition: 'none' }
              : {
                  touchAction: 'pan-y',
                  transform: `rotateY(${displayDeg}deg) scale(${liftScale})`,
                  transition:
                    isDragging || disableTransition || exitingCurl || skipFlipTransition
                      ? 'none'
                      : 'transform 540ms cubic-bezier(0.22, 1, 0.36, 1)',
                }
          }
        >
          {/* FRONT FACE — authentic Polaroid frame with crisp vintage stamp on the white bottom border */}
          <div
            className={`${
              inCurl
                ? isBack
                  ? 'invisible relative'
                  : 'relative'
                : 'polaroid-face polaroid-front relative'
            } rounded-[5px] border border-[#e7dece] bg-[#fffdf8] px-3 pt-3 pb-2.5 shadow-[0_16px_32px_rgba(44,26,12,0.26),0_3px_8px_rgba(44,26,12,0.15)]`}
          >
            <div
              ref={mediaBoxRef}
              className="relative overflow-hidden rounded-[2px] bg-[#e5d9c7] shadow-[inset_0_1px_3px_rgba(32,18,8,0.22)]"
            >
              {/* Subtle zoom/inspect cue pill */}
              {mediaUrl && onInspect && isActive && !isBack && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onPointerUp={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspect();
                  }}
                  aria-label="Роздивитись фото на весь екран"
                  className="absolute top-2 right-2 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-black/42 text-white/95 backdrop-blur-sm transition active:scale-90"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              )}
              <div
                className="relative w-full"
                style={{
                  aspectRatio: frameAspect,
                  maxHeight: isWide ? '220px' : 'min(372px, 41dvh)',
                }}
              >
                {item.type === 'image' ? (
                  mediaUrl ? (
                    <img
                      src={mediaUrl}
                      alt={item.displayLocation}
                      draggable={false}
                      decoding="async"
                      className="h-full w-full select-none object-cover"
                      style={{ objectPosition: item.objectPosition }}
                    />
                  ) : (
                    <div className="skeleton-shimmer flex h-full w-full items-center justify-center">
                      <span
                        className="text-[16px] text-[#8d745a]"
                        style={{ fontFamily: 'var(--font-hand)' }}
                      >
                        Проявляю знімок…
                      </span>
                    </div>
                  )
                ) : (
                  <div className="relative h-full w-full bg-[#1a1310]">
                    {showLiveVideo ? (
                      <video
                        ref={videoRef}
                        src={mediaUrl}
                        poster={posterUrl || undefined}
                        playsInline
                        muted={videoMuted}
                        loop
                        preload="auto"
                        className="h-full w-full object-cover"
                        {...({ 'webkit-playsinline': 'true' } as Record<string, string>)}
                      />
                    ) : posterUrl ? (
                      <img
                        src={posterUrl}
                        alt={item.displayLocation}
                        draggable={false}
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="skeleton-shimmer flex h-full w-full items-center justify-center">
                        <span
                          className="text-[16px] text-[#8d745a]"
                          style={{ fontFamily: 'var(--font-hand)' }}
                        >
                          Завантажую момент…
                        </span>
                      </div>
                    )}

                    <div
                      className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-white/95 backdrop-blur-sm"
                      style={{ fontFamily: 'var(--font-ui)' }}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#ff758f] animate-pulse" />
                      <span>LIVE</span>
                    </div>

                    {mediaUrl && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onPointerUp={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleVideoMute();
                        }}
                        aria-label={videoMuted ? 'Увімкнути звук відео' : 'Вимкнути звук відео'}
                        className="absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition active:scale-90"
                      >
                        {videoMuted ? (
                          <VolumeX className="h-4 w-4" />
                        ) : (
                          <Volume2 className="h-4 w-4" />
                        )}
                      </button>
                    )}

                    {showLiveVideo && needsTapToPlay && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onPointerUp={(e) => e.stopPropagation()}
                        onClick={handleTapToPlay}
                        aria-label="Відтворити відео"
                        className="absolute inset-0 flex items-center justify-center bg-black/25 text-white"
                      >
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/92 text-[#3c2416] shadow-lg">
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Wide white Polaroid bottom chin carrying the vintage inked postal stamp */}
            <div className="flex h-[68px] items-center justify-end px-1 pt-1">
              <TravelStamp
                location={item.location}
                date={item.date}
                variant={item.stampVariant}
                color={item.stampColor}
                compact
              />
            </div>
          </div>

          {/* BACK FACE — cotton stationery postcard with faint ruled lines & handwritten caption */}
          <div
            className={`${
              inCurl
                ? isBack
                  ? 'postcard-paper absolute inset-0'
                  : 'hidden'
                : 'polaroid-face polaroid-back postcard-paper absolute inset-0'
            } flex flex-col justify-between overflow-hidden rounded-[5px] border border-[#dfcfb6] px-6 py-6 shadow-[0_22px_42px_rgba(36,20,8,0.34),0_4px_10px_rgba(36,20,8,0.2)]`}
          >
            <span className="pointer-events-none absolute top-3 left-3 h-3.5 w-3.5 border-t border-l border-[#bfa688]" />
            <span className="pointer-events-none absolute top-3 right-3 h-3.5 w-3.5 border-t border-r border-[#bfa688]" />
            <span className="pointer-events-none absolute bottom-3 left-3 h-3.5 w-3.5 border-b border-l border-[#bfa688]" />
            <span className="pointer-events-none absolute bottom-3 right-3 h-3.5 w-3.5 border-b border-r border-[#bfa688]" />

            <div className="my-auto flex flex-col items-center justify-center py-4 text-center">
              <p
                className={`font-semibold leading-[1.3] text-[#352214] ${
                  item.caption.length > 65 ? 'text-[25px]' : 'text-[29px]'
                }`}
                style={{ fontFamily: 'var(--font-hand)' }}
              >
                {item.caption}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 text-[#a18262]">
              <span className="h-[1px] w-7 bg-[#cbb394]" />
              <span className="text-[11px]">♡</span>
              <span className="h-[1px] w-7 bg-[#cbb394]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
