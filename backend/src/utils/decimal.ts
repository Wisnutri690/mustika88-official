/**
 * Helper untuk serialisasi dan kalkulasi nominal Rupiah berbasis Decimal(15, 0)
 * agar tidak terjadi hilangnya presisi floating-point dan selalu dikirim sebagai string (PRD 11.1).
 */
export function formatDecimalToString(value: { toString(): string } | string | bigint): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      throw new Error(`Invalid integer decimal string: "${value}"`);
    }
    return trimmed;
  }
  return value.toString();
}

export function subtractRupiah(
  catalogPrice: { toString(): string } | string | bigint,
  actualSellingPrice: { toString(): string } | string | bigint
): string {
  const catalog = BigInt(formatDecimalToString(catalogPrice));
  const actual = BigInt(formatDecimalToString(actualSellingPrice));
  return (catalog - actual).toString();
}
