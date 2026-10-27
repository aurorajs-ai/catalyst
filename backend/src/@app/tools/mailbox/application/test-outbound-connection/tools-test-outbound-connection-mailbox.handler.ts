/**
 * @aurora-catalyst-generated
 * @source cliter/tools/mailbox.aurora.yaml
 */
import {
  ToolsMailboxConnectionTestResult,
  ToolsMailboxOutboundStatusEnum,
  ToolsTestOutboundConnectionMailboxInput,
} from '@api/graphql.js';
import { ToolsTestOutboundConnectionMailboxDto } from '@api/tools/mailbox/index.js';
import { ToolsUpdateMailboxByIdService } from '@app/tools/mailbox/application/update/tools-update-mailbox-by-id.service.js';
import {
  ToolsMailboxMailerDisabledException,
  toolsMailboxBadRequest,
} from '@app/tools/mailbox/shared/functions/index.js';
import { ToolsMailboxSenderService } from '@app/tools/mailbox/shared/services/index.js';
import { MailboxReaderError } from '@aurora/modules/mailbox/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

// #region customizations
// Result code when the platform mailer is off: not a port code, because no port is reached.
const MAILER_DISABLED = 'MAILER_DISABLED';

// One address and nothing else: no list separator, angle bracket, quote or whitespace.
const SINGLE_ADDRESS_PATTERN = /^[^\s@,;<>"]+@[^\s@,;<>"]+$/;
// #endregion

@Injectable()
export class ToolsTestOutboundConnectionMailboxHandler {
  // #region customizations
  constructor(
    private readonly senderService: ToolsMailboxSenderService,
    private readonly updateByIdService: ToolsUpdateMailboxByIdService,
  ) {}
  // #endregion

  // No @ApplySchema on purpose: the payload is `{ id, recipient }`, not an aggregate, and the
  // status is written through the service, which a client payload never reaches.
  /**
   * @rule BR-TOOLS-MAILBOX-002
   */
  async main(
    payload: ToolsTestOutboundConnectionMailboxInput | ToolsTestOutboundConnectionMailboxDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailboxConnectionTestResult> {
    // #region customizations
    if (!SINGLE_ADDRESS_PATTERN.test(payload.recipient)) {
      throw toolsMailboxBadRequest(
        'tools.error.mailboxInvalidRecipient',
        'The recipient must be one valid e-mail address',
        {},
      );
    }

    try {
      await this.senderService.send(payload.id, {
        to: payload.recipient,
        subject: 'Mailbox connection test',
        text: 'This message confirms that this mailbox can send e-mail from the platform.',
        html: '<p>This message confirms that this mailbox can send e-mail from the platform.</p>',
      });
    } catch (error) {
      // The platform mailer being off is a state of the installation, not of the mailbox: the
      // answer says so and the status stays as it was.
      if (error instanceof ToolsMailboxMailerDisabledException) {
        return { success: false, errorCode: MAILER_DISABLED };
      }
      // A refused credential or an unreachable provider is the ANSWER of the test. Anything else
      // (an unknown mailbox, a bug) surfaces as itself.
      if (error instanceof MailboxReaderError) {
        await this.updateByIdService.main(
          { id: payload.id, outboundStatus: ToolsMailboxOutboundStatusEnum.CONNECTION_ERROR },
          constraint,
          handlerMeta,
        );
        return { success: false, errorCode: error.code };
      }
      throw error;
    }

    await this.updateByIdService.main(
      { id: payload.id, outboundStatus: ToolsMailboxOutboundStatusEnum.VERIFIED },
      constraint,
      handlerMeta,
    );

    return { success: true };
    // #endregion
  }
}
