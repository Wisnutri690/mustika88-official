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
