import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  MessageCircle,
  RefreshCw,
  Save,
  Share2,
} from 'lucide-react';
import { ErrorAlert, LoadingState } from '../../components/ui';
import { extractApiError } from '../../services/api';
import {
  getAdminSettings,
  updateAdminSettings,
} from '../../services/settings.service';
import type {
  OperatingHoursConfig,
  SocialLinksConfig,
  WebsiteSettingItem,
} from '../../types/settings';
import { formatDateTimeWib } from '../../utils/formatDate';

const DAY_FIELDS: Array<{ key: keyof OperatingHoursConfig; label: string }> = [
  { key: 'monday', label: 'Senin' },
  { key: 'tuesday', label: 'Selasa' },
  { key: 'wednesday', label: 'Rabu' },
  { key: 'thursday', label: 'Kamis' },
  { key: 'friday', label: 'Jumat' },
  { key: 'saturday', label: 'Sabtu' },
  { key: 'sunday', label: 'Minggu' },
];

export function WebsiteSettingsPage() {
  const [rawSetting, setRawSetting] = useState<WebsiteSettingItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Company & Contact
  const [companyName, setCompanyName] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');
  const [companyLogoUrl, setCompanyLogoUrl] = useState('');
  const [officialWhatsappNumber, setOfficialWhatsappNumber] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  // Showroom Location & Maps
  const [showroomAddress, setShowroomAddress] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [googleMapsEmbedUrl, setGoogleMapsEmbedUrl] = useState('');

  // Operating Hours
  const [operatingHours, setOperatingHours] = useState<OperatingHoursConfig>({
    monday: '',
    tuesday: '',
    wednesday: '',
    thursday: '',
    friday: '',
    saturday: '',
    sunday: '',
  });

  // websiteConfig (preserve heroTitle, heroSubtitle, and any existing custom keys)
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLinksConfig>({
    instagram: '',
    facebook: '',
    tiktok: '',
    youtube: '',
  });

  const hydrateFormFromSettings = useCallback((settings: WebsiteSettingItem) => {
    setRawSetting(settings);
    setCompanyName(settings.companyName);
    setCompanyDescription(settings.companyDescription);
    setCompanyLogoUrl(settings.companyLogoUrl ?? '');
    setOfficialWhatsappNumber(settings.officialWhatsappNumber);
    setContactPhone(settings.contactPhone ?? '');
    setContactEmail(settings.contactEmail ?? '');
    setShowroomAddress(settings.showroomAddress);
    setGoogleMapsUrl(settings.googleMapsUrl ?? '');
    setGoogleMapsEmbedUrl(settings.googleMapsEmbedUrl ?? '');

    const hours = settings.operatingHours ?? {};
    setOperatingHours({
      ...hours,
      monday: hours.monday ?? '',
      tuesday: hours.tuesday ?? '',
      wednesday: hours.wednesday ?? '',
      thursday: hours.thursday ?? '',
      friday: hours.friday ?? '',
      saturday: hours.saturday ?? '',
      sunday: hours.sunday ?? '',
    });

    const config = settings.websiteConfig ?? {};
    setHeroTitle(typeof config.heroTitle === 'string' ? config.heroTitle : '');
    setHeroSubtitle(
      typeof config.heroSubtitle === 'string' ? config.heroSubtitle : ''
    );
    const existingSocial = config.socialLinks ?? {};
    setSocialLinks({
      ...existingSocial,
      instagram: existingSocial.instagram ?? '',
      facebook: existingSocial.facebook ?? '',
      tiktok: existingSocial.tiktok ?? '',
      youtube: existingSocial.youtube ?? '',
    });
  }, []);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    setErrorCode(undefined);

    try {
      const data = await getAdminSettings();
      hydrateFormFromSettings(data);
    } catch (err) {
      const parsed = extractApiError(
        err,
        'Gagal memuat konfigurasi Website Settings.'
      );
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setLoading(false);
    }
  }, [hydrateFormFromSettings]);

  useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setErrorCode(undefined);
    setSuccessMessage(null);

    if (companyName.trim().length < 2) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Nama perusahaan minimal 2 karakter.');
      return;
    }

    if (officialWhatsappNumber.trim().length < 7) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Nomor WhatsApp resmi perusahaan minimal 7 digit.');
      return;
    }

    // Gabungkan operatingHours sambil mempertahankan key eksisting non-hari jika ada
    const mergedHours: Record<string, unknown> = {
      ...(rawSetting?.operatingHours ?? {}),
    };
    for (const day of DAY_FIELDS) {
      mergedHours[day.key] = (operatingHours[day.key] ?? '').trim() || '-';
    }

    // Gabungkan websiteConfig tanpa menghapus properti existing (heroTitle, heroSubtitle, dll.)
    const existingConfig = rawSetting?.websiteConfig ?? {};
    const existingSocial = existingConfig.socialLinks ?? {};
    const mergedSocialLinks: Record<string, string> = {};

    for (const [k, v] of Object.entries(existingSocial)) {
      if (typeof v === 'string' && v.trim().length > 0) {
        mergedSocialLinks[k] = v.trim();
      }
    }

    const socialKeys: Array<keyof SocialLinksConfig> = [
      'instagram',
      'facebook',
      'tiktok',
      'youtube',
    ];
    for (const key of socialKeys) {
      const trimmed = (socialLinks[key] ?? '').trim();
      if (trimmed.length > 0) {
        mergedSocialLinks[key] = trimmed;
      } else {
        delete mergedSocialLinks[key];
      }
    }

    const mergedWebsiteConfig: Record<string, unknown> = {
      ...existingConfig,
      ...(heroTitle.trim().length > 0
        ? { heroTitle: heroTitle.trim() }
        : existingConfig.heroTitle !== undefined
          ? { heroTitle: existingConfig.heroTitle }
          : {}),
      ...(heroSubtitle.trim().length > 0
        ? { heroSubtitle: heroSubtitle.trim() }
        : existingConfig.heroSubtitle !== undefined
          ? { heroSubtitle: existingConfig.heroSubtitle }
          : {}),
      socialLinks: mergedSocialLinks,
    };

    setSaving(true);
    try {
      const updated = await updateAdminSettings({
        companyName: companyName.trim(),
        companyDescription: companyDescription.trim(),
        companyLogoUrl: companyLogoUrl.trim() || null,
        officialWhatsappNumber: officialWhatsappNumber.trim(),
        showroomAddress: showroomAddress.trim(),
        googleMapsUrl: googleMapsUrl.trim() || null,
        googleMapsEmbedUrl: googleMapsEmbedUrl.trim() || null,
        operatingHours: mergedHours,
        contactPhone: contactPhone.trim() || null,
        contactEmail: contactEmail.trim() || null,
        websiteConfig: mergedWebsiteConfig,
      });
      hydrateFormFromSettings(updated);
      setSuccessMessage(
        'Pengaturan website & informasi showroom berhasil disimpan. Perubahan langsung tercermin di Official Website.'
      );
    } catch (err) {
      const parsed = extractApiError(
        err,
        'Gagal menyimpan perubahan Website Settings.'
      );
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !rawSetting) {
    return <LoadingState message="Memuat konfigurasi Website Settings..." />;
  }

  if (errorMessage && !rawSetting) {
    return (
      <ErrorAlert
        title="Gagal Memuat Website Settings"
        message={errorMessage}
        code={errorCode}
        onRetry={() => void fetchSettings()}
      />
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Website Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Konfigurasi singleton (`WebsiteSetting id = 1`) untuk profil showroom,
            1 nomor WhatsApp resmi, Google Maps, jam operasional, dan media sosial.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {rawSetting && (
            <span className="text-xs text-slate-500">
              Terakhir diperbarui: {formatDateTimeWib(rawSetting.updatedAt)}
            </span>
          )}
          <button
            type="button"
            onClick={() => void fetchSettings()}
            disabled={loading || saving}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Tutup
          </button>
        </div>
      )}

      {errorMessage && (
        <ErrorAlert
          message={errorMessage}
          code={errorCode}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      {/* Main 2-Column Desktop Settings Layout */}
      <div className="grid grid-cols-12 items-start gap-6">
        {/* Left Column (7 Cols): Company Profile, WA Resmi, Showroom & Maps */}
        <div className="col-span-7 space-y-6">
          {/* Company Profile */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building2 className="h-4 w-4 text-brand-accent" />
              <h2 className="text-sm font-bold text-slate-900">
                Profil Perusahaan Showroom
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="setting-company-name"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Nama Perusahaan <span className="text-rose-600">*</span>
                </label>
                <input
                  id="setting-company-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="setting-company-desc"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Deskripsi Perusahaan <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="setting-company-desc"
                  rows={3}
                  required
                  minLength={2}
                  maxLength={5000}
                  value={companyDescription}
                  onChange={(e) => setCompanyDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="setting-logo-url"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  URL Logo Perusahaan (Opsional)
                </label>
                <div className="flex items-center gap-3">
                  {companyLogoUrl.trim().startsWith('http') && (
                    <img
                      src={companyLogoUrl.trim()}
                      alt="Logo Preview"
                      className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-contain bg-slate-50 p-1"
                    />
                  )}
                  <input
                    id="setting-logo-url"
                    type="url"
                    maxLength={1000}
                    value={companyLogoUrl}
                    onChange={(e) => setCompanyLogoUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Official WhatsApp & Contacts */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">
                WhatsApp Resmi &amp; Informasi Kontak
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-3">
                <label
                  htmlFor="setting-official-wa"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-emerald-950"
                >
                  1 Nomor WhatsApp Resmi Perusahaan{' '}
                  <span className="text-rose-600">*</span>
                </label>
                <input
                  id="setting-official-wa"
                  type="text"
                  required
                  minLength={7}
                  maxLength={25}
                  value={officialWhatsappNumber}
                  onChange={(e) => setOfficialWhatsappNumber(e.target.value)}
                  placeholder="6281234567890"
                  className="w-full rounded-lg border border-emerald-300 bg-white px-3.5 py-2 font-mono text-sm font-semibold text-slate-900 outline-none focus:border-emerald-600"
                />
                <p className="mt-1.5 text-[11px] text-emerald-900">
                  Digunakan sebagai satu-satunya tujuan redirect seluruh CTA
                  WhatsApp di Official Website serta fallback saat seluruh tim
                  marketing OFFLINE / ON_LEAVE.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="setting-contact-phone"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Telepon Kantor (Opsional)
                  </label>
                  <input
                    id="setting-contact-phone"
                    type="text"
                    maxLength={30}
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="(021) 555-0188"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setting-contact-email"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Email Resmi (Opsional)
                  </label>
                  <input
                    id="setting-contact-email"
                    type="email"
                    maxLength={150}
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="info@mustika88.id"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Showroom Location & Google Maps */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <MapPin className="h-4 w-4 text-brand-accent" />
              <h2 className="text-sm font-bold text-slate-900">
                Lokasi Showroom &amp; Google Maps
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="setting-address"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Alamat Lengkap Showroom <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="setting-address"
                  rows={2}
                  required
                  minLength={5}
                  maxLength={1000}
                  value={showroomAddress}
                  onChange={(e) => setShowroomAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label
                  htmlFor="setting-maps-url"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Google Maps Link URL (Opsional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="setting-maps-url"
                    type="url"
                    maxLength={1000}
                    value={googleMapsUrl}
                    onChange={(e) => setGoogleMapsUrl(e.target.value)}
                    placeholder="https://maps.google.com/?q=..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
                  />
                  {googleMapsUrl.trim().startsWith('http') && (
                    <a
                      href={googleMapsUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Buka
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="setting-maps-embed-url"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Google Maps Embed URL (Opsional)
                </label>
                <input
                  id="setting-maps-embed-url"
                  type="url"
                  maxLength={1000}
                  value={googleMapsEmbedUrl}
                  onChange={(e) => setGoogleMapsEmbedUrl(e.target.value)}
                  placeholder="https://www.google.com/maps/embed?pb=..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (5 Cols): Operating Hours + websiteConfig (Hero + Social Links) */}
        <div className="col-span-5 space-y-6">
          {/* Operating Hours */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Clock className="h-4 w-4 text-brand-accent" />
              <h2 className="text-sm font-bold text-slate-900">
                Jam Operasional Showroom
              </h2>
            </div>

            <div className="mt-4 space-y-3">
              {DAY_FIELDS.map((day) => (
                <div
                  key={day.key}
                  className="grid grid-cols-12 items-center gap-3"
                >
                  <label
                    htmlFor={`hours-${String(day.key)}`}
                    className="col-span-4 text-xs font-semibold text-slate-700"
                  >
                    {day.label}
                  </label>
                  <input
                    id={`hours-${String(day.key)}`}
                    type="text"
                    value={operatingHours[day.key] ?? ''}
                    onChange={(e) =>
                      setOperatingHours((prev) => ({
                        ...prev,
                        [day.key]: e.target.value,
                      }))
                    }
                    placeholder="08:30 - 17:00 atau Tutup"
                    className="col-span-8 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Website Config: Hero Copy & Social Links */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Globe className="h-4 w-4 text-brand-accent" />
              <h2 className="text-sm font-bold text-slate-900">
                Konfigurasi Website &amp; Social Links
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Konten Hero (`websiteConfig`)
                </div>
                <div>
                  <label
                    htmlFor="setting-hero-title"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Hero Title
                  </label>
                  <input
                    id="setting-hero-title"
                    type="text"
                    value={heroTitle}
                    onChange={(e) => setHeroTitle(e.target.value)}
                    placeholder="Mustika 88 Integrated Showroom"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setting-hero-subtitle"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Hero Subtitle
                  </label>
                  <textarea
                    id="setting-hero-subtitle"
                    rows={2}
                    value={heroSubtitle}
                    onChange={(e) => setHeroSubtitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <Share2 className="h-3.5 w-3.5 text-brand-accent" />
                  <span>Tautan Media Sosial (`websiteConfig.socialLinks`)</span>
                </div>

                <div>
                  <label
                    htmlFor="social-instagram"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Instagram URL
                  </label>
                  <input
                    id="social-instagram"
                    type="url"
                    value={socialLinks.instagram ?? ''}
                    onChange={(e) =>
                      setSocialLinks((prev) => ({
                        ...prev,
                        instagram: e.target.value,
                      }))
                    }
                    placeholder="https://instagram.com/mustika88"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="social-facebook"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Facebook URL
                  </label>
                  <input
                    id="social-facebook"
                    type="url"
                    value={socialLinks.facebook ?? ''}
                    onChange={(e) =>
                      setSocialLinks((prev) => ({
                        ...prev,
                        facebook: e.target.value,
                      }))
                    }
                    placeholder="https://facebook.com/mustika88"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="social-tiktok"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    TikTok URL
                  </label>
                  <input
                    id="social-tiktok"
                    type="url"
                    value={socialLinks.tiktok ?? ''}
                    onChange={(e) =>
                      setSocialLinks((prev) => ({
                        ...prev,
                        tiktok: e.target.value,
                      }))
                    }
                    placeholder="https://tiktok.com/@mustika88"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="social-youtube"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    YouTube URL
                  </label>
                  <input
                    id="social-youtube"
                    type="url"
                    value={socialLinks.youtube ?? ''}
                    onChange={(e) =>
                      setSocialLinks((prev) => ({
                        ...prev,
                        youtube: e.target.value,
                      }))
                    }
                    placeholder="https://youtube.com/@mustika88"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
