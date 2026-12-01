import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getPublicSettings } from '../services/public.service';
import type { WhatsappLeadTriggerOptions } from '../types/public';
import type { WebsiteSettingItem } from '../types/settings';

const EDITORIAL_COMPANY_DESCRIPTION =
  'Pusat pengadaan kendaraan komersial dan armada angkutan siap operasional untuk sektor logistik, distribusi antarkota, konstruksi, serta ekspedisi korporasi.';

const EDITORIAL_HERO_TITLE =
  'Mustika 88 Pusat Kendaraan Komersial & Armada Angkutan';

const EDITORIAL_HERO_SUBTITLE =
  'Pengadaan truk dan armada angkutan dengan verifikasi menyeluruh pada struktur sasis, sistem penggerak, karoseri, serta keabsahan dokumen resmi untuk menunjang ketepatan operasional logistik Anda.';

const LEGACY_COMPANY_DESCRIPTIONS = new Set([
  'showroom kendaraan terpercaya dengan pilihan unit mobil keluarga, niaga, dan kendaraan komersial berkualitas.',
]);

const LEGACY_HERO_TITLES = new Set([
  'mustika 88 integrated showroom',
  'mustika 88 showroom kendaraan niaga & truk terintegrasi',
]);

const LEGACY_HERO_SUBTITLES = new Set([
  'solusi kendaraan keluarga dan niaga terpercaya untuk bisnis serta kebutuhan anda.',
]);

function upgradeLegacyEditorialSettings(
  incoming: WebsiteSettingItem
): WebsiteSettingItem {
  const normalizedDesc = incoming.companyDescription?.trim().toLowerCase() ?? '';
  const shouldUpgradeDesc =
    !normalizedDesc ||
    LEGACY_COMPANY_DESCRIPTIONS.has(normalizedDesc) ||
    normalizedDesc.includes('niaga usaha');

  const rawConfig = incoming.websiteConfig ?? {};
  const rawHeroTitle =
    typeof rawConfig.heroTitle === 'string' ? rawConfig.heroTitle.trim() : '';
  const rawHeroSubtitle =
    typeof rawConfig.heroSubtitle === 'string'
      ? rawConfig.heroSubtitle.trim()
      : '';

  const shouldUpgradeHeroTitle =
    !rawHeroTitle ||
    LEGACY_HERO_TITLES.has(rawHeroTitle.toLowerCase()) ||
    /integrated showroom/i.test(rawHeroTitle) ||
    /niaga\s+usaha/i.test(rawHeroTitle);

  const shouldUpgradeHeroSubtitle =
    !rawHeroSubtitle ||
    LEGACY_HERO_SUBTITLES.has(rawHeroSubtitle.toLowerCase()) ||
    /solusi kendaraan keluarga dan niaga/i.test(rawHeroSubtitle) ||
    /niaga\s+usaha/i.test(rawHeroSubtitle);

  return {
    ...incoming,
    companyDescription: shouldUpgradeDesc
      ? EDITORIAL_COMPANY_DESCRIPTION
      : incoming.companyDescription,
    websiteConfig: {
      ...rawConfig,
      heroTitle: shouldUpgradeHeroTitle ? EDITORIAL_HERO_TITLE : rawHeroTitle,
      heroSubtitle: shouldUpgradeHeroSubtitle
        ? EDITORIAL_HERO_SUBTITLE
        : rawHeroSubtitle,
    },
  };
}

const FALLBACK_SETTINGS: WebsiteSettingItem = {
  id: 1,
  companyName: 'Mustika 88',
  companyDescription: EDITORIAL_COMPANY_DESCRIPTION,
  companyLogoUrl: null,
  officialWhatsappNumber: '',
  showroomAddress: 'Informasi alamat showroom sedang dimuat.',
  googleMapsUrl: null,
  googleMapsEmbedUrl: null,
  operatingHours: {
    monday: '08:30 - 17:00',
    tuesday: '08:30 - 17:00',
    wednesday: '08:30 - 17:00',
    thursday: '08:30 - 17:00',
    friday: '08:30 - 17:00',
    saturday: '08:30 - 16:00',
    sunday: 'Tutup',
  },
  contactPhone: null,
  contactEmail: null,
  websiteConfig: {
    heroTitle: EDITORIAL_HERO_TITLE,
    heroSubtitle: EDITORIAL_HERO_SUBTITLE,
  },
  createdAt: '',
  updatedAt: '',
};

interface PublicSettingsContextValue {
  settings: WebsiteSettingItem;
  loading: boolean;
  errorMessage: string | null;
  refreshSettings: () => Promise<void>;
  whatsappTrigger: WhatsappLeadTriggerOptions | null;
  openWhatsappLead: (options?: WhatsappLeadTriggerOptions) => void;
  closeWhatsappLead: () => void;
}

const PublicSettingsContext = createContext<
  PublicSettingsContextValue | undefined
>(undefined);

export function PublicSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<WebsiteSettingItem>(FALLBACK_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [whatsappTrigger, setWhatsappTrigger] =
    useState<WhatsappLeadTriggerOptions | null>(null);

  const refreshSettings = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await getPublicSettings();
      setSettings(upgradeLegacyEditorialSettings(data));
    } catch {
      setErrorMessage('Konfigurasi publik showroom gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getPublicSettings()
      .then((data) => {
        if (active) {
          setSettings(upgradeLegacyEditorialSettings(data));
          setErrorMessage(null);
        }
      })
      .catch(() => {
        if (active) {
          setErrorMessage('Konfigurasi publik showroom gagal dimuat.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const openWhatsappLead = useCallback(
    (options: WhatsappLeadTriggerOptions = {}) => {
      setWhatsappTrigger({
        leadSource: options.leadSource ?? 'WEBSITE_CATALOG',
        ...options,
      });
    },
    []
  );

  const closeWhatsappLead = useCallback(() => {
    setWhatsappTrigger(null);
  }, []);

  const value = useMemo<PublicSettingsContextValue>(
    () => ({
      settings,
      loading,
      errorMessage,
      refreshSettings,
      whatsappTrigger,
      openWhatsappLead,
      closeWhatsappLead,
    }),
    [
      settings,
      loading,
      errorMessage,
      refreshSettings,
      whatsappTrigger,
      openWhatsappLead,
      closeWhatsappLead,
    ]
  );

  return (
    <PublicSettingsContext.Provider value={value}>
      {children}
    </PublicSettingsContext.Provider>
  );
}

export function usePublicSettings(): PublicSettingsContextValue {
  const ctx = useContext(PublicSettingsContext);
  if (!ctx) {
    throw new Error(
      'usePublicSettings must be used within PublicSettingsProvider'
    );
  }
  return ctx;
}
