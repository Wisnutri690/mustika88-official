/**
 * Memformat string nominal Rupiah dari API (Decimal(15, 0) serialized as string)
 * menjadi format mata uang Indonesia tanpa konversi floating-point untuk integer besar.
 */
export function formatRupiah(amountString: string): string {
  const trimmed = amountString.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    return 'Rp0';
  }

  const isNegative = trimmed.startsWith('-');
  const digits = isNegative ? trimmed.slice(1) : trimmed;
  const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-Rp' : 'Rp'}${formatted}`;
}

/**
 * Menghitung selisih (a - b) secara decimal-safe menggunakan BigInt
 * untuk preview selisih negosiasi (catalogPrice - actualSellingPrice).
 */
export function subtractRupiahStrings(
  catalogPriceDigits: string,
  actualPriceDigits: string
): string | null {
  const a = catalogPriceDigits.trim();
  const b = actualPriceDigits.trim();
  if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) {
    return null;
  }
  return (BigInt(a) - BigInt(b)).toString();
}
