interface StatusStyle {
  badgeClass: string;
  dotClass: string;
  defaultLabel: string;
}

const STATUS_STYLE_MAP: Record<string, StatusStyle> = {
  DRAFT: {
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500',
    defaultLabel: 'DRAFT',
  },
  AVAILABLE: {
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
    defaultLabel: 'AVAILABLE',
  },
  BOOKING: {
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    defaultLabel: 'BOOKING',
  },
  SOLD: {
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
    defaultLabel: 'SOLD',
  },
  ACTIVE: {
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
    defaultLabel: 'ACTIVE',
  },
  OFFLINE: {
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
    defaultLabel: 'OFFLINE',
  },
  ON_LEAVE: {
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    defaultLabel: 'ON LEAVE',
  },
  COMPLETED: {
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
    defaultLabel: 'COMPLETED',
  },
  PENDING: {
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    defaultLabel: 'PENDING',
  },
  SENT: {
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
    defaultLabel: 'SENT',
  },
  DELIVERED: {
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
    defaultLabel: 'DELIVERED',
  },
  FAILED: {
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
    defaultLabel: 'FAILED',
  },
  NEW: {
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
    defaultLabel: 'NEW',
  },
  USED: {
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500',
    defaultLabel: 'USED',
  },
  AUTO_ROUND_ROBIN: {
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
    defaultLabel: 'Round Robin',
  },
  MANUAL_SELECTION: {
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    dotClass: 'bg-purple-500',
    defaultLabel: 'Manual Selection',
  },
  READ: {
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
    defaultLabel: 'Dibaca',
  },
  UNREAD: {
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    defaultLabel: 'Belum Dibaca',
  },
  ARCHIVED: {
    badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-300',
    dotClass: 'bg-zinc-500',
    defaultLabel: 'ARCHIVED',
  },
};

const DARK_STATUS_STYLE_MAP: Record<string, StatusStyle> = {
  AVAILABLE: {
    badgeClass: 'bg-catalog-ink text-catalog-canvas border-white',
    dotClass: 'bg-catalog-canvas',
    defaultLabel: 'Ready',
  },
  BOOKING: {
    badgeClass:
      'bg-catalog-accentMuted text-catalog-accentText border-catalog-accentBorder',
    dotClass: 'bg-catalog-accentText',
    defaultLabel: 'Booked',
  },
  SOLD: {
    badgeClass:
      'bg-catalog-canvas text-catalog-muted border-dashed border-catalog-borderStrong',
    dotClass: 'bg-catalog-subtle',
    defaultLabel: 'Terjual',
  },
  ACTIVE: {
    badgeClass: 'bg-catalog-elevated text-catalog-ink border-catalog-borderStrong',
    dotClass: 'bg-catalog-ink',
    defaultLabel: 'Aktif',
  },
  OFFLINE: {
    badgeClass: 'bg-catalog-canvas text-catalog-muted border-catalog-border',
    dotClass: 'bg-catalog-subtle',
    defaultLabel: 'Offline',
  },
  ON_LEAVE: {
    badgeClass:
      'bg-catalog-accentMuted text-catalog-accentText border-catalog-accentBorder',
    dotClass: 'bg-catalog-accentText',
    defaultLabel: 'Cuti',
  },
  NEW: {
    badgeClass:
      'bg-catalog-elevated text-catalog-ink border-catalog-borderStrong',
    dotClass: 'bg-catalog-ink',
    defaultLabel: 'Unit Baru',
  },
  USED: {
    badgeClass:
      'bg-catalog-elevated text-catalog-secondary border-catalog-border',
    dotClass: 'bg-catalog-muted',
    defaultLabel: 'Unit Bekas',
  },
};

const SWISS_STATUS_STYLE_MAP: Record<string, StatusStyle> = {
  AVAILABLE: {
    badgeClass: 'bg-[#1E3A8A] text-white border-[#1E3A8A]',
    dotClass: 'bg-[#EA580C]',
    defaultLabel: 'READY',
  },
  BOOKING: {
    badgeClass: 'bg-[#EA580C] text-white border-[#EA580C]',
    dotClass: 'bg-white',
    defaultLabel: 'BOOKED',
  },
  SOLD: {
    badgeClass: 'bg-[#0A0A0A] text-white border-[#0A0A0A]',
    dotClass: 'bg-[#A1A1AA]',
    defaultLabel: 'TERJUAL',
  },
  ACTIVE: {
    badgeClass: 'bg-[#F8F9FA] text-[#0A0A0A] border-[#D4D4D8]',
    dotClass: 'bg-[#EA580C]',
    defaultLabel: 'AKTIF',
  },
  OFFLINE: {
    badgeClass: 'bg-[#F8F9FA] text-[#52525B] border-[#D4D4D8]',
    dotClass: 'bg-[#A1A1AA]',
    defaultLabel: 'OFFLINE',
  },
  ON_LEAVE: {
    badgeClass: 'bg-[#FFF7ED] text-[#EA580C] border-[#EA580C]',
    dotClass: 'bg-[#EA580C]',
    defaultLabel: 'CUTI',
  },
  NEW: {
    badgeClass: 'bg-[#1E3A8A] text-white border-[#1E3A8A]',
    dotClass: 'bg-white',
    defaultLabel: 'UNIT BARU',
  },
  USED: {
    badgeClass: 'bg-[#F8F9FA] text-[#0A0A0A] border-[#D4D4D8]',
    dotClass: 'bg-[#1E3A8A]',
    defaultLabel: 'UNIT BEKAS',
  },
};

export interface StatusBadgeProps {
  status: string;
  label?: string;
  size?: 'sm' | 'md';
  sharp?: boolean;
  rounded?: 'none' | 'sm' | 'md' | 'full';
  tone?: 'light' | 'dark' | 'swiss';
}

export function StatusBadge({
  status,
  label,
  size = 'sm',
  sharp = true,
  rounded,
  tone = 'light',
}: StatusBadgeProps) {
  const style =
    (tone === 'swiss' ? SWISS_STATUS_STYLE_MAP[status] : undefined) ??
    (tone === 'dark' ? DARK_STATUS_STYLE_MAP[status] : undefined) ??
    STATUS_STYLE_MAP[status] ?? {
      badgeClass:
        tone === 'swiss'
          ? 'bg-[#F8F9FA] text-[#0A0A0A] border-[#D4D4D8]'
          : tone === 'dark'
            ? 'bg-catalog-elevated text-catalog-secondary border-catalog-border'
            : 'bg-slate-100 text-slate-700 border-slate-200',
      dotClass:
        tone === 'swiss'
          ? 'bg-[#1E3A8A]'
          : tone === 'dark'
            ? 'bg-catalog-muted'
            : 'bg-slate-500',
      defaultLabel: status,
    };

  const sizeClass =
    size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';
  const radiusClass =
    rounded === 'none'
      ? 'rounded-none'
      : rounded === 'md'
        ? 'rounded-md'
        : rounded === 'sm'
          ? 'rounded-sm'
          : rounded === 'full'
            ? 'rounded-full'
            : sharp
              ? 'rounded-sm'
              : 'rounded-full';

  const dotRadiusClass =
    rounded === 'none' || rounded === 'sm' || (!rounded && sharp)
      ? 'rounded-none'
      : 'rounded-full';

  return (
    <span
      className={`inline-flex items-center gap-1.5 border font-semibold whitespace-nowrap ${radiusClass} ${sizeClass} ${style.badgeClass}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 ${dotRadiusClass} ${style.dotClass}`}
      />
      <span>{label ?? style.defaultLabel}</span>
    </span>
  );
}
