/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import {
  businessPartnerPortalRepeatStepTwoChanges,
  businessPartnerPortalReprocessChanges,
} from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE;
const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

/**
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-042
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-046
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-052
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-089
 */
@Injectable()
export class BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly stateMoverService: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
  ) {}

  // Not decorated with @ApplySchema: the payload is not aggregate-shaped (`toStateId` is no field of
  // the aggregate) and `stateId` is readOnly, which the pipeline would reject.
  /**
   * A manual move only moves: it runs no check. Entering `EXTRACTED` enqueues the processing job,
   * which is what reprocesses the invoice.
   */
  @EmitEvent('businessPartnerPortal.purchaseInvoiceHeader.transitioned')
  async main(
    payload: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
    // Only in-process callers (a consumer job, the e2e) can request an automatic transition, which
    // skips the role check: the mode is a trailing argument, never read from `payload`, and the
    // resolver and the controller never pass it, so an API caller always runs a manual,
    // role-checked transition whatever its body carries.
    options?: { isAutomatic?: boolean },
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const isAutomatic = options?.isAutomatic ?? false;
    let moveChanges:
      | Pick<
          BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput,
          'invoiceChanges' | 'issueChanges'
        >
      | undefined;

    if (!isAutomatic) {
      const invoice = await this.findByIdService.main(payload.id, {}, handlerMeta);

      // Leaving BLOCKED manually is only allowed through release-hold: it has its own permission and
      // sends the HOLD_RELEASED notice, which this generic move would skip.
      const blocked = await this.stateReader.findStateByCode(
        ENTITY_TYPE,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
        STATE.BLOCKED,
      );

      // A missing invoice is left to the mover, which raises the not found.
      if (invoice && invoice.stateId === blocked?.id) {
        // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id} is in the ${STATE.BLOCKED} state and can only leave it through the release-hold operation`,
          translation: 'business-partner-portal.error.purchaseInvoiceHeldNeedsRelease',
        });
      }

      const [extracted, extending] = await Promise.all([
        this.stateReader.findStateByCode(
          ENTITY_TYPE,
          BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
          STATE.EXTRACTED,
        ),
        this.stateReader.findStateByCode(
          ENTITY_TYPE,
          BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
          STATE.EXTENDING,
        ),
      ]);

      // Step 2 repeats only after it failed: without the issue the model could be relaunched on any
      // invoice under review.
      if (
        invoice &&
        payload.toStateId === extending?.id &&
        !invoice.issues.includes(ISSUE.EXTENDING_FAILED)
      ) {
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id} does not hold ${ISSUE.EXTENDING_FAILED} and cannot repeat step 2`,
          translation: 'business-partner-portal.error.purchaseInvoiceStepTwoRepeatNeedsFailure',
        });
      }

      if (payload.toStateId === extracted?.id)
        moveChanges = businessPartnerPortalReprocessChanges();
      if (payload.toStateId === extending?.id)
        moveChanges = businessPartnerPortalRepeatStepTwoChanges();
    }

    const { invoice } = await this.stateMoverService.main({
      invoiceId: payload.id,
      toStateId: payload.toStateId,
      isAutomatic,
      account: handlerMeta?.currentAccount ?? null,
      handlerMeta,
      ...moveChanges,
    });

    return invoice;
  }
}
