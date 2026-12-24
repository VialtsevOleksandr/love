import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';
import type { AlbumItem } from '../types/album';
import { soundEngine } from '../audio/soundEngine';

interface PhotoLightboxProps {
  item: AlbumItem;
  mediaUrl: string;
  posterUrl?: string | null;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4.5;

export const PhotoLightbox: React.FC<PhotoLightboxProps> = ({
  item,
  mediaUrl,
  posterUrl,
  onClose,
}) => {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dismissY, setDismissY] = useState(0);
  const [interacting, setInteracting] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const stateRef = useRef({ scale: 1, offset: { x: 0, y: 0 } });
  const gestureRef = useRef<{
    mode: 'idle' | 'pan' | 'pinch' | 'dismiss';
    startX: number;
    startY: number;
    startOffsetX: number;
    startOffsetY: number;
    startScale: number;
    startPinchDist: number;
    startMidX: number;
    startMidY: number;
    moved: boolean;
  }>({
    mode: 'idle',
    startX: 0,
    startY: 0,
    startOffsetX: 0,
    startOffsetY: 0,
    startScale: 1,
    startPinchDist: 0,
    startMidX: 0,
    startMidY: 0,
    moved: false,
  });
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  stateRef.current = { scale, offset };

  // Duck background music when inspecting video full-screen
  useEffect(() => {
    if (item.type === 'video') {
      soundEngine.duck(true);
      return () => soundEngine.duck(false);
    }
    return undefined;
  }, [item.type]);

  const clampOffset = useCallback((x: number, y: number, targetScale: number) => {
    if (targetScale <= 1.01) return { x: 0, y: 0 };
    const rect = stageRef.current?.getBoundingClientRect();
    const maxX = ((targetScale - 1) * (rect?.width || 380)) / 2 + 48;
    const maxY = ((targetScale - 1) * (rect?.height || 640)) / 2 + 48;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }, []);

  const applyZoom = useCallback(
    (nextScale: number, anchorX?: number, anchorY?: number) => {
      const clamped = Math.max(MIN_SCALE, Math.min(MAX_SCALE, nextScale));
      if (clamped <= 1.02) {
        setScale(1);
        setOffset({ x: 0, y: 0 });
        return;
      }
      const { scale: prevScale, offset: prevOffset } = stateRef.current;
      if (anchorX !== undefined && anchorY !== undefined && stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = anchorX - cx;
        const dy = anchorY - cy;
        const ratio = clamped / prevScale;
        const nx = dx - (dx - prevOffset.x) * ratio;
        const ny = dy - (dy - prevOffset.y) * ratio;
        setScale(clamped);
        setOffset(clampOffset(nx, ny, clamped));
      } else {
        const ratio = clamped / prevScale;
        setScale(clamped);
        setOffset(clampOffset(prevOffset.x * ratio, prevOffset.y * ratio, clamped));
      }
    },
    [clampOffset],
  );

