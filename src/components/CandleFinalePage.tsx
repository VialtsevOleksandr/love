import React, { useEffect, useRef, useState } from 'react';

interface CandleFinalePageProps {
  onRestart: () => void;
  onCandleBlown: () => void;
  blown: boolean;
  onBlownChange: (blown: boolean) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  wobble: number;
  vwobble: number;
  color: string;
  alpha: number;
  shape: 'spark' | 'heart' | 'circle' | 'ribbon';
  gravity: number;
  drag: number;
  delay: number; // ms before spawning
  life: number; // ms elapsed
  maxLife: number; // ms duration
}

const CELEBRATION_PALETTE = [
  '#e0486f', // rich rose
  '#c7335c', // raspberry
  '#e5a225', // warm amber gold
  '#cf7d22', // antique bronze
  '#f07190', // bright blush
  '#ee8b52', // peach coral
  '#d4a843', // champagne gold
  '#9c5b9e', // plum accent
];

export const CandleFinalePage: React.FC<CandleFinalePageProps> = ({
  onRestart,
  onCandleBlown,
  blown,
  onBlownChange,
}) => {
  const [flash, setFlash] = useState(false);
  const [flameTilt, setFlameTilt] = useState(0);
  const [smokeKey, setSmokeKey] = useState(0);
  const swipeRef = useRef<{ startX: number; lastX: number; dist: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const launchCelebration = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const originX = rect.width / 2;
    const originY = rect.height * 0.42;
    const particles: Particle[] = [];

    const pushBurst = (count: number, delayMs: number, power: number, spreadUp: number) => {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.6 + Math.random() * 4.8) * power;
        const roll = Math.random();
        const shape: Particle['shape'] =
          roll > 0.7 ? 'ribbon' : roll > 0.44 ? 'heart' : roll > 0.18 ? 'spark' : 'circle';
        particles.push({
          x: originX + (Math.random() - 0.5) * 32,
          y: originY + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed * 0.85,
          vy: Math.sin(angle) * speed - spreadUp,
          size:
            shape === 'heart'
              ? 8 + Math.random() * 6
              : shape === 'ribbon'
                ? 7 + Math.random() * 6
                : 4.5 + Math.random() * 4.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.11,
          wobble: Math.random() * Math.PI * 2,
          vwobble: 0.08 + Math.random() * 0.12,
          color: CELEBRATION_PALETTE[Math.floor(Math.random() * CELEBRATION_PALETTE.length)],
          alpha: 1,
          shape,
          gravity: shape === 'ribbon' ? 0.055 : 0.085,
          drag: shape === 'ribbon' ? 0.978 : 0.986,
          delay: delayMs,
          life: 0,
          maxLife: 3200 + Math.random() * 1900, // ~3.2s to 5.1s!
        });
      }
    };

    // Wave 1: main birthday burst right from the flame
    pushBurst(88, 0, 1.05, 3.8);
    // Wave 2: lush follow-up shimmer burst
    pushBurst(44, 340, 0.92, 4.4);

    // Wave 3: gentle floating hearts rising from the lower part of the page
    for (let i = 0; i < 20; i += 1) {
      particles.push({
        x: 24 + Math.random() * (rect.width - 48),
        y: rect.height * (0.68 + Math.random() * 0.34),
        vx: (Math.random() - 0.5) * 0.55,
        vy: -(0.75 + Math.random() * 0.95),
        size: 8 + Math.random() * 7,
        rot: (Math.random() - 0.5) * 0.5,
        vrot: (Math.random() - 0.5) * 0.015,
        wobble: Math.random() * Math.PI * 2,
        vwobble: 0.04 + Math.random() * 0.03,
        color: i % 3 === 0 ? '#e5a225' : i % 2 === 0 ? '#e0486f' : '#f07190',
        alpha: 0.9,
        shape: 'heart',
        gravity: -0.004, // softly keeps drifting up
        drag: 0.995,
        delay: 500 + i * 190,
        life: 0,
        maxLife: 2900 + Math.random() * 1500,
      });
    }

    const drawHeart = (size: number) => {
      ctx.beginPath();
      const s = size * 0.55;
      ctx.moveTo(0, s * 0.3);
      ctx.bezierCurveTo(s, -s * 0.8, s * 1.6, s * 0.4, 0, s * 1.3);
      ctx.bezierCurveTo(-s * 1.6, s * 0.4, -s, -s * 0.8, 0, s * 0.3);
      ctx.fill();
    };

    let lastNow = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(8, now - lastNow));
      const frameScale = dt / 16.67;
      lastNow = now;

      ctx.clearRect(0, 0, rect.width, rect.height);
      let alive = 0;
      for (const p of particles) {
        if (p.delay > 0) {
          p.delay -= dt;
          alive += 1;
          continue;
        }
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        alive += 1;

        p.vy += p.gravity * frameScale;
        const drag = Math.pow(p.drag, frameScale);
        p.vx *= drag;
        p.x += (p.vx + (p.shape === 'ribbon' || p.gravity < 0 ? Math.sin(p.wobble) * 0.45 : 0)) * frameScale;
        p.y += p.vy * frameScale;
        p.rot += p.vrot * frameScale;
        p.wobble += p.vwobble * frameScale;

        const progress = p.life / p.maxLife;
        const fadeIn = p.gravity < 0 ? Math.min(1, progress * 7) : 1;
        const fadeOut = progress < 0.65 ? 1 : Math.max(0, 1 - (progress - 0.65) / 0.35);
        p.alpha = fadeIn * fadeOut;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        if (p.shape === 'heart') {
          drawHeart(p.size);
        } else if (p.shape === 'ribbon') {
          const flutter = 0.3 + 0.7 * Math.abs(Math.cos(p.wobble));
          ctx.fillRect(-p.size * 0.55, -p.size * 0.25 * flutter, p.size * 1.1, p.size * 0.5 * flutter);
        } else if (p.shape === 'spark') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.32, -p.size * 0.32);
          ctx.lineTo(p.size, 0);
          ctx.lineTo(p.size * 0.32, p.size * 0.32);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.32, p.size * 0.32);
          ctx.lineTo(-p.size, 0);
          ctx.lineTo(-p.size * 0.32, -p.size * 0.32);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (alive > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, rect.width, rect.height);
        rafRef.current = null;
      }
    };

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
  };

  const extinguish = () => {
    if (blown) return;
    onBlownChange(true);
    setFlash(true);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlash(false), 680);
    setFlameTilt(0);
    setSmokeKey((k) => k + 1);
    onCandleBlown();
    launchCelebration();
  };

  const relight = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    onBlownChange(false);
    setSmokeKey(0);
    setFlash(false);
    setFlameTilt(0);
  };

  const handleZonePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (blown) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    swipeRef.current = { startX: e.clientX, lastX: e.clientX, dist: 0 };
  };

  const handleZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!swipeRef.current || blown) return;
    const dx = e.clientX - swipeRef.current.startX;
    swipeRef.current.dist += Math.abs(e.clientX - swipeRef.current.lastX);
    swipeRef.current.lastX = e.clientX;
    setFlameTilt(Math.max(-36, Math.min(36, dx * 0.85)));
    if (swipeRef.current.dist > 44) {
      swipeRef.current = null;
      extinguish();
    }
  };

  const handleZonePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!swipeRef.current) return;
    swipeRef.current = null;
    extinguish();
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-5 pt-6 pb-5 text-center">
      {/* Golden sparkles, tumbling ribbons & rising hearts confetti canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 h-full w-full"
      />

      {/* Warm celebratory burst glow right when the candle pops out */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-700 ${
          flash ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(255, 210, 120, 0.52) 0%, rgba(240, 130, 160, 0.24) 42%, transparent 74%)',
        }}
      />

      {/* Subtle warm celebratory halo that lingers after the wish */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-[18%] left-1/2 h-80 w-80 -translate-x-1/2 rounded-full transition-opacity duration-1000 ${
          blown ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(244, 152, 178, 0.22) 0%, rgba(245, 201, 107, 0.14) 46%, transparent 74%)',
        }}
      />

      {/* Ambient candle warmth glow behind cake */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-[22%] left-1/2 h-64 w-64 -translate-x-1/2 rounded-full transition-opacity duration-700 ${
          blown ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(255, 198, 102, 0.42) 0%, rgba(255, 166, 92, 0.14) 48%, transparent 74%)',
        }}
      />

      {/* Headline */}
      <div className="relative z-10 mt-2 w-full">
        <h2
          className="whitespace-nowrap text-[clamp(22px,6.1vw,26px)] font-bold leading-[1.2] text-[#452c1b]"
          style={{ fontFamily: 'var(--font-hand)' }}
        >
          {blown ? 'Бажання загадано ✨' : 'Загадай бажання і задуй свічечку ✨'}
        </h2>
      </div>

      {/* Interactive Birthday Cake + Candle */}
      <div className="relative z-20 flex flex-col items-center">
        <div
          role="button"
          tabIndex={0}
          aria-label={blown ? 'Свічка задута' : 'Натисни або проведи пальцем по вогнику, щоб задути'}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              extinguish();
            }
          }}
          onPointerDown={handleZonePointerDown}
          onPointerMove={handleZonePointerMove}
          onPointerUp={handleZonePointerUp}
          onPointerCancel={() => {
            swipeRef.current = null;
            setFlameTilt(0);
          }}
          className="relative flex cursor-pointer flex-col items-center"
          style={{ touchAction: 'none' }}
        >
          <svg
            viewBox="0 0 240 245"
            className="h-[225px] w-[225px] overflow-visible drop-shadow-[0_14px_22px_rgba(68,40,22,0.22)]"
          >
            {/* Smoke wisp only right after blowing (don't replay when returning to page 14) */}
            {blown && smokeKey > 0 && (
              <g key={smokeKey} className="smoke-wisp">
                <path
                  d="M120 74 C112 58, 128 46, 118 30 C112 20, 122 10, 116 2"
                  fill="none"
                  stroke="#9c8d82"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <circle cx="123" cy="52" r="4" fill="#b4a79c" opacity="0.35" />
                <circle cx="115" cy="30" r="5.5" fill="#bfb3a9" opacity="0.28" />
              </g>
            )}

            {/* Animated flickering flame */}
            {!blown && (
              <g
                style={{
                  transformOrigin: '120px 76px',
                  transform: `rotate(${flameTilt}deg)`,
                  transition: 'transform 120ms ease-out',
                }}
              >
                <g className="flame-flicker" style={{ transformOrigin: '120px 76px' }}>
                  {/* Outer halo */}
                  <ellipse cx="120" cy="55" rx="22" ry="28" fill="rgba(255, 198, 92, 0.25)" />
                  {/* Outer flame */}
                  <path
                    d="M120 27 C134 45, 134 66, 120 74 C106 66, 106 45, 120 27 Z"
                    fill="#ff982b"
                  />
                  {/* Middle warm yellow */}
                  <path
                    d="M120 38 C129 51, 129 66, 120 72 C111 66, 111 51, 120 38 Z"
                    fill="#ffd859"
                  />
                  {/* Inner bright core */}
                  <ellipse cx="120" cy="63" rx="4.2" ry="7.2" fill="#fff8d9" />
                </g>
              </g>
            )}

            {/* Candle wick */}
            <path d="M120 74 L120 84" stroke="#3e2c22" strokeWidth="2.8" strokeLinecap="round" />

            {/* Striped birthday candle */}
            <rect x="111" y="83" width="18" height="44" rx="5" fill="#fff7ec" stroke="#d5baa2" strokeWidth="1.2" />
            <path d="M111 94 L129 88 L129 94 L111 100 Z" fill="#f29cb0" opacity="0.88" />
            <path d="M111 108 L129 102 L129 108 L111 114 Z" fill="#f29cb0" opacity="0.88" />
            <path d="M111 121 L129 116 L129 122 L111 127 Z" fill="#f29cb0" opacity="0.88" />

            {/* Ceramic plate */}
            <ellipse cx="120" cy="212" rx="98" ry="18" fill="#efe3d2" stroke="#c8b095" strokeWidth="2" />
            <ellipse cx="120" cy="208" rx="84" ry="13" fill="#faf3e8" />

            {/* Lower cake sponge */}
            <path
              d="M44 158 L44 202 C44 214, 196 214, 196 202 L196 158 Z"
              fill="#e3b18a"
              stroke="#b87f5a"
              strokeWidth="1.6"
            />
            {/* Cream filling band */}
            <path
              d="M44 181 Q64 189 84 181 T124 181 T164 181 T196 181"
              fill="none"
              stroke="#fff4e4"
              strokeWidth="5"
              strokeLinecap="round"
            />

            {/* Cream icing top & drips */}
            <path
              d="M44 156 C44 140, 196 140, 196 156 C196 168, 186 175, 178 171 C171 168, 169 156, 161 159 C153 162, 152 179, 142 178 C132 177, 130 160, 120 160 C110 160, 108 175, 98 174 C88 173, 86 158, 76 160 C66 162, 65 174, 56 171 C49 169, 44 164, 44 156 Z"
              fill="#fff7eb"
              stroke="#dec5aa"
              strokeWidth="1.4"
            />
            {/* Top icing oval */}
            <ellipse cx="120" cy="144" rx="76" ry="20" fill="#fffaf2" stroke="#e4cfb6" strokeWidth="1.2" />

            {/* Decorative berries & golden sprinkles */}
            <circle cx="80" cy="142" r="9" fill="#d95c73" />
            <circle cx="77" cy="139" r="2.6" fill="#ffa8b6" />
            <circle cx="160" cy="142" r="9" fill="#d95c73" />
            <circle cx="157" cy="139" r="2.6" fill="#ffa8b6" />
            <circle cx="96" cy="153" r="6" fill="#b84a62" />
            <circle cx="144" cy="153" r="6" fill="#b84a62" />

            {/* Golden sprinkles */}
            <rect x="66" y="148" width="6" height="2.4" rx="1.2" fill="#e5b34f" transform="rotate(24 66 148)" />
            <rect x="102" y="137" width="6" height="2.4" rx="1.2" fill="#f097ad" transform="rotate(-18 102 137)" />
            <rect x="135" y="137" width="6" height="2.4" rx="1.2" fill="#e5b34f" transform="rotate(30 135 137)" />
            <rect x="171" y="148" width="6" height="2.4" rx="1.2" fill="#f097ad" transform="rotate(-25 171 148)" />
            <rect x="115" y="152" width="6" height="2.4" rx="1.2" fill="#e5b34f" transform="rotate(14 115 152)" />
          </svg>
        </div>

        {/* Message or interaction hint (ZERO trailing periods!) */}
        <div className="mt-2 min-h-[76px] max-w-[290px]">
          {blown ? (
            <p
              className="wish-reveal text-[28px] font-bold leading-[1.24] text-[#452b1b]"
              style={{ fontFamily: 'var(--font-hand)' }}
            >
              Сподіваюся, що воно обов&apos;язково здійсниться 🩷
            </p>
          ) : (
            <p
              className="text-[13px] font-medium leading-[1.45] text-[#7a5d42]"
              style={{ fontFamily: 'var(--font-ui)' }}
            >
              Натисни або проведи пальцем по вогнику, щоб задути
            </p>
          )}
        </div>
      </div>

      {/* Subtle footer buttons */}
      <div className="relative z-20 flex items-center justify-center gap-3 pb-1">
        {blown && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={relight}
            className="rounded-full border border-[#d6be9c] bg-[#f8efe0] px-4 py-2 text-[12.5px] font-medium text-[#5f432b] shadow-sm transition active:scale-95"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            Запалити ще раз ✨
          </button>
        )}
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onClick={onRestart}
          className="rounded-full border border-[#c7a982] bg-[#efe0c8] px-4 py-2 text-[12.5px] font-medium text-[#4f3621] shadow-sm transition active:scale-95"
          style={{ fontFamily: 'var(--font-ui)' }}
        >
          На початок ↺
        </button>
      </div>
    </div>
  );
};
