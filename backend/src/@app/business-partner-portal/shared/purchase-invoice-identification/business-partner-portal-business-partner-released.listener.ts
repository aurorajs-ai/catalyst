import { BusinessPartnerPortalGetPurchaseInvoiceHeadersService } from '@app/business-partner-portal/purchase-invoice-header/application/get/business-partner-portal-get-purchase-invoice-headers.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService } from '../purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from './business-partner-portal-purchase-invoice-identification.types.js';
import { businessPartnerPortalTinsMatch } from './business-partner-portal-tin-keys.function.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

/** The supplier issues a new supplier in the master can fix. */
const RELEASED_ISSUES = [ISSUE.WITHOUT_SUPPLIER, ISSUE.SUPPLIER_TIN_MISMATCH] as const;

/** What `@EmitEvent` delivers: the formatted business partner under `payload`. */
interface BusinessPartnerPortalBusinessPartnerEvent {
  payload: { id: string; tin?: string | null; type?: string[] | null };
}

/**
 * A supplier created or updated in the master releases the invoices that wait for it: each
 * `IN_REVIEW` invoice holding `WITHOUT_SUPPLIER` or `SUPPLIER_TIN_MISMATCH` whose CIF read matches
 * the partner (and not `SEVERAL_SUPPLIERS`, which saving a supplier never resolves) goes through the shared routine: it is identified again (which assigns the new
 * supplier), the step 2 decision is taken again with that supplier's profile, and the invoice moves
 * to `EXTENDING` or `EXTRACTED` through the automatic edge, clearing both supplier issues in the
 * move. Its `PROCESSING` then sets whatever is still wrong. The event is fire-and-forget, so a
 * failure here never reaches the master operation; one failing invoice is logged and the next one
 * still runs.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-040
 */
@Injectable()
export class BusinessPartnerPortalBusinessPartnerReleasedListener {
  private readonly logger = new Logger(BusinessPartnerPortalBusinessPartnerReleasedListener.name);

  constructor(
    private readonly getInvoicesService: BusinessPartnerPortalGetPurchaseInvoiceHeadersService,
    private readonly routingService: BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
  ) {}

  @OnEvent('businessPartnerPortal.businessPartner.created')
  @OnEvent('businessPartnerPortal.businessPartner.updated')
  async main({ payload: partner }: BusinessPartnerPortalBusinessPartnerEvent): Promise<void> {
    if (!partner.tin || !partner.type?.includes('SUPPLIER')) return;

    const inReview = await this.stateReader.findStateByCode(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
      STATE.IN_REVIEW,
    );

    if (!inReview) {
      throw new Error(
        `State "${STATE.IN_REVIEW}" is not configured for purchase invoices: no invoice can be released`,
      );
    }

    const waitingInvoices = await this.getInvoicesService.main({
      where: {
        and: [
          { stateId: { eq: inReview.id } },
          { or: RELEASED_ISSUES.map((issue) => ({ issues: { contains: [issue] } })) },
        ],
      },
    });

    for (const invoice of waitingInvoices) {
      if (!businessPartnerPortalTinsMatch(invoice.supplierTin, partner.tin)) continue;

      // Saving one of the several matching suppliers never resolves that ambiguity.
      if (invoice.issues?.includes(ISSUE.SEVERAL_SUPPLIERS)) continue;

      try {
        await this.routingService.main({
          invoiceId: invoice.id,
          fromStateCode: STATE.IN_REVIEW,
          origin: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RE_IDENTIFICATION,
          changes: { issueChanges: { remove: [...RELEASED_ISSUES] } },
        });
      } catch (error) {
        this.logger.error(
          `Invoice ${invoice.id} was not reprocessed after business partner ${partner.id}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }
}
