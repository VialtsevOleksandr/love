import React from 'react';
import type { StampColor, StampVariant } from '../types/album';

interface TravelStampProps {
  location: string;
  date: string;
  variant: StampVariant;
  color: StampColor;
  compact?: boolean;
  className?: string;
}

const COLOR_MAP: Record<StampColor, string> = {
  sepia: '#7c5338',
  terracotta: '#9d4838',
  slate: '#3c566b',
};

export const TravelStamp: React.FC<TravelStampProps> = ({
  location,
  date,
  variant,
  color,
  compact = false,
  className = '',
}) => {
  const ink = COLOR_MAP[color];
  const isLong = location.length > 12;
  const scaleClass = compact ? 'scale-[0.8] origin-right' : '';

  if (variant === 'circle') {
    return (
      <div
        className={`pointer-events-none select-none opacity-88 ${scaleClass} ${className}`}
        style={{ color: ink, transform: 'rotate(-6deg)' }}
        aria-label={`${location} ${date}`}
      >
        <div
          className="relative flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full border-[1.8px] text-center"
          style={{
            borderColor: ink,
            boxShadow: `inset 0 0 0 2px transparent, inset 0 0 0 3px ${ink}`,
            mixBlendMode: 'multiply',
          }}
        >
          <span
            className="text-[6px] font-semibold tracking-[0.16em] uppercase"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            ★ спогад ★
          </span>
          <span
            className={`mt-0.5 max-w-[58px] font-bold leading-[1.05] tracking-[0.04em] uppercase ${
              isLong ? 'text-[6.8px]' : 'text-[8px]'
            }`}
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {location}
          </span>
          <span
            className="my-0.5 h-[1px] w-9"
            style={{ backgroundColor: ink, opacity: 0.65 }}
          />
          <span
            className="text-[7.5px] font-semibold tracking-[0.1em]"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {date}
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'airmail') {
    return (
      <div
        className={`pointer-events-none select-none opacity-88 ${scaleClass} ${className}`}
        style={{ color: ink, transform: 'rotate(4deg)' }}
        aria-label={`${location} ${date}`}
      >
        <div
          className="relative flex flex-col items-center border-[1.6px] border-dashed px-2.5 py-1"
          style={{
            borderColor: ink,
            mixBlendMode: 'multiply',
          }}
        >
          <div className="flex items-center gap-1">
            <span className="text-[7.5px] leading-none">✈</span>
            <span
              className="text-[6.5px] font-semibold tracking-[0.14em] uppercase"
              style={{ fontFamily: 'var(--font-ui)' }}
            >
              пошта спогадів
            </span>
          </div>
          <span
            className={`mt-0.5 font-bold leading-tight tracking-[0.08em] uppercase ${
              isLong ? 'text-[7.5px]' : 'text-[8.8px]'
            }`}
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {location}
          </span>
          <span
            className="mt-0.5 text-[7px] font-medium tracking-[0.14em]"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            • {date} •
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none select-none opacity-88 ${scaleClass} ${className}`}
      style={{ color: ink, transform: 'rotate(-3.5deg)' }}
      aria-label={`${location} ${date}`}
    >
      <div
        className="flex flex-col items-center rounded-[4px] border-[1.8px] px-2.5 py-1"
        style={{
          borderColor: ink,
          boxShadow: `inset 0 0 0 1.8px transparent, inset 0 0 0 2.6px ${ink}`,
          mixBlendMode: 'multiply',
        }}
      >
        <span
          className={`font-bold leading-tight tracking-[0.08em] uppercase ${
            isLong ? 'text-[7px]' : 'text-[8.8px]'
          }`}
          style={{ fontFamily: 'var(--font-ui)' }}
        >
          {location}
        </span>
        <div
          className="mt-0.5 flex w-full items-center justify-center border-t pt-0.5 text-[7.5px] font-semibold tracking-[0.14em]"
          style={{ borderColor: ink, fontFamily: 'var(--font-ui)' }}
        >
          <span>{date}</span>
        </div>
      </div>
    </div>
  );
};
