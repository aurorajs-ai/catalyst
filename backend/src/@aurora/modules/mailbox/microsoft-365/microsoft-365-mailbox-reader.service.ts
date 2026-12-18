import { Injectable } from '@nestjs/common';

import {
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  MailboxReaderErrorCode,
} from '../mailbox-reader.error.js';
import { MailboxReaderService } from '../mailbox-reader.service.js';
import {
  MAILBOX_INBOX_FOLDER,
  MailboxAttachment,
  MailboxConnection,
  MailboxMessage,
} from '../mailbox-reader.types.js';
import { Microsoft365Connection, parseMicrosoft365Connection } from './microsoft-365-connection.js';
import { Microsoft365TokenCache } from './microsoft-365-token-cache.js';
import {
  discardMicrosoftBody,
  MicrosoftRequest,
  readMicrosoftBody,
  sendMicrosoftRequest,
} from './microsoft-graph-request.js';
import { GraphAttachment, GraphFolder, GraphMessage, GraphPage } from './microsoft-graph.types.js';

const GRAPH_BASE_URL = 'https://graph.microsoft.com/v1.0';
const FILE_ATTACHMENT_TYPE = '#microsoft.graph.fileAttachment';
const MESSAGE_PAGE_SIZE = 50;

type GraphRequest = Pick<MicrosoftRequest, 'url' | 'method' | 'body' | 'notFoundCode'> & {
  contentType?: string;
  // The raw attachment download returns bytes, so it must not ask for JSON.
  accept?: string;
};

function unexpectedResponse(message: string): MailboxReaderError {
  return new MailboxReaderError(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE, message);
}

function folderNotFound(path: string): MailboxReaderError {
  return new MailboxReaderError(
    MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
    `The folder "${path}" does not exist in the mailbox`,
  );
}

function hasCode(error: unknown, code: MailboxReaderErrorCode): boolean {
  return error instanceof MailboxReaderError && error.code === code;
}

/**
 * Microsoft 365 adapter of the mailbox port: Microsoft Graph over the `fetch` it is built with, app-only
 * OAuth2 client credentials. The token cache lives on the instance, so the provider must stay a
 * singleton. It logs nothing: logging is the consumer's decision.
 */
@Injectable()
export class Microsoft365MailboxReaderService extends MailboxReaderService {
  private readonly tokenCache: Microsoft365TokenCache;

  constructor(private readonly fetchImpl: typeof fetch) {
    super();
    this.tokenCache = new Microsoft365TokenCache(fetchImpl);
  }

  async listMessages(connection: MailboxConnection, folder: string): Promise<MailboxMessage[]> {
    const parsed = parseMicrosoft365Connection(connection);
    const folderId = await this.resolveFolderId(parsed, folder);

    const select = 'id,internetMessageId,subject,from,receivedDateTime';
    const orderBy = encodeURIComponent('receivedDateTime asc');
    const graphMessages = await this.fetchAllPages<GraphMessage>(parsed, {
      url:
        `${this.mailboxUrl(parsed)}/mailFolders/${encodeURIComponent(folderId)}/messages` +
        `?$select=${select}&$orderby=${orderBy}&$top=${MESSAGE_PAGE_SIZE}`,
      notFoundCode: MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
    });

    const messages: MailboxMessage[] = [];
    for (const graphMessage of graphMessages) {
      // Sequential on purpose: bounded by the pending messages of one run, and gentle on throttling.
      // Every message is asked: Graph's `hasAttachments` leaves inline attachments out.
      let attachments: MailboxAttachment[];
      try {
        attachments = await this.listAttachments(parsed, graphMessage.id);
      } catch (error) {
        // A person moved it after the folder page was read: it is no longer pending.
        if (hasCode(error, MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND)) {
          continue;
        }
        throw error;
      }
      messages.push(this.toMessage(graphMessage, attachments));
    }
    return messages;
  }

  async getAttachmentContent(
    connection: MailboxConnection,
    messageRef: string,
    attachmentRef: string,
  ): Promise<Buffer> {
    const parsed = parseMicrosoft365Connection(connection);
    const response = await this.sendGraph(parsed, {
      url:
        `${this.mailboxUrl(parsed)}/messages/${encodeURIComponent(messageRef)}` +
        `/attachments/${encodeURIComponent(attachmentRef)}/$value`,
      accept: '*/*',
      notFoundCode: MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND,
    });
    return Buffer.from(await readMicrosoftBody(() => response.arrayBuffer()));
  }

