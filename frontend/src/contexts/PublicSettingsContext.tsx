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

const FALLBACK_SETTINGS: WebsiteSettingItem = {
  id: 1,
  companyName: 'Mustika 88',
  companyDescription:
    'Showroom kendaraan terpercaya dengan pilihan unit mobil keluarga, niaga, dan kendaraan komersial berkualitas.',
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
    heroTitle: 'Mustika 88 Integrated Showroom',
    heroSubtitle:
      'Solusi kendaraan keluarga dan niaga terpercaya untuk bisnis serta kebutuhan Anda.',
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
      setSettings(data);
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
          setSettings(data);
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
