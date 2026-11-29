import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

interface PrecisionSliderProps {
  value: number;
  min?: number;
  max: number;
  step?: number;
  isRtl?: boolean;
  ariaLabel?: string;
  onChange: (nextValue: number) => void;
}

/**
 * Precision range slider that moves ONLY when the user actively grabs and drags
 * the circular thumb (tapping/clicking the track never causes accidental jumps).
 */
export function PrecisionSlider({
  value,
  min = 0,
  max,
  step = 0.5,
  isRtl = false,
  ariaLabel,
  onChange,
}: PrecisionSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const safeMax = Math.max(min + 0.001, max);
  const clamped = Math.min(safeMax, Math.max(min, Number(value) || 0));
  const pct = ((clamped - min) / (safeMax - min)) * 100;

  const snapValue = (raw: number) => {
    const stepped = Math.round((raw - min) / step) * step + min;
    const bounded = Math.min(max, Math.max(min, stepped));
    return Number(bounded.toFixed(2));
  };

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;

    const ratio = isRtl
      ? (rect.right - clientX) / rect.width
      : (clientX - rect.left) / rect.width;

    const clampedRatio = Math.min(1, Math.max(0, ratio));
    const next = snapValue(min + clampedRatio * (max - min));
    if (next !== clamped) {
      onChange(next);
    }
  };

  const handleThumbPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const handleThumbPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    e.preventDefault();
    updateFromClientX(e.clientX);
  };

  const handleThumbPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    let delta = 0;
    if (e.key === 'ArrowUp' || (!isRtl && e.key === 'ArrowRight') || (isRtl && e.key === 'ArrowLeft')) {
      delta = step;
    } else if (
      e.key === 'ArrowDown' ||
      (!isRtl && e.key === 'ArrowLeft') ||
      (isRtl && e.key === 'ArrowRight')
    ) {
      delta = -step;
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(min);
      return;
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(max);
      return;
    }

    if (delta !== 0) {
      e.preventDefault();
      onChange(snapValue(clamped + delta));
    }
  };

  return (
    <div className="relative h-7 flex items-center select-none px-2.5">
      {/* Inert track — intentionally ignores clicks/taps so value only moves by dragging the circle */}
      <div
        ref={trackRef}
        className="relative w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800"
      >
        <div
          className="absolute top-0 bottom-0 rounded-full bg-[#1B365D] dark:bg-[#3B82F6]"
          style={isRtl ? { right: 0, width: `${pct}%` } : { left: 0, width: `${pct}%` }}
        />

        {/* Circular draggable thumb ONLY */}
        <button
          type="button"
          role="slider"
          aria-label={ariaLabel}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={clamped}
          onPointerDown={handleThumbPointerDown}
          onPointerMove={handleThumbPointerMove}
          onPointerUp={handleThumbPointerUp}
          onPointerCancel={handleThumbPointerUp}
          onKeyDown={handleKeyDown}
          style={
            isRtl
              ? { right: `${pct}%`, transform: 'translate(50%, -50%)' }
              : { left: `${pct}%`, transform: 'translate(-50%, -50%)' }
          }
          className={`absolute top-1/2 w-5 h-5 rounded-full bg-white dark:bg-[#111827] border-2 border-[#1B365D] dark:border-[#3B82F6] shadow-sm touch-none flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#1B365D]/40 dark:focus:ring-[#3B82F6]/40 transition-transform ${
            dragging ? 'scale-125 cursor-grabbing z-20' : 'cursor-grab hover:scale-110 z-10'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-[#1B365D] dark:bg-[#3B82F6]" />

          {/* Precision value readout above the circle while dragging */}
          {dragging && (
            <span className="pointer-events-none absolute -top-7 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[10px] font-bold font-mono tabular-nums shadow-md whitespace-nowrap">
              {clamped}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
