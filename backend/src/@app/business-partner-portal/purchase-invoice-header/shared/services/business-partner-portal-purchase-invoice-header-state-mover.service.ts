import { BusinessPartnerPortalPurchaseInvoiceHeader } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  type DrizzleDatabaseLike,
  type WrapperType,
} from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type AutomationStateMachineStateSnapshot,
  type IAutomationStateMachineReader,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, NotFoundException, forwardRef } from '@nestjs/common';
import { businessPartnerPortalApplyPurchaseInvoiceIssueChanges } from '../functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.js';
import type { BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode } from './business-partner-portal-purchase-invoice-header-issue.types.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import type { BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy } from './business-partner-portal-purchase-invoice-header-step-two-discrepancy.types.js';

/** The invoice columns a move writes in its own transaction, next to `stateId`. */
export interface BusinessPartnerPortalPurchaseInvoiceHeaderMoveChanges {
  isDuplicateForced?: boolean;
  /** A person accepted the review of the doubt: set only by accepting it, never by a generic move. */
  isDoubtResolved?: boolean;
  issues?: string[];
  stepTwoDiscrepancies?: BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy[];
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput {
  invoiceId: string;
  /**
   * The move happens only if the row, read under `SELECT ... FOR UPDATE` inside the move's
   * transaction, is still in this state; otherwise nothing is written. Use `moveIfIn`.
   */
  expectedFromStateId?: string;
  /**
   * Issues to add and to remove, applied to the issues of the row read under the same lock and
   * written in the same update as the state. Mutually exclusive with `invoiceChanges.issues`.
   */
  issueChanges?: {
    add?: BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode[];
    remove?: BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode[];
  };
  toStateId: string;
  isAutomatic: boolean;
  account?: AuthenticatedAccount | null;
  handlerMeta?: HandlerMeta;
  /** Written together with `stateId`, in the same transaction: the move and the change commit or fail as one. */
  invoiceChanges?: BusinessPartnerPortalPurchaseInvoiceHeaderMoveChanges;
  /**
   * Runs inside the same transaction, after the port and the state write, with the transaction in
   * its handler meta: what it writes commits with the move, and if it fails the move rolls back.
   */
  inTransaction?: (handlerMeta: HandlerMeta) => Promise<void>;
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
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-053
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-052
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    // Cycle with the producer reached through state-entered: see the producer constructor.
    @Inject(forwardRef(() => BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService))
    private readonly stateEnteredService: WrapperType<BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService>,
  ) {}

  async main(
    input: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult> {
    // Without `expectedFromStateId` the move never skips.
    return (await this.run(input))!;
  }

  /**
   * Moves the invoice only if the row, locked inside the transaction of the move, is still in
   * `expectedFromStateId`. Returns `null`, having written nothing, when it is not: another job or a
   * person moved it first.
   */
  async moveIfIn(
    input: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput & {
      expectedFromStateId: string;
    },
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult | null> {
    return await this.run(input);
  }

  private async run({
    invoiceId,
    toStateId,
    isAutomatic,
    account,
    handlerMeta,
    invoiceChanges,
    inTransaction,
    expectedFromStateId,
    issueChanges,
  }: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult | null> {
    const purchaseInvoiceHeader = await this.findByIdService.main(invoiceId, {}, handlerMeta);

    if (!purchaseInvoiceHeader) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${invoiceId}, not found`,
      );
    }

    const isLocked = expectedFromStateId !== undefined || issueChanges !== undefined;

    // The port validates the edge against the STORED state and history is written in the same
    // transaction as the new `stateId`: the invoice changes only after the port accepts, and a
    // rejection rolls everything back.
    // `db.transaction` types its result as `unknown`: the callback returns the accepted state, or
    // null when the locked row is no longer in the expected state.
    const state = (await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const stored = isLocked
        ? await this.repository.findByIdForUpdate(invoiceId, { transaction: tx })
        : purchaseInvoiceHeader;

      if (!stored) {
        throw new NotFoundException(
          `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${invoiceId}, not found`,
        );
      }

      if (expectedFromStateId !== undefined && stored.stateId !== expectedFromStateId) {
        return null;
      }

      const accepted = await this.transitioner.transition(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
        invoiceId,
        stored.stateId,
        toStateId,
        isAutomatic,
        account ?? null,
        txHandlerMeta.repositoryOptions!,
      );

      await this.updateByIdService.main(
        {
          id: invoiceId,
          stateId: accepted.id,
          ...invoiceChanges,
          ...(issueChanges && {
            issues: businessPartnerPortalApplyPurchaseInvoiceIssueChanges(stored.issues, [
              { set: issueChanges.add ?? [], clear: issueChanges.remove ?? [] },
            ]),
          }),
        },
        undefined,
        txHandlerMeta,
      );

      await inTransaction?.(txHandlerMeta);

      return accepted;
    })) as AutomationStateMachineStateSnapshot | null;

    if (!state) return null;

    const invoice = await this.findByIdService.main(invoiceId, {}, handlerMeta);

    await this.stateEnteredService.main(invoice, state);

    return { invoice, state };
  }

  /** The system moves the invoice: automatic mode, no account, so no role is checked. */
  async moveTo(
    invoiceId: string,
    stateCode: string,
    handlerMeta?: HandlerMeta,
    /** Written inside the transaction of the move: see `inTransaction` of `main`. */
    inTransaction?: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput['inTransaction'],
    /** Written in the same update as the state: see the input of `main`. */
    extra?: Pick<
      BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput,
      'invoiceChanges' | 'issueChanges'
    >,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult> {
    const target = await this.stateReader.findStateByCode(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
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
      inTransaction,
      ...extra,
    });
  }

  /** Moves the invoice (the system, or a person when `extra.account` is given) only if it is still in `fromStateCode`: see `moveIfIn`. */
  async moveToIfIn(
    invoiceId: string,
    fromStateCode: string,
    toStateCode: string,
    /** Written in the same update as the state. With an `account` the move is manual: its roles are checked. */
    extra?: Pick<
      BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput,
      'invoiceChanges' | 'issueChanges' | 'account'
    >,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult | null> {
    const [from, to] = await Promise.all([
      this.stateReader.findStateByCode(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
        fromStateCode,
      ),
      this.stateReader.findStateByCode(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
        toStateCode,
      ),
    ]);

    if (!from || !to) {
      throw new Error(
        `State "${!from ? fromStateCode : toStateCode}" is not configured for purchase invoices: invoice ${invoiceId} cannot move on`,
      );
    }

    return await this.moveIfIn({
      invoiceId,
      expectedFromStateId: from.id,
      toStateId: to.id,
      isAutomatic: !extra?.account,
      ...extra,
    });
  }
}
