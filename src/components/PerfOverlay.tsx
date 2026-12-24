import React, { useEffect, useRef, useState } from 'react';
import {
  DEBUG_BUILD_ID,
  applyDebugBodyClasses,
  clearDebugLogs,
  debugFlags,
  dlog,
  getDebugLogsText,
  subscribeDebugLogs,
} from '../utils/perfDebug';

export const PerfOverlay: React.FC = () => {
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [flags, setFlags] = useState({ ...debugFlags });
  const fpsRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => subscribeDebugLogs(setLogs), []);

  // Live FPS + max frame gap meter (updates DOM directly so it causes 0 React re-renders)
  useEffect(() => {
    let raf = 0;
    let frames = 0;
    let lastReport = performance.now();
    let prevFrame = lastReport;
    let maxGap = 0;

    const tick = (now: number) => {
      const gap = now - prevFrame;
      prevFrame = now;
      if (gap > maxGap) maxGap = gap;
      frames += 1;

      if (now - lastReport >= 500) {
        const fps = Math.round((frames * 1000) / (now - lastReport));
        if (fpsRef.current) {
          fpsRef.current.textContent = `${fps}fps max:${Math.round(maxGap)}ms`;
          fpsRef.current.style.color = fps < 35 || maxGap > 60 ? '#ff7c7c' : '#8ef0a8';
        }
        frames = 0;
        maxGap = 0;
        lastReport = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toggle = (key: keyof typeof debugFlags, label: string) => {
    debugFlags[key] = !debugFlags[key];
    setFlags({ ...debugFlags });
    applyDebugBodyClasses();
    dlog(`TOGGLE ${label}=${debugFlags[key] ? 'OFF' : 'ON'}`);
  };

  const handleCopy = async () => {
    const text = getDebugLogsText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Fallback for Telegram webview / older mobile browsers
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const stopAll = (e: React.SyntheticEvent) => e.stopPropagation();

  if (!open) {
    return (
      <button
        type="button"
        onPointerDown={stopAll}
        onClick={() => setOpen(true)}
        className="fixed top-2 left-2 z-[9999] rounded bg-black/80 px-2 py-1 font-mono text-[11px] text-[#8ef0a8] border border-white/20"
      >
        DBG <span ref={fpsRef}>--</span>
      </button>
    );
  }

  const chip = (active: boolean, label: string, key: keyof typeof debugFlags) => (
    <button
      type="button"
      onPointerDown={stopAll}
      onClick={() => toggle(key, label)}
      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
        active
          ? 'border-[#ff8e8e] bg-[#5c1f1f] text-[#ffd4d4]'
          : 'border-white/20 bg-white/10 text-white/90'
      }`}
    >
      {label}: {active ? 'OFF' : 'ON'}
    </button>
  );

  return (
    <div
      onPointerDown={stopAll}
      onPointerMove={stopAll}
      onPointerUp={stopAll}
      className="fixed top-2 left-2 right-14 z-[9999] max-h-[42vh] overflow-hidden rounded-lg border border-white/25 bg-black/82 p-2 font-mono text-[10px] text-white/90 shadow-2xl backdrop-blur-sm select-text"
      style={{ WebkitUserSelect: 'text', userSelect: 'text' }}
    >
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
        <span className="font-bold text-[#ffd67a]">
          {DEBUG_BUILD_ID} · <span ref={fpsRef}>--</span>
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded bg-[#2b6b3f] px-1.5 py-0.5 text-[10px] font-semibold text-white"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => clearDebugLogs()}
            className="rounded bg-white/15 px-1.5 py-0.5 text-[10px]"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded bg-white/15 px-1.5 py-0.5 text-[10px]"
          >
            Hide
          </button>
        </div>
      </div>

      {/* Live A/B layer toggles so the user can pinpoint the exact bottleneck in seconds */}
      <div className="mb-1.5 flex flex-wrap gap-1">
        {chip(flags.noBgAnim, 'BG', 'noBgAnim')}
        {chip(flags.noNoise, 'NOISE', 'noNoise')}
        {chip(flags.noClip, 'CLIP', 'noClip')}
        {chip(flags.noDoodles, 'DOODLE', 'noDoodles')}
      </div>

      <pre className="max-h-[24vh] overflow-y-auto whitespace-pre-wrap break-all leading-[1.28] text-white/80">
        {logs.length === 0 ? 'Перегорни сторінку, щоб записати лог…' : logs.slice(-24).join('\n')}
      </pre>
    </div>
  );
};
