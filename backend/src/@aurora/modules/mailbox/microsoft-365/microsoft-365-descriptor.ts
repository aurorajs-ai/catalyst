import { MailboxInboundSecretDescriptor } from '../mailbox-reader.types.js';
import { parseMicrosoft365Secret } from './microsoft-365-connection.js';

const TEMPLATE = {
  tenantId: '',
  clientId: '',
  clientSecret: '',
};

export const microsoft365InboundDescriptor: MailboxInboundSecretDescriptor = {
  parse: (secret) => {
    parseMicrosoft365Secret(secret);
  },
  template: JSON.stringify(TEMPLATE, null, 2),
};
