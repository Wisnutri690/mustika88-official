import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CarFront,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  RotateCcw,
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
import { StatusBadge } from '../ui/StatusBadge';
import { VehicleAvailabilityBadge } from './VehicleAvailabilityBadge';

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
  if (
    details &&
    typeof details === 'object' &&
    'officialWhatsappNumber' in details
  ) {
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
  }, [
    marketings,
    selectedMarketingId,
    whatsappTrigger?.preselectedMarketingName,
  ]);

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

    if (
      nextMode === 'MANUAL_SELECTION' &&
      marketings.length === 0 &&
      !marketingsLoading
    ) {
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
        'Silakan pilih salah satu konsultan marketing atau gunakan Penugasan Cepat.',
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

  const fallbackDirectUrl = fallbackNotice
    ? buildFallbackWhatsappUrl(
        fallbackNotice.officialWhatsappNumber,
        whatsappTrigger.vehicleName,
        assignmentType === 'MANUAL_SELECTION'
          ? selectedMarketingName
          : undefined,
      )
    : '#';

  const hasFallbackOfficialNumber = Boolean(
    fallbackNotice?.officialWhatsappNumber?.trim(),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Tutup modal konsultasi WhatsApp"
        onClick={handleClose}
        className="fixed inset-0 cursor-default border-0 bg-[#0A0A0A]/75 p-0"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-lead-modal-title"
        className="relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-none border border-[#0A0A0A] border-t-[3px] border-t-[#1E3A8A] bg-white text-[#0A0A0A] sm:max-w-lg"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#D4D4D8] bg-[#F8F9FA] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-[#0A0A0A] bg-[#EA580C] text-white">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="wa-lead-modal-title"
                className="truncate font-display text-lg font-black uppercase tracking-tight text-[#0A0A0A] sm:text-xl"
              >
                KONSULTASI WHATSAPP
              </h2>
              <p className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1E3A8A]">
                {settings.companyName} // KONEKSI MARKETING RESMI
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Tutup modal konsultasi WhatsApp"
            className="rounded-none border border-[#D4D4D8] bg-white p-1.5 text-[#0A0A0A] transition-colors duration-150 hover:border-[#0A0A0A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {whatsappTrigger.vehicleId && whatsappTrigger.vehicleName && (
            <div className="flex items-center gap-3.5 rounded-none border border-[#D4D4D8] border-l-[3px] border-l-[#EA580C] bg-[#F8F9FA] p-3">
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-none border border-[#D4D4D8] bg-white">
                {whatsappTrigger.vehicleImageUrl ? (
                  <img
                    src={whatsappTrigger.vehicleImageUrl}
                    alt={whatsappTrigger.vehicleName}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#A1A1AA]">
                    <CarFront className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                    UNIT DIPILIH
                  </span>
                  {whatsappTrigger.vehicleStatus && (
                    <VehicleAvailabilityBadge
                      status={whatsappTrigger.vehicleStatus}
                    />
                  )}
                </div>
                <div className="mt-0.5 truncate font-display text-base font-black uppercase text-[#0A0A0A]">
                  {whatsappTrigger.vehicleName}
                </div>
                {whatsappTrigger.vehicleCatalogPrice && (
                  <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#0A0A0A]">
                    {formatRupiah(whatsappTrigger.vehicleCatalogPrice)}
                  </div>
                )}
              </div>
            </div>
          )}

          {successResult ? (
            <div className="space-y-4">
              <div className="rounded-none border border-[#1E3A8A] border-l-[3px] bg-[#F8F9FA] p-4 text-[#0A0A0A]">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A8A]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                      PERMINTAAN KONSULTASI TERCATAT
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                      {successResult.isIdempotentReplay
                        ? 'Data permintaan sebelumnya digunakan kembali tanpa duplikasi. '
                        : ''}
                      Anda langsung diarahkan ke WhatsApp konsultan marketing
                      yang ditugaskan di bawah ini.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-none border border-[#D4D4D8] bg-white p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                    KODE REFERENSI LEAD
                  </span>
                  <span className="rounded-none bg-[#1E3A8A] px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-white">
                    {successResult.lead.leadCode}
                  </span>
                </div>

                {successResult.lead.assignedMarketing && (
                  <div className="flex items-center gap-3">
                    {successResult.lead.assignedMarketing.photoUrl ? (
                      <img
                        src={successResult.lead.assignedMarketing.photoUrl}
                        alt={successResult.lead.assignedMarketing.name}
                        className="h-11 w-11 shrink-0 rounded-none border border-[#D4D4D8] object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-none bg-[#1E3A8A] font-display text-sm font-bold text-white">
                        {getInitials(successResult.lead.assignedMarketing.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                        MARKETING DITUGASKAN
                      </div>
                      <div className="truncate font-display text-base font-black uppercase text-[#0A0A0A]">
                        {successResult.lead.assignedMarketing.name}
                      </div>
                    </div>
                  </div>
                )}

                {successResult.lead.vehicleNameSnapshot && (
                  <div className="border-t border-[#E5E7EB] pt-2.5">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                      UNIT KONSULTASI
                    </div>
                    <div className="mt-0.5 font-bold text-[#0A0A0A]">
                      {successResult.lead.vehicleNameSnapshot}
                    </div>
                    {successResult.lead.vehicleCatalogPrice && (
                      <div className="mt-0.5 font-mono font-bold tabular-nums text-[#EA580C]">
                        {formatRupiah(successResult.lead.vehicleCatalogPrice)}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <p className="text-xs leading-relaxed text-[#52525B]">
                Apabila tab WhatsApp tidak terbuka otomatis akibat pemblokir
                pop-up browser, klik tombol di bawah ini.
              </p>

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-none border border-[#D4D4D8] bg-white px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] hover:bg-[#F8F9FA]"
                >
                  TUTUP
                </button>
                <a
                  href={successResult.lead.whatsappRedirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>BUKA WHATSAPP SEKARANG</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <div className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                  METODE PENUGASAN MARKETING
                </div>
                <div className="grid grid-cols-1 border-t border-l border-[#D4D4D8] sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleModeChange('AUTO_ROUND_ROBIN')}
                    disabled={submitting}
                    aria-pressed={assignmentType === 'AUTO_ROUND_ROBIN'}
                    className={`flex items-start gap-2.5 rounded-none border-r border-b border-[#D4D4D8] p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                      assignmentType === 'AUTO_ROUND_ROBIN'
                        ? 'border-b-[3px] border-b-[#EA580C] bg-[#F8F9FA]'
                        : 'bg-white hover:bg-[#F8F9FA]'
                    }`}
                  >
                    <Zap
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        assignmentType === 'AUTO_ROUND_ROBIN'
                          ? 'text-[#EA580C]'
                          : 'text-[#52525B]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                        PENUGASAN CEPAT
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-[#52525B]">
                        Otomatis dihubungkan ke marketing yang sedang siaga
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModeChange('MANUAL_SELECTION')}
                    disabled={submitting}
                    aria-pressed={assignmentType === 'MANUAL_SELECTION'}
                    className={`flex items-start gap-2.5 rounded-none border-r border-b border-[#D4D4D8] p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                      assignmentType === 'MANUAL_SELECTION'
                        ? 'border-b-[3px] border-b-[#EA580C] bg-[#F8F9FA]'
                        : 'bg-white hover:bg-[#F8F9FA]'
                    }`}
                  >
                    <Users
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        assignmentType === 'MANUAL_SELECTION'
                          ? 'text-[#EA580C]'
                          : 'text-[#52525B]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                        PILIH KONSULTAN
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-[#52525B]">
                        Pilih langsung nama konsultan marketing showroom
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {assignmentType === 'MANUAL_SELECTION' && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                      DAFTAR MARKETING AKTIF
                    </span>
                    {selectedMarketingId && selectedMarketingName && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#0A0A0A]">
                        <UserCheck
                          className="h-3.5 w-3.5 text-[#EA580C]"
                          aria-hidden="true"
                        />
                        <span className="max-w-[150px] truncate">
                          {selectedMarketingName}
                        </span>
                      </span>
                    )}
                  </div>

                  {marketingsLoading ? (
                    <div className="flex items-center gap-2 rounded-none border border-[#D4D4D8] bg-[#F8F9FA] p-3.5 text-xs text-[#52525B]">
                      <Loader2
                        className="h-4 w-4 animate-spin text-[#1E3A8A]"
                        aria-hidden="true"
                      />
                      <span>Memuat daftar marketing aktif...</span>
                    </div>
                  ) : marketingsError ? (
                    <div
                      role="alert"
                      className="flex items-center justify-between gap-3 rounded-none border border-[#0A0A0A] bg-[#F8F9FA] p-3 text-xs text-[#0A0A0A]"
                    >
                      <span>{marketingsError}</span>
                      <button
                        type="button"
                        onClick={() => void fetchMarketings()}
                        className="inline-flex shrink-0 items-center gap-1 rounded-none border border-[#0A0A0A] bg-white px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#0A0A0A] hover:bg-[#1E3A8A] hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>ULANGI</span>
                      </button>
                    </div>
                  ) : marketings.length === 0 ? (
                    <div className="rounded-none border border-[#D4D4D8] bg-[#F8F9FA] p-3.5 text-xs text-[#52525B]">
                      Saat ini belum ada marketing berstatus aktif. Gunakan{' '}
                      <strong>PENUGASAN CEPAT</strong> atau hubungi WhatsApp
                      resmi showroom.
                    </div>
                  ) : (
                    <div className="max-h-56 divide-y divide-[#E5E7EB] overflow-y-auto rounded-none border border-[#D4D4D8] bg-white">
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
                            className={`flex w-full items-center gap-3 border-l-[3px] p-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:bg-[#F8F9FA] motion-reduce:transition-none ${
                              isSelected
                                ? 'border-l-[#EA580C] bg-[#F8F9FA]'
                                : 'border-l-transparent bg-white hover:bg-[#F8F9FA]'
                            }`}
                          >
                            {marketing.photoUrl ? (
                              <img
                                src={marketing.photoUrl}
                                alt={marketing.name}
                                className="h-10 w-10 shrink-0 rounded-none border border-[#D4D4D8] object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#1E3A8A] font-display text-sm font-bold text-white">
                                {getInitials(marketing.name)}
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs font-bold text-[#0A0A0A]">
                                  {marketing.name}
                                </span>
                                <StatusBadge
                                  status={marketing.status}
                                  label="AKTIF"
                                  tone="swiss"
                                  rounded="none"
                                />
                              </div>
                              {marketing.bio?.trim() && (
                                <p className="mt-0.5 truncate text-[11px] text-[#52525B]">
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
                    <p className="mt-1.5 text-xs font-semibold text-[#EA580C]">
                      {marketingFieldError}
                    </p>
                  )}
                </div>
              )}

              <p className="rounded-none border border-[#D4D4D8] bg-[#F8F9FA] px-3 py-2.5 text-xs leading-relaxed text-[#52525B]">
                Klik <strong className="text-[#0A0A0A]">LANJUT KE WHATSAPP</strong>{' '}
                untuk memulai percakapan mengenai kondisi teknis unit, dokumen
                KIR, atau penawaran harga.
              </p>

              {fallbackNotice && (
                <div
                  role="alert"
                  className="space-y-3 rounded-none border border-[#EA580C] border-l-[3px] bg-[#FFF7ED] p-4 text-xs text-[#0A0A0A]"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-mono font-bold uppercase tracking-wider">
                        {fallbackNotice.code === 'MARKETING_NOT_ELIGIBLE'
                          ? 'KONSULTAN PILIHAN SEDANG TIDAK TERSEDIA'
                          : 'TIM MARKETING SEDANG OFFLINE'}
                      </div>
                      <p className="mt-1 leading-relaxed text-[#52525B]">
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
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>WHATSAPP RESMI SHOWROOM</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}

                    {fallbackNotice.code === 'MARKETING_NOT_ELIGIBLE' && (
                      <button
                        type="button"
                        onClick={() => handleModeChange('AUTO_ROUND_ROBIN')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-none border border-[#1E3A8A] bg-white px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white"
                      >
                        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>GUNAKAN PENUGASAN CEPAT</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {apiError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-none border border-[#0A0A0A] bg-[#F8F9FA] p-3.5 text-xs text-[#0A0A0A]"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-mono font-bold uppercase tracking-wider">
                      GAGAL MEMPROSES PERMINTAAN
                    </div>
                    <p className="mt-0.5 leading-relaxed text-[#52525B]">
                      {apiError.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setApiError(null)}
                    aria-label="Tutup pesan error"
                    className="rounded-none p-0.5 text-[#52525B] hover:text-[#0A0A0A]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-[#D4D4D8] pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-none border border-[#D4D4D8] bg-white px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] hover:bg-[#F8F9FA] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  BATAL
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors duration-150 hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
                >
                  {submitting ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>MENGHUBUNGKAN...</span>
                    </>
                  ) : (
                    <>
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>LANJUT KE WHATSAPP</span>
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
