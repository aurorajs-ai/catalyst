import { MailboxConnection, MailboxMessage } from './mailbox-reader.types.js';

/**
 * The platform's single mailbox reading port (HR-PORTS-001). An abstract class doubles as the DI
 * token `@config/mailbox` binds to a dispatcher that routes by connection provider, the same shape as
 * `PdfRendererService`. The connection arrives on every call, so the port never learns which
 * business entity owns the mailbox.
 *
 * Folders are `/`-separated paths of display names; a first segment `Inbox` (case-insensitive)
 * denotes the inbox. A message is pending while it remains in the source folder — the read flag
 * is never used.
 */
export abstract class MailboxReaderService {
  abstract listMessages(connection: MailboxConnection, folder: string): Promise<MailboxMessage[]>;

  abstract getAttachmentContent(
    connection: MailboxConnection,
    messageRef: string,
    attachmentRef: string,
  ): Promise<Buffer>;

  abstract moveMessage(
    connection: MailboxConnection,
    messageRef: string,
    destinationFolder: string,
  ): Promise<void>;

  // Authenticates, reaches the mailbox and resolves every named folder; touches no message.
  abstract testConnection(connection: MailboxConnection, folders: string[]): Promise<void>;
}
