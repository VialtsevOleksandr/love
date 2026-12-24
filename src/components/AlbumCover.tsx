import React, { useState } from 'react';
import { BrassDateLock } from './BrassDateLock';

const REMEMBER_KEY = 'vika-album-date';

function readSavedDate(): { day: number; month: number; year: number } | null {
  try {
    const raw = window.localStorage.getItem(REMEMBER_KEY);
    if (!raw || !/^\d{8}$/.test(raw)) return null;
    return {
      day: parseInt(raw.slice(0, 2), 10),
      month: parseInt(raw.slice(2, 4), 10),
      year: parseInt(raw.slice(4), 10),
    };
  } catch {
    return null;
  }
}

function writeSavedDate(digits: string | null): void {
  try {
    if (digits) window.localStorage.setItem(REMEMBER_KEY, digits);
    else window.localStorage.removeItem(REMEMBER_KEY);
  } catch {
    // Private mode / storage disabled — ignore
  }
}

interface AlbumCoverProps {
  onAttemptUnlock: (dateDigits: string) => Promise<boolean>;
  unlocking: boolean;
  error: string | null;
  shakeKey: number;
  isOpening: boolean;
}

export const AlbumCover: React.FC<AlbumCoverProps> = ({
  onAttemptUnlock,
  unlocking,
  error,
  shakeKey,
  isOpening,
}) => {
  // Default year is intentionally 2020 so the lock doesn't hint at the real date.
  // If she ticked "remember" last time, the drums are pre-set to the saved date.
  const [saved] = useState(readSavedDate);
  const [day, setDay] = useState(saved?.day ?? 1);
  const [month, setMonth] = useState(saved?.month ?? 1);
  const [year, setYear] = useState(saved?.year ?? 2020);
  const [remember, setRemember] = useState(true);
  const [unlockedLocal, setUnlockedLocal] = useState(false);

  const handleUnlockClick = async () => {
    const digits = `${String(day).padStart(2, '0')}${String(month).padStart(2, '0')}${String(year).padStart(4, '0')}`;
    const ok = await onAttemptUnlock(digits);
    if (ok) {
      writeSavedDate(remember ? digits : null);
      setUnlockedLocal(true);
    }
  };

  return (
    <div
      className={`relative mx-auto flex h-full w-full max-w-[436px] items-center justify-center px-3 py-2 transition-all duration-700 ${
        isOpening ? 'cover-opening' : ''
      }`}
    >
      {/* Volumetric book wrapper with grounded desk shadow */}
      <div
        className="relative w-full"
        style={{
          height: 'min(82dvh, 690px)',
          minHeight: '540px',
        }}
      >
        {/* Soft realistic desk drop shadow under the thick book */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-1 -bottom-5 top-5 rounded-[24px]"
          style={{
            background: 'radial-gradient(ellipse 88% 92% at 52% 62%, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.34) 55%, transparent 80%)',
            filter: 'blur(14px)',
          }}
        />

        {/* Back hardcover board rim protruding on right & bottom */}
        <div
          aria-hidden="true"
          className="absolute top-[7px] right-0 bottom-0 left-[6px] rounded-r-[18px] rounded-l-[12px] border border-[#24150d]"
          style={{
            background: 'linear-gradient(145deg, #2e1b12 0%, #1d100a 100%)',
            boxShadow: '0 12px 26px rgba(0,0,0,0.55)',
          }}
        />

        {/* Recessed cream page block thickness tucked inside the leather boards */}
        <div
          aria-hidden="true"
          className="absolute top-[11px] right-[5px] bottom-[5px] w-[10px] rounded-r-[4px]"
          style={{
            background:
              'repeating-linear-gradient(90deg, #e7dac2 0px, #cbb796 1px, #f2e8d6 2px)',
            boxShadow: 'inset 3px 0 6px rgba(34,18,8,0.45)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute right-[6px] bottom-[4px] left-[22px] h-[9px] rounded-b-[4px]"
          style={{
            background:
              'repeating-linear-gradient(180deg, #e5d6bc 0px, #c4ae8c 1px, #f1e6d2 2px)',
            boxShadow: 'inset 0 3px 5px rgba(34,18,8,0.48)',
          }}
        />

        {/* Front leather hardcover board */}
        <div
          className="relative mr-[10px] mb-[9px] flex h-[calc(100%-9px)] w-[calc(100%-10px)] flex-col items-center justify-between overflow-hidden rounded-r-[16px] rounded-l-[11px] border border-[#8f6e44]/40 px-6 pt-12 pb-8 shadow-[inset_0_1px_1px_rgba(255,228,185,0.22),inset_-2px_-2px_8px_rgba(12,6,3,0.45),4px_6px_14px_rgba(0,0,0,0.45)]"
          style={{
            background:
              'radial-gradient(ellipse 95% 75% at 56% 24%, #5e3b2b 0%, #44281c 56%, #2f1b12 100%)',
          }}
        >
          {/* Fine leather grain texture */}
          <div
            aria-hidden="true"
            className="bookcloth-texture pointer-events-none absolute inset-0 opacity-45"
          />

          {/* Sculpted rounded left spine */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-9"
            style={{
              background:
                'linear-gradient(90deg, rgba(16,8,4,0.72) 0%, rgba(112,72,48,0.28) 38%, rgba(255,220,175,0.12) 56%, rgba(14,7,3,0.52) 78%, rgba(255,224,180,0.08) 84%, transparent 100%)',
            }}
          />

          {/* Raised horizontal leather spine bands */}
          {[22, 50, 78].map((pct) => (
            <div
              key={pct}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 h-[5px] w-7"
              style={{
                top: `${pct}%`,
                background:
                  'linear-gradient(180deg, rgba(255,226,182,0.14) 0%, rgba(62,36,22,0.45) 55%, rgba(12,6,3,0.55) 100%)',
              }}
            />
          ))}

          {/* Fine debossed vertical hinge stitching */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-5 left-[33px] border-l border-dashed border-[#d9b677]/28"
          />

          {/* Blind-debossed inner cover frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 right-4 bottom-4 left-[42px] rounded-r-[11px] rounded-l-[3px] border border-[#dfc082]/26 shadow-[inset_0_0_0_1px_rgba(12,6,3,0.3)]"
          />

          {/* Brushed-brass corner protectors (top-right & bottom-right) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 36 36"
            className="pointer-events-none absolute top-0 right-0 h-9 w-9"
          >
            <path
              d="M2 0 L28 0 Q36 0 36 8 L36 34 L31 34 L31 9 Q31 5 27 5 L2 5 Z"
              fill="url(#brassCornerTR)"
              opacity="0.88"
            />
            <defs>
              <linearGradient id="brassCornerTR" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f0d79e" />
                <stop offset="55%" stopColor="#b88d48" />
                <stop offset="100%" stopColor="#775625" />
              </linearGradient>
            </defs>
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 36 36"
            className="pointer-events-none absolute right-0 bottom-0 h-9 w-9"
          >
            <path
              d="M2 36 L28 36 Q36 36 36 28 L36 2 L31 2 L31 27 Q31 31 27 31 L2 31 Z"
              fill="url(#brassCornerBR)"
              opacity="0.88"
            />
            <defs>
              <linearGradient id="brassCornerBR" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#f0d79e" />
                <stop offset="55%" stopColor="#b88d48" />
                <stop offset="100%" stopColor="#775625" />
              </linearGradient>
            </defs>
          </svg>

          {/* Champagne gold-foil title — EXACT user wording, NO subtitle */}
          <div className="relative z-10 mt-6 pl-5 text-center">
            <div className="mb-4 flex items-center justify-center gap-2.5 opacity-65">
              <span className="h-[1px] w-10 bg-gradient-to-r from-transparent to-[#e8c67e]" />
              <span className="text-[10px] text-[#f2d699]">✦</span>
              <span className="h-[1px] w-10 bg-gradient-to-l from-transparent to-[#e8c67e]" />
            </div>

            <h1
              className="gold-foil-text text-[clamp(1.78rem,6.8vw,2.2rem)] font-semibold leading-[1.2] tracking-[0.01em]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Для найкрасивішої дівчинки на цій планеті
              <span className="gold-foil-reset">🩷</span>
            </h1>

            <div className="mt-4 flex items-center justify-center gap-2.5 opacity-65">
              <span className="h-[1px] w-10 bg-gradient-to-r from-transparent to-[#e8c67e]" />
              <span className="text-[10px] text-[#f2d699]">✦</span>
              <span className="h-[1px] w-10 bg-gradient-to-l from-transparent to-[#e8c67e]" />
            </div>
          </div>

          {/* Seamless leather clasp belt + precision brass lock */}
          <div
            className={`relative z-20 w-full pl-5 transition-transform duration-700 ${
              unlockedLocal || isOpening ? 'strap-unbuckle' : ''
            }`}
          >
            {/* Continuous stitched leather belt wrapping off the right cover edge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[54%] -right-6 h-[56px] w-16 -translate-y-1/2 border-y border-[#c79a52]/45 shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
              style={{
                background: 'linear-gradient(180deg, #4b301d 0%, #342012 52%, #24150c 100%)',
              }}
            >
              <div className="absolute inset-x-0 top-[5px] border-t border-dashed border-[#d8b474]/35" />
              <div className="absolute inset-x-0 bottom-[5px] border-b border-dashed border-[#d8b474]/35" />
            </div>

            <BrassDateLock
              day={day}
              month={month}
              year={year}
              onChangeDay={setDay}
              onChangeMonth={setMonth}
              onChangeYear={setYear}
              onUnlock={handleUnlockClick}
              busy={unlocking}
              unlocked={unlockedLocal || isOpening}
              error={error}
              shakeKey={shakeKey}
              remember={remember}
              onToggleRemember={() => setRemember((r) => !r)}
              remembered={!!saved}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
