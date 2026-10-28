import {
  ToolsDrizzleMailboxRepository,
  ToolsFindMailboxByIdService,
} from '@app/tools/mailbox/index.js';
import { toolsMailboxNotFound } from '@app/tools/mailbox/shared/functions/index.js';
import type { MailboxProvider } from '@aurora/modules/mailbox/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { IToolsMailboxInbound, ToolsMailboxInboundResolution } from '../ports/index.js';

/**
 * ToolsMailboxInboundAdapter
 *
 * Supplier-side adapter for the `tools/mailbox` inbound port. Registered in `ToolsModule`
 * (zero-leak variant) — not in `BridgesModule`.
 *
 * The record is read through the SERVICE, never a handler: a handler's `@Format` would mask the
 * secret. The decrypted secret leaves `tools` only inside a READY resolution, and only for the
 * consumer to hand to `MailboxReaderService`.
 *
 * @rule BR-TOOLS-MAILBOX-001
 */
@Injectable()
export class ToolsMailboxInboundAdapter implements IToolsMailboxInbound {
  constructor(
    private readonly findByIdService: ToolsFindMailboxByIdService,
    private readonly repository: ToolsDrizzleMailboxRepository,
  ) {}

  /**
   * Answers CONNECTION_ERROR without the secret while the inbound direction is failing.
   *
   * @rule BR-TOOLS-MAILBOX-002
   */
  async resolveConnection(mailboxId: string): Promise<ToolsMailboxInboundResolution> {
    const mailbox = await this.findByIdService.main(mailboxId);

    // An unknown id is a caller bug (a consumer's foreign key guarantees the row): a visible
    // error, not a result a consumer would branch on and skip.
    if (!mailbox) throw toolsMailboxNotFound(mailboxId);

    if (!mailbox.inboundProvider || !mailbox.inboundSecret) return { status: 'NOT_CONFIGURED' };

    if (mailbox.inboundStatus === 'CONNECTION_ERROR') return { status: 'CONNECTION_ERROR' };

    let secret: string | null;
    try {
      secret = Crypt.decryptWithAuroraPrivateKey(mailbox.inboundSecret);
    } catch {
      secret = null;
    }

    if (secret === null) return { status: 'UNDECRYPTABLE' };

    return {
      status: 'READY',
      connection: {
        address: mailbox.address,
        provider: mailbox.inboundProvider as MailboxProvider,
        secret,
      },
      inboundStatus: mailbox.inboundStatus === 'VERIFIED' ? 'VERIFIED' : 'CONFIGURED',
    };
  }

  /**
   * Answers `true` only to the call whose conditional update made the CONNECTION_ERROR transition.
   *
   * @rule BR-TOOLS-MAILBOX-002
   */
  async reportCredentialsRejected(mailboxId: string): Promise<boolean> {
    const mailbox = await this.findByIdService.main(mailboxId);

    if (!mailbox) throw toolsMailboxNotFound(mailboxId);

    return await this.repository.markInboundCredentialsRejected(mailboxId);
  }
}
