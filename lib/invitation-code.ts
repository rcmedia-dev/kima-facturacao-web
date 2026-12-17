export const INVITATION_CODE_PATTERN = /^KIMA-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

export function normalizeInvitationCode(value: string): string {
  const compact = value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

  if (/^KIMA[A-Z0-9]{8}$/.test(compact)) {
    return `KIMA-${compact.slice(4, 8)}-${compact.slice(8, 12)}`;
  }

  return value.trim().toUpperCase();
}

export function isValidInvitationCode(value: string): boolean {
  return INVITATION_CODE_PATTERN.test(normalizeInvitationCode(value));
}
