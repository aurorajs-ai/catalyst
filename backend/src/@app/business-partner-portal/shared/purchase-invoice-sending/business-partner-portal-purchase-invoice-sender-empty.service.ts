import { uuid } from '@aurorajs.dev/core-back';
import type {
  BusinessPartnerPortalPurchaseInvoiceSendAcknowledgement,
  IBusinessPartnerPortalPurchaseInvoiceSender,
} from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import { Injectable } from '@nestjs/common';

/**
 * The adapter of a project with no ERP: a simulated send. It calls nothing outside the process and
 * acknowledges with a unique id, so the whole product flow (acknowledgement, state, trace and sent
 * event) runs end to end and needs no configuration.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceSenderEmptyService implements IBusinessPartnerPortalPurchaseInvoiceSender {
  async send(): Promise<BusinessPartnerPortalPurchaseInvoiceSendAcknowledgement> {
    return { externalId: uuid() };
  }
}
