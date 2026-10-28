import { Injectable } from '@nestjs/common';
import type { FetchMessageObject, MailboxObject, MessageStructureObject } from 'imapflow';
import { ImapFlow } from 'imapflow';

import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MailboxReaderService } from '../mailbox-reader.service.js';
import { MailboxAttachment, MailboxConnection, MailboxMessage } from '../mailbox-reader.types.js';
import { parseImapConnection } from './imap-connection.js';
import { providerUnavailableError, toMailboxReaderError } from './imap-error.js';
import { ImapFolderListEntry, resolveImapFolderPath } from './imap-folder-path.js';
import {
  decodeMessageRef,
  encodeMessageRef,
  ImapMessageReference,
  parseAttachmentRef,
} from './imap-message-ref.js';

// Fixed adapter constants: the secret can never change them.
const CONNECTION_TIMEOUT_MS = 30_000;
const GREETING_TIMEOUT_MS = 16_000;
const SOCKET_TIMEOUT_MS = 120_000;

const RFC822_CONTENT_TYPE = 'message/rfc822';

// Everything `ImapFlow` needs to log in: what a subclass resolves from its own secret format.
export interface ImapClientOptions {
  host: string;
  port: number;
  secure: boolean;
  auth: { user: string; pass?: string; accessToken?: string };
}

interface MailboxOpenOptions {
  readOnly: boolean;
  // The path came from a message reference rather than from a resolved folder name.
  fromReference: boolean;
}

function unexpectedResponse(message: string): MailboxReaderError {
  return new MailboxReaderError(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE, message);
}

function folderNotFound(path: string): MailboxReaderError {
  return new MailboxReaderError(
    MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
    `The folder "${path}" does not exist in the mailbox`,
  );
}

function messageNotFound(): MailboxReaderError {
  return new MailboxReaderError(
    MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND,
    'The message is no longer in its folder',
  );
}

// A tagged NO on opening a folder: the server refuses it.
function isServerRefusal(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && Reflect.get(error, 'responseStatus') === 'NO'
  );
}

async function closeClient(client: ImapFlow): Promise<void> {
  try {
    await client.logout();
  } catch {
    // Cleanup must never mask the outcome of the call, so a failed logout only drops the socket.
    try {
      client.close();
    } catch {
      // Nothing left to release.
    }
  }
}

async function listFolders(client: ImapFlow): Promise<ImapFolderListEntry[]> {
  const listed = await client.list();
  return listed.map((entry) => ({ path: entry.path, delimiter: entry.delimiter || null }));
}

async function resolveFolder(client: ImapFlow, portPath: string): Promise<string> {
  const serverPath = resolveImapFolderPath(portPath, await listFolders(client));
  if (serverPath === null) {
    throw folderNotFound(portPath);
  }
  return serverPath;
}

function toReceivedAt(internalDate: FetchMessageObject['internalDate']): Date {
  const receivedAt = internalDate === undefined ? undefined : new Date(internalDate);
  if (receivedAt === undefined || Number.isNaN(receivedAt.getTime())) {
    throw unexpectedResponse('A listed message has no valid received date');
  }
  return receivedAt;
}

function decodedSize(node: MessageStructureObject): number {
  const size = node.size ?? 0;
  return node.encoding === 'base64' ? Math.floor((size * 3) / 4) : size;
}

// A file attachment is a leaf part that carries a file name. An attached mail item is skipped
// without descending into it: its own attachments belong to that inner message.
function collectAttachments(node: MessageStructureObject, attachments: MailboxAttachment[]): void {
  if (node.type === RFC822_CONTENT_TYPE) {
    return;
  }
  if (node.childNodes !== undefined && node.childNodes.length > 0) {
    for (const child of node.childNodes) {
      collectAttachments(child, attachments);
    }
    return;
  }

  const name = node.dispositionParameters?.['filename'] ?? node.parameters?.['name'];
  if (name === undefined || name.length === 0) {
    return;
  }
  attachments.push({
    // A single-part message has no `part` on its root: its only part is number 1.
    attachmentRef: node.part ?? '1',
    name,
    contentType: node.type,
    // The structure reports the transfer-encoded octets; base64 carries 3 bytes per 4 characters.
    size: decodedSize(node),
    isInline: node.disposition === 'inline',
  });
}

