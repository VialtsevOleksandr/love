import React from 'react';

/**
 * Hand-made scrapbook decorations that live in the free paper above and below
 * each polaroid. Every page (1..13) has its own distinct curated recipe so
 * consecutive or distant pages do not feel copy-pasted. Fully deterministic
 * (no Math.random), so the peeling-page copy and the base-page copy match.
 *
 * Security note: keep all note texts generic (no private photo captions or
 * dates here, because this file is bundled in plaintext).
 */

const INK = '#8d6e50';
const ROSE = '#d06c85';
const ROSE_SOFT = 'rgba(226, 134, 158, 0.24)';
const GOLD = '#c9973e';
const SAGE = '#89a384';
const SAGE_DARK = '#668061';
const LAVENDER = '#9d8cb0';

type DoodleKind =
  | 'heart'
  | 'doubleHeart'
  | 'sparkle'
  | 'stars'
  | 'constellation'
  | 'moon'
  | 'squiggle'
  | 'loopLine'
  | 'flourish'
  | 'leaf'
  | 'branch'
  | 'flower'
  | 'daisy'
  | 'lavender'
  | 'bow'
  | 'note';

interface Placement {
  kind: DoodleKind;
  offsetY: number; // subtle vertical jitter in px
  rot: number; // deg
  scale?: number;
  text?: string;
  tape?: 'blush' | 'kraft' | 'sage';
  big?: boolean;
}

