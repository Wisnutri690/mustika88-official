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
