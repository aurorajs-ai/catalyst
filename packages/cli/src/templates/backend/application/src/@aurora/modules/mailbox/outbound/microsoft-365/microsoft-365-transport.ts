import type { SentMessageInfo, Transport, TransportCallback } from 'nodemailer';

import { Microsoft365Connection } from '../../microsoft-365/microsoft-365-connection.js';
import { Microsoft365TokenCache } from '../../microsoft-365/microsoft-365-token-cache.js';
import {
  discardMicrosoftBody,
  sendMicrosoftRequest,
} from '../../microsoft-365/microsoft-graph-request.js';

type TransportMail = Parameters<Transport['send']>[0];

/**
 * Nodemailer transport that submits the fully composed MIME message through Graph's send-mail
 * operation, so bodies and attachments follow one path with no JSON re-mapping. The request goes
 * through the shared Graph door: a POST is retried only when Graph answers 429, so a 503 or a
 * dropped connection never sends the e-mail twice. Nothing of the request is logged.
 */
export class Microsoft365GraphTransport implements Transport {
  readonly name = 'microsoft-365-graph';
  readonly version = '1.0.0';

  constructor(
    private readonly connection: Microsoft365Connection,
    private readonly tokens: Microsoft365TokenCache,
    private readonly fetchImpl: typeof fetch,
  ) {}

  send(mail: TransportMail, callback: TransportCallback<SentMessageInfo>): void {
    this.submit(mail).then(
      (info) => callback(null, info),
      (error: Error) => callback(error),
    );
  }

  private async submit(mail: TransportMail): Promise<SentMessageInfo> {
    // Nodemailer drops Bcc from the generated headers by default, and Graph takes the recipients
    // of a MIME submission from them.
    mail.message.keepBcc = true;
    const mime = await new Promise<Buffer>((resolve, reject) => {
      mail.message.build((error, content) => (error ? reject(error) : resolve(content)));
    });
    const accessToken = await this.tokens.getToken(this.connection);

    const response = await sendMicrosoftRequest(this.fetchImpl, {
      url: `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(this.connection.address)}/sendMail`,
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'text/plain' },
      body: mime.toString('base64'),
    });
    // The answer is an empty 202; the pooled connection is freed without reading it.
    await discardMicrosoftBody(response);

    return {
      envelope: mail.message.getEnvelope(),
      messageId: mail.message.messageId(),
      response: 'Accepted by Microsoft Graph',
    };
  }
}
