import { useEffect, useState } from 'react';

export function parseFreeNumber(raw: string): number | null {
  const normalized = String(raw || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٫،,]/g, '.')
    .replace(/[^\d.-]/g, '')
    .trim();

  if (!normalized || normalized === '.' || normalized === '-' || normalized === '-.') {
    return null;
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

interface FreeNumberInputProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  allowEmpty?: boolean;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

export function FreeNumberInput({
  value,
  onChange,
  min,
  max,
  allowEmpty = false,
  placeholder = '0',
  className = '',
  ariaLabel,
}: FreeNumberInputProps) {
  const [text, setText] = useState<string>(() =>
    allowEmpty && value === 0 ? '' : String(value)
  );
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(allowEmpty && value === 0 ? '' : String(value));
    }
  }, [value, focused, allowEmpty]);

  const clamp = (n: number) => {
    let out = n;
    if (typeof min === 'number') out = Math.max(min, out);
    if (typeof max === 'number') out = Math.min(max, out);
    return out;
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      dir="ltr"
      aria-label={ariaLabel}
      value={text}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const nextRaw = e.target.value;
        setText(nextRaw);
        if (nextRaw.trim() === '') {
          onChange(typeof min === 'number' && !allowEmpty ? min : 0);
          return;
        }
        const parsed = parseFreeNumber(nextRaw);
        if (parsed !== null) {
          onChange(clamp(parsed));
        }
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parseFreeNumber(text);
        if (parsed === null) {
          const fallback = allowEmpty ? 0 : typeof min === 'number' ? min : 0;
          onChange(fallback);
          setText(allowEmpty && fallback === 0 ? '' : String(fallback));
        } else {
          const clamped = clamp(parsed);
          onChange(clamped);
          setText(allowEmpty && clamped === 0 ? '' : String(clamped));
        }
      }}
      className={className}
    />
  );
}
