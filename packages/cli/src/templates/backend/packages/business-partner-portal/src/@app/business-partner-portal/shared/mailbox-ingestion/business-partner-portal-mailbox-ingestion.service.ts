import {
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetLegalEntitiesService } from '@app/business-partner-portal/legal-entity/application/get/business-partner-portal-get-legal-entities.service.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import { BusinessPartnerPortalSupplierDocumentReceptionService } from '@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-reception.service.js';
import {
  MAILBOX_INBOX_FOLDER,
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  MailboxReaderService,
  type MailboxAttachment,
  type MailboxConnection,
  type MailboxMessage,
} from '@aurora/modules/mailbox/index.js';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
  STORAGE_ACCOUNT_VISIBILITY,
} from '@bridges/storage-account/file-manager/index.js';
import { IToolsMailboxInbound, TOOLS_MAILBOX_INBOUND } from '@bridges/tools/mailbox/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';

import { BusinessPartnerPortalNoticeNotificationService } from '../services/business-partner-portal-notice-notification.service.js';
import {
  businessPartnerPortalMailboxAttachmentFilename,
  businessPartnerPortalMailboxAttachmentMimetype,
} from './business-partner-portal-mailbox-attachment.function.js';
import {
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME,
  BUSINESS_PARTNER_PORTAL_MAILBOX_PROCESSED_FOLDER,
  type BusinessPartnerPortalMailboxIngestionOutcome,
} from './business-partner-portal-mailbox-ingestion.types.js';

/** The mailbox rejected the stored credentials: the configuration, not the network, is at fault. */
const isRejectedCredentials = (error: unknown): boolean =>
  error instanceof MailboxReaderError &&
  error.code === MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS;

/**
 * Ingests the invoices of ONE legal entity's mailbox: every PDF, JPG or PNG attachment of every
 * mail of the Inbox becomes a supplier-document received by EMAIL (through the single reception
 * service, which enqueues its extraction), and a mail moves to the processed folder only after
 * ALL its attachments were saved. A file already received (same SHA-256 in any legal entity)
 * creates nothing, so a mail that failed half-way is simply read again on the next tick.
 *
 * The connection comes from the `tools` catalog through the inbound port, by the legal entity's
 * `mailboxId`. A mailbox that rejects its credentials (or whose secret cannot be decrypted) is
 * reported to the catalog, which marks it `CONNECTION_ERROR` and stops reading it until someone
 * fixes it. Only the report that made that transition sends the
 * INCOMPLETE_LEGAL_ENTITY_CONFIGURATION notice, to the active legal entity that uses the mailbox
 * (a unique index links a mailbox to at most one legal entity). Any other failure (network, provider outage, one broken mail) writes nothing and
 * fails the job.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-009
 * @rule BR-BPP-LEGAL-ENTITY-004
 */
@Injectable()
export class BusinessPartnerPortalMailboxIngestionService {
  private readonly logger = new Logger(BusinessPartnerPortalMailboxIngestionService.name);

