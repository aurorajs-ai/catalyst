/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import {
  ToolsMailboxConnectionTestResult,
  ToolsTestUnsavedOutboundConnectionMailboxInput,
} from '@api/graphql.js';
import { ToolsTestUnsavedOutboundConnectionMailboxDto } from '@api/tools/mailbox/index.js';
import {
  TOOLS_MAILBOX_DIRECTION,
  ToolsMailboxMailerDisabledException,
  toolsMailboxAssertSingleAddress,
  toolsMailboxParseSecret,
} from '@app/tools/mailbox/shared/functions/index.js';
import { ToolsMailboxSenderService } from '@app/tools/mailbox/shared/services/index.js';
import {
  MailboxCatalogProviders,
  MailboxReaderError,
  type MailboxOutboundProvider,
} from '@aurora/modules/mailbox/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

// #region customizations
// Result code when the platform mailer is off: not a port code, because no port is reached.
const MAILER_DISABLED = 'MAILER_DISABLED';
// #endregion

@Injectable()
export class ToolsTestUnsavedOutboundConnectionMailboxHandler {
  // #region customizations
  // No find or update service is injected on purpose, so this handler cannot read or write a
  // mailbox row.
  constructor(
    private readonly mailboxProviders: MailboxCatalogProviders,
    private readonly senderService: ToolsMailboxSenderService,
  ) {}
  // #endregion

  // No @ApplySchema on purpose: it would ENCRYPT the plaintext `secret` before `main()` runs (the
  // payload names coincide with aggregate fields), and the descriptor needs the plaintext. There is
  // no record to validate against either.
  /**
   * @rule BR-TOOLS-MAILBOX-001
   * @rule BR-TOOLS-MAILBOX-004
   * @rule BR-TOOLS-MAILBOX-006
   */
  async main(
    payload:
      ToolsTestUnsavedOutboundConnectionMailboxInput | ToolsTestUnsavedOutboundConnectionMailboxDto,
    _constraint?: QueryStatement,
    _handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailboxConnectionTestResult> {
    // #region customizations
    // Validate before anything else, exactly as a save would: nothing is sent on a bad input.
    toolsMailboxAssertSingleAddress(payload.address, 'address');
    toolsMailboxAssertSingleAddress(payload.recipient, 'recipient');
    toolsMailboxParseSecret(
      this.mailboxProviders,
      TOOLS_MAILBOX_DIRECTION.OUTBOUND,
      payload.provider,
      payload.secret,
    );

    try {
      await this.senderService.sendUnsaved(
        {
          address: payload.address,
          provider: payload.provider as MailboxOutboundProvider,
          secret: payload.secret,
        },
        {
          to: payload.recipient,
          subject: 'Mailbox connection test',
          text: 'This message confirms that this mailbox can send e-mail from the platform.',
          html: '<p>This message confirms that this mailbox can send e-mail from the platform.</p>',
        },
      );
    } catch (error) {
      // The platform mailer being off is a state of the installation, not of the credential.
      if (error instanceof ToolsMailboxMailerDisabledException) {
        return { success: false, errorCode: MAILER_DISABLED };
      }
      // A refused credential or an unreachable provider is the ANSWER of the test. Anything else
      // (a bug) surfaces as itself. Nothing is recorded.
      if (error instanceof MailboxReaderError) return { success: false, errorCode: error.code };
      throw error;
    }

    return { success: true };
    // #endregion
  }
}
