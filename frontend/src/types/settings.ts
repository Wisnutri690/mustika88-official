export interface OperatingHoursConfig {
  monday?: string;
  tuesday?: string;
  wednesday?: string;
  thursday?: string;
  friday?: string;
  saturday?: string;
  sunday?: string;
  [key: string]: string | undefined;
}

export interface SocialLinksConfig {
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  youtube?: string;
  [key: string]: string | undefined;
}

export interface WebsiteConfigData {
  heroTitle?: string;
  heroSubtitle?: string;
  socialLinks?: SocialLinksConfig;
  [key: string]: unknown;
}

export interface WebsiteSettingItem {
  id: number;
  companyName: string;
  companyDescription: string;
  companyLogoUrl: string | null;
  officialWhatsappNumber: string;
  showroomAddress: string;
  googleMapsUrl: string | null;
  googleMapsEmbedUrl: string | null;
  operatingHours: OperatingHoursConfig;
  contactPhone: string | null;
  contactEmail: string | null;
  websiteConfig: WebsiteConfigData | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateWebsiteSettingPayload {
  companyName?: string;
  companyDescription?: string;
  companyLogoUrl?: string | null;
  officialWhatsappNumber?: string;
  showroomAddress?: string;
  googleMapsUrl?: string | null;
  googleMapsEmbedUrl?: string | null;
  operatingHours?: Record<string, unknown>;
  contactPhone?: string | null;
  contactEmail?: string | null;
  websiteConfig?: Record<string, unknown> | null;
}
