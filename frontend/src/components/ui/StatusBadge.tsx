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

export interface StatusBadgeProps {
  status: string;
  label?: string;
  size?: 'sm' | 'md';
  sharp?: boolean;
  rounded?: 'sm' | 'md' | 'full';
  mono?: boolean;
}

export function StatusBadge({
  status,
  label,
  size = 'sm',
  sharp = true,
  rounded,
  mono = false,
}: StatusBadgeProps) {
  const style = STATUS_STYLE_MAP[status] ?? {
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500',
    defaultLabel: status,
  };

  const sizeClass =
    size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';
  const radiusClass =
    rounded === 'md'
      ? 'rounded-md'
      : rounded === 'sm'
        ? 'rounded-sm'
        : rounded === 'full'
          ? 'rounded-full'
          : sharp
            ? 'rounded-sm'
            : 'rounded-full';

  const dotRadiusClass =
    rounded === 'sm' || (!rounded && sharp) ? 'rounded-none' : 'rounded-full';

  return (
    <span
      className={`inline-flex items-center gap-1.5 border font-semibold whitespace-nowrap ${
        mono ? 'font-mono uppercase tracking-wider ' : ''
      }${radiusClass} ${sizeClass} ${style.badgeClass}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 ${dotRadiusClass} ${style.dotClass}`}
      />
      <span>{label ?? style.defaultLabel}</span>
    </span>
  );
}
