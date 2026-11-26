const jakartaDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export interface WibDateParts {
  year: number;
  month: number;
  day: number;
}

export interface WibMonthWindow {
  year: number;
  month: number;
  monthKey: string;
  label: string;
  startUtc: Date;
  endExclusiveUtc: Date;
}

export function getWibDateParts(date: Date = new Date()): WibDateParts {
  const parts = jakartaDateFormatter.formatToParts(date);
  const yearStr = parts.find((part) => part.type === 'year')?.value;
  const monthStr = parts.find((part) => part.type === 'month')?.value;
  const dayStr = parts.find((part) => part.type === 'day')?.value;

  if (!yearStr || !monthStr || !dayStr) {
    throw new Error('Failed to extract Asia/Jakarta date parts');
  }

  return {
    year: Number(yearStr),
    month: Number(monthStr),
    day: Number(dayStr),
  };
}

/**
 * Menghasilkan dateKey berformat YYYYMMDD dalam zona waktu Asia/Jakarta (WIB)
 * menggunakan Intl.DateTimeFormat.formatToParts() sesuai PRD Section 11.5.
 */
export function getWibDateKey(date: Date = new Date()): string {
  const { year, month, day } = getWibDateParts(date);
  return `${String(year)}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`;
}

export function formatLeadCode(dateKey: string, sequence: number): string {
  const padded = String(sequence).padStart(4, '0');
  return `LD-${dateKey}-${padded}`;
}

export function getWibMonthWindow(year: number, month1To12: number): WibMonthWindow {
  const startUtc = new Date(Date.UTC(year, month1To12 - 1, 1, 0, 0, 0, 0) - WIB_OFFSET_MS);
  const endExclusiveUtc = new Date(Date.UTC(year, month1To12, 1, 0, 0, 0, 0) - WIB_OFFSET_MS);
  const monthKey = `${String(year)}-${String(month1To12).padStart(2, '0')}`;
  const label = `${MONTH_NAMES_SHORT[month1To12 - 1]} ${year}`;

  return {
    year,
    month: month1To12,
    monthKey,
    label,
    startUtc,
    endExclusiveUtc,
  };
}

export function getWibCurrentMonthWindow(referenceDate: Date = new Date()): WibMonthWindow {
  const { year, month } = getWibDateParts(referenceDate);
  return getWibMonthWindow(year, month);
}

export function getWibLastNMonths(
  count: number,
  referenceDate: Date = new Date()
): WibMonthWindow[] {
  const { year, month } = getWibDateParts(referenceDate);
  const windows: WibMonthWindow[] = [];

  for (let offset = count - 1; offset >= 0; offset--) {
    const totalMonths = year * 12 + (month - 1) - offset;
    const targetYear = Math.floor(totalMonths / 12);
    const targetMonth = (totalMonths % 12) + 1;
    windows.push(getWibMonthWindow(targetYear, targetMonth));
  }

  return windows;
}

export function getWibDayStartUtc(dateYmd: string): Date {
  return new Date(`${dateYmd}T00:00:00.000+07:00`);
}

export function getWibDayEndExclusiveUtc(dateYmd: string): Date {
  return new Date(getWibDayStartUtc(dateYmd).getTime() + 24 * 60 * 60 * 1000);
}
