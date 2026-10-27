// PUBLIC SUB-BARREL: the adapter, and only the adapter (HR-BARRELS-004). Importable ONLY from
// `@config/mailbox` (the composition point) and this adapter's own specs — never from `@app/<bc>/**`
// or from the top-level `@aurora/modules/mailbox` barrel, which would defeat the isolation this
// sub-barrel exists to enforce. Graph response shapes stay internal and are never exported.
export { microsoft365InboundDescriptor } from './microsoft-365-descriptor.js';
export { Microsoft365MailboxReaderService } from './microsoft-365-mailbox-reader.service.js';
