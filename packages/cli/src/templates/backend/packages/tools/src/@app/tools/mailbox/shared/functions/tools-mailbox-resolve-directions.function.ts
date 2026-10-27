import {
  MAILBOX_PROVIDER,
  MailboxCatalogProviders,
  MailboxReaderError,
  type MailboxOutboundProvider,
  type MailboxProvider,
} from '@aurora/modules/mailbox/index.js';
import { Crypt } from '@aurorajs.dev/core-back';

import { toolsMailboxBadRequest as badRequest } from './tools-mailbox-errors.function.js';

export const TOOLS_MAILBOX_DIRECTION = {
  INBOUND: 'inbound',
  OUTBOUND: 'outbound',
} as const;

export type ToolsMailboxDirection =
  (typeof TOOLS_MAILBOX_DIRECTION)[keyof typeof TOOLS_MAILBOX_DIRECTION];

// The column names of each direction.
const COLUMNS = {
  [TOOLS_MAILBOX_DIRECTION.INBOUND]: {
    provider: 'inboundProvider',
    secret: 'inboundSecret',
    status: 'inboundStatus',
  },
  [TOOLS_MAILBOX_DIRECTION.OUTBOUND]: {
    provider: 'outboundProvider',
    secret: 'outboundSecret',
    status: 'outboundStatus',
  },
} as const;

// Providers whose secret is a credential of the whole tenant: the address only selects which
// mailbox it acts on, so keeping the secret across an address change would let it reach any other
// mailbox. IMAP and SMTP secrets carry their own user and are not listed.
const TENANT_WIDE_PROVIDERS: ReadonlySet<string> = new Set([
  MAILBOX_PROVIDER.GOOGLE,
  MAILBOX_PROVIDER.MICROSOFT_365,
]);

type Row = Record<string, string | null | undefined>;

/**
 * Applies the per-direction rules of a create or update-by-id to a payload that already went
 * through `@ApplySchema` (so a secret arrives ENCRYPTED, an empty one as null, and a status never):
 * provider and secret change together, a new secret is parsed by its descriptor — the adapter's
 * own parser — and marks the direction CONFIGURED, a null provider clears the direction, and an
 * omitted or empty secret leaves the stored one untouched. A changed address sets every direction
 * that keeps a provider back to CONFIGURED, except that a GOOGLE or MICROSOFT_365 direction needs a
 * new secret in the same request (their secret is tenant-wide, so it must not follow the address).
 * Throws before anything is written.
 *
 * The parser's message names the offending field and never a value; it is the only text of the
 * secret that reaches an error.
 *
 * @rule BR-TOOLS-MAILBOX-001
 * @rule BR-TOOLS-MAILBOX-002
 */
export function toolsMailboxResolveDirections<T extends object>(
  providers: MailboxCatalogProviders,
  persisted: object | null,
  payload: T,
): T {
  const incoming = payload as Row;
  const stored = (persisted ?? {}) as Row;
  const resolved: Row = { ...incoming };
  // The provider authenticates or acts as this address, so a new one invalidates what was verified.
  const addressChanged = 'address' in incoming && incoming.address !== stored.address;

  for (const direction of Object.values(TOOLS_MAILBOX_DIRECTION)) {
    const columns = COLUMNS[direction];
    const providerIsSent = columns.provider in incoming;
    const provider = providerIsSent ? incoming[columns.provider] : stored[columns.provider];
    const newSecret = incoming[columns.secret];
    const hasNewSecret = typeof newSecret === 'string';

    if (!provider) {
      if (hasNewSecret) {
        throw badRequest(
          'tools.error.mailboxSecretWithoutProvider',
          `A ${direction} secret was sent without a ${direction} provider`,
          { direction },
        );
      }
      // A null provider sent on purpose removes the direction: its secret and status go with it.
      if (providerIsSent) {
        resolved[columns.secret] = null;
        resolved[columns.status] = null;
      } else {
        delete resolved[columns.secret];
      }
      continue;
    }

    if (!hasNewSecret) {
      if (provider !== stored[columns.provider]) {
        throw badRequest(
          'tools.error.mailboxProviderChangeRequiresSecret',
          `Changing the ${direction} provider requires a new ${direction} secret`,
          { direction },
        );
      }
      if (addressChanged && TENANT_WIDE_PROVIDERS.has(provider)) {
        throw badRequest(
          'tools.error.mailboxAddressChangeRequiresSecret',
          `Changing the address requires a new ${direction} secret`,
          { direction },
        );
      }
      // Same provider and no new secret: the stored secret stays; the status stays too unless the
      // address changed.
      delete resolved[columns.secret];
      if (addressChanged) resolved[columns.status] = 'CONFIGURED';
      continue;
    }

    // `@ApplySchema` already encrypted the secret; the parser needs the plaintext.
    const plaintext = Crypt.decryptWithAuroraPrivateKey(newSecret);
    parseWithDescriptor(providers, direction, provider, plaintext ?? '');
    resolved[columns.status] = 'CONFIGURED';
  }

  return resolved as T;
}

function parseWithDescriptor(
  providers: MailboxCatalogProviders,
  direction: ToolsMailboxDirection,
  provider: string,
  secret: string,
): void {
  const descriptor =
    direction === TOOLS_MAILBOX_DIRECTION.INBOUND
      ? providers.inboundDescriptor(provider as MailboxProvider)
      : providers.outboundDescriptor(provider as MailboxOutboundProvider);

  try {
    descriptor.parse(secret);
  } catch (error) {
    if (error instanceof MailboxReaderError) {
      throw badRequest(
        'tools.error.mailboxSecretInvalid',
        `The ${direction} secret is not valid: ${error.message}`,
        { direction, detail: error.message },
      );
    }
    throw error;
  }
}
