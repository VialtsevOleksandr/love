import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Lock, LockOpen } from 'lucide-react';

interface WheelDrumProps {
  label: string;
  value: number;
  min: number;
  max: number;
  pad: number;
  onChange: (val: number) => void;
  disabled?: boolean;
}

const WheelDrum: React.FC<WheelDrumProps> = ({
  label,
  value,
  min,
  max,
  pad,
  onChange,
  disabled = false,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const dragRef = useRef<{ startY: number; startVal: number; moved: boolean } | null>(null);

  const clampWrap = (n: number) => {
    const range = max - min + 1;
    return ((((n - min) % range) + range) % range) + min;
  };

  const step = (delta: number) => {
    if (disabled) return;
    onChange(clampWrap(value + delta));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || editing) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startY: e.clientY, startVal: value, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || disabled) return;
    e.stopPropagation();
    const dy = dragRef.current.startY - e.clientY;
    if (Math.abs(dy) > 6) {
      dragRef.current.moved = true;
    }
    const steps = Math.round(dy / 22);
    if (steps !== 0) {
      onChange(clampWrap(dragRef.current.startVal + steps));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    const wasTap = !dragRef.current.moved;
    dragRef.current = null;
    if (wasTap && !disabled) {
      setDraft(String(value).padStart(pad, '0'));
      setEditing(true);
    }
  };

  const commitDraft = () => {
    setEditing(false);
    const parsed = parseInt(draft.replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.min(max, Math.max(min, parsed));
      onChange(clamped);
    }
  };

  const formatted = String(value).padStart(pad, '0');
  const prevVal = String(clampWrap(value - 1)).padStart(pad, '0');
  const nextVal = String(clampWrap(value + 1)).padStart(pad, '0');

  return (
    <div className="flex flex-col items-center gap-0.5">
      <button
        type="button"
        onClick={() => step(1)}
        disabled={disabled}
        aria-label={`Збільшити ${label}`}
        className="flex h-7 w-11 items-center justify-center rounded text-[#e2c287]/80 transition active:scale-90 disabled:opacity-35"
      >
        <ChevronUp className="h-4 w-4" />
      </button>

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        className={`relative flex h-[68px] flex-col items-center justify-center overflow-hidden rounded-[7px] border border-[#5d462b]/80 shadow-[inset_0_5px_9px_rgba(32,20,8,0.45),inset_0_-5px_9px_rgba(32,20,8,0.45),0_1px_0_rgba(255,235,190,0.2)] ${
          pad === 4 ? 'w-[70px]' : 'w-[52px]'
        }`}
        style={{
          touchAction: 'none',
          background:
            'linear-gradient(180deg, #b89e78 0%, #eadac0 22%, #f7efe0 50%, #e1ceb1 78%, #ab8f69 100%)',
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none text-[11px] font-medium tracking-wider text-[#4a3620]/40"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {nextVal}
        </span>

        {editing ? (
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoFocus
            value={draft}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, '').slice(0, pad))}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitDraft();
            }}
            aria-label={label}
            className="w-full bg-transparent text-center font-semibold tracking-wide text-[#2a1c0e] outline-none"
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '21px',
              lineHeight: '26px',
            }}
          />
        ) : (
          <span
            className="select-none text-[23px] font-semibold leading-[26px] tracking-wide text-[#2a1c0e]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {formatted}
          </span>
        )}

        <span
          aria-hidden="true"
          className="pointer-events-none text-[11px] font-medium tracking-wider text-[#4a3620]/40"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {prevVal}
        </span>

        {/* Hairline brass bezel divider */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-1/2 h-[28px] -translate-y-1/2 border-y border-[#6e5230]/25"
        />
      </div>

      <button
        type="button"
        onClick={() => step(-1)}
        disabled={disabled}
        aria-label={`Зменшити ${label}`}
        className="flex h-7 w-11 items-center justify-center rounded text-[#e2c287]/80 transition active:scale-90 disabled:opacity-35"
      >
        <ChevronDown className="h-4 w-4" />
      </button>

      <span
        className="text-[9.5px] font-medium tracking-[0.2em] text-[#dec292]/70 uppercase"
        style={{ fontFamily: 'var(--font-ui)' }}
      >
        {label}
      </span>
    </div>
  );
};

interface BrassDateLockProps {
  day: number;
  month: number;
  year: number;
  onChangeDay: (d: number) => void;
  onChangeMonth: (m: number) => void;
  onChangeYear: (y: number) => void;
  onUnlock: () => void;
  busy: boolean;
  unlocked: boolean;
  error: string | null;
  shakeKey: number;
  remember: boolean;
  onToggleRemember: () => void;
  remembered: boolean;
}

