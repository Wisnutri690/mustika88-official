import { useEffect, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BlueprintBackdrop,
  FleetStripeDivider,
} from '../components/public/BlueprintBackdrop';
import { ShowroomWhatsappButton } from '../components/public/ShowroomWhatsappButton';
import { WhatsappLeadModal } from '../components/public/WhatsappLeadModal';
import {
  PublicSettingsProvider,
  usePublicSettings,
} from '../contexts/PublicSettingsContext';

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
    `border-b-2 py-1 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
      isActive
        ? 'border-[#EA580C] text-[#1E3A8A]'
        : 'border-transparent text-[#334155] hover:border-slate-900/20 hover:text-[#1E3A8A]'
    }`;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F8FAFC] font-sans text-[#0F172A]">
      {/* Uniform Mustika 88 Signature Fleet Top Rule */}
      <div aria-hidden="true" className="flex h-1 w-full">
        <div className="w-[70%] bg-[#1E3A8A]" />
        <div className="w-[15%] bg-fleet-stripes" />
        <div className="w-[15%] bg-[#EA580C]" />
      </div>

      <header className="sticky top-0 z-40 border-b border-slate-900/15 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            {settings.companyLogoUrl ? (
              <img
                src={settings.companyLogoUrl}
                alt={settings.companyName}
                className="h-10 w-10 shrink-0 rounded-lg border border-slate-900/15 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1E3A8A] border-b-2 border-b-[#EA580C] bg-[#1E3A8A] font-display text-base font-black tracking-tight text-white">
                M88
              </div>
            )}
            <div className="min-w-0">
              <div className="font-editorial truncate text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                {settings.companyName}
              </div>
              <div className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1E3A8A]">
                Commercial Fleet Showroom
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
              className="border-b-2 border-transparent py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#334155] transition-colors hover:border-slate-900/20 hover:text-[#1E3A8A]"
            >
              Tim Marketing
            </Link>
            <Link
              to="/#lokasi-showroom"
              className="border-b-2 border-transparent py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#334155] transition-colors hover:border-slate-900/20 hover:text-[#1E3A8A]"
            >
              Lokasi Showroom
            </Link>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <ShowroomWhatsappButton
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#166534]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Hubungi WhatsApp</span>
            </ShowroomWhatsappButton>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="inline-flex items-center justify-center rounded-lg border border-slate-900/15 bg-white p-2 text-[#0F172A] transition-colors hover:bg-slate-100 md:hidden"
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
            className="fixed inset-0 bg-[#0F172A]/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col border-l border-slate-900/15 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-900/10 px-5 py-4">
              <div className="min-w-0">
                <div className="font-editorial truncate text-lg font-extrabold text-[#0F172A]">
                  {settings.companyName}
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1E3A8A]">
                  Navigasi Showroom
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="rounded-lg border border-slate-900/15 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex flex-1 flex-col divide-y divide-slate-900/10 p-4">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `border-l-2 px-3.5 py-3 text-xs font-semibold uppercase tracking-[0.12em] ${
                    isActive
                      ? 'border-l-[#EA580C] bg-[#F8FAFC] text-[#1E3A8A]'
                      : 'border-l-transparent text-[#334155] hover:bg-slate-50'
                  }`
                }
              >
                Beranda
              </NavLink>
              <NavLink
                to="/vehicles"
                className={({ isActive }) =>
                  `border-l-2 px-3.5 py-3 text-xs font-semibold uppercase tracking-[0.12em] ${
                    isActive
                      ? 'border-l-[#EA580C] bg-[#F8FAFC] text-[#1E3A8A]'
                      : 'border-l-transparent text-[#334155] hover:bg-slate-50'
                  }`
                }
              >
                Katalog Unit
              </NavLink>
              <Link
                to="/#tim-marketing"
                className="border-l-2 border-l-transparent px-3.5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#334155] hover:bg-slate-50"
              >
                Tim Marketing
              </Link>
              <Link
                to="/#lokasi-showroom"
                className="border-l-2 border-l-transparent px-3.5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#334155] hover:bg-slate-50"
              >
                Lokasi Showroom
              </Link>
            </nav>

            <div className="border-t border-slate-900/10 p-4">
              <ShowroomWhatsappButton
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Hubungi WhatsApp</span>
              </ShowroomWhatsappButton>
            </div>
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">
        <Outlet />
      </main>

      <footer className="relative overflow-hidden border-t border-slate-900/15 bg-blueprint-grid text-[#334155]">
        <FleetStripeDivider />
        <BlueprintBackdrop
          variant="heavy"
          position="right"
          tag="MUSTIKA 88 // DEALER RESMI"
          watermarkText="COMMERCIAL FLEET"
          density="footer"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3">
                {settings.companyLogoUrl ? (
                  <img
                    src={settings.companyLogoUrl}
                    alt={settings.companyName}
                    className="h-10 w-10 shrink-0 rounded-lg border border-slate-900/15 bg-white object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-b-2 border-[#EA580C] bg-[#1E3A8A] font-display text-base font-black tracking-tight text-white">
                    M88
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-editorial truncate text-xl font-extrabold text-[#0F172A]">
                    {settings.companyName}
                  </div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#EA580C]">
                    Official Fleet Showroom
                  </div>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-600">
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
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#1E3A8A] shadow-sm transition-colors hover:border-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white"
                    >
                      <span>{item.label}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-slate-900/10 pt-5 sm:border-t-0 sm:pt-0 lg:col-span-2 lg:border-l lg:border-slate-900/10 lg:pl-6">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1E3A8A] tabular-nums">
                01 / Navigasi
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs font-medium">
                <li>
                  <Link to="/" className="text-slate-600 hover:text-[#EA580C]">
                    Beranda
                  </Link>
                </li>
                <li>
                  <Link
                    to="/vehicles"
                    className="text-slate-600 hover:text-[#EA580C]"
                  >
                    Katalog Unit
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#tim-marketing"
                    className="text-slate-600 hover:text-[#EA580C]"
                  >
                    Tim Marketing
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#lokasi-showroom"
                    className="text-slate-600 hover:text-[#EA580C]"
                  >
                    Lokasi Showroom
                  </Link>
                </li>
              </ul>
            </div>

            <div className="border-t border-slate-900/10 pt-5 lg:col-span-3 lg:border-l lg:border-t-0 lg:border-slate-900/10 lg:pl-6 lg:pt-0">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1E3A8A] tabular-nums">
                02 / Kontak &amp; Alamat
              </h3>
              <ul className="mt-4 space-y-3 text-xs text-slate-600">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                  <span className="leading-relaxed">{settings.showroomAddress}</span>
                </li>
                {settings.officialWhatsappNumber && (
                  <li className="flex items-center gap-2.5">
                    <MessageCircle className="h-4 w-4 shrink-0 text-[#15803D]" />
                    <button
                      type="button"
                      onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                      className="text-left font-mono font-medium tabular-nums text-[#15803D] hover:underline"
                    >
                      WA Resmi: {settings.officialWhatsappNumber}
                    </button>
                  </li>
                )}
                {settings.contactPhone && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
                    <span className="font-mono tabular-nums">
                      {settings.contactPhone}
                    </span>
                  </li>
                )}
                {settings.contactEmail && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
                    <span className="break-all">{settings.contactEmail}</span>
                  </li>
                )}
                <li className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Hubungi WhatsApp</span>
                  </button>

                  {isSafeHttpUrl(settings.googleMapsUrl) && (
                    <a
                      href={settings.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A8A] hover:text-[#EA580C]"
                    >
                      <span>Buka Petunjuk Arah</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </li>
              </ul>
            </div>

            <div className="border-t border-slate-900/10 pt-5 lg:col-span-3 lg:border-l lg:border-t-0 lg:border-slate-900/10 lg:pl-6 lg:pt-0">
              <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1E3A8A] tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#EA580C]" />
                <span>03 / Jam Operasional</span>
              </h3>
              <dl className="mt-4 divide-y divide-slate-900/10 rounded-xl border border-slate-900/15 bg-white px-3.5 py-1 text-xs shadow-sm">
                {OPERATING_DAY_ENTRIES.map((day) => {
                  const hours = settings.operatingHours?.[day.key];
                  return (
                    <div
                      key={day.key}
                      className="flex items-center justify-between gap-4 py-1.5"
                    >
                      <dt className="font-medium text-slate-600">{day.label}</dt>
                      <dd className="font-mono font-semibold tabular-nums text-[#0F172A]">
                        {hours || 'Hubungi Showroom'}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-slate-900/15 bg-[#0F172A] px-4 py-4 text-xs text-slate-400 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
            <span>
              © {new Date().getFullYear()} {settings.companyName}. Seluruh hak
              cipta dilindungi.
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-300">
              Mustika 88 Official Website
            </span>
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
          } fixed bottom-5 right-5 z-30 items-center gap-2 rounded-lg border border-[#14532D] bg-[#15803D] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md transition-colors hover:bg-[#166534]`}
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Konsultasi WhatsApp</span>
        </button>
      )}

      <WhatsappLeadModal />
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
