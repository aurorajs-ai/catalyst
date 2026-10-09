// First segment of a folder path that denotes the mailbox's inbox whatever its localized display name.
export const MAILBOX_INBOX_FOLDER = 'Inbox';

export interface MailboxConnection {
  address: string;
  // Opaque to the port: its format belongs to the bound adapter. Never persisted, logged or returned.
  secret: string;
}

export interface MailboxAttachment {
  attachmentRef: string;
  name: string;
  contentType: string;
  // Bytes.
  size: number;
  // Embedded in the body (a signature logo) rather than attached; the consumer decides what to ingest.
  isInline: boolean;
}

export interface MailboxMessage {
  // Valid only while the message stays in its folder: a provider may reassign it on move.
  messageRef: string;
  // RFC 5322 Message-ID: the identity a consumer stores, stable across folders and protocols.
  internetMessageId: string;
  subject: string;
  from: string | null;
  receivedAt: Date;
  attachments: MailboxAttachment[];
}