  constructor(
    private readonly findLegalEntityByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly getLegalEntitiesService: BusinessPartnerPortalGetLegalEntitiesService,
    private readonly findSupplierDocumentService: BusinessPartnerPortalFindSupplierDocumentService,
    private readonly receptionService: BusinessPartnerPortalSupplierDocumentReceptionService,
    private readonly noticeNotificationService: BusinessPartnerPortalNoticeNotificationService,
    private readonly mailboxReader: MailboxReaderService,
    @Inject(TOOLS_MAILBOX_INBOUND) private readonly mailboxInbound: IToolsMailboxInbound,
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER) private readonly fileManager: IStorageAccountFileManager,
  ) {}

  async ingest(legalEntityId: string): Promise<BusinessPartnerPortalMailboxIngestionOutcome> {
    const legalEntity = await this.findLegalEntityByIdService.main(legalEntityId);

    // The scheduler only enqueues active entities with a SAP code and a mailbox, but the record
    // may have changed between the tick and this job: whatever is not eligible any more is skipped
    // without noise.
    if (
      !legalEntity ||
      !legalEntity.isActive ||
      !legalEntity.externalId ||
      !legalEntity.mailboxId
    ) {
      this.logger.log(`Legal entity ${legalEntityId} is not eligible for mailbox ingestion.`);
      return BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.SKIPPED;
    }

    const { mailboxId } = legalEntity;
    const resolution = await this.mailboxInbound.resolveConnection(mailboxId);

    if (resolution.status === 'UNDECRYPTABLE') {
      return this.reportCredentialsRejected(legalEntityId, mailboxId);
    }

    if (resolution.status !== 'READY') {
      // NOT_CONFIGURED or CONNECTION_ERROR: the catalog already knows, so nothing is read, written
      // or sent here; fixing the mailbox in the catalog resumes every legal entity that uses it.
      this.logger.log(
        `Mailbox ${mailboxId} of legal entity ${legalEntityId} is ${resolution.status}; skipped.`,
      );
      return BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.SKIPPED;
    }

    const { connection } = resolution;
    let messages: MailboxMessage[];
    try {
      messages = await this.mailboxReader.listMessages(connection, MAILBOX_INBOX_FOLDER);
    } catch (error) {
      if (isRejectedCredentials(error)) {
        return this.reportCredentialsRejected(legalEntityId, mailboxId);
      }
      throw error;
    }

    let failedMessages = 0;
    for (const message of messages) {
      try {
        await this.ingestMessage(connection, message, legalEntityId);
      } catch (error) {
        if (isRejectedCredentials(error)) {
          return this.reportCredentialsRejected(legalEntityId, mailboxId);
        }

        // One broken mail must not hold back the rest of the Inbox; it stays in place and the job
        // still fails, so the problem is visible and the next tick tries it again.
        failedMessages += 1;
        this.logger.error(
          `Mail ${message.messageRef} of legal entity ${legalEntityId} could not be ingested: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    if (failedMessages > 0) {
      throw new Error(
        `${failedMessages} of ${messages.length} mails of legal entity ${legalEntityId} could not be ingested`,
      );
    }

    return BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.COMPLETED;
  }

  private async ingestMessage(
    connection: MailboxConnection,
    message: MailboxMessage,
    legalEntityId: string,
  ): Promise<void> {
    for (const attachment of message.attachments) {
      const mimetype = businessPartnerPortalMailboxAttachmentMimetype(attachment);
      if (mimetype === null) {
        // The mail is still moved, so this line is the only trace of an attachment left out.
        this.logger.warn(
          `Attachment "${attachment.name}" of mail ${message.messageRef} is not an accepted invoice file; skipped.`,
        );
        continue;
      }

      await this.ingestAttachment(connection, message, attachment, mimetype, legalEntityId);
    }

    // Last on purpose: the reference of a mail is only valid while it stays in its folder, and a
    // mail that is not moved is read again, so nothing may be moved before everything is saved.
    await this.mailboxReader.moveMessage(
      connection,
      message.messageRef,
      BUSINESS_PARTNER_PORTAL_MAILBOX_PROCESSED_FOLDER,
    );
  }

  private async ingestAttachment(
    connection: MailboxConnection,
    message: MailboxMessage,
    attachment: MailboxAttachment,
    mimetype: string,
    legalEntityId: string,
  ): Promise<void> {
    // The same cap as the manual channel (read like the upload controllers do: an unset or
    // non-numeric value is NaN, which no size exceeds). The declared size is checked before
    // downloading; it is approximate, so the downloaded bytes are checked again.
    const maxFileSize = Number(process.env.APP_MAX_FILE_SIZE_UPLOADED);
    if (attachment.size > maxFileSize) {
      this.logSkippedOversize(message, attachment, maxFileSize);
      return;
    }

    const content = await this.mailboxReader.getAttachmentContent(
      connection,
      message.messageRef,
      attachment.attachmentRef,
    );
    if (content.length > maxFileSize) {
      this.logSkippedOversize(message, attachment, maxFileSize);
      return;
    }
    const fileHash = createHash('sha256').update(content).digest('hex');

    // Across ALL legal entities: the same file sent to two mailboxes is one document.
    const duplicate = await this.findSupplierDocumentService.main({
      where: { fileHash: { eq: fileHash } },
    });
    if (duplicate) {
      this.logger.log(
        `Attachment "${attachment.name}" of mail ${message.messageRef} already exists as supplier document ${duplicate.id}; no document created.`,
      );
      return;
    }

    // Everything that decides where the file lands is set here, never taken from the sender.
    const [storedFile] = await this.fileManager.uploadFiles(
      [
        {
          id: randomUUID(),
          file: {
            stream: Readable.from(content),
            filename: businessPartnerPortalMailboxAttachmentFilename(attachment.name, mimetype),
            mimetype,
          },
          relativePathSegments: [
            'business-partner-portal',
            'supplier-document',
            'legal-entity',
            legalEntityId,
          ],
          containerName: undefined,
        },
      ],
      { visibility: STORAGE_ACCOUNT_VISIBILITY.PRIVATE },
    );

    try {
      await this.receptionService.main({
        id: randomUUID(),
        legalEntityId,
        receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.EMAIL,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
        file: storedFile,
        fileHash,
        retryCount: 0,
        isArchived: false,
      });
    } catch (error) {
      // The file is already stored: delete it (never masking the original error) instead of
      // leaving a private blob that no document references.
      await this.fileManager
        .deleteFile({
          filename: storedFile.filename,
          relativePathSegments: storedFile.relativePathSegments,
          containerName: storedFile.containerName,
          visibility: storedFile.visibility,
        })
        .catch(() => undefined);
      throw error;
    }
  }

  // Like a non-accepted type: no document, and the mail is still moved. Never logs content.
  private logSkippedOversize(
    message: MailboxMessage,
    attachment: MailboxAttachment,
    maxFileSize: number,
  ): void {
    this.logger.warn(
      `Attachment "${attachment.name}" of mail ${message.messageRef} exceeds the ${maxFileSize} bytes limit; skipped.`,
    );
  }

  /**
   * The catalog marks the mailbox BEFORE any notice, and answers `true` only to the report that
   * made the transition, so overlapping jobs send the notice exactly once. The trade-off: if `notify()` throws, the notice is lost, because the
   * mailbox is already marked and nothing reports it again.
   *
   * @rule BR-BPP-LEGAL-ENTITY-004
   */
  private async reportCredentialsRejected(
    legalEntityId: string,
    mailboxId: string,
  ): Promise<BusinessPartnerPortalMailboxIngestionOutcome> {
    this.logger.warn(
      `Mailbox ${mailboxId} of legal entity ${legalEntityId} rejected its credentials.`,
    );

    const isTransition = await this.mailboxInbound.reportCredentialsRejected(mailboxId);
    if (isTransition) {
      const legalEntities = await this.getLegalEntitiesService.main({
        where: { and: [{ mailboxId: { eq: mailboxId } }, { isActive: { eq: true } }] },
      });
      for (const { id } of legalEntities) {
        await this.noticeNotificationService.notify({
          legalEntityId: id,
          noticeType: 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
        });
      }
    }

    return BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.CONFIGURATION_INCOMPLETE;
  }
}
