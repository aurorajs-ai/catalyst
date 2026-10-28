import { MailboxCatalogProviders } from '@aurora/modules/mailbox/index.js';
import { Module, Provider } from '@nestjs/common';

import { MailboxCatalogProvidersService } from './mailbox-catalog-providers.service.js';

// Composition point: the ONLY place that binds the abstract MailboxCatalogProviders to its
// implementation, with a fixed useClass. Consumed by the `tools` mailbox catalog.
export const mailboxCatalogProviderBindings: Provider[] = [
  { provide: MailboxCatalogProviders, useClass: MailboxCatalogProvidersService },
];

@Module({
  providers: [...mailboxCatalogProviderBindings],
  exports: [MailboxCatalogProviders],
})
export class MailboxCatalogProvidersModule {}
