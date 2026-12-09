/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import {
  ToolsMailboxConnectionTestResult,
  ToolsTestUnsavedInboundConnectionMailboxInput,
} from '@api/graphql.js';
import { ToolsTestUnsavedInboundConnectionMailboxDto } from '@api/tools/mailbox/index.js';
import {
  TOOLS_MAILBOX_DIRECTION,
  toolsMailboxAssertSingleAddress,
  toolsMailboxParseSecret,
} from '@app/tools/mailbox/shared/functions/index.js';
import {
  MAILBOX_INBOX_FOLDER,
  MailboxCatalogProviders,
  MailboxReaderError,
  MailboxReaderService,
  type MailboxProvider,
} from '@aurora/modules/mailbox/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsTestUnsavedInboundConnectionMailboxHandler {
  // #region customizations
  // No find or update service is injected on purpose, so this handler cannot read or write a
  // mailbox row.
  constructor(
    private readonly mailboxProviders: MailboxCatalogProviders,
    private readonly mailboxReader: MailboxReaderService,
  ) {}
  // #endregion

  // No @ApplySchema on purpose: it would ENCRYPT the plaintext `secret` before `main()` runs (the
  // payload names coincide with aggregate fields), and the descriptor needs the plaintext. There is
  // no record to validate against either.
  /**
   * @rule BR-TOOLS-MAILBOX-001
   * @rule BR-TOOLS-MAILBOX-006
   */
  async main(
    payload:
      ToolsTestUnsavedInboundConnectionMailboxInput | ToolsTestUnsavedInboundConnectionMailboxDto,
    _constraint?: QueryStatement,
    _handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailboxConnectionTestResult> {
    // #region customizations
    // Validate before anything else, exactly as a save would: nothing is contacted on a bad input.
    toolsMailboxAssertSingleAddress(payload.address, 'address');
    toolsMailboxParseSecret(
      this.mailboxProviders,
      TOOLS_MAILBOX_DIRECTION.INBOUND,
      payload.provider,
      payload.secret,
    );

    try {
      await this.mailboxReader.testConnection(
        {
          address: payload.address,
          provider: payload.provider as MailboxProvider,
          secret: payload.secret,
        },
        [MAILBOX_INBOX_FOLDER],
      );
    } catch (error) {
      // A refused credential, an unreachable mailbox or a missing folder is the ANSWER of the
      // test. Anything else is a bug and surfaces as one. Nothing is recorded.
      if (error instanceof MailboxReaderError) return { success: false, errorCode: error.code };
      throw error;
    }

    return { success: true };
    // #endregion
  }
}
