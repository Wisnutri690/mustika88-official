import { useEffect, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  PublicSettingsProvider,
  usePublicSettings,
} from '../contexts/PublicSettingsContext';
import { buildFallbackWhatsappUrl } from '../services/public.service';
import { formatRupiah } from '../utils/formatRupiah';

const OPERATING_DAY_ENTRIES: Array<{ key: string; label: string }> = [
  { key: 'monday', label: 'Senin' },
  { key: 'tuesday', label: 'Selasa' },
  { key: 'wednesday', label: 'Rabu' },
  { key: 'thursday', label: 'Kamis' },
  { key: 'friday', label: 'Jumat' },
  { key: 'saturday', label: 'Sabtu' },
  { key: 'sunday', label: 'Minggu' },
];

const SOCIAL_LABEL_MAP: Array<{ key: string; label: string }> = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'youtube', label: 'YouTube' },
];

function isSafeHttpUrl(value: string | null | undefined): value is string {
  if (!value) {
    return false;
  }
  const trimmed = value.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

function FallbackWhatsappTriggerModal() {
  const { settings, whatsappTrigger, closeWhatsappLead } = usePublicSettings();

  useEffect(() => {
    if (!whatsappTrigger) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeWhatsappLead();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [whatsappTrigger, closeWhatsappLead]);

  if (!whatsappTrigger) {
    return null;
  }

  const fallbackUrl = buildFallbackWhatsappUrl(
    settings.officialWhatsappNumber,
    whatsappTrigger.vehicleName,
    whatsappTrigger.preselectedMarketingName,
  );
  const hasOfficialNumber = Boolean(settings.officialWhatsappNumber.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-fallback-modal-title"
      onClick={closeWhatsappLead}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="wa-fallback-modal-title"
                className="text-sm font-bold text-slate-900"
              >
                Hubungi Tim Marketing {settings.companyName}
              </h2>
              <p className="text-xs text-slate-500">
                Konsultasi unit & penjadwalan kunjungan showroom
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeWhatsappLead}
            aria-label="Tutup dialog WhatsApp"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-sm text-slate-700">
          {(whatsappTrigger.vehicleName ||
            whatsappTrigger.preselectedMarketingName) && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              {whatsappTrigger.vehicleName && (
                <div>
                  <span className="font-medium text-slate-500">Unit Dipilih:</span>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {whatsappTrigger.vehicleName}
                  </div>
                  {whatsappTrigger.vehicleCatalogPrice && (
                    <div className="mt-0.5 font-bold text-amber-700">
                      {formatRupiah(whatsappTrigger.vehicleCatalogPrice)}
                    </div>
                  )}
                </div>
              )}
              {whatsappTrigger.preselectedMarketingName && (
                <div className={whatsappTrigger.vehicleName ? 'mt-2 pt-2 border-t border-slate-200' : ''}>
                  <span className="font-medium text-slate-500">
                    Marketing Tujuan:
                  </span>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {whatsappTrigger.preselectedMarketingName}
                  </div>
                </div>
              )}
            </div>
          )}

          <p className="text-xs leading-relaxed text-slate-600">
            Alur lengkap pemilihan marketing (Auto Round Robin / Pilih Sendiri) dan
            pencatatan lead terpadu akan diaktifkan pada Workstream 4B. Saat ini
            Anda dapat langsung terhubung ke WhatsApp resmi showroom.
          </p>

          {!hasOfficialNumber && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              Nomor WhatsApp resmi showroom belum tersedia saat ini. Silakan hubungi
              kontak showroom pada bagian footer.
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeWhatsappLead}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Tutup
            </button>
            {hasOfficialNumber ? (
              <a
                href={fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeWhatsappLead}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Lanjut ke WhatsApp Resmi</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-500"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Belum Tersedia</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PublicLayoutShell() {
  const { settings, openWhatsappLead } = usePublicSettings();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLoginPage = location.pathname === '/login';
  const isVehicleDetailPage = /^\/vehicles\/[^/]+/.test(location.pathname);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const socialEntries = SOCIAL_LABEL_MAP.map((entry) => {
    const rawUrl = settings.websiteConfig?.socialLinks?.[entry.key];
    return {
      key: entry.key,
      label: entry.label,
      url: isSafeHttpUrl(rawUrl) ? rawUrl.trim() : null,
    };
  }).filter((entry): entry is { key: string; label: string; url: string } =>
    Boolean(entry.url),
  );

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-amber-700 font-semibold' : 'text-slate-700 hover:text-slate-950'
    }`;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-3"
          >
            {settings.companyLogoUrl ? (
              <img
                src={settings.companyLogoUrl}
                alt={settings.companyName}
                className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-xs font-extrabold tracking-tight text-amber-400 shadow-sm">
                M88
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-slate-950 sm:text-base">
                {settings.companyName}
              </div>
              <div className="truncate text-[11px] font-medium text-slate-500">
                Integrated Showroom
              </div>
            </div>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-6 md:flex"
          >
            <NavLink to="/" end className={navLinkClass}>
              Beranda
            </NavLink>
            <NavLink to="/vehicles" className={navLinkClass}>
              Katalog Unit
            </NavLink>
            <Link
              to="/#tim-marketing"
              className="text-sm font-medium text-slate-700 transition-colors hover:text-slate-950"
            >
              Tim Marketing
            </Link>
            <Link
              to="/#lokasi-showroom"
              className="text-sm font-medium text-slate-700 transition-colors hover:text-slate-950"
            >
              Lokasi Showroom
            </Link>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Hubungi Kami</span>
            </button>

            <NavLink
              to="/login"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin</span>
            </NavLink>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-100 md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi mobile"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-slate-950">
                  {settings.companyName}
                </div>
                <div className="text-[11px] text-slate-500">Menu Navigasi</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-1 flex-col gap-1 p-4">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-amber-50 font-semibold text-amber-800'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                Beranda
              </NavLink>
              <NavLink
                to="/vehicles"
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-amber-50 font-semibold text-amber-800'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                Katalog Unit
              </NavLink>
              <Link
                to="/#tim-marketing"
                className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Tim Marketing
              </Link>
              <Link
                to="/#lokasi-showroom"
                className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Lokasi Showroom
              </Link>
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `mt-2 inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                <Lock className="h-4 w-4" />
                <span>Portal Admin</span>
              </NavLink>
            </nav>

            <div className="border-t border-slate-100 p-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openWhatsappLead({ leadSource: 'FLOATING_WA' });
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Konsultasi via WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3">
                {settings.companyLogoUrl ? (
                  <img
                    src={settings.companyLogoUrl}
                    alt={settings.companyName}
                    className="h-10 w-10 shrink-0 rounded-xl border border-slate-700 object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-xs font-extrabold text-slate-950">
                    M88
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate text-base font-bold text-white">
                    {settings.companyName}
                  </div>
                  <div className="text-xs text-amber-400">Integrated Showroom</div>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-400">
                {settings.companyDescription}
              </p>

              {socialEntries.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {socialEntries.map((item) => (
                    <a
                      key={item.key}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-amber-500/60 hover:text-white"
                    >
                      <span>{item.label}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Navigasi
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs">
                <li>
                  <Link to="/" className="text-slate-400 hover:text-amber-400">
                    Beranda
                  </Link>
                </li>
                <li>
                  <Link
                    to="/vehicles"
                    className="text-slate-400 hover:text-amber-400"
                  >
                    Katalog Unit
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#tim-marketing"
                    className="text-slate-400 hover:text-amber-400"
                  >
                    Tim Marketing
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#lokasi-showroom"
                    className="text-slate-400 hover:text-amber-400"
                  >
                    Lokasi Showroom
                  </Link>
                </li>
                <li>
                  <Link
                    to="/login"
                    className="text-slate-400 hover:text-amber-400"
                  >
                    Portal Admin
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Kontak & Alamat Showroom
              </h3>
              <ul className="mt-4 space-y-3 text-xs text-slate-400">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span className="leading-relaxed">{settings.showroomAddress}</span>
                </li>
                {settings.officialWhatsappNumber && (
                  <li className="flex items-center gap-2.5">
                    <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>WhatsApp Resmi: {settings.officialWhatsappNumber}</span>
                  </li>
                )}
                {settings.contactPhone && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                    <span>{settings.contactPhone}</span>
                  </li>
                )}
                {settings.contactEmail && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="break-all">{settings.contactEmail}</span>
                  </li>
                )}
                {isSafeHttpUrl(settings.googleMapsUrl) && (
                  <li className="pt-1">
                    <a
                      href={settings.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-amber-400 hover:text-amber-300"
                    >
                      <span>Buka Petunjuk Arah</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </li>
                )}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white">
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                <span>Jam Operasional</span>
              </h3>
              <dl className="mt-4 space-y-1.5 text-xs">
                {OPERATING_DAY_ENTRIES.map((day) => {
                  const hours = settings.operatingHours?.[day.key];
                  return (
                    <div
                      key={day.key}
                      className="flex items-center justify-between gap-4 border-b border-slate-900 pb-1"
                    >
                      <dt className="text-slate-400">{day.label}</dt>
                      <dd className="font-medium text-slate-200">
                        {hours || 'Hubungi Showroom'}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
            <span>
              © {new Date().getFullYear()} {settings.companyName}. Seluruh hak
              cipta dilindungi.
            </span>
            <span>Official Showroom Website</span>
          </div>
        </div>
      </footer>

      {!isLoginPage && (
        <button
          type="button"
          onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
          aria-label="Konsultasi via WhatsApp"
          className={`${
            isVehicleDetailPage ? 'hidden lg:inline-flex' : 'inline-flex'
          } fixed bottom-5 right-5 z-30 items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-semibold text-white shadow-lg shadow-emerald-950/30 transition-all hover:scale-105 hover:bg-emerald-700 sm:text-sm`}
        >
          <MessageCircle className="h-5 w-5 shrink-0" />
          <span className="hidden sm:inline">Konsultasi WhatsApp</span>
        </button>
      )}

      <FallbackWhatsappTriggerModal />
    </div>
  );
}

export function PublicLayout() {
  return (
    <PublicSettingsProvider>
      <PublicLayoutShell />
    </PublicSettingsProvider>
  );
}
