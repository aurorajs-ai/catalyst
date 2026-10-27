import { MailboxOutboundDescriptor } from '../../mailbox-reader.types.js';
import {
  parseMicrosoft365Connection,
  parseMicrosoft365Secret,
} from '../../microsoft-365/microsoft-365-connection.js';
import { microsoft365InboundDescriptor } from '../../microsoft-365/microsoft-365-descriptor.js';
import { Microsoft365TokenCache } from '../../microsoft-365/microsoft-365-token-cache.js';
import { Microsoft365GraphTransport } from './microsoft-365-transport.js';

// One cache for every mailbox sending through Graph: its key already separates tenant, client and
// secret.
const tokens = new Microsoft365TokenCache();

export const microsoft365OutboundDescriptor: MailboxOutboundDescriptor = {
  // The outbound secret IS the inbound one, so its parser and template are reused as they are.
  parse: (secret) => {
    parseMicrosoft365Secret(secret);
  },
  template: microsoft365InboundDescriptor.template,
  createTransport: (connection) =>
    new Microsoft365GraphTransport(parseMicrosoft365Connection(connection), tokens),
};
