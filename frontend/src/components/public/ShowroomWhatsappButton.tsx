import type { ReactNode } from 'react';
import { usePublicSettings } from '../../contexts/PublicSettingsContext';
import {
  buildShowroomAdminWhatsappUrl,
  DEFAULT_SHOWROOM_WA_MESSAGE,
} from '../../services/public.service';

export interface ShowroomWhatsappButtonProps {
  className: string;
  children: ReactNode;
  message?: string;
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * Direct showroom admin WhatsApp link using officialWhatsappNumber from WebsiteSetting.
 * Never opens the unit/marketing lead selection modal.
 */
export function ShowroomWhatsappButton({
  className,
  children,
  message = DEFAULT_SHOWROOM_WA_MESSAGE,
  onClick,
  ariaLabel,
}: ShowroomWhatsappButtonProps) {
  const { settings } = usePublicSettings();
  const whatsappUrl = buildShowroomAdminWhatsappUrl(
    settings.officialWhatsappNumber,
    message,
  );

  if (!whatsappUrl) {
    return (
      <button
        type="button"
        disabled
        aria-label={ariaLabel}
        title="Nomor WhatsApp resmi showroom belum tersedia"
        className={`${className} cursor-not-allowed opacity-60`}
      >
        {children}
      </button>
    );
  }

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      onClick={onClick}
      className={className}
    >
      {children}
    </a>
  );
}