const Doodle: React.FC<{ p: Placement; fit: number }> = ({ p, fit }) => {
  const style: React.CSSProperties = {
    transform: `translateY(${p.offsetY}px) rotate(${p.rot}deg) scale(${(p.scale ?? 1) * fit})`,
  };
  let body: React.ReactNode = null;

  switch (p.kind) {
    case 'heart':
      body = (
        <svg width="34" height="32" viewBox="0 0 34 32" fill="none">
          <path
            d="M17 27 C6.5 19.5 3.5 13.5 4.5 9 C5.5 4.5 11 3.5 14 7.5 C15.4 9.3 16.5 10.4 17 11.2 C17.6 10.4 18.6 9.3 20 7.5 C23 3.5 28.5 4.5 29.5 9 C30.5 13.5 27.5 19.5 17 27 Z"
            stroke={ROSE}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={ROSE_SOFT}
          />
          <circle cx="28" cy="5.5" r="1.3" fill={GOLD} opacity="0.8" />
        </svg>
      );
      break;

    case 'doubleHeart':
      body = (
        <svg width="54" height="34" viewBox="0 0 54 34" fill="none">
          <path
            d="M17 28 C8 21.5 5 16 6 12 C7 8 11.5 7 14 10.5 C15.2 12 16.3 13 17 13.6 C17.7 13 18.8 12 20 10.5 C22.5 7 27 8 28 12 C29 16 26 21.5 17 28 Z"
            stroke={ROSE}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="rgba(226,134,158,0.18)"
          />
          <path
            d="M38 22 C31.5 17.2 29.5 13.3 30.2 10.2 C30.9 7.2 34.2 6.5 36.1 9 C37 10.1 37.6 10.8 38 11.3 C38.5 10.8 39.1 10.1 40 9 C41.9 6.5 45.2 7.2 45.9 10.2 C46.6 13.3 44.5 17.2 38 22 Z"
            stroke={GOLD}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="rgba(208,163,80,0.16)"
          />
        </svg>
      );
      break;

    case 'sparkle':
      body = (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <path
            d="M15 2 L17.4 12.6 L28 15 L17.4 17.4 L15 28 L12.6 17.4 L2 15 L12.6 12.6 Z"
            fill={GOLD}
            opacity="0.86"
          />
          <circle cx="26" cy="5.5" r="1.8" fill={ROSE} opacity="0.7" />
          <circle cx="5.5" cy="25" r="1.3" fill={GOLD} opacity="0.65" />
        </svg>
      );
      break;

    case 'stars':
      body = (
        <svg width="68" height="30" viewBox="0 0 68 30" fill="none">
          <path d="M11 6 L13 12 L19 14 L13 16 L11 22 L9 16 L3 14 L9 12 Z" fill={GOLD} opacity="0.84" />
          <path d="M35 2 L36.6 7 L42 8.6 L36.6 10.2 L35 15 L33.4 10.2 L28 8.6 L33.4 7 Z" fill={ROSE} opacity="0.72" />
          <path d="M56 11 L58 17 L64 19 L58 21 L56 27 L54 21 L48 19 L54 17 Z" fill={GOLD} opacity="0.76" />
          <circle cx="24" cy="22" r="1.2" fill={GOLD} opacity="0.55" />
          <circle cx="48" cy="6" r="1.1" fill={ROSE} opacity="0.5" />
        </svg>
      );
      break;

    case 'constellation':
      body = (
        <svg width="92" height="34" viewBox="0 0 92 34" fill="none">
          <path
            d="M12 22 L40 9 L66 20 L82 8"
            stroke={GOLD}
            strokeWidth="1"
            strokeDasharray="2.5 3.5"
            opacity="0.62"
          />
          <path d="M12 16 L13.4 20.6 L18 22 L13.4 23.4 L12 28 L10.6 23.4 L6 22 L10.6 20.6 Z" fill={GOLD} opacity="0.85" />
          <path d="M40 3 L41.2 7.8 L46 9 L41.2 10.2 L40 15 L38.8 10.2 L34 9 L38.8 7.8 Z" fill={ROSE} opacity="0.72" />
          <circle cx="66" cy="20" r="2.2" fill={GOLD} opacity="0.82" />
          <path d="M82 3 L83.1 6.9 L87 8 L83.1 9.1 L82 13 L80.9 9.1 L77 8 L80.9 6.9 Z" fill={GOLD} opacity="0.82" />
        </svg>
      );
      break;

    case 'moon':
      body = (
        <svg width="52" height="38" viewBox="0 0 52 38" fill="none">
          <path
            d="M27 6 C18.5 7 13 13.5 14 21.5 C15 29.5 22 34.5 30 32.5 C23.5 31.2 19.2 26 19.5 19.5 C19.8 13.2 22.8 8.7 27 6 Z"
            fill="rgba(208,163,80,0.28)"
            stroke={GOLD}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M36 9 L37.2 12.8 L41 14 L37.2 15.2 L36 19 L34.8 15.2 L31 14 L34.8 12.8 Z" fill={GOLD} opacity="0.86" />
          <circle cx="43" cy="24" r="1.4" fill={ROSE} opacity="0.65" />
          <circle cx="8" cy="11" r="1.2" fill={GOLD} opacity="0.6" />
        </svg>
      );
      break;

    case 'squiggle':
      body = (
        <svg width="92" height="18" viewBox="0 0 92 18" fill="none">
          <path
            d="M4 10 C10 2, 16 2, 22 10 S34 18, 41 10 S53 2, 60 10 S72 18, 88 8"
            stroke={INK}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.52"
          />
        </svg>
      );
      break;

    case 'loopLine':
      body = (
        <svg width="104" height="24" viewBox="0 0 104 24" fill="none">
          <path
            d="M3 15 C22 15, 36 14, 44 9 C50 5, 51 1, 46 3 C41 5, 42 15, 52 16 C62 17, 74 14, 101 13"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.56"
          />
        </svg>
      );
      break;

    case 'flourish':
      body = (
        <svg width="112" height="24" viewBox="0 0 112 24" fill="none">
          <path
            d="M4 12 C18 12, 26 6, 36 12 C42 15.5, 45 14, 48 12"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.56"
          />
          <path
            d="M108 12 C94 12, 86 6, 76 12 C70 15.5, 67 14, 64 12"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.56"
          />
          <path
            d="M56 17 C51.5 13.5, 50.5 10.5, 52.5 8.5 C54 7, 55.4 8, 56 9.3 C56.6 8, 58 7, 59.5 8.5 C61.5 10.5, 60.5 13.5, 56 17 Z"
            fill={ROSE}
            opacity="0.78"
          />
        </svg>
      );
      break;

    case 'leaf':
      body = (
        <svg width="54" height="38" viewBox="0 0 54 38" fill="none">
          <path
            d="M5 29 C7 11 25 2 47 6 C47 23 33 36 5 29 Z"
            fill={SAGE}
            opacity="0.5"
            stroke={SAGE_DARK}
            strokeWidth="1.2"
          />
          <path d="M5 29 C17 21 29 15 43 9" stroke={SAGE_DARK} strokeWidth="1.15" opacity="0.78" />
          <path d="M17 23 L19 13 M25 18 L28 10 M33 13 L37 7.5" stroke={SAGE_DARK} strokeWidth="0.9" opacity="0.58" />
        </svg>
      );
      break;

    case 'branch':
      body = (
        <svg width="84" height="34" viewBox="0 0 84 34" fill="none">
          <path
            d="M5 26 C26 19 48 14 78 9"
            stroke={SAGE_DARK}
            strokeWidth="1.35"
            strokeLinecap="round"
            opacity="0.75"
          />
          <ellipse cx="22" cy="14" rx="8" ry="4" transform="rotate(-38 22 14)" fill={SAGE} opacity="0.52" stroke={SAGE_DARK} strokeWidth="0.9" />
          <ellipse cx="32" cy="25" rx="7.5" ry="3.8" transform="rotate(14 32 25)" fill={SAGE} opacity="0.48" stroke={SAGE_DARK} strokeWidth="0.9" />
          <ellipse cx="46" cy="10" rx="7.5" ry="3.8" transform="rotate(-30 46 10)" fill={SAGE} opacity="0.54" stroke={SAGE_DARK} strokeWidth="0.9" />
          <ellipse cx="56" cy="21" rx="7" ry="3.4" transform="rotate(18 56 21)" fill={SAGE} opacity="0.48" stroke={SAGE_DARK} strokeWidth="0.9" />
          <ellipse cx="69" cy="8.5" rx="6.5" ry="3.2" transform="rotate(-14 69 8.5)" fill={SAGE} opacity="0.58" stroke={SAGE_DARK} strokeWidth="0.9" />
        </svg>
      );
      break;

    case 'flower':
      body = (
        <svg width="46" height="52" viewBox="0 0 46 52" fill="none">
          <path d="M23 26 C22 35 23.5 43 22 50" stroke="#769172" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M23 41 C15 37 11 40 9 44 C14.5 45.8 19.5 44.5 23 41 Z" fill={SAGE} opacity="0.68" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              cx="23"
              cy="12"
              rx="5.4"
              ry="8.6"
              fill="rgba(235,154,175,0.78)"
              stroke="rgba(186,98,122,0.68)"
              strokeWidth="0.8"
              transform={`rotate(${a} 23 20)`}
            />
          ))}
          <circle cx="23" cy="20" r="3.8" fill="#eec456" />
        </svg>
      );
      break;

    case 'daisy':
      body = (
        <svg width="48" height="46" viewBox="0 0 48 46" fill="none">
          <path d="M24 25 C25 33 23 39 24 44" stroke="#769172" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M24 36 C31 33 35 36 37 39 C31.5 40.5 27 39.5 24 36 Z" fill={SAGE} opacity="0.68" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <ellipse
              key={a}
              cx="24"
              cy="11.5"
              rx="3.4"
              ry="7.4"
              fill="#fffaf0"
              stroke="rgba(196,170,132,0.7)"
              strokeWidth="0.75"
              transform={`rotate(${a} 24 19)`}
            />
          ))}
          <circle cx="24" cy="19" r="4.3" fill="#e9b84a" />
          <circle cx="22.8" cy="17.8" r="1.2" fill="#fce498" opacity="0.8" />
        </svg>
      );
      break;

    case 'lavender':
      body = (
        <svg width="58" height="48" viewBox="0 0 58 48" fill="none">
          <path d="M12 43 C20 31 31 19 46 6" stroke={SAGE_DARK} strokeWidth="1.3" strokeLinecap="round" opacity="0.78" />
          <path d="M22 31 C15 31 12 34 11 37 C16 37.5 19.5 35.5 22 31 Z" fill={SAGE} opacity="0.62" />
          {[
            [29, 23], [33, 25], [33, 18], [37, 20], [37, 13], [41, 16], [41, 10], [44.5, 12.5], [46, 7],
          ].map(([cx, cy], i) => (
            <ellipse
              key={i}
              cx={cx}
              cy={cy}
              rx="2.6"
              ry="3.8"
              transform={`rotate(42 ${cx} ${cy})`}
              fill={LAVENDER}
              opacity={0.58 + (i % 3) * 0.12}
            />
          ))}
        </svg>
      );
      break;

    case 'bow':
      body = (
        <svg width="58" height="36" viewBox="0 0 58 36" fill="none">
          <path
            d="M29 16 C22 6, 8 4, 8 15 C8 24, 21 22, 29 16 Z"
            fill="rgba(226,134,158,0.28)"
            stroke={ROSE}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M29 16 C36 6, 50 4, 50 15 C50 24, 37 22, 29 16 Z"
            fill="rgba(226,134,158,0.28)"
            stroke={ROSE}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M27 18 C22 25, 17 29, 13 32" stroke={ROSE} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M31 18 C36 25, 41 29, 45 32" stroke={ROSE} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="29" cy="16" r="3.2" fill="#e591a7" stroke={ROSE} strokeWidth="1.1" />
        </svg>
      );
      break;

    case 'note': {
      const tapeClass =
        p.tape === 'blush'
          ? 'washi-blush'
          : p.tape === 'sage'
            ? 'washi-sage'
            : 'washi-kraft';
      body = (
        <div className="relative">
          <span
            aria-hidden="true"
            className={`absolute -top-2 left-1/2 h-3.5 w-10 -translate-x-1/2 rotate-[-2deg] rounded-[1px] opacity-85 ${tapeClass}`}
          />
          <div
            className={`rounded-[2px] border border-[#d8c196]/65 text-center leading-[1.08] text-[#4e3420] shadow-[0_3px_7px_rgba(60,36,14,0.16)] ${
              p.big
                ? 'whitespace-nowrap px-4 py-1.5 text-[20px] font-bold'
                : (p.text?.length ?? 0) > 18
                  ? 'whitespace-nowrap px-3.5 py-1.5 text-[15.5px] font-semibold'
                  : 'max-w-[168px] px-3.5 py-1.5 text-[17.5px] font-semibold'
            }`}
            style={{
              fontFamily: 'var(--font-hand)',
              background: 'linear-gradient(162deg, #fdf3cf 0%, #f6e4a8 100%)',
            }}
          >
            {p.text}
          </div>
        </div>
      );
      break;
    }
  }

  return (
    <div aria-hidden="true" className="pointer-events-none shrink-0" style={style}>
      {body}
    </div>
  );
};

