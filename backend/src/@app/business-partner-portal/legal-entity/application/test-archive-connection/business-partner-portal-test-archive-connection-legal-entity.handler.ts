/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { BusinessPartnerPortalUpdateLegalEntityByIdDto } from '@api/business-partner-portal/legal-entity/index.js';
import {
  BusinessPartnerPortalTestArchiveConnectionResult,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
  type IBusinessPartnerPortalPurchaseInvoiceArchiver,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler {
  // #region customizations
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER)
    private readonly archiver: IBusinessPartnerPortalPurchaseInvoiceArchiver,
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
    return await this.archiver.testConnection(payload.id);
    // #endregion
  }
}
