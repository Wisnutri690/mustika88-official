import type { ChangeEvent } from 'react';

export interface RupiahInputProps {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  onChange: (digitsOnly: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  helperText?: string;
}

const MAX_DECIMAL_DIGITS = 15;

function formatDigitsWithDots(digits: string): string {
  if (!digits) {
    return '';
  }
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Input nominal Rupiah decimal-safe: hanya menyimpan string digit bulat positif
 * (maksimal 15 digit untuk Decimal(15, 0)) tanpa konversi Number/floating-point.
 */
export function RupiahInput({
  id,
  name,
  label,
  value,
  onChange,
  placeholder = '0',
  disabled = false,
  required = false,
  error,
  helperText,
}: RupiahInputProps) {
  const sanitizedValue = value.replace(/\D/g, '').slice(0, MAX_DECIMAL_DIGITS);
  const displayValue = formatDigitsWithDots(sanitizedValue);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const rawDigits = event.target.value.replace(/\D/g, '');
    const normalized = rawDigits.replace(/^0+/, '').slice(0, MAX_DECIMAL_DIGITS);
    onChange(normalized);
  };

  return (
    <div>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-semibold text-[#334155]"
        >
          {label}
          {required && <span className="ml-1 text-rose-600">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3.5 font-mono text-sm font-semibold text-slate-500">
          Rp
        </span>
        <input
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={displayValue}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          className={`w-full rounded-sm border bg-white py-2.5 pl-10 pr-3.5 font-mono text-sm font-semibold tabular-nums text-[#0F172A] outline-none transition-colors placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-slate-500 ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-1 focus:ring-rose-400'
              : 'border-slate-300 focus:border-[#1E3A8A] focus:ring-1 focus:ring-[#1E3A8A]'
          }`}
        />
      </div>

      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
      {!error && helperText && (
        <p className="mt-1 text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  );
}
