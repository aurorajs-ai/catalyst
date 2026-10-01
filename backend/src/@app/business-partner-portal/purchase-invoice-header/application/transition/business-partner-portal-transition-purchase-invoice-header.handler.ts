/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type AutomationStateMachineStateSnapshot,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    private readonly stateEnteredService: BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
  ) {}

  // Not decorated with @ApplySchema: the payload is not aggregate-shaped (`toStateId` is no field of
  // the aggregate) and `stateId` is readOnly, which the pipeline would reject.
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
    const purchaseInvoiceHeader = await this.findByIdService.main(payload.id, {}, handlerMeta);

    if (!purchaseInvoiceHeader) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id}, not found`,
      );
    }

    // The port validates the edge against the STORED state and history is written in the same
    // transaction as the new `stateId`: the invoice changes only after the port accepts, and a
    // rejection rolls everything back.
    // `db.transaction` types its result as `unknown`: the callback returns the accepted state.
    const targetState = (await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const state = await this.transitioner.transition(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        payload.id,
        purchaseInvoiceHeader.stateId,
        payload.toStateId,
        options?.isAutomatic ?? false,
        handlerMeta?.currentAccount ?? null,
        txHandlerMeta.repositoryOptions!,
      );

      await this.updateByIdService.main(
        { id: payload.id, stateId: state.id },
        undefined,
        txHandlerMeta,
      );

      return state;
    })) as AutomationStateMachineStateSnapshot;

    const updated = await this.findByIdService.main(payload.id, {}, handlerMeta);

    await this.stateEnteredService.main(updated, targetState);

    return updated;
  }
}
