export function buildWhatsappUrl(
  phone?: string | null,
  text?: string,
): string | null {
  if (!phone) {
    return null;
  }

  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) {
    return null;
  }

  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const baseUrl = `https://wa.me/${normalized}`;
  const trimmedText = text?.trim();

  return trimmedText
    ? `${baseUrl}?text=${encodeURIComponent(trimmedText)}`
    : baseUrl;
}
