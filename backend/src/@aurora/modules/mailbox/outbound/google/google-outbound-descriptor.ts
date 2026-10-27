import { parseGoogleConnection, parseGoogleSecret } from '../../google/google-connection.js';
import { googleInboundDescriptor } from '../../google/google-descriptor.js';
import { MailboxOutboundDescriptor } from '../../mailbox-reader.types.js';

// Fixed adapter constants: the secret can never change them.
const GMAIL_SMTP_HOST = 'smtp.gmail.com';
const GMAIL_SMTP_PORT = 465;

export const googleOutboundDescriptor: MailboxOutboundDescriptor = {
  // The outbound secret IS the inbound one: the same service account, delegated for the address.
  parse: (secret) => {
    parseGoogleSecret(secret);
  },
  template: googleInboundDescriptor.template,
  createTransport: (connection) => {
    const parsed = parseGoogleConnection(connection);

    return {
      host: GMAIL_SMTP_HOST,
      port: GMAIL_SMTP_PORT,
      secure: true,
      // Nodemailer mints and refreshes the service-account token itself; there is no password.
      auth: {
        type: 'OAuth2',
        user: parsed.address,
        serviceClient: parsed.clientEmail,
        privateKey: parsed.privateKey,
      },
      tls: { rejectUnauthorized: true },
      logger: false,
      debug: false,
    };
  },
};
