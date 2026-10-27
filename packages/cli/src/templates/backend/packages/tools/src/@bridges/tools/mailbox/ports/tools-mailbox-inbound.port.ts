import type { MailboxConnection } from '@aurora/modules/mailbox/index.js';

/**
 * What a consumer learns about an inbound mailbox: a connection ready to hand to the mailbox
 * reading port, or the reason it is not usable. There is no "not found" result: an unknown id is a
 * caller bug and the port rejects with `tools.error.mailboxNotFound`.
 */
export type ToolsMailboxInboundResolution =
  | {
      status: 'READY';
      // The decrypted secret travels inside: the consumer only passes it to `MailboxReaderService`
      // and never logs, persists or returns it.
      connection: MailboxConnection;
      inboundStatus: 'CONFIGURED' | 'VERIFIED';
    }
  | { status: 'NOT_CONFIGURED' }
  | { status: 'CONNECTION_ERROR' }
  | { status: 'UNDECRYPTABLE' };

/**
 * Port contract of the `tools/mailbox` inbound capability, in supplier territory: any bounded
 * context resolves a catalog mailbox by id (platform-capability variant of HR-BRIDGES-003).
 */
export interface IToolsMailboxInbound {
  resolveConnection(mailboxId: string): Promise<ToolsMailboxInboundResolution>;

  /**
   * Reports that the provider rejected the mailbox's inbound credentials. Sets the inbound status
   * to CONNECTION_ERROR and answers whether THIS call made the transition, so that among
   * concurrent reports exactly one gets `true`.
   */
  reportCredentialsRejected(mailboxId: string): Promise<boolean>;
}
