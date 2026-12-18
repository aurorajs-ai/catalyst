import { Injectable } from '@nestjs/common';

import {
  ImapClientOptions,
  ImapMailboxReaderService,
} from '../imap/imap-mailbox-reader.service.js';
import { MailboxConnection } from '../mailbox-reader.types.js';
import { parseGoogleConnection } from './google-connection.js';
import { GoogleTokenCache } from './google-token-cache.js';

// Fixed adapter constants: the secret can never change them.
const GMAIL_IMAP_HOST = 'imap.gmail.com';
const GMAIL_IMAP_PORT = 993;

/**
 * Gmail through the IMAP adapter: same listing, parts, folders, moves and error mapping (a Gmail
 * label acts as a folder), with a service-account access token as the XOAUTH2 credential instead
 * of a password. The token is minted before any client exists, so a refused assertion opens no
 * IMAP connection.
 */
@Injectable()
export class GoogleMailboxReaderService extends ImapMailboxReaderService {
  private readonly tokens: GoogleTokenCache;

  constructor(fetchImpl: typeof fetch) {
    super();
    this.tokens = new GoogleTokenCache(fetchImpl);
  }

  protected override async resolveClientOptions(
    connection: MailboxConnection,
  ): Promise<ImapClientOptions> {
    const parsed = parseGoogleConnection(connection);
    const accessToken = await this.tokens.getToken(parsed);

    return {
      host: GMAIL_IMAP_HOST,
      port: GMAIL_IMAP_PORT,
      secure: true,
      auth: { user: parsed.address, accessToken },
    };
  }
}
