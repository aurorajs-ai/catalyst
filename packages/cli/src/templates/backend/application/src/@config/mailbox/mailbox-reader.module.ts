import { AUDITING_HTTP_MONITOR, type HttpMonitor } from '@aurora/modules/index.js';
import { GoogleMailboxReaderService } from '@aurora/modules/mailbox/google/index.js';
import { ImapMailboxReaderService } from '@aurora/modules/mailbox/imap/index.js';
import { MailboxReaderService } from '@aurora/modules/mailbox/index.js';
import { Microsoft365MailboxReaderService } from '@aurora/modules/mailbox/microsoft-365/index.js';
import { Module, Provider } from '@nestjs/common';

import {
  GOOGLE_HTTP_MONITOR_DECLARATION,
  MICROSOFT_GRAPH_HTTP_MONITOR_DECLARATION,
} from './mailbox-http-monitor.declarations.js';
import { MailboxReaderDispatcherService } from './mailbox-reader-dispatcher.service.js';

// Composition point (D10): the ONLY place that wires the abstract MailboxReaderService port to
// concrete implementations. Every adapter this deployment can read with is named here, and the
// dispatcher routes each call by the provider the connection declares — a data choice made by the
// caller, never an env var. A consuming bounded context keeps NO concrete-adapter knowledge; it
// only imports `MailboxReaderModule` below. Consumed by the business-partner-portal BC.
export const mailboxReaderProviderBindings: Provider[] = [
  {
    provide: Microsoft365MailboxReaderService,
    useFactory: (httpMonitor: HttpMonitor) =>
      new Microsoft365MailboxReaderService(
        httpMonitor.createFetch(MICROSOFT_GRAPH_HTTP_MONITOR_DECLARATION),
      ),
    inject: [AUDITING_HTTP_MONITOR],
  },
  ImapMailboxReaderService,
  {
    provide: GoogleMailboxReaderService,
    useFactory: (httpMonitor: HttpMonitor) =>
      new GoogleMailboxReaderService(httpMonitor.createFetch(GOOGLE_HTTP_MONITOR_DECLARATION)),
    inject: [AUDITING_HTTP_MONITOR],
  },
  { provide: MailboxReaderService, useClass: MailboxReaderDispatcherService },
];

@Module({
  providers: [...mailboxReaderProviderBindings],
  exports: [MailboxReaderService],
})
export class MailboxReaderModule {}
