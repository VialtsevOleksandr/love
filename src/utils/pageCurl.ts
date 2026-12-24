/**
 * Exact 2D perpendicular-bisector paper-curl math.
 * Holds corner C = (W, H) at live pointer position F = (fx, fy), enforces
 * left-spine reach constraints so the paper never tears off the binding,
 * and computes polygon clips for both the flat front face and reflected underside.
 */

export interface Point {
  x: number;
  y: number;
}

export interface CurlGeometry {
  frontClip: string;
  backClip: string;
  foldAngleDeg: number;
  /** 0 = completely flat, 1 = completely swept left */
  curlStrength: number;
  /** Clamped corner tip coordinates in px */
  fx: number;
  fy: number;
}

function clipHalfPlane(
  poly: Point[],
  px: number,
  py: number,
  nx: number,
  ny: number,
  keepPositive: boolean,
): Point[] {
  const out: Point[] = [];
  const n = poly.length;
  if (n === 0) return out;

  const signedDist = (pt: Point) => (pt.x - px) * nx + (pt.y - py) * ny;
  const inside = (d: number) => (keepPositive ? d >= -1e-5 : d <= 1e-5);

  for (let i = 0; i < n; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const da = signedDist(a);
    const db = signedDist(b);
    const inA = inside(da);
    const inB = inside(db);

    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const t = da / (da - db || 1e-9);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    } else if (!inA && inB) {
      const t = da / (da - db || 1e-9);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      out.push(b);
    }
  }

  return out;
}

function toClipPath(poly: Point[], W: number, H: number): string {
  if (poly.length < 3) return 'polygon(0% 0%, 0% 0%, 0% 0%)';
  const coords = poly.map(
    (pt) => `${((pt.x / W) * 100).toFixed(2)}% ${((pt.y / H) * 100).toFixed(2)}%`,
  );
  return `polygon(${coords.join(', ')})`;
}

/**
 * Computes exact 2D paper-curl geometry pulling bottom-right corner (W, H) to (rawFx, rawFy).
 */
export function computeCornerCurl(
  rawFx: number,
  rawFy: number,
  W: number,
  H: number,
): CurlGeometry {
  const safeW = Math.max(100, W);
  const safeH = Math.max(100, H);

  // Clamp pointer inside physical reach of the left book spine (bottom anchor (0,H) radius W, top anchor (0,0) radius hypot(W,H))
  let fx = rawFx;
  let fy = rawFy;

  // Constraint 1: distance from bottom-left spine (0, H) <= W
  const dxBottom = fx;
  const dyBottom = fy - safeH;
  const distBottom = Math.hypot(dxBottom, dyBottom);
  if (distBottom > safeW) {
    const s = safeW / distBottom;
    fx = dxBottom * s;
    fy = safeH + dyBottom * s;
  }

  // Constraint 2: distance from top-left spine (0, 0) <= hypot(W, H)
  const maxTopDist = Math.hypot(safeW, safeH);
  const distTop = Math.hypot(fx, fy);
  if (distTop > maxTopDist) {
    const s = maxTopDist / distTop;
    fx *= s;
    fy *= s;
  }

  // If corner is virtually flat at (W, H), show full front with empty back
  const vx = safeW - fx;
  const vy = safeH - fy;
  const dist = Math.hypot(vx, vy);

  if (dist < 2) {
    return {
      frontClip: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
      backClip: 'polygon(0% 0%, 0% 0%, 0% 0%)',
      foldAngleDeg: 0,
      curlStrength: 0,
      fx: safeW,
      fy: safeH,
    };
  }

  // Unit normal pointing toward the lifted corner C = (W, H)
  const nx = vx / dist;
  const ny = vy / dist;

  // Midpoint between (W, H) and finger F sits directly on the fold line
  const mx = (safeW + fx) * 0.5;
  const my = (safeH + fy) * 0.5;

  const rect: Point[] = [
    { x: 0, y: 0 },
    { x: safeW, y: 0 },
    { x: safeW, y: safeH },
    { x: 0, y: safeH },
  ];

  const frontPoly = clipHalfPlane(rect, mx, my, nx, ny, false);
  const peeledPoly = clipHalfPlane(rect, mx, my, nx, ny, true);

  // Reflect every peeled vertex across the fold line (corner C lands pixel-exact at finger F!)
  const reflectedPoly = peeledPoly.map((q) => {
    const d = (q.x - mx) * nx + (q.y - my) * ny;
    return {
      x: q.x - 2 * d * nx,
      y: q.y - 2 * d * ny,
    };
  });

  const foldAngleDeg = (Math.atan2(ny, nx) * 180) / Math.PI;
  const curlStrength = Math.max(0, Math.min(1, dist / (safeW * 1.4)));

  return {
    frontClip: toClipPath(frontPoly, safeW, safeH),
    backClip: toClipPath(reflectedPoly, safeW, safeH),
    foldAngleDeg,
    curlStrength,
    fx,
    fy,
  };
}
