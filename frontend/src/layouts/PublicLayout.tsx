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
    `border-b-2 py-1 text-xs font-semibold uppercase tracking-wider transition-colors ${
      isActive
        ? 'border-[#EA580C] text-[#1E3A8A]'
        : 'border-transparent text-[#334155] hover:border-slate-300 hover:text-[#1E3A8A]'
    }`;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F8FAFC] font-sans text-[#0F172A]">
      {/* Uniform Mustika 88 Signature Top Rule */}
      <div className="flex h-1 w-full">
        <div className="w-3/4 bg-[#1E3A8A]" />
        <div className="w-1/4 bg-[#EA580C]" />
      </div>

      <header className="sticky top-0 z-40 border-b border-slate-300 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            {settings.companyLogoUrl ? (
              <img
                src={settings.companyLogoUrl}
                alt={settings.companyName}
                className="h-10 w-10 shrink-0 rounded-sm border border-slate-300 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#1E3A8A] bg-[#1E3A8A] font-display text-lg font-extrabold tracking-wider text-white">
                M88
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate font-display text-xl font-bold uppercase tracking-tight text-[#0F172A] sm:text-2xl">
                {settings.companyName}
              </div>
              <div className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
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
              className="border-b-2 border-transparent py-1 text-xs font-semibold uppercase tracking-wider text-[#334155] transition-colors hover:border-slate-300 hover:text-[#1E3A8A]"
            >
              Tim Marketing
            </Link>
            <Link
              to="/#lokasi-showroom"
              className="border-b-2 border-transparent py-1 text-xs font-semibold uppercase tracking-wider text-[#334155] transition-colors hover:border-slate-300 hover:text-[#1E3A8A]"
            >
              Lokasi Showroom
            </Link>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#15803D] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#166534]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Hubungi Kami</span>
            </button>

            <NavLink
              to="/login"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-sm border px-3 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  isActive
                    ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                    : 'border-slate-300 bg-[#F8FAFC] text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]'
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
            className="inline-flex items-center justify-center rounded-sm border border-slate-300 bg-white p-2 text-[#0F172A] transition-colors hover:bg-slate-100 md:hidden"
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
          <div className="fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col border-l border-slate-300 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="min-w-0">
                <div className="truncate font-display text-lg font-bold uppercase text-[#0F172A]">
                  {settings.companyName}
                </div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#1E3A8A]">
                  Navigasi Showroom
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="rounded-sm border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex flex-1 flex-col divide-y divide-slate-200 p-4">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `border-l-2 px-3.5 py-3 text-xs font-semibold uppercase tracking-wider ${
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
                  `border-l-2 px-3.5 py-3 text-xs font-semibold uppercase tracking-wider ${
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
                className="border-l-2 border-l-transparent px-3.5 py-3 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:bg-slate-50"
              >
                Tim Marketing
              </Link>
              <Link
                to="/#lokasi-showroom"
                className="border-l-2 border-l-transparent px-3.5 py-3 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:bg-slate-50"
              >
                Lokasi Showroom
              </Link>
              <div className="pt-3">
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `inline-flex w-full items-center gap-2 rounded-sm border px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider ${
                      isActive
                        ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                        : 'border-slate-300 bg-[#F8FAFC] text-[#334155] hover:border-[#1E3A8A]'
                    }`
                  }
                >
                  <Lock className="h-4 w-4" />
                  <span>Portal Admin</span>
                </NavLink>
              </div>
            </nav>

            <div className="border-t border-slate-200 p-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openWhatsappLead({ leadSource: 'FLOATING_WA' });
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#15803D] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Konsultasi WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">
        <Outlet />
      </main>

      <footer className="border-t-4 border-[#1E3A8A] bg-[#F1F5F9] text-[#334155]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3">
                {settings.companyLogoUrl ? (
                  <img
                    src={settings.companyLogoUrl}
                    alt={settings.companyName}
                    className="h-10 w-10 shrink-0 rounded-sm border border-slate-300 bg-white object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-[#1E3A8A] font-display text-lg font-extrabold tracking-wider text-white">
                    M88
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate font-display text-xl font-bold uppercase tracking-tight text-[#0F172A]">
                    {settings.companyName}
                  </div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#EA580C]">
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
                      className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#1E3A8A] transition-colors hover:border-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white"
                    >
                      <span>{item.label}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-2">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                Navigasi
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
                <li>
                  <Link
                    to="/login"
                    className="text-slate-600 hover:text-[#EA580C]"
                  >
                    Portal Admin
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                Kontak &amp; Alamat
              </h3>
              <ul className="mt-4 space-y-3 text-xs text-slate-600">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                  <span className="leading-relaxed">{settings.showroomAddress}</span>
                </li>
                {settings.officialWhatsappNumber && (
                  <li className="flex items-center gap-2.5">
                    <MessageCircle className="h-4 w-4 shrink-0 text-[#15803D]" />
                    <span className="font-mono font-medium tabular-nums">
                      WA Resmi: {settings.officialWhatsappNumber}
                    </span>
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
                {isSafeHttpUrl(settings.googleMapsUrl) && (
                  <li className="pt-1">
                    <a
                      href={settings.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A8A] hover:text-[#EA580C]"
                    >
                      <span>Buka Petunjuk Arah</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </li>
                )}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h3 className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                <Clock className="h-3.5 w-3.5 text-[#EA580C]" />
                <span>Jam Operasional</span>
              </h3>
              <dl className="mt-4 divide-y divide-slate-300 border-y border-slate-300 bg-white px-3 py-1 text-xs">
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

        <div className="border-t border-slate-300 bg-[#0F172A] px-4 py-4 text-xs text-slate-400 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
            <span>
              © {new Date().getFullYear()} {settings.companyName}. Seluruh hak
              cipta dilindungi.
            </span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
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
          } fixed bottom-5 right-5 z-30 items-center gap-2 rounded-sm border border-[#14532D] bg-[#15803D] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md transition-colors hover:bg-[#166534]`}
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
