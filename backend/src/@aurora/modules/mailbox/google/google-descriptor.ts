import { MailboxInboundSecretDescriptor } from '../mailbox-reader.types.js';
import { parseGoogleSecret } from './google-connection.js';

const TEMPLATE = {
  clientEmail: '',
  privateKey: '',
};

export const googleInboundDescriptor: MailboxInboundSecretDescriptor = {
  parse: (secret) => {
    parseGoogleSecret(secret);
  },
  template: JSON.stringify(TEMPLATE, null, 2),
};
