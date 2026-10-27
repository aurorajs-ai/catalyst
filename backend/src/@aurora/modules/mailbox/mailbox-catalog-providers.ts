import {
  MailboxInboundSecretDescriptor,
  MailboxOutboundDescriptor,
  MailboxOutboundProvider,
  MailboxProvider,
} from './mailbox-reader.types.js';

/**
 * The secret parsers, templates and outbound transport factories of every provider, looked up by
 * provider name alone. An abstract class doubles as the DI token `@config/mailbox` binds, so a
 * consumer such as the `tools` catalog never imports an adapter or `@config` (HR-PORTS-001).
 */
export abstract class MailboxCatalogProviders {
  abstract inboundDescriptor(provider: MailboxProvider): MailboxInboundSecretDescriptor;

  abstract outboundDescriptor(provider: MailboxOutboundProvider): MailboxOutboundDescriptor;
}
