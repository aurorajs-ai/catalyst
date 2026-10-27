import { MailboxInboundSecretDescriptor } from '../mailbox-reader.types.js';
import { parseImapSecret } from './imap-connection.js';

const TEMPLATE = {
  host: '',
  port: 993,
  secure: true,
  username: '',
  password: '',
};

export const imapInboundDescriptor: MailboxInboundSecretDescriptor = {
  parse: (secret) => {
    parseImapSecret(secret);
  },
  template: JSON.stringify(TEMPLATE, null, 2),
};
