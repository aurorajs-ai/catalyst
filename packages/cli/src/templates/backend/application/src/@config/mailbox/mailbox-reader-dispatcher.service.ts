import { Inject, Injectable } from '@nestjs/common';

import { GoogleMailboxReaderService } from '@aurora/modules/mailbox/google/index.js';
import { ImapMailboxReaderService } from '@aurora/modules/mailbox/imap/index.js';
import {
  MAILBOX_PROVIDER,
  MailboxConnection,
  MailboxMessage,
  MailboxProvider,
  MailboxReaderService,
} from '@aurora/modules/mailbox/index.js';
import { Microsoft365MailboxReaderService } from '@aurora/modules/mailbox/microsoft-365/index.js';

// Total over the provider set: a declared provider without an adapter fails type checking.
export type MailboxReaderAdapters = Record<MailboxProvider, MailboxReaderService>;

/**
 * The mailbox port's binding: forwards each call, unchanged, to the adapter registered for the
 * provider its connection names, and returns or rejects with whatever that adapter does. It wraps
 * nothing and has no fallback for an unknown provider: `MailboxProvider` is a closed type, and the
 * `Record` below fails type checking when a declared provider has no adapter.
 */
@Injectable()
export class MailboxReaderDispatcherService extends MailboxReaderService {
  private readonly adapters: MailboxReaderAdapters;

  constructor(
    @Inject(Microsoft365MailboxReaderService) microsoft365: MailboxReaderService,
    @Inject(ImapMailboxReaderService) imap: MailboxReaderService,
    @Inject(GoogleMailboxReaderService) google: MailboxReaderService,
  ) {
    super();
    this.adapters = {
      [MAILBOX_PROVIDER.MICROSOFT_365]: microsoft365,
      [MAILBOX_PROVIDER.IMAP]: imap,
      [MAILBOX_PROVIDER.GOOGLE]: google,
    };
  }

  listMessages(connection: MailboxConnection, folder: string): Promise<MailboxMessage[]> {
    return this.adapters[connection.provider].listMessages(connection, folder);
  }

  getAttachmentContent(
    connection: MailboxConnection,
    messageRef: string,
    attachmentRef: string,
  ): Promise<Buffer> {
    return this.adapters[connection.provider].getAttachmentContent(
      connection,
      messageRef,
      attachmentRef,
    );
  }

  moveMessage(
    connection: MailboxConnection,
    messageRef: string,
    destinationFolder: string,
  ): Promise<void> {
    return this.adapters[connection.provider].moveMessage(
      connection,
      messageRef,
      destinationFolder,
    );
  }

  testConnection(connection: MailboxConnection, folders: string[]): Promise<void> {
    return this.adapters[connection.provider].testConnection(connection, folders);
  }

  ensureFolder(connection: MailboxConnection, folder: string): Promise<boolean> {
    return this.adapters[connection.provider].ensureFolder(connection, folder);
  }
}
