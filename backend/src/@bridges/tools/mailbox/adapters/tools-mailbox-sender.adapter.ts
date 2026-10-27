import { ToolsMailboxSenderService } from '@app/tools/mailbox/shared/services/index.js';
import { Injectable } from '@nestjs/common';
import type { IToolsMailboxSender, ToolsMailboxOutgoingMail } from '../ports/index.js';

/**
 * ToolsMailboxSenderAdapter
 *
 * Supplier-side adapter for the `tools/mailbox` outbound port. Registered in `ToolsModule`
 * (zero-leak variant) — not in `BridgesModule`. Pure delegation: the transport, the secret and the
 * sender address all stay inside `ToolsMailboxSenderService`.
 *
 * @rule BR-TOOLS-MAILBOX-003
 */
@Injectable()
export class ToolsMailboxSenderAdapter implements IToolsMailboxSender {
  constructor(private readonly senderService: ToolsMailboxSenderService) {}

  async send(mailboxId: string, mail: ToolsMailboxOutgoingMail): Promise<void> {
    // Field by field: a `from` smuggled into `mail` never reaches the service.
    await this.senderService.send(mailboxId, {
      to: mail.to,
      cc: mail.cc,
      bcc: mail.bcc,
      replyTo: mail.replyTo,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      attachments: mail.attachments,
    });
  }
}