interface PageRecipe {
  top: Placement[];
  bottom: Placement[];
}

/**
 * 13 hand-picked unique layouts — one per photo page.
 * No arrows, no paperclips, no cartoon sun stickers, no repetitive labels.
 * Only 6 pages carry a small taped note (each phrase used once).
 */
const PAGE_RECIPES: PageRecipe[] = [
  // 1
  {
    top: [
      { kind: 'sparkle', offsetY: -2, rot: -8 },
      { kind: 'flower', offsetY: 1, rot: 10 },
    ],
    bottom: [
      { kind: 'branch', offsetY: -2, rot: -6 },
      { kind: 'heart', offsetY: 1, rot: 10 },
    ],
  },
  // 2
  {
    top: [
      { kind: 'moon', offsetY: -1, rot: -6 },
      { kind: 'daisy', offsetY: 2, rot: 10 },
    ],
    bottom: [
      { kind: 'constellation', offsetY: 0, rot: -4 },
      { kind: 'sparkle', offsetY: 2, rot: 12 },
    ],
  },
  // 3
  {
    top: [
      { kind: 'stars', offsetY: 0, rot: -5 },
      { kind: 'loopLine', offsetY: 2, rot: 4 },
    ],
    bottom: [
      { kind: 'note', offsetY: 0, rot: -3, text: 'ідеальний вечір', tape: 'kraft' },
      { kind: 'leaf', offsetY: 2, rot: 14 },
    ],
  },
  // 4
  {
    top: [
      { kind: 'flower', offsetY: 0, rot: -10 },
      { kind: 'doubleHeart', offsetY: -2, rot: 6 },
    ],
    bottom: [
      { kind: 'squiggle', offsetY: 2, rot: -3 },
      { kind: 'stars', offsetY: -2, rot: 8 },
    ],
  },
  // 5
  {
    top: [
      { kind: 'lavender', offsetY: 0, rot: -4 },
      { kind: 'doubleHeart', offsetY: 1, rot: 6 },
    ],
    bottom: [
      { kind: 'flourish', offsetY: 1, rot: 0 },
      { kind: 'sparkle', offsetY: -1, rot: -10 },
    ],
  },
  // 6 (ВДНГ)
  {
    top: [
      { kind: 'bow', offsetY: 0, rot: -6 },
      { kind: 'note', offsetY: 1, rot: 3, text: 'наш зимній вайб', tape: 'sage' },
    ],
    bottom: [
      { kind: 'leaf', offsetY: 1, rot: -12 },
      { kind: 'constellation', offsetY: 0, rot: 4 },
    ],
  },
  // 7
  {
    top: [
      { kind: 'daisy', offsetY: 0, rot: -8 },
      { kind: 'branch', offsetY: 2, rot: 5 },
    ],
    bottom: [
      { kind: 'heart', offsetY: 0, rot: -8 },
      { kind: 'stars', offsetY: 1, rot: 6 },
    ],
  },
  // 8 (video)
  {
    top: [
      { kind: 'constellation', offsetY: -1, rot: -3 },
      { kind: 'heart', offsetY: 2, rot: 9 },
    ],
    bottom: [
      { kind: 'lavender', offsetY: 1, rot: -6 },
      { kind: 'stars', offsetY: 0, rot: 6 },
    ],
  },
  // 9
  {
    top: [
      { kind: 'loopLine', offsetY: 1, rot: -2 },
      { kind: 'flower', offsetY: 0, rot: 10 },
    ],
    bottom: [
      { kind: 'note', offsetY: 1, rot: -1.5, text: 'нарешті цей день настав', tape: 'kraft', big: true },
    ],
  },
  // 10
  {
    top: [
      { kind: 'doubleHeart', offsetY: 0, rot: -6 },
      { kind: 'leaf', offsetY: 2, rot: 10 },
    ],
    bottom: [
      { kind: 'bow', offsetY: 0, rot: 5 },
      { kind: 'squiggle', offsetY: 2, rot: -4 },
    ],
  },
  // 11
  {
    top: [
      { kind: 'sparkle', offsetY: -2, rot: 6 },
      { kind: 'branch', offsetY: 2, rot: -5 },
    ],
    bottom: [
      { kind: 'daisy', offsetY: 1, rot: -9 },
      { kind: 'note', offsetY: 0, rot: 3, text: 'хочу туди ще', tape: 'sage' },
    ],
  },
  // 12
  {
    top: [
      { kind: 'stars', offsetY: -1, rot: 4 },
      { kind: 'note', offsetY: -2, rot: 2.5, text: 'мій фаворит', tape: 'blush' },
    ],
    bottom: [
      { kind: 'flourish', offsetY: 1, rot: 0 },
      { kind: 'lavender', offsetY: 0, rot: 8 },
    ],
  },
  // 13
  {
    top: [
      { kind: 'moon', offsetY: 0, rot: -5 },
      { kind: 'constellation', offsetY: 1, rot: 4 },
    ],
    bottom: [
      { kind: 'flower', offsetY: 1, rot: -9 },
      { kind: 'doubleHeart', offsetY: -1, rot: 7 },
    ],
  },
];

