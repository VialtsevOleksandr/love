import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { AlbumItem } from '../types/album';
import { PolaroidCard } from './PolaroidCard';
import { CandleFinalePage } from './CandleFinalePage';
import { DoodleBand } from './PageDoodles';
import { soundEngine } from '../audio/soundEngine';
import { computeCornerCurl } from '../utils/pageCurl';
import { DEBUG_ENABLED, debugFlags, dlog } from '../utils/perfDebug';

interface PageFlipBookProps {
  items: AlbumItem[];
  mediaUrls: Record<string, string>;
  posterUrls: Record<string, string>;
  onPageChange: (index: number) => void;
  onCandleBlown: () => void;
  videoMuted: boolean;
  onToggleVideoMute: () => void;
  onInspectItem: (item: AlbumItem) => void;
}

interface CurlSession {
  peelingIndex: number;
  revealedIndex: number;
  direction: 'next' | 'prev';
  /** Initial corner tip position when the curl session mounts (live updates go via refs!) */
  initFx: number;
  initFy: number;
}

export const PageFlipBook: React.FC<PageFlipBookProps> = ({
  items,
  mediaUrls,
  posterUrls,
  onPageChange,
  onCandleBlown,
  videoMuted,
  onToggleVideoMute,
  onInspectItem,
}) => {
  const totalPages = items.length + 1;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [rotationMap, setRotationMap] = useState<Record<string, number>>({});
  const [candleBlown, setCandleBlown] = useState(false);
  const [curl, setCurl] = useState<CurlSession | null>(null);
  const [cornerHovered, setCornerHovered] = useState(false);
  const [bookSize, setBookSize] = useState({ width: 400, height: 640 });

  const bookRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragRafRef = useRef<number | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const peelingRef = useRef<HTMLDivElement | null>(null);
  const peelingShadeRef = useRef<HTMLDivElement | null>(null);
  const backRef = useRef<HTMLDivElement | null>(null);
  const backShadeRef = useRef<HTMLDivElement | null>(null);
  const pendingDragPosRef = useRef<{ fx: number; fy: number; W: number; H: number } | null>(null);
  const perfRef = useRef<{
    kind: string;
    startTime: number;
    lastFrame: number;
    frames: number;
    moves: number;
    maxGap: number;
    maxApplyMs: number;
    totalApplyMs: number;
  } | null>(null);
  const dragRef = useRef<{
    startClientX: number;
    startClientY: number;
    lastClientX: number;
    lastTime: number;
    vx: number;
    active: boolean;
    direction: 'next' | 'prev';
    fromCorner: boolean;
    pointerId: number;
    fx: number;
    fy: number;
    W: number;
    H: number;
  } | null>(null);

  useEffect(() => {
    onPageChange(currentIndex);
  }, [currentIndex, onPageChange]);

  useEffect(() => {
    const updateSize = () => {
      const rect = bookRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        setBookSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    if (bookRef.current) ro.observe(bookRef.current);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (dragRafRef.current !== null) cancelAnimationFrame(dragRafRef.current);
    };
  }, []);

  /**
   * Apply curl geometry directly to the DOM refs (ZERO React re-renders per frame!).
   * On mobile phones this keeps touch drags and page turns silky smooth.
   */
  const applyCurlDom = useCallback((fx: number, fy: number, W: number, H: number) => {
    const t0 = DEBUG_ENABLED ? performance.now() : 0;
    const pEl = peelingRef.current;
    const sEl = shadowRef.current;
    const psEl = peelingShadeRef.current;
    const bEl = backRef.current;
    const bsEl = backShadeRef.current;

    if (DEBUG_ENABLED && debugFlags.noClip) {
      // A/B test mode: pure GPU translateX slide (no clip-path!) to compare FPS on the phone
      const progress = Math.max(0, Math.min(1, (W - fx) / (W * 2)));
      const tx = -progress * W;
      if (pEl) {
        pEl.style.clipPath = 'none';
        (pEl.style as CSSStyleDeclaration & { webkitClipPath: string }).webkitClipPath = 'none';
        pEl.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
      }
      if (sEl) sEl.style.opacity = '0';
      if (bEl) bEl.style.opacity = '0';
      if (psEl) psEl.style.opacity = '0';
    } else {
      const geom = computeCornerCurl(fx, fy, W, H);
      if (sEl) {
        sEl.style.clipPath = geom.frontClip;
        (sEl.style as CSSStyleDeclaration & { webkitClipPath: string }).webkitClipPath = geom.frontClip;
        sEl.style.background = `linear-gradient(${geom.foldAngleDeg + 90}deg, transparent 0%, transparent 72%, rgba(30,16,6,0.16) 90%, rgba(30,16,6,0.34) 100%)`;
        sEl.style.opacity = String(Math.max(0.12, Math.sin(geom.curlStrength * Math.PI) * 0.92));
      }
      if (pEl) {
        pEl.style.transform = 'translateZ(0)';
        pEl.style.clipPath = geom.frontClip;
        (pEl.style as CSSStyleDeclaration & { webkitClipPath: string }).webkitClipPath = geom.frontClip;
      }
      if (psEl) {
        psEl.style.opacity = '1';
        psEl.style.background = `linear-gradient(${geom.foldAngleDeg + 90}deg, rgba(56,34,14,0.05) 0%, transparent 32%, transparent 80%, rgba(44,24,10,0.24) 100%)`;
      }
      if (bEl) {
        bEl.style.opacity = '1';
        bEl.style.clipPath = geom.backClip;
        (bEl.style as CSSStyleDeclaration & { webkitClipPath: string }).webkitClipPath = geom.backClip;
      }
      if (bsEl) {
        bsEl.style.background = `linear-gradient(${geom.foldAngleDeg - 90}deg, rgba(255,250,240,0.68) 0%, rgba(235,220,196,0.26) 28%, rgba(162,130,94,0.18) 64%, rgba(64,38,16,0.36) 100%)`;
      }
    }

    if (DEBUG_ENABLED && perfRef.current) {
      const dur = performance.now() - t0;
      perfRef.current.totalApplyMs += dur;
      if (dur > perfRef.current.maxApplyMs) perfRef.current.maxApplyMs = dur;
    }
  }, []);

  // Ensure initial curl frame is positioned before the very first paint
  useLayoutEffect(() => {
    if (!curl) return;
    applyCurlDom(curl.initFx, curl.initFy, bookSize.width, bookSize.height);
  }, [curl, bookSize.width, bookSize.height, applyCurlDom]);

  const pruneDistantRotations = useCallback(
    (centerIndex: number) => {
      setRotationMap((prev) => {
        let changed = false;
        const next: Record<string, number> = { ...prev };
        items.forEach((it, idx) => {
          if (Math.abs(idx - centerIndex) > 1 && next[it.id] !== undefined) {
            delete next[it.id];
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    },
    [items],
  );

  /** Smooth 60/120fps corner trajectory animation along a gentle natural arc (direct DOM refs) */
  const animateCorner = useCallback(
    (
      session: Omit<CurlSession, 'initFx' | 'initFy'>,
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      arcLift: number,
      durationMs: number,
      settleIndex: number,
    ) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (dragRafRef.current !== null) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
      pendingDragPosRef.current = null;

      const startTime = performance.now();
      const { width: W, height: H } = bookSize;
      const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
      if (DEBUG_ENABLED) {
        perfRef.current = {
          kind: `anim:${session.direction}:${session.peelingIndex}->${settleIndex}`,
          startTime,
          lastFrame: startTime,
          frames: 0,
          moves: 0,
          maxGap: 0,
          maxApplyMs: 0,
          totalApplyMs: 0,
        };
      }

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        const e = easeOutCubic(t);
        const fx = fromX + (toX - fromX) * e;
        const fy = fromY + (toY - fromY) * e - Math.sin(e * Math.PI) * arcLift;

        if (DEBUG_ENABLED && perfRef.current) {
          const gap = now - perfRef.current.lastFrame;
          perfRef.current.lastFrame = now;
          perfRef.current.frames += 1;
          if (gap > perfRef.current.maxGap) perfRef.current.maxGap = gap;
        }

        if (t < 1) {
          applyCurlDom(fx, fy, W, H);
          rafRef.current = requestAnimationFrame(step);
        } else {
          if (DEBUG_ENABLED && perfRef.current) {
            const p = perfRef.current;
            const totalMs = Math.round(now - p.startTime);
            const fps = p.frames > 0 ? Math.round((p.frames * 1000) / Math.max(1, now - p.startTime)) : 0;
            const avgApp = p.frames > 0 ? (p.totalApplyMs / p.frames).toFixed(2) : '0';
            dlog(`${p.kind} ${totalMs}ms ${p.frames}fr ~${fps}fps maxGap=${Math.round(p.maxGap)}ms app=${avgApp}/${p.maxApplyMs.toFixed(1)}ms`);
            perfRef.current = null;
          }
          rafRef.current = null;
          pruneDistantRotations(settleIndex);
          setCurrentIndex(settleIndex);
          setCurl(null);
        }
      };

      setCurl((prev) =>
        prev &&
        prev.peelingIndex === session.peelingIndex &&
        prev.revealedIndex === session.revealedIndex &&
        prev.direction === session.direction
          ? prev
          : { ...session, initFx: fromX, initFy: fromY },
      );
      applyCurlDom(fromX, fromY, W, H);
      rafRef.current = requestAnimationFrame(step);
    },
    [bookSize, applyCurlDom, pruneDistantRotations],
  );

  const goNext = useCallback(() => {
    if (curl || currentIndex >= totalPages - 1) return;
    const { width: W, height: H } = bookSize;
    soundEngine.playPageTurn();
    animateCorner(
      {
        peelingIndex: currentIndex,
        revealedIndex: currentIndex + 1,
        direction: 'next',
      },
      W - 24,
      H - 20,
      -W,
      H,
      H * 0.14,
      640,
      currentIndex + 1,
    );
  }, [curl, currentIndex, totalPages, bookSize, animateCorner]);

  const goPrev = useCallback(() => {
    if (curl || currentIndex <= 0) return;
    const { width: W, height: H } = bookSize;
    soundEngine.playPageTurn();
    animateCorner(
      {
        peelingIndex: currentIndex - 1,
        revealedIndex: currentIndex,
        direction: 'prev',
      },
      -W,
      H - 8,
      W,
      H,
      H * 0.1,
      600,
      currentIndex - 1,
    );
  }, [curl, currentIndex, bookSize, animateCorner]);

  const goToStart = useCallback(() => {
    if (curl || currentIndex === 0) return;
    const { width: W, height: H } = bookSize;
    soundEngine.playPageTurn();
    animateCorner(
      {
        peelingIndex: 0,
        revealedIndex: currentIndex,
        direction: 'prev',
      },
      -W,
      H - 8,
      W,
      H,
      H * 0.1,
      640,
      0,
    );
  }, [curl, currentIndex, bookSize, animateCorner]);

  /** Unified 2D corner-peel pointer handler (works on the corner handle AND anywhere on the page margins!) */
  const startPageDrag = (
    e: React.PointerEvent<HTMLElement>,
    forcedFromCorner: boolean,
  ) => {
    if (curl) return;
    const rect = bookRef.current?.getBoundingClientRect();
    if (!rect) return;
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const W = rect.width;
    const H = rect.height;

    const inBottomRight = forcedFromCorner || (localX > W * 0.65 && localY > H * 0.7);
    const dir: 'next' | 'prev' = inBottomRight
      ? 'next'
      : localX < W * 0.28 && currentIndex > 0
        ? 'prev'
        : 'next';

    if (dir === 'next' && currentIndex >= totalPages - 1) return;
    if (dir === 'prev' && currentIndex <= 0) return;

    e.stopPropagation();
    bookRef.current?.setPointerCapture(e.pointerId);

    const startFx = dir === 'next' ? (forcedFromCorner ? Math.min(W - 32, localX) : W - 12) : -W * 0.85;
    const startFy = dir === 'next' ? (forcedFromCorner ? Math.min(H - 28, localY) : H - 10) : H - 8;

    dragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      lastTime: performance.now(),
      vx: 0,
      active: forcedFromCorner,
      direction: dir,
      fromCorner: forcedFromCorner,
      pointerId: e.pointerId,
      fx: startFx,
      fy: startFy,
      W,
      H,
    };

    if (forcedFromCorner) {
      setCurl({
        peelingIndex: currentIndex,
        revealedIndex: currentIndex + 1,
        direction: 'next',
        initFx: startFx,
        initFy: startFy,
      });
    }
  };

  const scheduleDragDomUpdate = (fx: number, fy: number, W: number, H: number) => {
    pendingDragPosRef.current = { fx, fy, W, H };
    if (DEBUG_ENABLED && perfRef.current) perfRef.current.moves += 1;
    if (dragRafRef.current !== null) return;
    dragRafRef.current = requestAnimationFrame((now) => {
      dragRafRef.current = null;
      if (DEBUG_ENABLED && perfRef.current) {
        const gap = now - perfRef.current.lastFrame;
        perfRef.current.lastFrame = now;
        perfRef.current.frames += 1;
        if (gap > perfRef.current.maxGap) perfRef.current.maxGap = gap;
      }
      const pos = pendingDragPosRef.current;
      if (pos) applyCurlDom(pos.fx, pos.fy, pos.W, pos.H);
    });
  };

  const handleBookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    drag.vx = (e.clientX - drag.lastClientX) / dt;
    drag.lastClientX = e.clientX;
    drag.lastTime = now;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;

    let justActivated = false;
    if (!drag.active) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.4 && !drag.fromCorner) return;
      if (dx > 0 && currentIndex > 0) {
        drag.direction = 'prev';
      } else if (dx < 0 && currentIndex < totalPages - 1) {
        drag.direction = 'next';
      } else {
        return;
      }
      drag.active = true;
      justActivated = true;
      if (DEBUG_ENABLED) {
        const t = performance.now();
        perfRef.current = {
          kind: `drag:${drag.direction}:p${currentIndex + 1}`,
          startTime: t,
          lastFrame: t,
          frames: 0,
          moves: 0,
          maxGap: 0,
          maxApplyMs: 0,
          totalApplyMs: 0,
        };
        dlog(`touchstart->drag ${drag.direction} p${currentIndex + 1} ptr=${e.pointerType}`);
      }
    }

    const rect = bookRef.current?.getBoundingClientRect();
    if (!rect) return;
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    if (drag.direction === 'next') {
      const fx = Math.min(drag.W - 2, localX);
      const fy = Math.max(drag.H * 0.12, Math.min(drag.H + 8, localY));
      drag.fx = fx;
      drag.fy = fy;
      if (justActivated) {
        setCurl({
          peelingIndex: currentIndex,
          revealedIndex: currentIndex + 1,
          direction: 'next',
          initFx: fx,
          initFy: fy,
        });
      } else {
        scheduleDragDomUpdate(fx, fy, drag.W, drag.H);
      }
    } else {
      // Unrolling previous page smoothly from the left spine (0% -> 100%, no jump!)
      const effectiveDx = Math.max(0, dx - 8);
      const fx = Math.min(drag.W, Math.max(-drag.W, -drag.W + effectiveDx * 2.05));
      const fy = Math.max(drag.H * 0.25, Math.min(drag.H, drag.H - Math.abs(dy) * 0.22));
      drag.fx = fx;
      drag.fy = fy;
      if (justActivated) {
        setCurl({
          peelingIndex: currentIndex - 1,
          revealedIndex: currentIndex,
          direction: 'prev',
          initFx: fx,
          initFy: fy,
        });
      } else {
        scheduleDragDomUpdate(fx, fy, drag.W, drag.H);
      }
    }
  };

  const handleBookPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    if (DEBUG_ENABLED && perfRef.current && drag.active) {
      const p = perfRef.current;
      const totalMs = Math.round(performance.now() - p.startTime);
      const fps = p.frames > 0 ? Math.round((p.frames * 1000) / Math.max(1, totalMs)) : 0;
      dlog(`${p.kind} ${totalMs}ms mv=${p.moves} fr=${p.frames} ~${fps}fps maxGap=${Math.round(p.maxGap)}ms`);
      perfRef.current = null;
    }

    const totalMove = Math.hypot(
      e.clientX - drag.startClientX,
      e.clientY - drag.startClientY,
    );

    if (!drag.active) return;

    // Quick tap on the curled corner performs a graceful full page turn
    if (drag.fromCorner && totalMove < 10 && currentIndex < totalPages - 1) {
      soundEngine.playPageTurn();
      animateCorner(
        {
          peelingIndex: currentIndex,
          revealedIndex: currentIndex + 1,
          direction: 'next',
        },
        drag.fx,
        drag.fy,
        -drag.W,
        drag.H,
        drag.H * 0.14,
        620,
        currentIndex + 1,
      );
      return;
    }

    if (drag.direction === 'next') {
      const shouldTurn = drag.fx < drag.W * 0.52 || drag.vx < -0.35;
      if (shouldTurn) {
        soundEngine.playPageTurn();
        animateCorner(
          {
            peelingIndex: currentIndex,
            revealedIndex: currentIndex + 1,
            direction: 'next',
          },
          drag.fx,
          drag.fy,
          -drag.W,
          drag.H,
          drag.H * 0.08,
          440,
          currentIndex + 1,
        );
      } else {
        animateCorner(
          {
            peelingIndex: currentIndex,
            revealedIndex: currentIndex + 1,
            direction: 'next',
          },
          drag.fx,
          drag.fy,
          drag.W,
          drag.H,
          0,
          300,
          currentIndex,
        );
      }
    } else {
      const shouldReturn = drag.fx > -drag.W * 0.18 || drag.vx > 0.35;
      if (shouldReturn) {
        soundEngine.playPageTurn();
        animateCorner(
          {
            peelingIndex: currentIndex - 1,
            revealedIndex: currentIndex,
            direction: 'prev',
          },
          drag.fx,
          drag.fy,
          drag.W,
          drag.H,
          drag.H * 0.06,
          440,
          currentIndex - 1,
        );
      } else {
        animateCorner(
          {
            peelingIndex: currentIndex - 1,
            revealedIndex: currentIndex,
            direction: 'prev',
          },
          drag.fx,
          drag.fy,
          -drag.W,
          drag.H,
          0,
          280,
          currentIndex,
        );
      }
    }
  };

  const renderPageContent = (index: number, interactive: boolean) => {
    if (index === items.length) {
      return (
        <CandleFinalePage
          onRestart={goToStart}
          onCandleBlown={onCandleBlown}
          blown={candleBlown}
          onBlownChange={setCandleBlown}
        />
      );
    }
    const item = items[index];
    if (!item) return null;

    const deg = rotationMap[item.id] ?? 0;

    return (
      <div key={`page-${index}`} className="relative flex h-full w-full flex-col px-5 pt-5 pb-4">
        {/* Clean single header: page counter + Location · Month Year */}
        <div className="flex items-baseline justify-between gap-3 border-b border-[#c9b292]/55 pb-2 pl-3">
          <span
            className="shrink-0 text-[11px] font-semibold tracking-[0.18em] text-[#8d6e50]"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>
          <span
            className="truncate text-[14px] font-semibold tracking-[0.02em] text-[#5e4229]"
            style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}
          >
            {item.displayLocation} · {item.dateLabel}
          </span>
        </div>

        {/* Free paper above the polaroid: scrapbook doodles */}
        <DoodleBand index={index} side="top" />

        {/* Centerpiece: Swipe-to-flip Polaroid with vintage stamp on white bottom margin */}
        <div className="shrink-0 py-2">
          <PolaroidCard
            key={item.id}
            item={item}
            mediaUrl={mediaUrls[item.id] || null}
            posterUrl={item.posterFile ? posterUrls[item.id] || null : null}
            isActive={interactive && index === currentIndex && !curl}
            rotationDeg={deg}
            disableTransition={!interactive}
            onRotationChange={(nextDeg) => {
              if (!interactive) return;
              setRotationMap((prev) => ({
                ...prev,
                [item.id]: nextDeg,
              }));
            }}
            videoMuted={videoMuted}
            onToggleVideoMute={onToggleVideoMute}
            onInspect={interactive ? () => onInspectItem(item) : undefined}
            inCurl={!!curl}
          />
        </div>

        {/* Free paper below the polaroid: scrapbook doodles */}
        <DoodleBand index={index} side="bottom" />

        {/* Subtle one-time hint ONLY on Page 1 — Pages 2..13 stay completely clean! */}
        <div className="flex min-h-[26px] items-center justify-center pl-2 pr-10">
          {index === 0 && (
            <span
              className="text-center text-[10.5px] font-medium tracking-[0.03em] text-[#8f7256]/85"
              style={{ fontFamily: 'var(--font-ui)' }}
            >
              Тапни фото — збільшити · Потягни — перевернути
            </span>
          )}
        </div>
      </div>
    );
  };

  // Resting corner lift expands smoothly on desktop hover to invite grabbing
  const restFx = bookSize.width - (cornerHovered ? 68 : 42);
  const restFy = bookSize.height - (cornerHovered ? 60 : 38);

  const idleCurl = useMemo(
    () => computeCornerCurl(restFx, restFy, bookSize.width, bookSize.height),
    [restFx, restFy, bookSize.width, bookSize.height],
  );

  const revealedIndex = curl ? curl.revealedIndex : currentIndex;
  const peelingIndex = curl ? curl.peelingIndex : null;
  const showIdleCurl = !curl && currentIndex < totalPages - 1;

  return (
    <div className="flex h-full w-full max-w-[446px] flex-col items-center justify-center gap-3 px-3">
      {/* Volumetric Open Book Frame */}
      <div
        className="relative w-full"
        style={{
          height: 'min(78dvh, 668px)',
          minHeight: '500px',
        }}
      >
        {/* Grounded desk shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-2 -bottom-5 top-5 rounded-[22px]"
          style={{
            background:
              'radial-gradient(ellipse 90% 90% at 50% 60%, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.28) 58%, transparent 82%)',
            filter: 'blur(14px)',
          }}
        />

        {/* Overhanging dark leather hardcover backing board */}
        <div
          aria-hidden="true"
          className="absolute -inset-x-[7px] -inset-y-[6px] -left-[10px] rounded-r-[19px] rounded-l-[12px] border border-[#8d6b3e]/35 shadow-[0_14px_30px_rgba(0,0,0,0.58)]"
          style={{
            background:
              'linear-gradient(145deg, #4f3122 0%, #341f15 58%, #21130c 100%)',
          }}
        />

        {/* Recessed cream paper block edges */}
        <div
          aria-hidden="true"
          className="absolute inset-y-[1px] -right-[4px] w-[7px] rounded-r-[4px]"
          style={{
            background:
              'repeating-linear-gradient(90deg, #eadcc3 0px, #cab492 1px, #f6eee0 2px)',
            boxShadow: 'inset 2px 0 4px rgba(56,34,16,0.28)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-[4px] -bottom-[4px] h-[6px] rounded-b-[4px]"
          style={{
            background:
              'repeating-linear-gradient(180deg, #e7d8bf 0px, #c4ae8c 1px, #f3ebdc 2px)',
            boxShadow: 'inset 0 2px 4px rgba(56,34,16,0.28)',
          }}
        />

        {/* Interactive Paper Page Viewport */}
        <div
          ref={bookRef}
          onPointerDown={(e) => startPageDrag(e, false)}
          onPointerMove={handleBookPointerMove}
          onPointerUp={handleBookPointerUp}
          onPointerCancel={handleBookPointerUp}
          className="relative h-full w-full overflow-hidden rounded-r-[14px] rounded-l-[5px]"
          style={{ touchAction: 'none' }}
        >
          {/* BASE PAGE */}
          <div className="paper-page absolute inset-0">
            {renderPageContent(revealedIndex, !curl)}
            {/* Spine binding crease */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-20 w-8"
              style={{
                background:
                  'linear-gradient(90deg, rgba(52,30,12,0.34) 0%, rgba(52,30,12,0.11) 44%, transparent 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-5 left-[12px] z-20 border-l border-dashed border-[#9d7e5c]/32"
            />
          </div>

          {/* LIVE 2D CORNER-PEEL PAPER CURL (driven by direct DOM refs — zero React re-renders per frame!) */}
          {curl && peelingIndex !== null && (
            <>
              {/* Soft shadow cast across the revealed page beneath */}
              <div
                ref={shadowRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  transform: 'translate3d(10px, 5px, 0)',
                }}
              />

              {/* Peeling front sheet */}
              <div
                ref={peelingRef}
                className="paper-page pointer-events-none absolute inset-0 z-30"
                style={{
                  transform: 'translateZ(0)',
                }}
              >
                {renderPageContent(peelingIndex, false)}
                <div
                  ref={peelingShadeRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-20 w-8"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(52,30,12,0.34) 0%, rgba(52,30,12,0.11) 44%, transparent 100%)',
                  }}
                />
              </div>

              {/* Reflected curled underside flap */}
              <div
                ref={backRef}
                aria-hidden="true"
                className="paper-page-back pointer-events-none absolute inset-0 z-40"
                style={{
                  transform: 'translateZ(0)',
                }}
              >
                <div ref={backShadeRef} className="h-full w-full" />
              </div>
            </>
          )}

          {/* LIVE INTERACTIVE RESTING CURLED CORNER (GRAB OR TAP!) */}
          {showIdleCurl && (
            <>
              {/* Under-corner next-page peek & soft crease shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 z-20 h-20 w-20"
                style={{
                  background:
                    'linear-gradient(315deg, rgba(226,210,185,0.92) 0%, rgba(196,174,142,0.6) 28%, transparent 56%)',
                }}
              />
              {/* Visible lifted corner triangle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-30"
                style={{
                  filter: 'drop-shadow(-4px -3px 6px rgba(34, 18, 6, 0.3))',
                }}
              >
                <div
                  className="h-full w-full"
                  style={{
                    clipPath: idleCurl.backClip,
                    WebkitClipPath: idleCurl.backClip,
                    background: `linear-gradient(${idleCurl.foldAngleDeg - 90}deg, #fbf5ea 0%, #e7d8bf 52%, #b99e7a 100%)`,
                  }}
                />
              </div>
              {/* Generous 96x96 interactive corner grab zone */}
              <div
                role="button"
                tabIndex={0}
                aria-label="Потягни кутик, щоб перегорнути сторінку"
                onMouseEnter={() => setCornerHovered(true)}
                onMouseLeave={() => setCornerHovered(false)}
                onPointerDown={(e) => {
                  setCornerHovered(false);
                  startPageDrag(e, true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    goNext();
                  }
                }}
                className="absolute right-0 bottom-0 z-40 h-24 w-24 cursor-grab active:cursor-grabbing"
                style={{ touchAction: 'none' }}
              />
            </>
          )}
        </div>
      </div>

      {/* Discreet footer page navigation controls */}
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={goPrev}
          disabled={currentIndex === 0 || !!curl}
          aria-label="Попередня сторінка"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d9b980]/35 bg-[#2a1c13]/85 text-[#f0d8a8] shadow-md backdrop-blur-sm transition active:scale-90 disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <span
          className="min-w-[70px] text-center text-[13px] font-medium tracking-[0.14em] text-[#ecd2a2]/90"
          style={{ fontFamily: 'var(--font-ui)' }}
        >
          {currentIndex + 1} / {totalPages}
        </span>

        <button
          type="button"
          onClick={goNext}
          disabled={currentIndex >= totalPages - 1 || !!curl}
          aria-label="Наступна сторінка"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d9b980]/35 bg-[#2a1c13]/85 text-[#f0d8a8] shadow-md backdrop-blur-sm transition active:scale-90 disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};