  async moveMessage(
    connection: MailboxConnection,
    messageRef: string,
    destinationFolder: string,
  ): Promise<void> {
    const parsed = parseMicrosoft365Connection(connection);
    const destinationId = await this.resolveFolderId(parsed, destinationFolder);

    const response = await this.sendGraph(parsed, {
      url: `${this.mailboxUrl(parsed)}/messages/${encodeURIComponent(messageRef)}/move`,
      method: 'POST',
      contentType: 'application/json',
      body: JSON.stringify({ destinationId }),
      notFoundCode: MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND,
    });
    // The 201 echoes the moved message, which the port does not return.
    await discardMicrosoftBody(response);
  }

  async testConnection(connection: MailboxConnection, folders: string[]): Promise<void> {
    const parsed = parseMicrosoft365Connection(connection);
    // Resolving the inbox proves token and mailbox access even when the caller names no folder.
    await this.resolveFolderId(parsed, MAILBOX_INBOX_FOLDER);
    for (const folder of folders) {
      await this.resolveFolderId(parsed, folder);
    }
  }

  async ensureFolder(connection: MailboxConnection, folder: string): Promise<boolean> {
    const parsed = parseMicrosoft365Connection(connection);
    try {
      await this.resolveFolderId(parsed, folder);
      return false;
    } catch (error) {
      if (!hasCode(error, MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND)) {
        throw error;
      }
    }

    // A single segment has no parent to resolve, so it is never created.
    const segments = folder.split('/');
    const leaf = segments.pop() ?? '';
    if (segments.length === 0 || leaf === '') {
      throw folderNotFound(folder);
    }
    const parentId = await this.resolveFolderId(parsed, segments.join('/'));

    const response = await this.sendGraph(parsed, {
      url: `${this.mailboxUrl(parsed)}/mailFolders/${encodeURIComponent(parentId)}/childFolders`,
      method: 'POST',
      contentType: 'application/json',
      body: JSON.stringify({ displayName: leaf }),
      notFoundCode: MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
    });
    // The 201 echoes the created folder, which the port does not return.
    await discardMicrosoftBody(response);
    return true;
  }

  private mailboxUrl(connection: Microsoft365Connection): string {
    return `${GRAPH_BASE_URL}/users/${encodeURIComponent(connection.address)}`;
  }

  /**
   * Resolves a `/`-separated path of display names to a Graph folder id on every call: no cache,
   * so a renamed folder is never hidden. The `Inbox` first segment goes through the well-known
   * `inbox`, because the inbox display name is localized.
   */
  private async resolveFolderId(connection: Microsoft365Connection, path: string): Promise<string> {
    const segments = path.split('/');
    if (segments.some((segment) => segment === '')) {
      throw folderNotFound(path);
    }

    const [first, ...rest] = segments;
    let currentId: string;
    let remaining: string[];
    if (first.toLowerCase() === MAILBOX_INBOX_FOLDER.toLowerCase()) {
      const inbox = await this.fetchJson<GraphFolder>(connection, {
        url: `${this.mailboxUrl(connection)}/mailFolders/inbox?$select=id`,
        notFoundCode: MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
      });
      currentId = this.readFolderId(inbox);
      remaining = rest;
    } else {
      currentId = 'msgfolderroot';
      remaining = segments;
    }

    for (const segment of remaining) {
      currentId = await this.findChildFolderId(connection, currentId, segment, path);
    }
    return currentId;
  }

  private async findChildFolderId(
    connection: Microsoft365Connection,
    parentId: string,
    displayName: string,
    fullPath: string,
  ): Promise<string> {
    const literal = displayName.replaceAll("'", "''");
    const filter = encodeURIComponent(`displayName eq '${literal}'`);
    const page = await this.fetchJson<GraphPage<GraphFolder>>(connection, {
      url:
        `${this.mailboxUrl(connection)}/mailFolders/${encodeURIComponent(parentId)}/childFolders` +
        `?$filter=${filter}&$select=id,displayName`,
      notFoundCode:
        parentId === 'msgfolderroot'
          ? MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE
          : MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
    });
    if (!Array.isArray(page.value)) {
      throw unexpectedResponse('Folder lookup answered without a value list');
    }
    // Sibling folders cannot share a display name, so the first match is the only match.
    const match = page.value[0];
    if (!match) {
      throw folderNotFound(fullPath);
    }
    return this.readFolderId(match);
  }

