const jakartaDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Menghasilkan dateKey berformat YYYYMMDD dalam zona waktu Asia/Jakarta (WIB)
 * menggunakan Intl.DateTimeFormat.formatToParts() sesuai PRD Section 11.5.
 */
export function getWibDateKey(date: Date = new Date()): string {
  const parts = jakartaDateFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;

  if (!year || !month || !day) {
    throw new Error('Failed to extract Asia/Jakarta date parts');
  }

  return `${year}${month}${day}`;
}

export function formatLeadCode(dateKey: string, sequence: number): string {
  const padded = String(sequence).padStart(4, '0');
  return `LD-${dateKey}-${padded}`;
}
