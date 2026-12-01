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
    `-mb-px inline-flex h-16 items-center border-b-[3px] px-1 font-mono text-xs font-bold uppercase tracking-[0.12em] transition-colors duration-150 focus-visible:outline-none focus-visible:text-[#1E3A8A] motion-reduce:transition-none ${
      isActive
        ? 'border-[#EA580C] text-[#1E3A8A]'
        : 'border-transparent text-[#0A0A0A] hover:border-[#D4D4D8] hover:text-[#1E3A8A]'
    }`;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white font-sans text-[#0A0A0A]">
      <div aria-hidden="true" className="flex h-[3px] w-full">
        <div className="w-[85%] bg-[#1E3A8A]" />
        <div className="w-[15%] bg-[#EA580C]" />
      </div>

      <header className="sticky top-0 z-40 border-b border-[#D4D4D8] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-3 rounded-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
          >
            {settings.companyLogoUrl ? (
              <img
                src={settings.companyLogoUrl}
                alt={settings.companyName}
                className="h-10 w-10 shrink-0 rounded-none border border-[#D4D4D8] bg-white object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-[#1E3A8A] border-b-[3px] border-b-[#EA580C] bg-[#1E3A8A] font-display text-base font-black tracking-tight text-white">
                M88
              </div>
            )}
            <div className="min-w-0">
              <div className="font-editorial truncate text-xl font-black uppercase tracking-tight text-[#0A0A0A] sm:text-2xl">
                {settings.companyName}
              </div>
              <div className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
                DEALER TRUK &amp; KENDARAAN ANGKUTAN
              </div>
            </div>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden h-full items-center gap-7 md:flex"
          >
            <NavLink to="/" end className={navLinkClass}>
              Beranda
            </NavLink>
            <NavLink to="/vehicles" className={navLinkClass}>
              Katalog Unit
            </NavLink>
            <Link
              to="/#tim-marketing"
              className="-mb-px inline-flex h-16 items-center border-b-[3px] border-transparent px-1 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#0A0A0A] transition-colors duration-150 hover:border-[#D4D4D8] hover:text-[#1E3A8A] focus-visible:outline-none focus-visible:text-[#1E3A8A] motion-reduce:transition-none"
            >
              Tim Marketing
            </Link>
            <Link
              to="/#lokasi-showroom"
              className="-mb-px inline-flex h-16 items-center border-b-[3px] border-transparent px-1 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#0A0A0A] transition-colors duration-150 hover:border-[#D4D4D8] hover:text-[#1E3A8A] focus-visible:outline-none focus-visible:text-[#1E3A8A] motion-reduce:transition-none"
            >
              Lokasi Showroom
            </Link>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <ShowroomWhatsappButton className="inline-flex min-h-[40px] items-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] motion-reduce:transition-none">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tanya Unit</span>
            </ShowroomWhatsappButton>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={
              mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'
            }
            className="inline-flex items-center justify-center rounded-none border border-[#0A0A0A] bg-white p-2 text-[#0A0A0A] transition-colors duration-150 hover:bg-[#F8F9FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] motion-reduce:transition-none md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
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
          <button
            type="button"
            tabIndex={-1}
            aria-label="Tutup menu navigasi"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 cursor-default border-0 bg-[#0A0A0A]/70 p-0"
          />
          <div className="fixed inset-y-0 right-0 z-10 flex w-72 max-w-[85vw] flex-col rounded-none border-l border-[#0A0A0A] bg-white text-[#0A0A0A]">
            <div className="flex items-center justify-between border-b border-[#D4D4D8] px-5 py-4">
              <div className="min-w-0">
                <div className="font-editorial truncate text-lg font-black uppercase text-[#0A0A0A]">
                  {settings.companyName}
                </div>
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
                  NAVIGASI UTAMA
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="rounded-none border border-[#D4D4D8] bg-white p-1.5 text-[#0A0A0A] transition-colors duration-150 hover:border-[#0A0A0A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] motion-reduce:transition-none"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <nav
              aria-label="Menu navigasi mobile"
              className="flex flex-1 flex-col divide-y divide-[#E5E7EB]"
            >
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `border-l-[3px] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.12em] transition-colors duration-150 motion-reduce:transition-none ${
                    isActive
                      ? 'border-l-[#EA580C] bg-[#F8F9FA] text-[#1E3A8A]'
                      : 'border-l-transparent text-[#0A0A0A] hover:bg-[#F8F9FA]'
                  }`
                }
              >
                Beranda
              </NavLink>
              <NavLink
                to="/vehicles"
                className={({ isActive }) =>
                  `border-l-[3px] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.12em] transition-colors duration-150 motion-reduce:transition-none ${
                    isActive
                      ? 'border-l-[#EA580C] bg-[#F8F9FA] text-[#1E3A8A]'
                      : 'border-l-transparent text-[#0A0A0A] hover:bg-[#F8F9FA]'
                  }`
                }
              >
                Katalog Unit
              </NavLink>
              <Link
                to="/#tim-marketing"
                className="border-l-[3px] border-l-transparent px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#0A0A0A] transition-colors duration-150 hover:bg-[#F8F9FA] motion-reduce:transition-none"
              >
                Tim Marketing
              </Link>
              <Link
                to="/#lokasi-showroom"
                className="border-l-[3px] border-l-transparent px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#0A0A0A] transition-colors duration-150 hover:bg-[#F8F9FA] motion-reduce:transition-none"
              >
                Lokasi Showroom
              </Link>
            </nav>

            <div className="border-t border-[#D4D4D8] p-4">
              <ShowroomWhatsappButton
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-4 py-3 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] motion-reduce:transition-none"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Hubungi WhatsApp</span>
              </ShowroomWhatsappButton>
            </div>
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#0A0A0A] bg-[#0A0A0A] text-[#D4D4D8]">
        <div aria-hidden="true" className="flex h-[3px] w-full">
          <div className="w-[85%] bg-[#1E3A8A]" />
          <div className="w-[15%] bg-[#EA580C]" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 divide-y divide-[#262626] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-12 lg:divide-x">
            <div className="py-10 sm:pr-6 lg:col-span-4 lg:py-12 lg:pr-8">
              <div className="flex items-center gap-3">
                {settings.companyLogoUrl ? (
                  <img
                    src={settings.companyLogoUrl}
                    alt={settings.companyName}
                    className="h-10 w-10 shrink-0 rounded-none border border-[#3F3F46] bg-white object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-[#1E3A8A] border-b-[3px] border-b-[#EA580C] bg-[#1E3A8A] font-display text-base font-black tracking-tight text-white">
                    M88
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-editorial truncate text-xl font-black uppercase text-white">
                    {settings.companyName}
                  </div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#EA580C]">
                    DEALER TRUK &amp; KENDARAAN ANGKUTAN
                  </div>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-[#A1A1AA]">
                {settings.companyDescription}
              </p>

              {socialEntries.length > 0 && (
                <div className="mt-5 flex flex-wrap border-t border-l border-[#262626]">
                  {socialEntries.map((item) => (
                    <a
                      key={item.key}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-none border-r border-b border-[#262626] bg-[#141414] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-white transition-colors duration-150 hover:bg-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] motion-reduce:transition-none"
                    >
                      <span>{item.label}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="py-8 sm:pl-6 lg:col-span-2 lg:px-6 lg:py-12">
              <h3 className="border-l-[3px] border-[#EA580C] pl-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-white">
                Navigasi
              </h3>
              <ul className="mt-4 space-y-2.5 font-mono text-xs uppercase tracking-wider">
                <li>
                  <Link
                    to="/"
                    className="text-[#A1A1AA] transition-colors duration-150 hover:text-white motion-reduce:transition-none"
                  >
                    Beranda
                  </Link>
                </li>
                <li>
                  <Link
                    to="/vehicles"
                    className="text-[#A1A1AA] transition-colors duration-150 hover:text-white motion-reduce:transition-none"
                  >
                    Katalog Unit
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#tim-marketing"
                    className="text-[#A1A1AA] transition-colors duration-150 hover:text-white motion-reduce:transition-none"
                  >
                    Tim Marketing
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#lokasi-showroom"
                    className="text-[#A1A1AA] transition-colors duration-150 hover:text-white motion-reduce:transition-none"
                  >
                    Lokasi Showroom
                  </Link>
                </li>
              </ul>
            </div>

            <div className="py-8 sm:border-t sm:border-[#262626] sm:pr-6 lg:col-span-3 lg:border-t-0 lg:px-6 lg:py-12">
              <h3 className="border-l-[3px] border-[#EA580C] pl-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-white">
                Kontak &amp; Alamat
              </h3>
              <ul className="mt-4 space-y-3 text-xs text-[#A1A1AA]">
                <li className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">
                    {settings.showroomAddress}
                  </span>
                </li>
                {settings.officialWhatsappNumber && (
                  <li className="flex items-center gap-2.5">
                    <MessageCircle
                      className="h-4 w-4 shrink-0 text-[#EA580C]"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsappLead({ leadSource: 'FLOATING_WA' })
                      }
                      className="text-left font-mono font-semibold tabular-nums text-white transition-colors duration-150 hover:text-[#EA580C] focus-visible:outline-none focus-visible:underline motion-reduce:transition-none"
                    >
                      WA: {settings.officialWhatsappNumber}
                    </button>
                  </li>
                )}
                {settings.contactPhone && (
                  <li className="flex items-center gap-2.5">
                    <Phone
                      className="h-4 w-4 shrink-0 text-[#A1A1AA]"
                      aria-hidden="true"
                    />
                    <span className="font-mono tabular-nums text-white">
                      {settings.contactPhone}
                    </span>
                  </li>
                )}
                {settings.contactEmail && (
                  <li className="flex items-center gap-2.5">
                    <Mail
                      className="h-4 w-4 shrink-0 text-[#A1A1AA]"
                      aria-hidden="true"
                    />
                    <span className="break-all text-white">
                      {settings.contactEmail}
                    </span>
                  </li>
                )}
                <li className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsappLead({ leadSource: 'FLOATING_WA' })
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-none bg-[#EA580C] px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hubungi WhatsApp</span>
                  </button>

                  {isSafeHttpUrl(settings.googleMapsUrl) && (
                    <a
                      href={settings.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-white transition-colors duration-150 hover:text-[#EA580C] motion-reduce:transition-none"
                    >
                      <span>Google Maps</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </li>
              </ul>
            </div>

            <div className="py-8 sm:border-t sm:border-[#262626] sm:pl-6 lg:col-span-3 lg:border-t-0 lg:py-12 lg:pl-6">
              <h3 className="flex items-center gap-2 border-l-[3px] border-[#EA580C] pl-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-white">
                <Clock
                  className="h-3.5 w-3.5 text-[#EA580C]"
                  aria-hidden="true"
                />
                <span>Jam Operasional</span>
              </h3>
              <dl className="mt-4 divide-y divide-[#262626] rounded-none border border-[#262626] bg-[#141414] px-3.5 text-xs">
                {OPERATING_DAY_ENTRIES.map((day) => {
                  const hours = settings.operatingHours?.[day.key];
                  return (
                    <div
                      key={day.key}
                      className="flex items-center justify-between gap-4 py-1.5"
                    >
                      <dt className="font-medium text-[#A1A1AA]">
                        {day.label}
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums text-white">
                        {hours || 'Hubungi Showroom'}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>
        </div>

        <div className="border-t border-[#262626] bg-[#0A0A0A] px-4 py-4 text-xs text-[#A1A1AA] sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
            <span>
              © {new Date().getFullYear()} {settings.companyName}. Seluruh hak
              cipta dilindungi.
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-white">
              MUSTIKA 88 // SHOWROOM KENDARAAN B2B &amp; TRUK
            </span>
          </div>
        </div>
      </footer>

      {!isLoginPage && (
        <button
          type="button"
          onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
          aria-label="Chat Marketing via WhatsApp"
          className={`${
            isVehicleDetailPage ? 'hidden lg:inline-flex' : 'inline-flex'
          } fixed bottom-5 right-5 z-30 min-h-[44px] items-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-4 py-3 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2 motion-reduce:transition-none`}
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Tanya Unit</span>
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
