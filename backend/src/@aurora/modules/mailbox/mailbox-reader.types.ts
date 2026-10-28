import type { TransportType } from '@nestjs-modules/mailer';

// First segment of a folder path that denotes the mailbox's inbox whatever its localized display name.
export const MAILBOX_INBOX_FOLDER = 'Inbox';

// Names of the mail providers a connection can be routed to; never a library or protocol type.
export const MAILBOX_PROVIDER = {
  MICROSOFT_365: 'MICROSOFT_365',
  IMAP: 'IMAP',
  GOOGLE: 'GOOGLE',
} as const;

export type MailboxProvider = (typeof MAILBOX_PROVIDER)[keyof typeof MAILBOX_PROVIDER];

// Names of the providers a mailbox can SEND through; a separate set because SMTP sends but is not
// read, and IMAP reads but does not send.
export const MAILBOX_OUTBOUND_PROVIDER = {
  SMTP: 'SMTP',
  MICROSOFT_365: 'MICROSOFT_365',
  GOOGLE: 'GOOGLE',
} as const;

export type MailboxOutboundProvider =
  (typeof MAILBOX_OUTBOUND_PROVIDER)[keyof typeof MAILBOX_OUTBOUND_PROVIDER];

export interface MailboxConnection {
  address: string;
  provider: MailboxProvider;
  // Opaque to the port: its format belongs to the bound adapter. Never persisted, logged or returned.
  secret: string;
}

export interface MailboxOutboundConnection {
  address: string;
  provider: MailboxOutboundProvider;
  // Opaque to the port: its format belongs to the provider's descriptor. Never persisted, logged or returned.
  secret: string;
}

export interface MailboxInboundSecretDescriptor {
  // The function the adapter runs at connect time; throws INVALID_CREDENTIALS naming the field.
  parse(secret: string): void;
  // JSON whose unedited placeholders do not pass `parse`.
  template: string;
}

export interface MailboxOutboundDescriptor {
  // The same function `createTransport` runs first.
  parse(secret: string): void;
  template: string;
  createTransport(connection: MailboxOutboundConnection): TransportType;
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
