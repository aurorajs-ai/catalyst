import { MailboxOutboundDescriptor } from '../../mailbox-reader.types.js';
import { parseSmtpConnection, parseSmtpSecret } from './smtp-connection.js';

const TEMPLATE = {
  host: '',
  port: 465,
  secure: true,
  username: '',
  password: '',
};

export const smtpOutboundDescriptor: MailboxOutboundDescriptor = {
  parse: (secret) => {
    parseSmtpSecret(secret);
  },
  template: JSON.stringify(TEMPLATE, null, 2),
  createTransport: (connection) => {
    const parsed = parseSmtpConnection(connection);

    return {
      host: parsed.host,
      port: parsed.port,
      secure: parsed.secure,
      // Without implicit TLS the STARTTLS upgrade must succeed before credentials are sent.
      requireTLS: !parsed.secure,
      auth: { user: parsed.username, pass: parsed.password },
      tls: { rejectUnauthorized: true },
      // The library's own logging could write commands and credentials.
      logger: false,
      debug: false,
    };
  },
};
