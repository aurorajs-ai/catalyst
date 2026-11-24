/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import {
  ToolsMailboxConnectionTestResult,
  ToolsMailboxInboundStatusEnum,
  ToolsTestInboundConnectionMailboxInput,
} from '@api/graphql.js';
import { ToolsTestInboundConnectionMailboxDto } from '@api/tools/mailbox/index.js';
import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import { ToolsUpdateMailboxByIdService } from '@app/tools/mailbox/application/update/tools-update-mailbox-by-id.service.js';
import {
  TOOLS_MAILBOX_DIRECTION,
  toolsMailboxDirectionNotConfigured,
  toolsMailboxNotFound,
} from '@app/tools/mailbox/shared/functions/index.js';
import {
  MAILBOX_INBOX_FOLDER,
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  MailboxReaderService,
  type MailboxProvider,
} from '@aurora/modules/mailbox/index.js';
import { Crypt, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsTestInboundConnectionMailboxHandler {
  // #region customizations
  constructor(
    private readonly findByIdService: ToolsFindMailboxByIdService,
    private readonly updateByIdService: ToolsUpdateMailboxByIdService,
    private readonly mailboxReader: MailboxReaderService,
  ) {}
  // #endregion

  // No @ApplySchema on purpose: only `payload.id` is read, and the decorator would reject a status
  // this handler writes through the service, not through the payload.
  /**
   * @rule BR-TOOLS-MAILBOX-002
   */
  async main(
    payload: ToolsTestInboundConnectionMailboxInput | ToolsTestInboundConnectionMailboxDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailboxConnectionTestResult> {
    // #region customizations
    // The PERSISTED record, read through the service (a handler's @Format would mask the secret).
    const mailbox = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!mailbox) throw toolsMailboxNotFound(payload.id);

    if (!mailbox.inboundProvider || !mailbox.inboundSecret) {
      throw toolsMailboxDirectionNotConfigured(TOOLS_MAILBOX_DIRECTION.INBOUND);
    }

    let secret: string | null;
    try {
      secret = Crypt.decryptWithAuroraPrivateKey(mailbox.inboundSecret);
    } catch {
      secret = null;
    }

    // A secret this server cannot decrypt cannot work: the port is never called.
    if (secret === null) {
      return await this.record(
        payload.id,
        ToolsMailboxInboundStatusEnum.CONNECTION_ERROR,
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
        constraint,
        handlerMeta,
      );
    }

    try {
      await this.mailboxReader.testConnection(
        {
          address: mailbox.address,
          provider: mailbox.inboundProvider as MailboxProvider,
          secret,
        },
        [MAILBOX_INBOX_FOLDER],
      );
    } catch (error) {
      // A refused credential, an unreachable mailbox or a missing folder is the ANSWER of the
      // test. Anything else is a bug and surfaces as one.
      if (error instanceof MailboxReaderError) {
        return await this.record(
          payload.id,
          ToolsMailboxInboundStatusEnum.CONNECTION_ERROR,
          error.code,
          constraint,
          handlerMeta,
        );
      }
      throw error;
    }

    return await this.record(
      payload.id,
      ToolsMailboxInboundStatusEnum.VERIFIED,
      null,
      constraint,
      handlerMeta,
    );
    // #endregion
  }

  // #region customizations
  // The status is server-maintained: written through the service, which a client payload never reaches.
  /**
   * @rule BR-TOOLS-MAILBOX-002
   */
  private async record(
    id: string,
    inboundStatus: ToolsMailboxInboundStatusEnum,
    errorCode: string | null,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailboxConnectionTestResult> {
    await this.updateByIdService.main({ id, inboundStatus }, constraint, handlerMeta);

    return errorCode === null ? { success: true } : { success: false, errorCode };
  }
  // #endregion
}