// Cache measured scale per (page, side, viewport) so remounts during page-curl
// transitions render at the exact right scale on the very first frame (no jump/twitch).
const fitCache = new Map<string, number>();

/**
 * A band of doodles that lives in the free paper above or below the polaroid.
 * It adapts to the room that is actually left (tall portrait photos leave little),
 * shrinking the decorations and finally hiding them rather than colliding with the photo.
 */
export const DoodleBand: React.FC<{ index: number; side: 'top' | 'bottom' }> = ({
  index,
  side,
}) => {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const recipe = PAGE_RECIPES[index % PAGE_RECIPES.length];
  const placements = side === 'top' ? recipe.top : recipe.bottom;
  const hasBigNote = placements.some((p) => p.big);

  const cacheKey = `${index}:${side}:${typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '0'}`;
  const [fit, setFit] = React.useState<number>(() => fitCache.get(cacheKey) ?? 1);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const h = el.clientHeight;
      // Big single-line note bands are compact (~42px tall) so allow a larger scale floor
      const next = hasBigNote
        ? h < 30 ? 0 : Math.min(1, Math.max(0.76, (h - 6) / 48))
        : h < 34 ? 0 : Math.min(1, Math.max(0.62, (h - 10) / 58));
      fitCache.set(cacheKey, next);
      setFit((prev) => (Math.abs(prev - next) < 0.005 ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cacheKey, hasBigNote]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`doodle-band pointer-events-none flex min-h-0 flex-1 items-center overflow-hidden py-1 ${
        placements.length === 1 ? 'justify-center' : 'justify-around'
      } ${side === 'bottom' ? 'pr-12 pl-4' : 'px-4'}`}
      style={{ visibility: fit === 0 ? 'hidden' : 'visible' }}
    >
      {placements.map((p, i) => (
        <Doodle key={i} p={p} fit={fit} />
      ))}
    </div>
  );
};
