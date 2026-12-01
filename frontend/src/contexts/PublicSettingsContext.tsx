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

const DEFAULT_COMPANY_DESCRIPTION =
  'Showroom jual beli truk dan mobil angkutan siap jalan. Menyediakan unit bak, box, dump truck, engkel, hingga tronton dengan kondisi mesin kering, sasis utuh, dan surat-surat lengkap.';

const DEFAULT_HERO_TITLE =
  'Mustika 88 Showroom Truk & Mobil Angkutan';

const DEFAULT_HERO_SUBTITLE =
  'Stok truk siap kerja—mulai dari Engkel, Canter, Dump Truck, Box, sampai Tronton. Chasis lurus, mesin kering nggak ngobos, surat & KIR jelas. Bebas bawa mekanik sendiri buat cek unit dan tes jalan di lokasi.';

function replaceLegacySasisLempeng(val: string): string {
  return val
    .replace(/Sasis Lempeng/g, 'Chasis Lurus')
    .replace(/Sasis lempeng/g, 'Chasis lurus')
    .replace(/sasis lempeng/g, 'chasis lurus');
}

function isLegacyDefaultText(val: string, kind: 'desc' | 'title' | 'subtitle'): boolean {
  const lower = val.trim().toLowerCase();
  if (!lower) return true;
  if (
    lower.includes('niaga') ||
    lower.includes('armada') ||
    lower.includes('komersial') ||
    lower.includes('integrated showroom')
  ) {
    if (
      kind === 'desc' &&
      (lower.startsWith('showroom kendaraan terpercaya') ||
        lower.startsWith('pusat pengadaan'))
    ) {
      return true;
    }
    if (
      kind === 'title' &&
      (lower.includes('integrated showroom') ||
        lower.includes('pusat kendaraan') ||
        lower.includes('terintegrasi'))
    ) {
      return true;
    }
    if (
      kind === 'subtitle' &&
      (lower.startsWith('solusi kendaraan') ||
        lower.startsWith('pengadaan truk'))
    ) {
      return true;
    }
  }
  return false;
}

function normalizeShowroomSettings(
  incoming: WebsiteSettingItem
): WebsiteSettingItem {
  const rawDesc = incoming.companyDescription ?? '';
  const rawConfig = incoming.websiteConfig ?? {};
  const rawHeroTitle =
    typeof rawConfig.heroTitle === 'string' ? rawConfig.heroTitle.trim() : '';
  const rawHeroSubtitle =
    typeof rawConfig.heroSubtitle === 'string'
      ? rawConfig.heroSubtitle.trim()
      : '';

  return {
    ...incoming,
    companyDescription: replaceLegacySasisLempeng(
      isLegacyDefaultText(rawDesc, 'desc')
        ? DEFAULT_COMPANY_DESCRIPTION
        : incoming.companyDescription
    ),
    websiteConfig: {
      ...rawConfig,
      heroTitle: isLegacyDefaultText(rawHeroTitle, 'title')
        ? DEFAULT_HERO_TITLE
        : rawHeroTitle,
      heroSubtitle: replaceLegacySasisLempeng(
        isLegacyDefaultText(rawHeroSubtitle, 'subtitle')
          ? DEFAULT_HERO_SUBTITLE
          : rawHeroSubtitle
      ),
    },
  };
}

const FALLBACK_SETTINGS: WebsiteSettingItem = {
  id: 1,
  companyName: 'Mustika 88',
  companyDescription: DEFAULT_COMPANY_DESCRIPTION,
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
    heroTitle: DEFAULT_HERO_TITLE,
    heroSubtitle: DEFAULT_HERO_SUBTITLE,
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
      setSettings(normalizeShowroomSettings(data));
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
          setSettings(normalizeShowroomSettings(data));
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
