import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { usePublicSettings } from '../../contexts/PublicSettingsContext';
import { extractApiError, type ExtractedApiError } from '../../services/api';
import {
  buildFallbackWhatsappUrl,
  createPublicWhatsappLead,
  listPublicMarketings,
} from '../../services/public.service';
import type {
  PublicAssignmentType,
  PublicMarketingItem,
  PublicWhatsappLeadResponse,
} from '../../types/public';
import { formatRupiah } from '../../utils/formatRupiah';
import { ErrorAlert } from '../ui/ErrorAlert';
import { StatusBadge } from '../ui/StatusBadge';

interface FallbackNoticeState {
  code: 'NO_ACTIVE_MARKETING' | 'MARKETING_NOT_ELIGIBLE';
  message: string;
  officialWhatsappNumber: string;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function'
  ) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(
      '',
    );
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const val = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'M8';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function extractOfficialWhatsappFromErrorDetails(
  details: unknown,
  fallbackNumber: string,
): string {
  if (details && typeof details === 'object' && 'officialWhatsappNumber' in details) {
    const candidate = (details as { officialWhatsappNumber?: unknown })
      .officialWhatsappNumber;
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }
  return fallbackNumber.trim();
}

export function WhatsappLeadModal() {
  const { settings, whatsappTrigger, closeWhatsappLead } = usePublicSettings();

  const [assignmentType, setAssignmentType] =
    useState<PublicAssignmentType>('AUTO_ROUND_ROBIN');
  const [selectedMarketingId, setSelectedMarketingId] = useState<string>('');
  const [marketingFieldError, setMarketingFieldError] = useState<string | null>(
    null,
  );

  const [marketings, setMarketings] = useState<PublicMarketingItem[]>([]);
  const [marketingsLoading, setMarketingsLoading] = useState(false);
  const [marketingsError, setMarketingsError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<ExtractedApiError | null>(null);
  const [fallbackNotice, setFallbackNotice] =
    useState<FallbackNoticeState | null>(null);
  const [successResult, setSuccessResult] = useState<{
    lead: PublicWhatsappLeadResponse;
    isIdempotentReplay: boolean;
  } | null>(null);

  const idempotencyKeyRef = useRef<string | null>(null);
  const inFlightSubmitRef = useRef(false);
  const marketingsRequestRef = useRef(0);

  const fetchMarketings = useCallback(async () => {
    const reqId = ++marketingsRequestRef.current;
    setMarketingsLoading(true);
    setMarketingsError(null);

    try {
      const items = await listPublicMarketings();
      if (reqId !== marketingsRequestRef.current) {
        return;
      }
      setMarketings(items);
    } catch (error) {
      if (reqId !== marketingsRequestRef.current) {
        return;
      }
      setMarketingsError(extractApiError(error).message);
    } finally {
      if (reqId === marketingsRequestRef.current) {
        setMarketingsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    idempotencyKeyRef.current = null;
    inFlightSubmitRef.current = false;
    setSubmitting(false);
    setApiError(null);
    setFallbackNotice(null);
    setSuccessResult(null);
    setMarketingFieldError(null);

    if (!whatsappTrigger) {
      setAssignmentType('AUTO_ROUND_ROBIN');
      setSelectedMarketingId('');
      return;
    }

    if (whatsappTrigger.preselectedMarketingId) {
      setAssignmentType('MANUAL_SELECTION');
      setSelectedMarketingId(whatsappTrigger.preselectedMarketingId);
    } else {
      setAssignmentType('AUTO_ROUND_ROBIN');
      setSelectedMarketingId('');
    }

    void fetchMarketings();
  }, [whatsappTrigger, fetchMarketings]);

  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [
    whatsappTrigger?.vehicleId,
    whatsappTrigger?.leadSource,
    assignmentType,
    selectedMarketingId,
  ]);

  useEffect(() => {
    if (!whatsappTrigger) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !inFlightSubmitRef.current) {
        closeWhatsappLead();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [whatsappTrigger, closeWhatsappLead]);

  const selectedMarketingName = useMemo(() => {
    const matched = marketings.find((item) => item.id === selectedMarketingId);
    return matched?.name ?? whatsappTrigger?.preselectedMarketingName ?? null;
  }, [marketings, selectedMarketingId, whatsappTrigger?.preselectedMarketingName]);

  if (!whatsappTrigger) {
    return null;
  }

  const leadSource = whatsappTrigger.leadSource ?? 'FLOATING_WA';

  const handleClose = () => {
    if (inFlightSubmitRef.current) {
      return;
    }
    idempotencyKeyRef.current = null;
    closeWhatsappLead();
  };

  const handleModeChange = (nextMode: PublicAssignmentType) => {
    setAssignmentType(nextMode);
    setApiError(null);
    setFallbackNotice(null);
    setMarketingFieldError(null);

    if (nextMode === 'MANUAL_SELECTION' && marketings.length === 0 && !marketingsLoading) {
      void fetchMarketings();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlightSubmitRef.current) {
      return;
    }

    if (assignmentType === 'MANUAL_SELECTION' && !selectedMarketingId.trim()) {
      setMarketingFieldError(
        'Silakan pilih salah satu nama marketing atau pakai Pilih Acak (Cepat).',
      );
      return;
    }
    setMarketingFieldError(null);

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }

    inFlightSubmitRef.current = true;
    setSubmitting(true);
    setApiError(null);
    setFallbackNotice(null);

    try {
      const response = await createPublicWhatsappLead(
        {
          vehicleId: whatsappTrigger.vehicleId ?? null,
          assignmentType,
          marketingId:
            assignmentType === 'MANUAL_SELECTION'
              ? selectedMarketingId.trim()
              : null,
          leadSource,
        },
        idempotencyKeyRef.current,
      );

      setSuccessResult(response);

      if (response.lead.whatsappRedirectUrl) {
        window.open(
          response.lead.whatsappRedirectUrl,
          '_blank',
          'noopener,noreferrer',
        );
      }
    } catch (error) {
      const parsed = extractApiError(error);

      if (
        parsed.code === 'NO_ACTIVE_MARKETING' ||
        parsed.code === 'MARKETING_NOT_ELIGIBLE'
      ) {
        const officialWhatsappNumber = extractOfficialWhatsappFromErrorDetails(
          parsed.details,
          settings.officialWhatsappNumber,
        );
        setFallbackNotice({
          code: parsed.code,
          message: parsed.message,
          officialWhatsappNumber,
        });
      } else {
        if (parsed.fieldErrors?.marketingId?.[0]) {
          setMarketingFieldError(parsed.fieldErrors.marketingId[0]);
        }
        setApiError(parsed);
      }
    } finally {
      inFlightSubmitRef.current = false;
      setSubmitting(false);
    }
  };

  const isSoldVehicle = whatsappTrigger.vehicleStatus === 'SOLD';

  const fallbackDirectUrl = fallbackNotice
    ? buildFallbackWhatsappUrl(
        fallbackNotice.officialWhatsappNumber,
        whatsappTrigger.vehicleName,
        assignmentType === 'MANUAL_SELECTION'
          ? selectedMarketingName
          : undefined,
        whatsappTrigger.vehicleStatus,
      )
    : '#';

  const hasFallbackOfficialNumber = Boolean(
    fallbackNotice?.officialWhatsappNumber?.trim(),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/65 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-lead-modal-title"
      onClick={handleClose}
    >
      <div
        className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200/80 border-t-4 border-t-[#1E3A8A] bg-white shadow-2xl sm:max-w-lg sm:rounded-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 bg-[#F8FAFC] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#15803D] text-white">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="wa-lead-modal-title"
                className="truncate font-display text-lg font-bold uppercase tracking-tight text-[#0F172A] sm:text-xl"
              >
                Chat WhatsApp {settings.companyName}
              </h2>
              <p className="truncate font-mono text-[11px] uppercase tracking-wider text-[#1E3A8A]">
                Langsung Nyambung ke Marketing Showroom
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Tutup modal konsultasi WhatsApp"
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-slate-300 hover:text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {whatsappTrigger.vehicleId && whatsappTrigger.vehicleName && (
            <div
              className={`flex items-center gap-3.5 rounded-xl border border-l-4 p-3 ${
                isSoldVehicle
                  ? 'border-slate-200/80 border-l-slate-500 bg-slate-100/80'
                  : 'border-slate-200/80 border-l-[#EA580C] bg-[#F8FAFC]'
              }`}
            >
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                {whatsappTrigger.vehicleImageUrl ? (
                  <img
                    src={whatsappTrigger.vehicleImageUrl}
                    alt={whatsappTrigger.vehicleName}
                    className={`h-full w-full object-cover ${
                      isSoldVehicle ? 'grayscale opacity-75' : ''
                    }`}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-400">
                    <CarFront className="h-6 w-6" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1E3A8A]">
                    {isSoldVehicle ? 'Cari Unit Serupa' : 'Unit Dipilih'}
                  </span>
                  {whatsappTrigger.vehicleStatus && (
                    <StatusBadge
                      status={whatsappTrigger.vehicleStatus}
                      label={isSoldVehicle ? 'TERJUAL' : undefined}
                      rounded="md"
                    />
                  )}
                </div>
                <div className="mt-0.5 truncate font-display text-base font-bold uppercase text-[#0F172A]">
                  {whatsappTrigger.vehicleName}
                </div>
                {whatsappTrigger.vehicleCatalogPrice && (
                  <div
                    className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                      isSoldVehicle
                        ? 'text-slate-500 line-through decoration-slate-400/70'
                        : 'text-[#0F172A]'
                    }`}
                  >
                    {formatRupiah(whatsappTrigger.vehicleCatalogPrice)}
                  </div>
                )}
              </div>
            </div>
          )}

          {successResult ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold">
                      Permintaan Konsultasi Berhasil Dicatat
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                      {successResult.isIdempotentReplay
                        ? 'Data permintaan sebelumnya digunakan kembali tanpa duplikasi. '
                        : ''}
                      Anda langsung diarahkan ke WhatsApp konsultan marketing yang
                      ditugaskan di bawah ini.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                    Kode Referensi Lead
                  </span>
                  <span className="rounded-md bg-[#1E3A8A] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-white">
                    {successResult.lead.leadCode}
                  </span>
                </div>

                {successResult.lead.assignedMarketing && (
                  <div className="flex items-center gap-3">
                    {successResult.lead.assignedMarketing.photoUrl ? (
                      <img
                        src={successResult.lead.assignedMarketing.photoUrl}
                        alt={successResult.lead.assignedMarketing.name}
                        className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] font-display text-sm font-bold text-white">
                        {getInitials(successResult.lead.assignedMarketing.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Marketing Ditugaskan
                      </div>
                      <div className="truncate font-display text-base font-bold uppercase text-[#0F172A]">
                        {successResult.lead.assignedMarketing.name}
                      </div>
                    </div>
                  </div>
                )}

                {successResult.lead.vehicleNameSnapshot && (
                  <div className="border-t border-slate-200 pt-2.5">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Unit Konsultasi
                    </div>
                    <div className="mt-0.5 font-semibold text-[#0F172A]">
                      {successResult.lead.vehicleNameSnapshot}
                    </div>
                    {successResult.lead.vehicleCatalogPrice && (
                      <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#EA580C]">
                        {formatRupiah(successResult.lead.vehicleCatalogPrice)}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <p className="text-[11px] leading-relaxed text-slate-500">
                Jika tab WhatsApp tidak terbuka otomatis karena pemblokir pop-up
                browser, klik tombol di bawah ini.
              </p>

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:bg-slate-50"
                >
                  Tutup
                </button>
                <a
                  href={successResult.lead.whatsappRedirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Buka WhatsApp Sekarang</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1E3A8A]">
                  Metode Penugasan Marketing
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleModeChange('AUTO_ROUND_ROBIN')}
                    disabled={submitting}
                    aria-pressed={assignmentType === 'AUTO_ROUND_ROBIN'}
                    className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                      assignmentType === 'AUTO_ROUND_ROBIN'
                        ? 'border-[#1E3A8A] bg-blue-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <Zap
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        assignmentType === 'AUTO_ROUND_ROBIN'
                          ? 'text-[#EA580C]'
                          : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase tracking-wide text-[#0F172A]">
                        Pilih Acak (Cepat)
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-slate-600">
                        Langsung disambungkan ke marketing yang sedang standby
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModeChange('MANUAL_SELECTION')}
                    disabled={submitting}
                    aria-pressed={assignmentType === 'MANUAL_SELECTION'}
                    className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                      assignmentType === 'MANUAL_SELECTION'
                        ? 'border-[#1E3A8A] bg-blue-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <Users
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        assignmentType === 'MANUAL_SELECTION'
                          ? 'text-[#EA580C]'
                          : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase tracking-wide text-[#0F172A]">
                        Pilih Sendiri
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-slate-600">
                        Pilih sendiri nama marketing yang ingin Anda ajak chat
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {assignmentType === 'MANUAL_SELECTION' && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1E3A8A]">
                      Pilih Konsultan Marketing Aktif
                    </span>
                    {selectedMarketingId && selectedMarketingName && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D]">
                        <UserCheck className="h-3.5 w-3.5" />
                        <span className="max-w-[150px] truncate">
                          {selectedMarketingName}
                        </span>
                      </span>
                    )}
                  </div>

                  {marketingsLoading ? (
                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-slate-600">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1E3A8A]" />
                      <span>Memuat daftar marketing aktif...</span>
                    </div>
                  ) : marketingsError ? (
                    <ErrorAlert
                      title="Gagal Memuat Daftar Marketing"
                      message={marketingsError}
                      onRetry={() => void fetchMarketings()}
                    />
                  ) : marketings.length === 0 ? (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
                      Saat ini belum ada marketing yang berstatus aktif. Silakan
                      pakai <strong>Pilih Acak (Cepat)</strong> atau hubungi
                      WhatsApp resmi showroom.
                    </div>
                  ) : (
                    <div className="max-h-[60vh] divide-y divide-slate-200 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                      {marketings.map((marketing) => {
                        const isSelected = selectedMarketingId === marketing.id;
                        return (
                          <button
                            key={marketing.id}
                            type="button"
                            disabled={submitting}
                            onClick={() => {
                              setSelectedMarketingId(marketing.id);
                              setMarketingFieldError(null);
                              setFallbackNotice(null);
                            }}
                            aria-pressed={isSelected}
                            className={`flex w-full items-center gap-3 border-l-4 p-3 text-left sm:gap-4 transition-colors ${
                              isSelected
                                ? 'border-l-[#EA580C] bg-blue-50/60'
                                : 'border-l-transparent bg-white hover:bg-[#F8FAFC]'
                            }`}
                          >
                            {marketing.photoUrl ? (
                              <img
                                src={marketing.photoUrl}
                                alt={marketing.name}
                                className="h-16 w-16 shrink-0 rounded-lg border border-slate-300 object-cover object-top sm:h-20 sm:w-20"
                              />
                            ) : (
                              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] font-display text-lg sm:h-20 sm:w-20 sm:text-xl font-bold text-white">
                                {getInitials(marketing.name)}
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs font-bold text-[#0F172A]">
                                  {marketing.name}
                                </span>
                                <StatusBadge
                                  status={marketing.status}
                                  label="Aktif"
                                  rounded="md"
                                />
                              </div>
                              {marketing.bio?.trim() && (
                                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                  {marketing.bio}
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {marketingFieldError && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                      {marketingFieldError}
                    </p>
                  )}
                </div>
              )}

              <p className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-[11px] leading-relaxed text-slate-600">
                {isSoldVehicle ? (
                  <>
                    Klik <strong>Lanjut ke WhatsApp</strong> buat tanya
                    ketersediaan stok unit serupa/sejenis yang sedang ready di
                    garasi.
                  </>
                ) : (
                  <>
                    Klik <strong>Lanjut ke WhatsApp</strong> buat mulai chat tanya
                    kondisi mesin, surat/KIR, atau nego harga unit.
                  </>
                )}
              </p>

              {fallbackNotice && (
                <div
                  role="alert"
                  className="space-y-3 rounded-xl border border-amber-300 border-l-4 border-l-[#EA580C] bg-amber-50 p-4 text-xs text-amber-950"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold">
                        {fallbackNotice.code === 'MARKETING_NOT_ELIGIBLE'
                          ? 'Marketing Pilihan Sedang Tidak Tersedia'
                          : 'Tim Marketing Sedang Offline / Tidak Tersedia'}
                      </div>
                      <p className="mt-1 leading-relaxed text-amber-900">
                        {fallbackNotice.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {hasFallbackOfficialNumber && (
                      <a
                        href={fallbackDirectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Chat WhatsApp Resmi Showroom</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    {fallbackNotice.code === 'MARKETING_NOT_ELIGIBLE' && (
                      <button
                        type="button"
                        onClick={() => handleModeChange('AUTO_ROUND_ROBIN')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#EA580C] bg-white px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#EA580C] hover:bg-orange-50"
                      >
                        <Zap className="h-3.5 w-3.5" />
                        <span>Pakai Pilih Acak</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {apiError && (
                <ErrorAlert
                  title="Gagal Memproses Konsultasi"
                  message={apiError.message}
                  code={apiError.code}
                  onDismiss={() => setApiError(null)}
                />
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Menghubungkan...</span>
                    </>
                  ) : (
                    <>
                      <MessageCircle className="h-4 w-4" />
                      <span>Lanjut ke WhatsApp</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
