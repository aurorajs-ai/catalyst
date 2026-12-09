/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import {
  BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { businessPartnerPortalReprocessChanges } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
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
 * A user accepts an invoice that holds `DUPLICATED` as correct as it is (PRD F7): it moves from
 * `IN_REVIEW` to `EXTRACTED` and carries `isDuplicateForced`, which makes the duplicate check of the
 * next `PROCESSING` clear the issue. It is a manual move into `EXTRACTED` like any other, so it
 * clears what that move clears; it runs no check itself.
 *
 * Two keys protect it: the `forceDuplicate` permission on the endpoint and the roles the state
 * machine checks on the manual `IN_REVIEW -> EXTRACTED` transition.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-042
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-052
 */
@Injectable()
export class BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly stateMoverService: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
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

    // Only an invoice that holds DUPLICATED can be forced: the IN_REVIEW -> EXTRACTED edge exists for
    // any review reason and would otherwise leave the invoice flagged without ever having been a
    // duplicate.
    if (!invoice.issues.includes(ISSUE.DUPLICATED)) {
      // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id} does not hold ${ISSUE.DUPLICATED} and cannot be forced`,
        translation: 'business-partner-portal.error.purchaseInvoiceNotDuplicate',
      });
    }

    const extracted = await this.stateReader.findStateByCode(
      ENTITY_TYPE,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
      STATE.EXTRACTED,
    );

    if (!extracted) {
      throw new Error(
        `State "${STATE.EXTRACTED}" is not configured for purchase invoices: invoice ${payload.id} cannot be forced`,
      );
    }

    // Manual mode with the current account, so the transition roles are checked; never read from
    // the payload. The flag commits with the new state.
    const reprocess = businessPartnerPortalReprocessChanges();
    const { invoice: movedInvoice } = await this.stateMoverService.main({
      invoiceId: payload.id,
      toStateId: extracted.id,
      isAutomatic: false,
      account: handlerMeta?.currentAccount ?? null,
      handlerMeta,
      invoiceChanges: { isDuplicateForced: true, ...reprocess.invoiceChanges },
      issueChanges: reprocess.issueChanges,
    });

    return movedInvoice;
  }
}
