/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalUpdateLegalEntityByIdDto } from '@api/business-partner-portal/legal-entity/index.js';
import {
  BusinessPartnerPortalTestArchiveConnectionResult,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
// Leaf paths, like the other invoice services the pipeline reaches: a barrel import would close the
// require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalGetPurchaseInvoiceHeadersService } from '@app/business-partner-portal/purchase-invoice-header/application/get/business-partner-portal-get-purchase-invoice-headers.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive-notice-guard.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveProducerService } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive-producer.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
  type IBusinessPartnerPortalPurchaseInvoiceArchiver,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler {
  // #region customizations
  private readonly logger = new Logger(
    BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler.name,
  );

  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER)
    private readonly archiver: IBusinessPartnerPortalPurchaseInvoiceArchiver,
    private readonly getInvoicesService: BusinessPartnerPortalGetPurchaseInvoiceHeadersService,
    private readonly archiveProducer: BusinessPartnerPortalPurchaseInvoiceArchiveProducerService,
    private readonly noticeGuard: BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService,
  ) {}
  // #endregion

  // No @ApplySchema on purpose: only `payload.id` is read, so there is nothing to sanitize, and the
  // decorator would only reject a payload for carrying a readOnly key this handler ignores anyway.
  async main(
    payload:
      | BusinessPartnerPortalUpdateLegalEntityByIdInput
      | BusinessPartnerPortalUpdateLegalEntityByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTestArchiveConnectionResult> {
    // #region customizations
    const legalEntity = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!legalEntity) {
      throw new NotFoundException(
        `BusinessPartnerPortalLegalEntity with id: ${payload.id}, not found`,
      );
    }

    // A rejected credential, an unreachable archive or an incomplete configuration is the ANSWER of
    // the test: the port returns it, it never throws for an expected failure.
    const result = await this.archiver.testConnection(payload.id);

    // A working connection means the configuration is fixed: the legal entity may be notified again
    // of a later failure, and the invoices that stayed in the sent state while it was broken (their
    // attempts ran out or their job failed at once) are archived now.
    if (result.success) {
      await this.noticeGuard.release(payload.id);
      await this.enqueueSentInvoices(payload.id, constraint, handlerMeta);
    }

    return result;
    // #endregion
  }

  // #region customizations
  /**
   * Enqueues again every invoice of the legal entity still in the `SENT` category. The producer
   * removes a finished job with the same id first, so an invoice whose job failed is retried; one that
   * is still waiting, delayed or active is left alone. It never fails the test: the connection works,
   * and the answer of the test is what the administrator asked for.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-058
   */
  private async enqueueSentInvoices(
    legalEntityId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    try {
      const invoices = await this.getInvoicesService.main(
        {
          where: { legalEntityId: { eq: legalEntityId } },
          relations: { state: { relations: { category: true } } },
        },
        constraint,
        handlerMeta,
      );

      for (const invoice of invoices) {
        if (
          invoice.state?.category?.code ===
          BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY.SENT
        ) {
          await this.archiveProducer.enqueue(invoice.id);
        }
      }
    } catch (error) {
      this.logger.error(
        `The sent invoices of legal entity ${legalEntityId} could not be enqueued again: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
  // #endregion
}
