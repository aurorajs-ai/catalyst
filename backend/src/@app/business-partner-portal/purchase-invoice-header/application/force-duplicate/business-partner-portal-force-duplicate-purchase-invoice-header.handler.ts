/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;
const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE;

/**
 * A user confirms that an invoice in `DUPLICATE` is not a duplicate (PRD F7): it goes back to
 * `EXTRACTED` and carries `isDuplicateForced`, which makes the duplicate check skip it, then runs
 * the identification again so the invoice continues in the flow.
 *
 * Two keys protect it: the `forceDuplicate` permission on the endpoint and the roles the state
 * machine checks on the manual `DUPLICATE -> EXTRACTED` transition.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-009
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-032
 */
@Injectable()
export class BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly stateMoverService: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly identificationService: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
  ) {}

  // Not decorated with @ApplySchema: the payload is not aggregate-shaped and `isDuplicateForced` is
  // readOnly, which the pipeline would reject.
  @EmitEvent('businessPartnerPortal.purchaseInvoiceHeader.duplicateForced')
  async main(
    payload: BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const invoice = await this.findByIdService.main(payload.id, {}, handlerMeta);

    if (!invoice) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id}, not found`,
      );
    }

    const duplicate = await this.stateReader.findStateByCode(ENTITY_TYPE, STATE.DUPLICATE);

    // Only an invoice in DUPLICATE can be forced: from IN_REVIEW the same EXTRACTED edge exists and
    // would otherwise leave the invoice flagged without ever having been a duplicate.
    if (invoice.stateId !== duplicate?.id) {
      // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id} is not in the ${STATE.DUPLICATE} state and cannot be forced`,
        translation: 'business-partner-portal.error.purchaseInvoiceNotDuplicate',
      });
    }

    const extracted = await this.stateReader.findStateByCode(ENTITY_TYPE, STATE.EXTRACTED);

    if (!extracted) {
      throw new Error(
        `State "${STATE.EXTRACTED}" is not configured for purchase invoices: invoice ${payload.id} cannot be forced`,
      );
    }

    // Manual mode with the current account, so the transition roles are checked; never read from
    // the payload. The flag commits with the new state.
    const { invoice: movedInvoice } = await this.stateMoverService.main({
      invoiceId: payload.id,
      toStateId: extracted.id,
      isAutomatic: false,
      account: handlerMeta?.currentAccount ?? null,
      handlerMeta,
      invoiceChanges: { isDuplicateForced: true },
    });

    const { isDeleted } = await this.identificationService.main(
      payload.id,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RE_IDENTIFICATION,
      handlerMeta?.currentAccount,
    );

    // A rule deleted the invoice: there is nothing to re-read, the moved invoice is what remains.
    if (isDeleted) return movedInvoice;

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
