/**
 * Lightweight opt-in performance & event logger.
 * Enabled ONLY when the URL contains `?debug=1`. Zero overhead for normal users.
 */

export interface DebugFlags {
  noBgAnim: boolean;
  noNoise: boolean;
  noClip: boolean;
  noDoodles: boolean;
}

type LogListener = (lines: string[]) => void;

export const DEBUG_ENABLED =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('debug') === '1';

export const DEBUG_BUILD_ID = 'dbg-1';

const MAX_LINES = 80;
const lines: string[] = [];
const listeners = new Set<LogListener>();

export const debugFlags: DebugFlags = {
  noBgAnim: false,
  noNoise: false,
  noClip: false,
  noDoodles: false,
};

function ts(): string {
  const d = new Date();
  return `${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}.${String(d.getMilliseconds()).padStart(3, '0')}`;
}

export function dlog(msg: string): void {
  if (!DEBUG_ENABLED) return;
  lines.push(`[${ts()}] ${msg}`);
  if (lines.length > MAX_LINES) lines.splice(0, lines.length - MAX_LINES);
  for (const fn of listeners) fn([...lines]);
}

export function clearDebugLogs(): void {
  lines.length = 0;
  for (const fn of listeners) fn([]);
}

export function getDebugLogsText(): string {
  const ua = navigator.userAgent;
  const header = [
    `BUILD: ${DEBUG_BUILD_ID}`,
    `URL: ${window.location.href}`,
    `VP: ${window.innerWidth}x${window.innerHeight} dpr=${window.devicePixelRatio}`,
    `FLAGS: bgOff=${debugFlags.noBgAnim} noiseOff=${debugFlags.noNoise} clipOff=${debugFlags.noClip} doodlesOff=${debugFlags.noDoodles}`,
    `UA: ${ua}`,
    `REDUCED_MOTION: ${window.matchMedia('(prefers-reduced-motion: reduce)').matches}`,
    `---`,
  ];
  return [...header, ...lines].join('\n');
}

export function subscribeDebugLogs(fn: LogListener): () => void {
  listeners.add(fn);
  fn([...lines]);
  return () => listeners.delete(fn);
}

export function applyDebugBodyClasses(): void {
  if (!DEBUG_ENABLED || typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dbg-no-bganim', debugFlags.noBgAnim);
  document.documentElement.classList.toggle('dbg-no-noise', debugFlags.noNoise);
  document.documentElement.classList.toggle('dbg-no-doodles', debugFlags.noDoodles);
}

// Install global error & long-task observers only in debug mode
if (DEBUG_ENABLED) {
  window.addEventListener('error', (e) => {
    dlog(`ERR: ${e.message}`);
  });
  window.addEventListener('unhandledrejection', (e) => {
    dlog(`REJ: ${String(e.reason)}`);
  });
  try {
    const po = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.duration >= 40) {
          dlog(`LONGTASK: ${Math.round(entry.duration)}ms`);
        }
      }
    });
    po.observe({ type: 'longtask', buffered: false });
  } catch {
    // Unsupported on iOS Safari — fine
  }
}
