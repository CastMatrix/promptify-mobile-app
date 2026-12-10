/** Invite codes look like `K7P-92X`: two groups of three letters or digits. */
const INVITE_CODE_PATTERN = /^[A-Z0-9]{3}-[A-Z0-9]{3}$/;

export function normalizeInviteCode(value: string): string {
  return value.trim().toUpperCase();
}

export function isInviteCode(value: string): boolean {
  return INVITE_CODE_PATTERN.test(normalizeInviteCode(value));
}