function toMailboxMessage(
  fetched: FetchMessageObject,
  reference: Omit<ImapMessageReference, 'uid'>,
): MailboxMessage {
  const internetMessageId = fetched.envelope?.messageId;
  if (!internetMessageId) {
    throw unexpectedResponse('A listed message has no Message-ID');
  }

  const attachments: MailboxAttachment[] = [];
  if (fetched.bodyStructure !== undefined) {
    collectAttachments(fetched.bodyStructure, attachments);
  }

  return {
    messageRef: encodeMessageRef({ ...reference, uid: fetched.uid }),
    internetMessageId,
    subject: fetched.envelope?.subject ?? '',
    from: fetched.envelope?.from?.[0]?.address ?? null,
    receivedAt: toReceivedAt(fetched.internalDate),
    attachments,
  };
}

/**
 * IMAP adapter of the mailbox port, over the `imapflow` library. Every call opens one short-lived
 * client and closes it in `finally`, so nothing of one mailbox can reach the next one. TLS is
 * mandatory (implicit TLS, or STARTTLS that must succeed) with a verified certificate, and the
 * library's own logging is off: no command, response or credential reaches a log.
 */
@Injectable()
export class ImapMailboxReaderService extends MailboxReaderService {
  async listMessages(connection: MailboxConnection, folder: string): Promise<MailboxMessage[]> {
    const options = await this.resolveClientOptions(connection);

    return this.withClient(options, async (client) => {
      const path = await resolveFolder(client, folder);

      return this.withMailbox(
        client,
        path,
        { readOnly: true, fromReference: false },
        async (mailbox) => {
          if (mailbox.exists === 0) {
            return [];
          }

          const fetchedMessages: FetchMessageObject[] = [];
          for await (const fetched of client.fetch('1:*', {
            uid: true,
            envelope: true,
            bodyStructure: true,
            internalDate: true,
          })) {
            fetchedMessages.push(fetched);
          }

          const messages = fetchedMessages.map((fetched) => ({
            uid: fetched.uid,
            message: toMailboxMessage(fetched, { path, uidValidity: mailbox.uidValidity }),
          }));
          messages.sort(
            (left, right) =>
              left.message.receivedAt.getTime() - right.message.receivedAt.getTime() ||
              left.uid - right.uid,
          );
          return messages.map(({ message }) => message);
        },
      );
    });
  }

  async getAttachmentContent(
    connection: MailboxConnection,
    messageRef: string,
    attachmentRef: string,
  ): Promise<Buffer> {
    const reference = decodeMessageRef(messageRef);
    const part = parseAttachmentRef(attachmentRef);
    const options = await this.resolveClientOptions(connection);

    return this.withClient(options, (client) =>
      this.withReferencedMessage(client, reference, true, async () => {
        const { content } = await client.download(String(reference.uid), part, { uid: true });
        if (!content) {
          throw messageNotFound();
        }

        const chunks: Buffer[] = [];
        for await (const chunk of content) {
          chunks.push(Buffer.from(chunk));
        }
        return Buffer.concat(chunks);
      }),
    );
  }

  async moveMessage(
    connection: MailboxConnection,
    messageRef: string,
    destinationFolder: string,
  ): Promise<void> {
    const reference = decodeMessageRef(messageRef);
    const options = await this.resolveClientOptions(connection);

    return this.withClient(options, async (client) => {
      // Resolved before the source is touched: a missing destination leaves the message in place.
      const destinationPath = await resolveFolder(client, destinationFolder);

      await this.withReferencedMessage(client, reference, false, async () => {
        // The server answers a move of a UID that no longer exists as a success, so absence is
        // checked here.
        const present = await client.fetchOne(String(reference.uid), { uid: true }, { uid: true });
        if (!present) {
          throw messageNotFound();
        }

        const moved = await client.messageMove(String(reference.uid), destinationPath, {
          uid: true,
        });
        if (!moved) {
          // The library swallows a dropped connection and answers false.
          if (!client.usable) {
            throw providerUnavailableError();
          }
          throw unexpectedResponse('The server did not complete the move');
        }
      });
    });
  }

  async testConnection(connection: MailboxConnection, folders: string[]): Promise<void> {
    const options = await this.resolveClientOptions(connection);

    return this.withClient(options, async (client) => {
      const entries = await listFolders(client);
      for (const folder of folders) {
        if (resolveImapFolderPath(folder, entries) === null) {
          throw folderNotFound(folder);
        }
      }
    });
  }

