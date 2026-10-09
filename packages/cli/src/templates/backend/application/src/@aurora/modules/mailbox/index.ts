// PUBLIC surface of the mailbox reading port. Deliberately does NOT re-export any adapter
// sub-barrel: an adapter is reachable only through its own explicit sub-import, from
// `@config/mailbox` and its own specs (HR-BARRELS-004). The isolation spec keeps provider names
// out of every file in this folder, so this comment cannot name one.
export * from './mailbox-reader.error.js';
export * from './mailbox-reader.service.js';
export * from './mailbox-reader.types.js';
