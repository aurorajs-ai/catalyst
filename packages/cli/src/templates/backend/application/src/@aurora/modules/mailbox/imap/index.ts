// PUBLIC SUB-BARREL: the adapter, and only the adapter (HR-BARRELS-004). Importable ONLY from
// `@config/mailbox` (the composition point) and this adapter's own specs — never from `@app/<bc>/**`
// or from the top-level `@aurora/modules/mailbox` barrel, which would defeat the isolation this
// sub-barrel exists to enforce. No `imapflow` type is ever exported.
export { imapInboundDescriptor } from './imap-descriptor.js';
export { ImapMailboxReaderService } from './imap-mailbox-reader.service.js';