export const BrassDateLock: React.FC<BrassDateLockProps> = ({
  day,
  month,
  year,
  onChangeDay,
  onChangeMonth,
  onChangeYear,
  onUnlock,
  busy,
  unlocked,
  error,
  shakeKey,
  remember,
  onToggleRemember,
  remembered,
}) => {
  return (
    <div key={shakeKey} className={`relative w-full ${error ? 'lock-shake' : ''}`}>
      <p
        className="mb-3 text-center text-[12px] font-medium tracking-[0.04em] text-[#ebd5ad]/90"
        style={{ fontFamily: 'var(--font-ui)' }}
      >
        День, з якого почалася наша історія
      </p>

      {/* Precision brushed-brass clasp housing integrated into leather belt */}
      <div
        className="relative mx-auto flex flex-col items-center rounded-[14px] border border-[#b99358]/65 px-3 py-3 shadow-[0_12px_26px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,240,204,0.3)]"
        style={{
          background:
            'linear-gradient(160deg, #3c2618 0%, #2a1a10 55%, #1e120b 100%)',
        }}
      >
        {/* Subtle brass pins */}
        <span className="brass-rivet absolute top-2 left-2" />
        <span className="brass-rivet absolute top-2 right-2" />
        <span className="brass-rivet absolute bottom-2 left-2" />
        <span className="brass-rivet absolute bottom-2 right-2" />

        {/* Recessed matte drum tray */}
        <div
          className="flex items-center justify-center gap-1.5 rounded-[10px] border border-[#8e6c3b]/55 px-2.5 py-1.5 shadow-[inset_0_4px_12px_rgba(0,0,0,0.65)]"
          style={{
            background:
              'linear-gradient(180deg, #1b110b 0%, #261810 50%, #180f09 100%)',
          }}
        >
          <WheelDrum
            label="ДД"
            value={day}
            min={1}
            max={31}
            pad={2}
            onChange={onChangeDay}
            disabled={busy || unlocked}
          />
          <span className="mb-5 text-base font-medium text-[#c8a363]/80">·</span>
          <WheelDrum
            label="ММ"
            value={month}
            min={1}
            max={12}
            pad={2}
            onChange={onChangeMonth}
            disabled={busy || unlocked}
          />
          <span className="mb-5 text-base font-medium text-[#c8a363]/80">·</span>
          <WheelDrum
            label="РРРР"
            value={year}
            min={2018}
            max={2027}
            pad={4}
            onChange={onChangeYear}
            disabled={busy || unlocked}
          />
        </div>

        {/* Minimal tactile brushed-brass clasp button */}
        <button
          type="button"
          onClick={onUnlock}
          disabled={busy || unlocked}
          className="mt-3.5 flex w-full max-w-[196px] items-center justify-center gap-2 rounded-full border border-[#f8e6bd]/55 px-5 py-2.5 text-[13px] font-semibold tracking-[0.12em] text-[#281808] uppercase shadow-[0_6px_18px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.55)] transition active:scale-[0.97] disabled:opacity-75"
          style={{
            background:
              'linear-gradient(180deg, #ead098 0%, #c89d58 56%, #a37a3a 100%)',
            fontFamily: 'var(--font-ui)',
          }}
        >
          {unlocked ? (
            <>
              <LockOpen className="h-3.5 w-3.5" />
              <span>Відкриваємо ✨</span>
            </>
          ) : busy ? (
            <span>Перевіряю…</span>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5" />
              <span>Відкрити</span>
            </>
          )}
        </button>

        {/* Remember-date toggle */}
        <label
          className="mt-2.5 flex cursor-pointer items-center gap-2 text-[11px] tracking-[0.03em] text-[#e6cf9f]/80"
          style={{ fontFamily: 'var(--font-ui)' }}
        >
          <input
            type="checkbox"
            checked={remember}
            onChange={onToggleRemember}
            disabled={busy || unlocked}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="flex h-4 w-4 items-center justify-center rounded-[4px] border border-[#c9a35f]/70 bg-[#1b110b] text-[10px] leading-none text-[#f3d9a2] peer-focus-visible:ring-2 peer-focus-visible:ring-[#e6c88e]/60"
          >
            {remember ? '♥' : ''}
          </span>
          Запам'ятати дату на цьому пристрої
        </label>
      </div>

      {/* Feedback text (no trailing periods) */}
      <div className="mt-2.5 min-h-[18px] text-center">
        {error ? (
          <p
            className="text-[12px] font-medium text-[#ffc2aa]"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {error}
          </p>
        ) : (
          <p
            className="text-[10.5px] tracking-[0.04em] text-[#dfca9e]/55"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {remembered
              ? 'Дата вже збережена — просто натисни «Відкрити» 🩷'
              : 'Крути барабани або натисни, щоб ввести цифри'}
          </p>
        )}
      </div>
    </div>
  );
};
