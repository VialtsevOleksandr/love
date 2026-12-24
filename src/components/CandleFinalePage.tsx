import React, { useEffect, useRef, useState } from 'react';

interface CandleFinalePageProps {
  onRestart: () => void;
  onCandleBlown: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  color: string;
  alpha: number;
  shape: 'spark' | 'heart' | 'circle';
  life: number;
  maxLife: number;
}

export const CandleFinalePage: React.FC<CandleFinalePageProps> = ({
  onRestart,
  onCandleBlown,
}) => {
  const [blown, setBlown] = useState(false);
  const [flameTilt, setFlameTilt] = useState(0);
  const [smokeKey, setSmokeKey] = useState(0);
  const swipeRef = useRef<{ startX: number; lastX: number; dist: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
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
    const palette = ['#f5c96b', '#ffdf95', '#ff9ebb', '#ffd6e0', '#ffffff', '#e8a25d'];
    const particles: Particle[] = [];

    for (let i = 0; i < 68; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 5.2;
      const shapeRoll = Math.random();
      particles.push({
        x: originX + (Math.random() - 0.5) * 24,
        y: originY + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.8,
        size: shapeRoll > 0.72 ? 8 + Math.random() * 5 : 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.14,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        shape: shapeRoll > 0.75 ? 'heart' : shapeRoll > 0.4 ? 'spark' : 'circle',
        life: 0,
        maxLife: 85 + Math.random() * 55,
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

    const tick = () => {
      ctx.clearRect(0, 0, rect.width, rect.height);
      let alive = 0;
      for (const p of particles) {
        p.life += 1;
        if (p.life >= p.maxLife) continue;
        alive += 1;
        p.vy += 0.065;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        p.alpha = Math.max(0, 1 - Math.pow(p.life / p.maxLife, 1.8));

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        if (p.shape === 'heart') {
          drawHeart(p.size);
        } else if (p.shape === 'spark') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.35, -p.size * 0.35);
          ctx.lineTo(p.size, 0);
          ctx.lineTo(p.size * 0.35, p.size * 0.35);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.35, p.size * 0.35);
          ctx.lineTo(-p.size, 0);
          ctx.lineTo(-p.size * 0.35, -p.size * 0.35);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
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
    setBlown(true);
    setFlameTilt(0);
    setSmokeKey((k) => k + 1);
    onCandleBlown();
    launchCelebration();
  };

  const relight = () => {
    setBlown(false);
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
    <div className="relative flex h-full w-full flex-col items-center justify-between px-5 pt-6 pb-5 text-center">
      {/* Golden sparkles & pink hearts confetti canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 h-full w-full"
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
      <div className="relative z-10 mt-2">
        <h2
          className="text-[31px] font-bold leading-[1.2] text-[#452c1b]"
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
            {/* Smoke wisp when blown out */}
            {blown && (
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
