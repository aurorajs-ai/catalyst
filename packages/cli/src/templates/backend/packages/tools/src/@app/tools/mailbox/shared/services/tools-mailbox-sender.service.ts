import { createHash, randomUUID } from 'node:crypto';

import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import {
  MAILBOX_READER_ERROR_CODE,
  MailboxCatalogProviders,
  MailboxReaderError,
  type MailboxOutboundConnection,
  type MailboxOutboundProvider,
} from '@aurora/modules/mailbox/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import type { ToolsMailboxOutgoingMail } from '@bridges/tools/mailbox/index.js';
import { MailerError, MailerService } from '@nestjs-modules/mailer';
import { Injectable, Optional } from '@nestjs/common';

import {
  TOOLS_MAILBOX_DIRECTION,
  ToolsMailboxMailerDisabledException,
  toolsMailboxDirectionNotConfigured,
  toolsMailboxNotFound,
} from '../functions/index.js';

/**
 * The single sender of the `tools/mailbox` catalog, used by the outbound test handler and the
 * sender adapter. It registers ONE transporter per mailbox in the platform mailer, named
 * `tools-mailbox-<id>`, and rebuilds it when the stored provider, address or ciphertext changed. The row
 * is read on every send, so a credential change made in another process is picked up on that
 * process's next send without any invalidation channel.
 *
 * The secret is decrypted here and handed only to the descriptor; it never leaves `tools`.
 *
 * @rule BR-TOOLS-MAILBOX-001
 */
@Injectable()
export class ToolsMailboxSenderService {
  // Transporter name -> fingerprint of the provider, address and ciphertext it was built from.
  private readonly fingerprints = new Map<string, string>();

  constructor(
    private readonly findByIdService: ToolsFindMailboxByIdService,
    private readonly mailboxProviders: MailboxCatalogProviders,
    // Absent when MAILER_ENABLED is not 'true': the platform still boots, and a send fails visibly.
    @Optional() private readonly mailerService?: MailerService,
  ) {}

  /**
   * Always sends from the mailbox address (with its sender name when set), never from the caller, and fails visibly when the
   * platform mailer is disabled.
   *
   * @rule BR-TOOLS-MAILBOX-004
   */
  async send(mailboxId: string, mail: ToolsMailboxOutgoingMail): Promise<void> {
    const mailbox = await this.findByIdService.main(mailboxId);

    if (!mailbox) throw toolsMailboxNotFound(mailboxId);

    if (!mailbox.outboundProvider || !mailbox.outboundSecret) {
      throw toolsMailboxDirectionNotConfigured(TOOLS_MAILBOX_DIRECTION.OUTBOUND);
    }

    if (!this.mailerService) throw new ToolsMailboxMailerDisabledException();

    const transporterName = `tools-mailbox-${mailboxId}`;
    const fingerprint = createHash('sha256')
      .update(`${mailbox.outboundProvider}\n${mailbox.address}\n${mailbox.outboundSecret}`)
      .digest('hex');

    if (this.fingerprints.get(transporterName) !== fingerprint) {
      let secret: string | null;
      try {
        secret = Crypt.decryptWithAuroraPrivateKey(mailbox.outboundSecret);
      } catch {
        secret = null;
      }

      if (secret === null) {
        throw new MailboxReaderError(
          MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
          'The stored outbound secret cannot be decrypted',
        );
      }

      const provider = mailbox.outboundProvider as MailboxOutboundProvider;
      const transport = this.mailboxProviders
        .outboundDescriptor(provider)
        .createTransport({ address: mailbox.address, provider, secret });

      if (this.fingerprints.has(transporterName)) {
        this.mailerService.removeTransporter(transporterName);
      }
      this.mailerService.addTransporter(transporterName, transport);
      this.fingerprints.set(transporterName, fingerprint);
    }

    try {
      await this.mailerService.send({
        transporterName,
        // Never taken from the caller: a mailbox sends as itself, under its own display name.
        from: mailbox.senderName
          ? { name: mailbox.senderName, address: mailbox.address }
          : mailbox.address,
        ...this.mailFields(mail),
      });
    } catch (error) {
      throw toSenderError(error);
    }
  }

  /**
   * The stateless unsaved test: sends through a transport built from `connection` for this call
   * only, under a unique name that `finally` removes, so it never reads, replaces or alters the
   * `tools-mailbox-<id>` transporter or fingerprint of a stored mailbox. Sends from the given
   * address, with no display name (no record exists), and fails visibly when the platform mailer
   * is disabled. Nothing is persisted.
   *
   * @rule BR-TOOLS-MAILBOX-004
   * @rule BR-TOOLS-MAILBOX-006
   */
  async sendUnsaved(
    connection: MailboxOutboundConnection,
    mail: ToolsMailboxOutgoingMail,
  ): Promise<void> {
    if (!this.mailerService) throw new ToolsMailboxMailerDisabledException();

    const transporterName = `tools-mailbox-unsaved-${randomUUID()}`;

    this.mailerService.addTransporter(
      transporterName,
      this.mailboxProviders.outboundDescriptor(connection.provider).createTransport(connection),
    );

    try {
      await this.mailerService.send({
        transporterName,
        from: connection.address,
        ...this.mailFields(mail),
      });
    } catch (error) {
      throw toSenderError(error);
    } finally {
      this.mailerService.removeTransporter(transporterName);
    }
  }

  // Fields are forwarded one by one: a `from` smuggled into the mail never reaches the mailer.
  private mailFields(mail: ToolsMailboxOutgoingMail) {
    return {
      to: mail.to,
      cc: mail.cc,
      bcc: mail.bcc,
      replyTo: mail.replyTo,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      attachments: mail.attachments,
    };
  }
}

// A library error can quote the server's reply or the envelope: only a category survives, and no
// `cause`. Mailer 4 wraps whatever the transport raises in a `MailerError` (the raw error stays as
// its `cause`), so a port error raised inside a provider transport is unwrapped, and an SMTP
// authentication failure is read from the wrapper's `code`.
function toSenderError(error: unknown): MailboxReaderError {
  if (error instanceof MailboxReaderError) return error;

  if (error instanceof MailerError) {
    if (error.cause instanceof MailboxReaderError) return error.cause;

    if (error.code === 'EAUTH') {
      return new MailboxReaderError(
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
        'The outbound provider rejected the credentials',
      );
    }
  }

  return new MailboxReaderError(
    MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
    'The outbound provider did not accept the message',
  );
}
