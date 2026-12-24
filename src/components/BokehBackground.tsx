import React, { useEffect, useMemo, useState } from 'react';
import { AtmosphereLayer } from './AtmosphereLayer';

interface Vec2 {
  x: number;
  y: number;
}

function quadBezier(t: number, p0: Vec2, p1: Vec2, p2: Vec2): Vec2 {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

interface GarlandBulb {
  x: number;
  y: number;
  drop: number;
  tilt: number;
  delay: string;
  dur: string;
  swayDur: string;
}

const AMBIENT_GLOWS = [
  { x: '14%', y: '24%', size: 320, delay: '0s', dur: '13s', color: 'rgba(222, 165, 92, 0.14)' },
  { x: '86%', y: '26%', size: 340, delay: '2.2s', dur: '15s', color: 'rgba(205, 134, 78, 0.12)' },
  { x: '20%', y: '86%', size: 280, delay: '1.1s', dur: '14s', color: 'rgba(216, 168, 108, 0.1)' },
  { x: '82%', y: '84%', size: 340, delay: '3.4s', dur: '16s', color: 'rgba(190, 122, 80, 0.11)' },
];

export const BokehBackground: React.FC = () => {
  const [vw, setVw] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 440,
  );

  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Build crisp 1:1 unstretched swags spanning the exact viewport width (iPhone 375px -> 2560px desktop!)
  const { frontPath, backPath, frontBulbs, backBulbs } = useMemo(() => {
    const isDesktop = vw >= 768;
    const swagCount = isDesktop ? Math.max(3, Math.round(vw / 290)) : 2;
    const swagW = (vw + 24) / swagCount;
    const sagFront = isDesktop ? 82 : 58;
    const topAnchor = isDesktop ? 12 : 8;

    let fPath = '';
    const fBulbs: GarlandBulb[] = [];
    let idx = 0;

    for (let s = 0; s < swagCount; s += 1) {
      const p0 = {
        x: -12 + s * swagW,
        y: topAnchor + (s % 2 === 0 ? 0 : 10),
      };
      const p2 = {
        x: -12 + (s + 1) * swagW,
        y: topAnchor + ((s + 1) % 2 === 0 ? 0 : 10),
      };
      const p1 = {
        x: (p0.x + p2.x) / 2,
        y: Math.max(p0.y, p2.y) + sagFront,
      };

      fPath += s === 0 ? `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)}` : '';
      fPath += ` Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;

      const bulbsPerSwag = isDesktop ? 4 : 4;
      for (let b = 0; b < bulbsPerSwag; b += 1) {
        const t = (b + 0.55) / (bulbsPerSwag + 0.1);
        const pt = quadBezier(t, p0, p1, p2);
        fBulbs.push({
          x: pt.x,
          y: pt.y,
          drop: idx % 2 === 0 ? 9 : 13,
          tilt: idx % 3 === 0 ? -3 : idx % 3 === 1 ? 2.5 : 0,
          delay: `${((idx * 0.43) % 4).toFixed(2)}s`,
          dur: `${2.8 + (idx % 5) * 0.65}s`,
          swayDur: `${5.2 + (idx % 4) * 1.1}s`,
        });
        idx += 1;
      }
    }

    // Back depth strand
    const backSwagCount = Math.max(1, Math.floor(swagCount / 1.5));
    const backW = (vw + 24) / backSwagCount;
    let bPath = '';
    const bBulbs: Array<{ x: number; y: number; delay: string; dur: string }> = [];
    let bIdx = 0;
    for (let s = 0; s < backSwagCount; s += 1) {
      const p0 = { x: -12 + s * backW, y: 18 };
      const p2 = { x: -12 + (s + 1) * backW, y: 18 };
      const p1 = { x: (p0.x + p2.x) / 2, y: isDesktop ? 102 : 76 };
      bPath += s === 0 ? `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)}` : '';
      bPath += ` Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
      const count = isDesktop ? 5 : 4;
      for (let b = 0; b < count; b += 1) {
        const t = (b + 0.5) / count;
        const pt = quadBezier(t, p0, p1, p2);
        bBulbs.push({
          x: pt.x,
          y: pt.y,
          delay: `${((bIdx * 0.6) % 4).toFixed(2)}s`,
          dur: `${3.6 + (bIdx % 3) * 0.8}s`,
        });
        bIdx += 1;
      }
    }

    return { frontPath: fPath, backPath: bPath, frontBulbs: fBulbs, backBulbs: bBulbs };
  }, [vw]);

  const svgH = vw >= 768 ? 190 : 145;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 92% 72% at 50% 24%, #33241b 0%, #201610 54%, #120c08 100%)',
      }}
    >
      {/* Subtle architectural dark walnut surface grain */}
      <div
        className="absolute inset-0 opacity-22"
        style={{
          backgroundImage:
            'repeating-linear-gradient(96deg, rgba(255,214,165,0.03) 0px, rgba(255,214,165,0.03) 1px, transparent 1px, transparent 28px), repeating-linear-gradient(96deg, rgba(0,0,0,0.09) 0px, rgba(0,0,0,0.09) 2px, transparent 2px, transparent 54px)',
        }}
      />

      {/* Soft overhead studio spotlight illuminating the album */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle 480px at 50% 48%, rgba(255, 224, 175, 0.13) 0%, rgba(255, 200, 140, 0.035) 48%, transparent 78%)',
        }}
      />

      {/* Slow lamp-light beams drifting across the desk */}
      <div className="light-beam light-beam-a" />
      <div className="light-beam light-beam-b" />

      {/* Warm out-of-focus amber bokeh pools */}
      {AMBIENT_GLOWS.map((orb, idx) => (
        <span
          key={idx}
          className="bokeh-orb absolute rounded-full"
          style={{
            left: orb.x,
            top: orb.y,
            width: orb.size,
            height: orb.size,
            transform: 'translate(-50%, -50%)',
            background: `radial-gradient(circle, ${orb.color} 0%, rgba(200, 142, 82, 0.02) 52%, transparent 74%)`,
            animationDelay: orb.delay,
            animationDuration: orb.dur,
          }}
        />
      ))}

      {/* 1:1 unstretched Edison festoon garland spanning full viewport */}
      <svg
        width="100%"
        height={svgH}
        viewBox={`0 0 ${vw} ${svgH}`}
        className="absolute inset-x-0 top-0 overflow-visible"
      >
        <defs>
          <radialGradient id="bulbAuraWide" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffda82" stopOpacity="0.62" />
            <stop offset="32%" stopColor="#ffb44f" stopOpacity="0.28" />
            <stop offset="68%" stopColor="#f09234" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#f09234" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bulbCoreBloom" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor="#fffef2" stopOpacity="0.95" />
            <stop offset="48%" stopColor="#ffd97d" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffaa40" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bulbGlass" cx="42%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#fffce8" stopOpacity="0.98" />
            <stop offset="42%" stopColor="#ffd87e" stopOpacity="0.92" />
            <stop offset="82%" stopColor="#e39438" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#9c581c" stopOpacity="0.78" />
          </radialGradient>
          <linearGradient id="brassCap" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#322319" />
            <stop offset="38%" stopColor="#836241" />
            <stop offset="68%" stopColor="#523925" />
            <stop offset="100%" stopColor="#241810" />
          </linearGradient>
        </defs>

        {/* Back depth strand */}
        <path
          d={backPath}
          fill="none"
          stroke="rgba(48, 34, 24, 0.72)"
          strokeWidth="1.2"
        />
        {backBulbs.map((b, i) => (
          <g
            key={`back-${i}`}
            transform={`translate(${b.x.toFixed(1)}, ${b.y.toFixed(1)})`}
            opacity="0.62"
          >
            <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(48,34,24,0.8)" strokeWidth="0.9" />
            <circle
              cx="0"
              cy="12"
              r="22"
              fill="url(#bulbAuraWide)"
              className="garland-shimmer"
              style={{ animationDelay: b.delay, animationDuration: b.dur }}
            />
            <rect x="-2.2" y="5.5" width="4.4" height="3.2" rx="0.8" fill="#463223" />
            <circle cx="0" cy="11.5" r="4" fill="url(#bulbGlass)" />
            <circle cx="-1" cy="10.2" r="1" fill="#fffef5" opacity="0.72" />
          </g>
        ))}

        {/* Front braided cord soft shadow */}
        <path
          d={frontPath}
          fill="none"
          stroke="rgba(8, 4, 2, 0.48)"
          strokeWidth="3.6"
          transform="translate(0, 3)"
        />
        {/* Front hero cord */}
        <path
          d={frontPath}
          fill="none"
          stroke="#2c1e15"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Highlight thread on cord */}
        <path
          d={frontPath}
          fill="none"
          stroke="rgba(196, 150, 100, 0.36)"
          strokeWidth="0.75"
          transform="translate(0, -0.6)"
        />

        {/* Foreground Edison teardrop bulbs with lively shimmer + gentle sway */}
        {frontBulbs.map((b, i) => (
          <g
            key={`front-${i}`}
            transform={`translate(${b.x.toFixed(1)}, ${b.y.toFixed(1)})`}
          >
            <g
              className="bulb-sway"
              style={{
                transformOrigin: '0px 0px',
                animationDelay: b.delay,
                animationDuration: b.swayDur,
              }}
            >
              <g transform={`rotate(${b.tilt})`}>
                <circle cx="0" cy="0" r="2.1" fill="#3a281b" />
                <line x1="0" y1="0" x2="0" y2={b.drop} stroke="#2a1c13" strokeWidth="1.3" />

                <g transform={`translate(0, ${b.drop})`}>
                  {/* Wide pulsing golden halo */}
                  <circle
                    cx="0"
                    cy="12"
                    r="38"
                    fill="url(#bulbAuraWide)"
                    className="garland-shimmer"
                    style={{
                      transformOrigin: '0px 12px',
                      animationDelay: b.delay,
                      animationDuration: b.dur,
                    }}
                  />

                  {/* Ribbed antique brass socket */}
                  <rect x="-3.4" y="-0.5" width="6.8" height="6" rx="1.2" fill="url(#brassCap)" />
                  <line x1="-3.1" y1="1.8" x2="3.1" y2="1.8" stroke="rgba(255,222,165,0.3)" strokeWidth="0.65" />
                  <line x1="-3.1" y1="3.8" x2="3.1" y2="3.8" stroke="rgba(0,0,0,0.48)" strokeWidth="0.65" />

                  {/* Edison teardrop glass bulb */}
                  <path
                    d="M -3 5 C -5 8, -6.8 11.4, -6.1 14.8 C -5.4 18, -3 19.8, 0 19.8 C 3 19.8, 5.4 18, 6.1 14.8 C 6.8 11.4, 5 8, 3 5 Z"
                    fill="url(#bulbGlass)"
                    stroke="rgba(255, 244, 210, 0.5)"
                    strokeWidth="0.5"
                  />

                  {/* Pulsing warm core bloom */}
                  <circle
                    cx="0"
                    cy="12.5"
                    r="11"
                    fill="url(#bulbCoreBloom)"
                    className="filament-pulse"
                    style={{ animationDelay: b.delay, animationDuration: b.dur }}
                  />

                  {/* Glowing tungsten filament loop */}
                  <path
                    d="M -1.4 6.6 L -1.2 12.6 Q 0 15 1.2 12.6 L 1.4 6.6"
                    fill="none"
                    stroke="#fffdf2"
                    strokeWidth="1.05"
                    strokeLinecap="round"
                    className="filament-pulse"
                    style={{ animationDelay: b.delay, animationDuration: b.dur }}
                  />

                  {/* Curved glass specular reflection */}
                  <path
                    d="M -3.7 10.2 C -4.4 12.1, -4.2 14, -3.3 15.5"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                    opacity="0.62"
                  />
                </g>
              </g>
            </g>
          </g>
        ))}
      </svg>

      {/* Floating golden dust, sparks and tiny hearts */}
      <AtmosphereLayer />

      {/* Subtle warm dark desk vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 88% 82% at 50% 48%, transparent 46%, rgba(8, 5, 3, 0.62) 100%)',
        }}
      />
    </div>
  );
};
