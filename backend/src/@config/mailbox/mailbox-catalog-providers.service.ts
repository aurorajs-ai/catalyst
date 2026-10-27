import { Injectable } from '@nestjs/common';

import { googleInboundDescriptor } from '@aurora/modules/mailbox/google/index.js';
import { imapInboundDescriptor } from '@aurora/modules/mailbox/imap/index.js';
import {
  MAILBOX_OUTBOUND_PROVIDER,
  MAILBOX_PROVIDER,
  MailboxCatalogProviders,
  MailboxInboundSecretDescriptor,
  MailboxOutboundDescriptor,
  MailboxOutboundProvider,
  MailboxProvider,
} from '@aurora/modules/mailbox/index.js';
import { microsoft365InboundDescriptor } from '@aurora/modules/mailbox/microsoft-365/index.js';
import { googleOutboundDescriptor } from '@aurora/modules/mailbox/outbound/google/index.js';
import { microsoft365OutboundDescriptor } from '@aurora/modules/mailbox/outbound/microsoft-365/index.js';
import { smtpOutboundDescriptor } from '@aurora/modules/mailbox/outbound/smtp/index.js';

// Total over each provider set: a declared provider without a descriptor fails type checking.
const INBOUND_DESCRIPTORS: Record<MailboxProvider, MailboxInboundSecretDescriptor> = {
  [MAILBOX_PROVIDER.MICROSOFT_365]: microsoft365InboundDescriptor,
  [MAILBOX_PROVIDER.IMAP]: imapInboundDescriptor,
  [MAILBOX_PROVIDER.GOOGLE]: googleInboundDescriptor,
};

const OUTBOUND_DESCRIPTORS: Record<MailboxOutboundProvider, MailboxOutboundDescriptor> = {
  [MAILBOX_OUTBOUND_PROVIDER.SMTP]: smtpOutboundDescriptor,
  [MAILBOX_OUTBOUND_PROVIDER.MICROSOFT_365]: microsoft365OutboundDescriptor,
  [MAILBOX_OUTBOUND_PROVIDER.GOOGLE]: googleOutboundDescriptor,
};

/** Looks descriptors up by provider only; it has no fallback and reads no environment. */
@Injectable()
export class MailboxCatalogProvidersService extends MailboxCatalogProviders {
  inboundDescriptor(provider: MailboxProvider): MailboxInboundSecretDescriptor {
    return INBOUND_DESCRIPTORS[provider];
  }

  outboundDescriptor(provider: MailboxOutboundProvider): MailboxOutboundDescriptor {
    return OUTBOUND_DESCRIPTORS[provider];
  }
}