  async ensureFolder(connection: MailboxConnection, folder: string): Promise<boolean> {
    const options = await this.resolveClientOptions(connection);

    return this.withClient(options, async (client) => {
      const entries = await listFolders(client);
      if (resolveImapFolderPath(folder, entries) !== null) {
        return false;
      }

      // The parent is resolved with the same rules as any folder; a single segment has no parent
      // to resolve, so it is never created.
      const segments = folder.split('/');
      const leaf = segments.pop() ?? '';
      const parentPath = segments.join('/');
      const parentServerPath = parentPath ? resolveImapFolderPath(parentPath, entries) : null;
      const delimiter = entries.find((entry) => entry.path === parentServerPath)?.delimiter;
      if (parentServerPath === null || !delimiter || leaf === '' || leaf.includes(delimiter)) {
        throw folderNotFound(folder);
      }

      const result = await client.mailboxCreate(`${parentServerPath}${delimiter}${leaf}`);
      // `{ created: false }` means the server says the folder exists although the resolver did not
      // find it, so the ingestion could not use it either: fail instead of reporting a creation.
      if (result?.created !== true) {
        throw folderNotFound(folder);
      }
      return true;
    });
  }

  /**
   * Turns the connection into login options before any client exists, so a bad secret never opens
   * a socket. A subclass overrides it to authenticate by another mechanism.
   */
  protected async resolveClientOptions(connection: MailboxConnection): Promise<ImapClientOptions> {
    const parsed = parseImapConnection(connection);
    return {
      host: parsed.host,
      port: parsed.port,
      secure: parsed.secure,
      auth: { user: parsed.username, pass: parsed.password },
    };
  }

  private async withClient<T>(
    options: ImapClientOptions,
    work: (client: ImapFlow) => Promise<T>,
  ): Promise<T> {
    const client = new ImapFlow({
      host: options.host,
      port: options.port,
      secure: options.secure,
      auth: options.auth,
      // STARTTLS must succeed when the connection does not start encrypted.
      doSTARTTLS: options.secure ? undefined : true,
      // imapflow derives the SNI name from the host itself, and leaves it out for an IP literal.
      tls: { rejectUnauthorized: true },
      logger: false,
      disableAutoIdle: true,
      connectionTimeout: CONNECTION_TIMEOUT_MS,
      greetingTimeout: GREETING_TIMEOUT_MS,
      socketTimeout: SOCKET_TIMEOUT_MS,
    });
    // An 'error' event without a listener throws. The failure of the awaited command already
    // rejects it, so the event carries nothing the call does not surface.
    client.on('error', () => undefined);

    try {
      await client.connect();
      return await work(client);
    } catch (error) {
      throw toMailboxReaderError(error);
    } finally {
      await closeClient(client);
    }
  }

  private async withMailbox<T>(
    client: ImapFlow,
    path: string,
    options: MailboxOpenOptions,
    work: (mailbox: MailboxObject) => Promise<T>,
  ): Promise<T> {
    let lock: Awaited<ReturnType<ImapFlow['getMailboxLock']>>;
    try {
      lock = await client.getMailboxLock(path, options.readOnly ? { readOnly: true } : undefined);
    } catch (error) {
      // The folder a reference names is gone: the message with it.
      throw options.fromReference && isServerRefusal(error) ? messageNotFound() : error;
    }

    try {
      const { mailbox } = client;
      if (!mailbox) {
        throw unexpectedResponse('The server did not report the opened folder');
      }
      return await work(mailbox);
    } finally {
      lock.release();
    }
  }

  // Opens the folder a reference names and proves the reference still points at the same folder
  // incarnation: a UIDVALIDITY that changed means the UIDs were reassigned.
  private withReferencedMessage<T>(
    client: ImapFlow,
    reference: ImapMessageReference,
    readOnly: boolean,
    work: () => Promise<T>,
  ): Promise<T> {
    return this.withMailbox(
      client,
      reference.path,
      { readOnly, fromReference: true },
      async (mailbox) => {
        if (mailbox.uidValidity !== reference.uidValidity) {
          throw messageNotFound();
        }
        return work();
      },
    );
  }
}