  private readFolderId(folder: GraphFolder): string {
    if (typeof folder?.id !== 'string' || folder.id === '') {
      throw unexpectedResponse('A folder answer carries no id');
    }
    return folder.id;
  }

  private async listAttachments(
    connection: Microsoft365Connection,
    messageId: string,
  ): Promise<MailboxAttachment[]> {
    const graphAttachments = await this.fetchAllPages<GraphAttachment>(connection, {
      // `$select` keeps `contentBytes` out of the listing: content is fetched on demand.
      url:
        `${this.mailboxUrl(connection)}/messages/${encodeURIComponent(messageId)}` +
        `/attachments?$select=id,name,contentType,size,isInline`,
      notFoundCode: MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND,
    });

    // Item (attached mail) and reference (cloud link) attachments are no file the consumer could store.
    return graphAttachments
      .filter((attachment) => attachment['@odata.type'] === FILE_ATTACHMENT_TYPE)
      .map((attachment) => ({
        attachmentRef: attachment.id,
        name: attachment.name ?? '',
        contentType: attachment.contentType ?? 'application/octet-stream',
        size: attachment.size ?? 0,
        isInline: attachment.isInline ?? false,
      }));
  }

  private toMessage(graphMessage: GraphMessage, attachments: MailboxAttachment[]): MailboxMessage {
    const receivedAt = new Date(graphMessage.receivedDateTime);
    if (
      typeof graphMessage.id !== 'string' ||
      typeof graphMessage.internetMessageId !== 'string' ||
      graphMessage.internetMessageId === '' ||
      Number.isNaN(receivedAt.getTime())
    ) {
      throw unexpectedResponse('A listed message lacks its id, Message-ID or received instant');
    }
    return {
      messageRef: graphMessage.id,
      internetMessageId: graphMessage.internetMessageId,
      subject: graphMessage.subject ?? '',
      from: graphMessage.from?.emailAddress?.address ?? null,
      receivedAt,
      attachments,
    };
  }

  private async fetchAllPages<T>(
    connection: Microsoft365Connection,
    first: GraphRequest,
  ): Promise<T[]> {
    const items: T[] = [];
    let url: string | undefined = first.url;
    while (url !== undefined) {
      const page: GraphPage<T> = await this.fetchJson<GraphPage<T>>(connection, { ...first, url });
      if (!Array.isArray(page.value)) {
        throw unexpectedResponse('A listing answered without a value list');
      }
      items.push(...page.value);
      // The request wrapper refuses a nextLink that leaves the Graph host before sending it.
      url = page['@odata.nextLink'];
    }
    return items;
  }

  private async fetchJson<T>(
    connection: Microsoft365Connection,
    request: GraphRequest,
  ): Promise<T> {
    const response = await this.sendGraph(connection, request);
    return readMicrosoftBody(() => response.json() as Promise<T>);
  }

  // A 401 from Graph may only mean the cached token went stale: evict it and retry once with a
  // fresh one; a second 401 is a real INVALID_CREDENTIALS. A rejection by the token endpoint itself
  // is not retried: the token is requested outside the try.
  private async sendGraph(
    connection: Microsoft365Connection,
    request: GraphRequest,
  ): Promise<Response> {
    const send = (token: string): Promise<Response> =>
      sendMicrosoftRequest(this.fetchImpl, {
        url: request.url,
        method: request.method,
        body: request.body,
        notFoundCode: request.notFoundCode,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: request.accept ?? 'application/json',
          ...(request.contentType ? { 'Content-Type': request.contentType } : {}),
        },
      });

    const token = await this.tokenCache.getToken(connection);
    try {
      return await send(token);
    } catch (error) {
      if (!hasCode(error, MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS)) {
        throw error;
      }
      this.tokenCache.evict(connection);
      return send(await this.tokenCache.getToken(connection));
    }
  }
}
