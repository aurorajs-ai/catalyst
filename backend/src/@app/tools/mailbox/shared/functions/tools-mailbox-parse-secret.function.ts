import {
  MAILBOX_OUTBOUND_PROVIDER,
  MAILBOX_PROVIDER,
  MailboxCatalogProviders,
  MailboxReaderError,
  type MailboxOutboundProvider,
  type MailboxProvider,
} from '@aurora/modules/mailbox/index.js';

import { toolsMailboxBadRequest as badRequest } from './tools-mailbox-errors.function.js';

/**
 * Parses a PLAINTEXT secret with the parser of the direction's descriptor and maps the adapter's
 * `MailboxReaderError` to a 400 that names the offending field. Shared by the save path (after
 * decrypting) and the stateless unsaved tests, so both reject exactly the same secrets. The
 * parser's message is the only text of the secret that reaches an error; any other error is a bug
 * and surfaces unchanged. A provider outside the direction's catalog is a 400 before the descriptor
 * lookup: the unsaved tests skip `@ApplySchema`, so nothing else validates it there.
 *
 * @rule BR-TOOLS-MAILBOX-001
 */
export function toolsMailboxParseSecret(
  providers: MailboxCatalogProviders,
  direction: 'inbound' | 'outbound',
  provider: string,
  secret: string,
): void {
  // `includes` over the values, not `in`: a name such as "toString" must not count as a provider.
  const catalog = direction === 'inbound' ? MAILBOX_PROVIDER : MAILBOX_OUTBOUND_PROVIDER;
  if (!(Object.values(catalog) as string[]).includes(provider)) {
    throw badRequest(
      'tools.error.mailboxProviderNotInDirection',
      `Provider ${provider} is not a ${direction} provider`,
      { direction, provider },
    );
  }

  const descriptor =
    direction === 'inbound'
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
