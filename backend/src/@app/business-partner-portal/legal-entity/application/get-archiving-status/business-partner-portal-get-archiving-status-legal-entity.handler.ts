/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalArchivingStatus } from '@api/graphql.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
  type IBusinessPartnerPortalPurchaseInvoiceArchiver,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetArchivingStatusLegalEntityHandler {
  // #region customizations
  constructor(
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER)
    private readonly archiver: IBusinessPartnerPortalPurchaseInvoiceArchiver,
  ) {}
  // #endregion

  async main(): Promise<BusinessPartnerPortalArchivingStatus> {
    // #region customizations
    // Whether the installation archives is a fact of the bound adapter: the legal entity screen shows
    // the connection test only when it is true.
    return { isEnabled: this.archiver.isEnabled };
    // #endregion
  }
}
