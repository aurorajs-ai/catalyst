import {
  MAILBOX_PROVIDER,
  type MailboxConnection,
  type MailboxProvider,
} from '@aurora/modules/mailbox/index.js';
import { Crypt } from '@aurorajs.dev/core-back';

export const BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS = {
  READY: 'READY',
  // The record lacks the provider, the address or the credentials (or names a provider the port
  // does not know).
  INCOMPLETE: 'INCOMPLETE',
  // The credentials are stored but this server cannot decrypt them (corrupted value or another key).
  UNDECRYPTABLE: 'UNDECRYPTABLE',
} as const;

export type BusinessPartnerPortalLegalEntityMailboxConnectionResult =
  | {
      status: typeof BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.READY;
      connection: MailboxConnection;
    }
  | { status: typeof BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.INCOMPLETE }
  | { status: typeof BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.UNDECRYPTABLE };

export interface BusinessPartnerPortalLegalEntityMailboxCoordinates {
  mailboxProvider?: string | null;
  mailboxAddress?: string | null;
  mailboxCredentials?: string | null;
}

const isMailboxProvider = (value: string): value is MailboxProvider =>
  (Object.values(MAILBOX_PROVIDER) as string[]).includes(value);

/**
 * Builds the mailbox port connection of a PERSISTED legal entity: carries its own provider to the
 * port and decrypts `mailboxCredentials`, which only ever happens server-side, right before the
 * port call. The record must come from a service (a handler's `@Format` would have masked the
 * credentials). The decrypted secret goes straight into the connection: never log, persist or
 * return it.
 *
 * @rule BR-BPP-LEGAL-ENTITY-002
 */
export function businessPartnerPortalBuildLegalEntityMailboxConnection(
  legalEntity: BusinessPartnerPortalLegalEntityMailboxCoordinates,
): BusinessPartnerPortalLegalEntityMailboxConnectionResult {
  const { mailboxProvider, mailboxAddress, mailboxCredentials } = legalEntity;

  if (
    !mailboxProvider ||
    !isMailboxProvider(mailboxProvider) ||
    !mailboxAddress ||
    !mailboxCredentials
  ) {
    return { status: BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.INCOMPLETE };
  }

  let secret: string | null;
  try {
    secret = Crypt.decryptWithAuroraPrivateKey(mailboxCredentials);
  } catch {
    return { status: BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.UNDECRYPTABLE };
  }

  if (secret === null) {
    return { status: BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.UNDECRYPTABLE };
  }

  return {
    status: BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.READY,
    connection: { provider: mailboxProvider, address: mailboxAddress, secret },
  };
}
