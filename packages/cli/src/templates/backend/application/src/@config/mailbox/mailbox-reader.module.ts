import { MailboxReaderService } from '@aurora/modules/mailbox/index.js';
import { Microsoft365MailboxReaderService } from '@aurora/modules/mailbox/microsoft-365/index.js';
import { Module, Provider } from '@nestjs/common';

// Composition point (D10): the ONLY file that wires the abstract MailboxReaderService port to a
// concrete implementation. Provider selection is a PROJECT decision made HERE, in code, not by an
// env var — this repo wires Microsoft 365. A consuming bounded context keeps NO concrete-adapter
// knowledge; it only imports `MailboxReaderModule` below. No module consumes it yet.
export const mailboxReaderProviderBindings: Provider[] = [
  { provide: MailboxReaderService, useClass: Microsoft365MailboxReaderService },
];

@Module({
  providers: [...mailboxReaderProviderBindings],
  exports: [MailboxReaderService],
})
export class MailboxReaderModule {}
