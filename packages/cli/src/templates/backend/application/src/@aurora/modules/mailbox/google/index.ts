// PUBLIC SUB-BARREL: the adapter and its descriptor, nothing else (HR-BARRELS-004). Importable ONLY
// from `@config/mailbox` (the composition point) and this adapter's own specs — never from
// `@app/<bc>/**` or from the top-level `@aurora/modules/mailbox` barrel. No `imapflow` type is ever
// exported.
export { googleInboundDescriptor } from './google-descriptor.js';
export { GoogleMailboxReaderService } from './google-mailbox-reader.service.js';