  // Keyboard controls: Escape, +, -, 0
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (item.type === 'image') {
        if (e.key === '+' || e.key === '=') applyZoom(stateRef.current.scale + 0.6);
        else if (e.key === '-') applyZoom(stateRef.current.scale - 0.6);
        else if (e.key === '0') applyZoom(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, applyZoom, item.type]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (item.type !== 'image') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const pts = Array.from(pointersRef.current.values());
    if (pts.length === 2) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      gestureRef.current = {
        mode: 'pinch',
        startX: 0,
        startY: 0,
        startOffsetX: stateRef.current.offset.x,
        startOffsetY: stateRef.current.offset.y,
        startScale: stateRef.current.scale,
        startPinchDist: Math.max(10, dist),
        startMidX: (pts[0].x + pts[1].x) / 2,
        startMidY: (pts[0].y + pts[1].y) / 2,
        moved: true,
      };
      setInteracting(true);
    } else if (pts.length === 1) {
      gestureRef.current = {
        mode: stateRef.current.scale > 1.02 ? 'pan' : 'dismiss',
        startX: e.clientX,
        startY: e.clientY,
        startOffsetX: stateRef.current.offset.x,
        startOffsetY: stateRef.current.offset.y,
        startScale: stateRef.current.scale,
        startPinchDist: 0,
        startMidX: 0,
        startMidY: 0,
        moved: false,
      };
      setInteracting(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (item.type !== 'image' || !pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const pts = Array.from(pointersRef.current.values());
    const g = gestureRef.current;

    if (pts.length === 2 && g.mode === 'pinch') {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const nextScale = Math.max(
        MIN_SCALE,
        Math.min(MAX_SCALE, g.startScale * (dist / g.startPinchDist)),
      );
      const panX = g.startOffsetX + (midX - g.startMidX);
      const panY = g.startOffsetY + (midY - g.startMidY);
      setScale(nextScale);
      setOffset(clampOffset(panX, panY, nextScale));
      return;
    }

    if (pts.length === 1) {
      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      if (Math.hypot(dx, dy) > 8) g.moved = true;

      if (g.mode === 'pan') {
        setOffset(clampOffset(g.startOffsetX + dx, g.startOffsetY + dy, stateRef.current.scale));
      } else if (g.mode === 'dismiss' && dy > 0) {
        setDismissY(dy);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (item.type !== 'image') return;
    pointersRef.current.delete(e.pointerId);
    const remaining = Array.from(pointersRef.current.values());
    const g = gestureRef.current;

    if (remaining.length === 1) {
      // Transition cleanly from 2-finger pinch back to 1-finger pan
      gestureRef.current = {
        ...g,
        mode: stateRef.current.scale > 1.02 ? 'pan' : 'idle',
        startX: remaining[0].x,
        startY: remaining[0].y,
        startOffsetX: stateRef.current.offset.x,
        startOffsetY: stateRef.current.offset.y,
      };
      return;
    }

    setInteracting(false);

    if (g.mode === 'dismiss' && dismissY > 95) {
      onClose();
      return;
    }
    setDismissY(0);

    // Double-tap / double-click zoom toggle
    if (!g.moved) {
      const now = performance.now();
      const prev = lastTapRef.current;
      if (
        prev &&
        now - prev.time < 300 &&
        Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 30
      ) {
        lastTapRef.current = null;
        if (stateRef.current.scale > 1.2) {
          applyZoom(1);
        } else {
          applyZoom(2.5, e.clientX, e.clientY);
        }
      } else {
        lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
        // Single tap on outer backdrop (outside the actual image) closes at 1x
        if (
          stateRef.current.scale <= 1.02 &&
          (e.target as HTMLElement)?.dataset?.lightboxBackdrop === 'true'
        ) {
          onClose();
        }
      }
    }

    gestureRef.current.mode = 'idle';
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (item.type !== 'image') return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    applyZoom(stateRef.current.scale * factor, e.clientX, e.clientY);
  };

  const backdropAlpha = Math.max(0.45, 0.94 - (Math.max(0, dismissY) / 360) * 0.5);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${item.displayLocation} · ${item.dateLabel}`}
      className="lightbox-enter fixed inset-0 z-[100] flex flex-col backdrop-blur-md"
      style={{
        backgroundColor: `rgba(12, 8, 5, ${backdropAlpha.toFixed(2)})`,
        paddingTop: 'max(10px, env(safe-area-inset-top))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {/* Top floating controls */}
      <div className="relative z-20 flex items-center justify-between gap-3 px-4 py-2">
        <div className="min-w-0">
          <p
            className="truncate text-[16px] font-semibold text-[#f3dfb8]"
            style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}
          >
            {item.displayLocation} · {item.dateLabel}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {item.type === 'image' && (
            <>
              <button
                type="button"
                onClick={() => applyZoom(scale - 0.6)}
                disabled={scale <= MIN_SCALE}
                aria-label="Віддалити"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6c88e]/30 bg-[#2a1d14]/80 text-[#f5e0b4] transition active:scale-90 disabled:opacity-35"
              >
                <ZoomOut className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => applyZoom(1)}
                aria-label="Скинути масштаб"
                className="min-w-[50px] rounded-full border border-[#e6c88e]/30 bg-[#2a1d14]/80 px-2.5 py-1.5 text-center text-[11.5px] font-semibold tabular-nums text-[#f5e0b4] transition active:scale-95"
                style={{ fontFamily: 'var(--font-ui)' }}
              >
                {Math.round(scale * 100)}%
              </button>

              <button
                type="button"
                onClick={() => applyZoom(scale + 0.6)}
                disabled={scale >= MAX_SCALE}
                aria-label="Наблизити"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6c88e]/30 bg-[#2a1d14]/80 text-[#f5e0b4] transition active:scale-90 disabled:opacity-35"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити перегляд"
            className="ml-1 flex h-9 w-9 items-center justify-center rounded-full border border-[#e6c88e]/40 bg-[#3a281c]/90 text-[#fff0d0] transition active:scale-90"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main zoomable stage */}
      <div
        ref={stageRef}
        data-lightbox-backdrop="true"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="relative flex flex-1 items-center justify-center overflow-hidden px-3 py-2"
        style={{
          touchAction: item.type === 'image' ? 'none' : 'auto',
          cursor:
            item.type === 'image'
              ? scale > 1.02
                ? interacting
                  ? 'grabbing'
                  : 'grab'
                : 'zoom-in'
              : 'default',
        }}
      >
        {item.type === 'image' ? (
          <img
            src={mediaUrl}
            alt={item.displayLocation}
            draggable={false}
            className="max-h-full max-w-full select-none rounded-[6px] object-contain shadow-[0_24px_60px_rgba(0,0,0,0.72)]"
            style={{
              transform: `translate3d(${offset.x}px, ${offset.y + dismissY}px, 0) scale(${scale})`,
              transition: interacting
                ? 'none'
                : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
              willChange: 'transform',
            }}
          />
        ) : (
          <video
            src={mediaUrl}
            poster={posterUrl || undefined}
            controls
            autoPlay
            playsInline
            loop
            className="max-h-full max-w-full rounded-[8px] shadow-[0_24px_60px_rgba(0,0,0,0.72)]"
            {...({ 'webkit-playsinline': 'true' } as Record<string, string>)}
          />
        )}
      </div>

      {/* Subtle bottom hint */}
      <div className="flex min-h-[28px] items-center justify-center px-4">
        {item.type === 'image' && scale <= 1.02 && (
          <p
            className="text-center text-[11px] tracking-[0.04em] text-[#e8d4ac]/70"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            Зводь пальці або натисни двічі, щоб наблизити · Свайп вниз, щоб закрити
          </p>
        )}
      </div>
    </div>
  );
};
