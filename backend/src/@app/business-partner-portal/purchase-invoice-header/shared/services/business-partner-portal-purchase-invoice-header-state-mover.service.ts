import { BusinessPartnerPortalPurchaseInvoiceHeader } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION, HandlerMeta, type DrizzleDatabaseLike } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type AutomationStateMachineStateSnapshot,
  type IAutomationStateMachineReader,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE } from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

export interface BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput {
  invoiceId: string;
  toStateId: string;
  isAutomatic: boolean;
  account?: AuthenticatedAccount | null;
  handlerMeta?: HandlerMeta;
  /** Written together with `stateId`, in the same transaction: the move and the change commit or fail as one. */
  invoiceChanges?: { isDuplicateForced?: boolean };
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult {
  invoice: BusinessPartnerPortalPurchaseInvoiceHeader;
  state: AutomationStateMachineStateSnapshot;
}

/**
 * Moves an invoice to another state: the state-machine port and the `stateId` write in ONE
 * transaction, then what entering the state implies (the review notice) after it commits.
 *
 * It is the body of the transition operation, extracted so the identification pipeline can move
 * invoices without depending on the transition handler, which itself calls the pipeline (a DI and
 * ESM import cycle otherwise). It does NOT emit `…purchaseInvoiceHeader.transitioned`: only the
 * handler does, so a move made by the pipeline, the master listener or the extraction completion
 * emits nothing (no listener of that event exists).
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly stateEnteredService: BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
  ) {}

  async main({
    invoiceId,
    toStateId,
    isAutomatic,
    account,
    handlerMeta,
    invoiceChanges,
  }: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult> {
    const purchaseInvoiceHeader = await this.findByIdService.main(invoiceId, {}, handlerMeta);

    if (!purchaseInvoiceHeader) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${invoiceId}, not found`,
      );
    }

    // The port validates the edge against the STORED state and history is written in the same
    // transaction as the new `stateId`: the invoice changes only after the port accepts, and a
    // rejection rolls everything back.
    // `db.transaction` types its result as `unknown`: the callback returns the accepted state.
    const state = (await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const accepted = await this.transitioner.transition(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        invoiceId,
        purchaseInvoiceHeader.stateId,
        toStateId,
        isAutomatic,
        account ?? null,
        txHandlerMeta.repositoryOptions!,
      );

      await this.updateByIdService.main(
        { id: invoiceId, stateId: accepted.id, ...invoiceChanges },
        undefined,
        txHandlerMeta,
      );

      return accepted;
    })) as AutomationStateMachineStateSnapshot;

    const invoice = await this.findByIdService.main(invoiceId, {}, handlerMeta);

    await this.stateEnteredService.main(invoice, state);

    return { invoice, state };
  }

  /** The system moves the invoice: automatic mode, no account, so no role is checked. */
  async moveTo(
    invoiceId: string,
    stateCode: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult> {
    const target = await this.stateReader.findStateByCode(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
      stateCode,
    );

    if (!target) {
      throw new Error(
        `State "${stateCode}" is not configured for purchase invoices: invoice ${invoiceId} cannot move on`,
      );
    }

    return await this.main({
      invoiceId,
      toStateId: target.id,
      isAutomatic: true,
      handlerMeta,
    });
  }
}
