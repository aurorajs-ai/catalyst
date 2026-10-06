import { BusinessPartnerPortalGetPurchaseInvoiceHeadersService } from '@app/business-partner-portal/purchase-invoice-header/application/get/business-partner-portal-get-purchase-invoice-headers.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from './business-partner-portal-purchase-invoice-identification.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from './business-partner-portal-purchase-invoice-identification.types.js';
import { businessPartnerPortalTinsMatch } from './business-partner-portal-tin-keys.function.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

/** What `@EmitEvent` delivers: the formatted business partner under `payload`. */
interface BusinessPartnerPortalBusinessPartnerEvent {
  payload: { id: string; tin?: string | null; type?: string[] | null };
}

/**
 * A supplier created or updated in the master releases the invoices that were blocked waiting for
 * it: each one returns to `EXTRACTED` through the automatic edge and is identified again, which
 * assigns the supplier and copies its data. The event is fire-and-forget, so a failure here never
 * reaches the master operation; one failing invoice is logged and the next one still runs.
 */
@Injectable()
export class BusinessPartnerPortalBusinessPartnerReleasedListener {
  private readonly logger = new Logger(BusinessPartnerPortalBusinessPartnerReleasedListener.name);

  constructor(
    private readonly getInvoicesService: BusinessPartnerPortalGetPurchaseInvoiceHeadersService,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly identificationService: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
  ) {}

  @OnEvent('businessPartnerPortal.businessPartner.created')
  @OnEvent('businessPartnerPortal.businessPartner.updated')
  async main({ payload: partner }: BusinessPartnerPortalBusinessPartnerEvent): Promise<void> {
    if (!partner.tin || !partner.type?.includes('SUPPLIER')) return;

    const blockedState = await this.stateReader.findStateByCode(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
      STATE.BLOCKED_WITHOUT_SUPPLIER,
    );

    if (!blockedState) {
      throw new Error(
        `State "${STATE.BLOCKED_WITHOUT_SUPPLIER}" is not configured for purchase invoices: no invoice can be released`,
      );
    }

    const blockedInvoices = await this.getInvoicesService.main({
      where: { stateId: { eq: blockedState.id } },
    });

    for (const invoice of blockedInvoices) {
      if (!businessPartnerPortalTinsMatch(invoice.supplierTin, partner.tin)) continue;

      try {
        await this.stateMover.moveTo(invoice.id, STATE.EXTRACTED);
        await this.identificationService.main(
          invoice.id,
          BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RE_IDENTIFICATION,
        );
      } catch (error) {
        this.logger.error(
          `Invoice ${invoice.id} was not released by business partner ${partner.id}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }
}
