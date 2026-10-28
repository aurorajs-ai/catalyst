import { type StatusColor } from '@aurora';
import { type BadgeVariants } from '@spartan-ng/helm/badge';

export type MailboxStatus = 'CONFIGURED' | 'VERIFIED' | 'CONNECTION_ERROR';

// Higher is worse. CONFIGURED (saved, never tested) is worse than VERIFIED because nothing proves it works.
const SEVERITY: Record<MailboxStatus, number> = {
  VERIFIED: 0,
  CONFIGURED: 1,
  CONNECTION_ERROR: 2,
};

// Amber for CONFIGURED: saved but never tested, so it asks for attention without being an error.
export const MAILBOX_STATUS_COLORS: Record<MailboxStatus, StatusColor> = {
  VERIFIED: 'green',
  CONFIGURED: 'amber',
  CONNECTION_ERROR: 'red',
};

/**
 * The worse of the two direction statuses; a direction that is not configured (null) takes no part.
 * Null when neither direction is configured.
 */
export function worseMailboxStatus(
  inbound: string | null | undefined,
  outbound: string | null | undefined,
): MailboxStatus | null {
  const present = [inbound, outbound].filter((s): s is MailboxStatus => !!s && s in SEVERITY);
  if (present.length === 0) return null;
  return present.reduce((worst, s) => (SEVERITY[s] > SEVERITY[worst] ? s : worst));
}

export function mailboxStatusBadgeVariant(
  status: string | null | undefined,
): NonNullable<BadgeVariants['variant']> {
  switch (status) {
    case 'CONNECTION_ERROR':
      return 'destructive';
    case 'VERIFIED':
      return 'default';
    default:
      return 'secondary';
  }
}
