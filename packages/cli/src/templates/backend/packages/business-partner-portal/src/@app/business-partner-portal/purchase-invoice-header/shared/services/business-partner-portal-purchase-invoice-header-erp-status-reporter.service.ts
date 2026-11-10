import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION, HandlerMeta, type DrizzleDatabaseLike } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type AutomationStateMachineStateSnapshot,
  type IAutomationStateMachineReader,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE as ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ERP_STATUS_FIELD as ERP_STATUS_FIELD,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE as STATE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD as STATE_FIELD,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

export interface BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterInput {
  invoiceId: string;
  /** Code of the ERP state the caller reports (`POSTED`, `PAID`, ...). */
  code: string;
  /** The account that reports: it is written in the history rows and its roles are checked. */
  account: AuthenticatedAccount | null;
  handlerMeta?: HandlerMeta;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterResult {
  id: string;
  erpStatusId: string;
  code: string;
}

/**
 * Records the accounting state the ERP reports for a sent invoice. The state-machine port and the
 * `erpStatusId` write run in ONE transaction, on the row locked with `SELECT ... FOR UPDATE`, so
 * two concurrent first reports cannot both enter the machine. It never writes `stateId`: the ERP
 * state is another dimension from the workflow state.
 *
 * The first report of an invoice (`erpStatusId` null) enters the machine at its initial state and
 * moves to the reported code in the same transaction. Every move is MANUAL, so the port checks the
 * roles of `account` and writes its id in the history row.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-065
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-066
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
  ) {}

  async main({
    invoiceId,
    code,
    account,
    handlerMeta,
  }: BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterInput): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterResult> {
    // The machine is read before the transaction: a read inside it takes a second connection from
    // the pool while the first one holds the row lock.
    const [sent, archived, target] = await Promise.all([
      this.stateReader.findStateByCode(ENTITY_TYPE, STATE_FIELD, STATE.SENT),
      this.stateReader.findStateByCode(ENTITY_TYPE, STATE_FIELD, STATE.ARCHIVED),
      this.stateReader.findStateByCode(ENTITY_TYPE, ERP_STATUS_FIELD, code),
    ]);

    // `db.transaction` types its result as `unknown`: the callback returns the accepted state.
    const accepted = (await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const stored = await this.repository.findByIdForUpdate(invoiceId, { transaction: tx });

      if (!stored) {
        throw new NotFoundException(
          `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${invoiceId}, not found`,
        );
      }

      if (stored.stateId !== sent?.id && stored.stateId !== archived?.id) {
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${invoiceId} is not in the ${STATE.SENT} or ${STATE.ARCHIVED} state and cannot receive an ERP status`,
          translation: 'business-partner-portal.error.purchaseInvoiceErpStatusNeedsSent',
        });
      }

      if (!target) {
        // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: `The ERP status "${code}" is not configured for purchase invoices`,
          translation: 'business-partner-portal.error.purchaseInvoiceErpStatusUnknown',
          params: { code },
        });
      }

      const fromStateId =
        stored.erpStatusId ??
        (
          await this.transitioner.enter(
            ENTITY_TYPE,
            ERP_STATUS_FIELD,
            invoiceId,
            account,
            txHandlerMeta.repositoryOptions!,
          )
        ).id;

      // The same code again has no edge in the machine: the port rejects it as not allowed.
      const state = await this.transitioner.transition(
        ENTITY_TYPE,
        ERP_STATUS_FIELD,
        invoiceId,
        fromStateId,
        target.id,
        false,
        account,
        txHandlerMeta.repositoryOptions!,
      );

      await this.updateByIdService.main(
        { id: invoiceId, erpStatusId: state.id },
        undefined,
        txHandlerMeta,
      );

      return state;
    })) as AutomationStateMachineStateSnapshot;

    return { id: invoiceId, erpStatusId: accepted.id, code: accepted.code };
  }
}
