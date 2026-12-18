// PUBLIC SUB-BARREL: the descriptor factory, and only it (HR-BARRELS-004). Importable ONLY from
// `@config/mailbox` (the composition point) and this adapter's own specs. No nodemailer or Graph
// type is ever exported.
export { createMicrosoft365OutboundDescriptor } from './microsoft-365-outbound-descriptor.js';
