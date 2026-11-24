/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceHeaderService } from '@app/business-partner-portal/purchase-invoice-header/application/create/business-partner-portal-create-purchase-invoice-header.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
// #region customizations
import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
// #endregion
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService } from '../custom-field-value/business-partner-portal-purchase-invoice-header-custom-field-value.service.js';

@Injectable()
export class BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePurchaseInvoiceHeaderService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    // #region customizations
    private readonly customFieldValueService: BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService,
    private readonly paymentMethodService: BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    // #endregion
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoiceHeader.created')
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const { customFieldValues, ...basePayload } = payload;

    // #region customizations
    // A purchase invoice is paid to the supplier: only an OUTGOING payment method is valid.
    await this.paymentMethodService.assertPaymentMethodIsOutgoing(
      payload.paymentMethodId,
      handlerMeta,
    );

    // `stateId` is readOnly, so the client cannot send it: the invoice enters the machine and the
    // initial state it gets back is persisted with the row, in the transaction that also holds the
    // history row. `enter` runs first, so a rejected entry leaves no invoice behind.
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const initialState = await this.transitioner.enter(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
        payload.id,
        handlerMeta?.currentAccount ?? null,
        txHandlerMeta.repositoryOptions!,
      );

      await this.createService.main({ ...basePayload, stateId: initialState.id }, txHandlerMeta);
      await this.customFieldValueService.save(payload.id, customFieldValues, 'create', {
        transaction: tx,
      });
    });
    // #endregion

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
