import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import { uuid } from '@aurorajs.dev/core-back';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
  type StorageAccountFileManagerFile,
} from '@bridges/storage-account/file-manager/index.js';
import { MailerService } from '@nestjs-modules/mailer';
import { Inject, Injectable, Logger } from '@nestjs/common';

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : JSON.stringify(error);

/**
 * Sends the ORIGINAL file of the document an invoice came from to the mailboxes of a
 * `FORWARD_PDF` rule action (PRD F8). The bytes are read server-side through the file-manager
 * port and attached, so the mail never carries a public or signed address of the private file.
 *
 * Call it AFTER the evaluation's transaction commits: a mail cannot be rolled back. It keeps no
 * record of earlier sends, because the PRD wants every re-evaluation to forward again. A failure
 * is logged and traced as `PDF_FORWARD_FAILED`, never thrown, so a mail problem cannot undo an
 * evaluation that already committed. The trace row is the only place that corrects the `RULE_ACTION`
 * row of the action, which was written as succeeded before the send happened.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-034
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService {
  private readonly logger = new Logger(
    BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService.name,
  );

  constructor(
    private readonly findSupplierDocumentService: BusinessPartnerPortalFindSupplierDocumentService,
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER) private readonly fileManager: IStorageAccountFileManager,
    private readonly mailerService: MailerService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
  ) {}

  async main({
    invoiceId,
    recipients,
    subject,
    body,
    accountId,
  }: {
    invoiceId: string;
    recipients: string[];
    /** Plain text of the rule, already trimmed; null or absent keeps the default. */
    subject?: string | null;
    body?: string | null;
    accountId: string | null;
  }): Promise<void> {
    try {
      const document = await this.findSupplierDocumentService.main({
        where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
      });
      const file = document?.file as StorageAccountFileManagerFile | null | undefined;

      if (!file) {
        const cause = 'The invoice has no stored document file';
        this.logger.error(
          `Purchase invoice ${invoiceId} has no stored document file: nothing was forwarded to ${recipients.join(', ')}`,
        );
        await this.traceFailure(invoiceId, recipients, accountId, cause);
        return;
      }

      const content = await this.fileManager.readFile({
        filename: file.filename,
        relativePathSegments: file.relativePathSegments,
        containerName: file.containerName,
        visibility: file.visibility,
      });

      await this.mailerService.sendMail({
        to: recipients,
        subject: subject ?? `Purchase invoice ${file.originFilename}`,
        text:
          body ??
          `The original document of the purchase invoice is attached: ${file.originFilename}.`,
        attachments: [{ filename: file.originFilename, content, contentType: file.mimetype }],
      });
    } catch (error) {
      this.logger.error(
        `The document of purchase invoice ${invoiceId} was not forwarded to ${recipients.join(', ')}: ${errorMessage(error)}`,
      );
      await this.traceFailure(invoiceId, recipients, accountId, errorMessage(error));
    }
  }

  /** Best effort like the send itself: a trace that cannot be written is logged, not thrown. */
  private async traceFailure(
    invoiceId: string,
    recipients: string[],
    accountId: string | null,
    cause: string,
  ): Promise<void> {
    try {
      await this.createTraceService.main({
        id: uuid(),
        purchaseInvoiceHeaderId: invoiceId,
        eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.PDF_FORWARD_FAILED,
        accountId,
        detail: { recipients, cause },
      });
    } catch (error) {
      this.logger.error(
        `The forward failure of purchase invoice ${invoiceId} could not be traced: ${errorMessage(error)}`,
      );
    }
  }
}
