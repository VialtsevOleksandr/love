import React, { useEffect, useRef } from 'react';

/**
 * Ambient atmosphere around the book: drifting golden dust motes caught in a
 * lamp beam, soft twinkling sparks and the occasional tiny heart floating up.
 * Pure canvas, sprite based (no shadowBlur) so it stays cheap on phones.
 */

interface Mote {
  x: number;
  y: number;
  size: number; // sprite diameter in px
  vy: number;
  sway: number;
  swayFreq: number;
  phase: number;
  twinkle: number; // twinkle speed
  base: number; // base alpha
  kind: 'dust' | 'spark' | 'heart';
  rot: number;
  vrot: number;
}

function makeGlowSprite(rgb: string): HTMLCanvasElement {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, `rgba(${rgb}, 1)`);
    grad.addColorStop(0.28, `rgba(${rgb}, 0.55)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  }
  return c;
}

function drawHeart(ctx: CanvasRenderingContext2D, size: number): void {
  const s = size * 0.5;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(s, -s * 0.7, s * 1.5, s * 0.5, 0, s * 1.3);
  ctx.bezierCurveTo(-s * 1.5, s * 0.5, -s, -s * 0.7, 0, s * 0.35);
  ctx.fill();
}

export const AtmosphereLayer: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dustSprite = makeGlowSprite('255, 226, 168');
    const sparkSprite = makeGlowSprite('255, 244, 214');

    let w = 0;
    let h = 0;
    let raf: number | null = null;
    let motes: Mote[] = [];

    const rand = (a: number, b: number) => a + Math.random() * (b - a);

    const spawn = (kind: Mote['kind'], anywhere: boolean): Mote => {
      const x = rand(0, w);
      const y = anywhere ? rand(0, h) : h + rand(10, 60);
      if (kind === 'heart') {
        return {
          x, y, kind,
          size: rand(7, 12),
          vy: -rand(0.22, 0.4),
          sway: rand(10, 22),
          swayFreq: rand(0.0006, 0.0011),
          phase: rand(0, Math.PI * 2),
          twinkle: 0,
          base: rand(0.2, 0.34),
          rot: rand(-0.3, 0.3),
          vrot: rand(-0.004, 0.004),
        };
      }
      if (kind === 'spark') {
        return {
          x, y, kind,
          size: rand(14, 26),
          vy: -rand(0.05, 0.16),
          sway: rand(6, 14),
          swayFreq: rand(0.0004, 0.0009),
          phase: rand(0, Math.PI * 2),
          twinkle: rand(0.0011, 0.0024),
          base: rand(0.35, 0.7),
          rot: 0,
          vrot: 0,
        };
      }
      return {
        x, y, kind,
        size: rand(5, 11),
        vy: -rand(0.04, 0.2),
        sway: rand(8, 20),
        swayFreq: rand(0.0003, 0.0008),
        phase: rand(0, Math.PI * 2),
        twinkle: rand(0.0005, 0.0015),
        base: rand(0.22, 0.55),
        rot: 0,
        vrot: 0,
      };
    };

    const build = () => {
      const small = w < 600;
      const dust = small ? 34 : 60;
      const sparks = small ? 7 : 12;
      const hearts = small ? 4 : 7;
      motes = [
        ...Array.from({ length: dust }, () => spawn('dust', true)),
        ...Array.from({ length: sparks }, () => spawn('spark', true)),
        ...Array.from({ length: hearts }, () => spawn('heart', true)),
      ];
    };

    const resize = () => {
      // Soft dust sprites look identical at DPR 1 on phones and use 4x less GPU fill rate
      w = window.innerWidth;
      h = window.innerHeight;
      const dpr = w < 600 ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (reduced) frame(performance.now());
    };

    const frame = (now: number) => {
      if (document.documentElement.classList.contains('dbg-no-bganim')) {
        ctx.clearRect(0, 0, w, h);
        if (!reduced) raf = requestAnimationFrame(frame);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < motes.length; i += 1) {
        const m = motes[i];
        if (!reduced) {
          m.y += m.vy;
          m.rot += m.vrot;
        }
        const px = m.x + Math.sin(now * m.swayFreq + m.phase) * m.sway;

        if (m.y < -40) {
          motes[i] = spawn(m.kind, false);
          continue;
        }

        // fade near top and bottom edges so nothing pops in or out
        const edge = Math.min(1, Math.max(0, Math.min(m.y, h - m.y) / 90));

        if (m.kind === 'heart') {
          ctx.save();
          ctx.translate(px, m.y);
          ctx.rotate(m.rot);
          ctx.globalAlpha = m.base * edge;
          ctx.fillStyle = '#ff9ebb';
          drawHeart(ctx, m.size);
          ctx.restore();
        } else {
          const tw = m.twinkle
            ? 0.55 + 0.45 * Math.sin(now * m.twinkle + m.phase)
            : 1;
          ctx.globalAlpha = Math.max(0, m.base * tw * edge);
          const sprite = m.kind === 'spark' ? sparkSprite : dustSprite;
          ctx.drawImage(sprite, px - m.size / 2, m.y - m.size / 2, m.size, m.size);
        }
      }
      ctx.globalAlpha = 1;
      if (!reduced) raf = requestAnimationFrame(frame);
    };

    resize();
    window.addEventListener('resize', resize);
    if (!reduced) raf = requestAnimationFrame(frame);

    return () => {
      window.removeEventListener('resize', resize);
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
    />
  );
};
