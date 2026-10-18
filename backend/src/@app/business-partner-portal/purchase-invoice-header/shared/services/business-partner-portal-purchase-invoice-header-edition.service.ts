import type {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';
import {
  BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
  type BusinessPartnerPortalPurchaseInvoiceMasterDataCopyTrace,
} from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  HandlerMeta,
  Obj,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService } from '../../application/custom-field-value/business-partner-portal-purchase-invoice-header-custom-field-value.service.js';
import { businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable } from '../functions/business-partner-portal-assert-purchase-invoice-header-is-editable.function.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from './business-partner-portal-purchase-invoice-header-payment-method.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from './business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from './business-partner-portal-purchase-invoice-header-state-mover.service.js';

/** `currentAccount` is the user of a manual assignment, recorded in its copy trace line. */
export type BusinessPartnerPortalPurchaseInvoiceHeaderEditionMeta = HandlerMeta & {
  currentAccount?: AuthenticatedAccount;
};

/** The columns an edition writes: the payload minus the custom-field values, which have their own writer. */
export type BusinessPartnerPortalPurchaseInvoiceHeaderEditionPayload = Omit<
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
  'customFieldValues'
>;

/** What `prepare` decided, to be persisted in the caller's transaction and acted on after commit. */
export interface BusinessPartnerPortalPurchaseInvoiceHeaderPreparedEdition {
  delta: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput;
  traces: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyTrace[];
  isSupplierAssigned: boolean;
  wasBlockedWithoutSupplier: boolean;
}

/**
 * The edition of one purchase invoice header shared by update-by-id and the review save: the lock,
 * the OUTGOING payment-method check, the delta, the master-data copy, the persistence of the row
 * with its copy traces and custom-field values in the caller's transaction, and what follows the
 * commit (the release of a blocked invoice, or the rules evaluation alone). The callers differ in
 * everything around it; they must not differ here.
 *
 * Imports are by leaf file, never the `shared` barrels: the identification services reach the
 * transition handler's dependencies, and a barrel import would close the require cycle documented
 * in `shared/purchase-invoice-extraction/index.ts`.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-006
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-007
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-024
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderEditionService {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly customFieldValueService: BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService,
    private readonly paymentMethodService: BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
    private readonly masterDataCopyService: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly identificationService: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    private readonly rulesEvaluationService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
  ) {}

  /** Reads the invoice with the category of its state and rejects a sent or archived one (409). */
  async loadEditable(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const invoice = await this.findByIdService.main(
      id,
      // The edition lock reads the category of the current state, so the read asks for it.
      {
        ...constraint,
        relations: { ...constraint?.relations, state: { relations: { category: true } } },
      },
      handlerMeta,
    );

    if (!invoice) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${id}, not found`,
      );
    }

    // An invoice sent to SAP or archived is no longer editable.
    businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable(invoice);

    return invoice;
  }

  /**
   * Checks the payment method (only when the payload carries `paymentMethodId`), computes the delta
   * and the master-data copy. A supplier or legal entity that changes to a non-null id copies the
   * master's fiscal data; so does `isSupplierSelected` / `isLegalEntitySelected` (only the review
   * save passes them) for the supplier / legal entity of the payload, even when it is the same one.
   * The copy wins over the values of the same payload.
   */
  async prepare({
    invoice,
    payload,
    isSupplierSelected = false,
    isLegalEntitySelected = false,
    handlerMeta,
  }: {
    invoice: BusinessPartnerPortalPurchaseInvoiceHeader;
    payload: BusinessPartnerPortalPurchaseInvoiceHeaderEditionPayload;
    isSupplierSelected?: boolean;
    isLegalEntitySelected?: boolean;
    handlerMeta?: BusinessPartnerPortalPurchaseInvoiceHeaderEditionMeta;
  }): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderPreparedEdition> {
    if (payload.paymentMethodId !== undefined) {
      await this.paymentMethodService.assertPaymentMethodIsOutgoing(
        payload.paymentMethodId,
        handlerMeta,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, invoice);

    const accountId = handlerMeta?.currentAccount?.id ?? null;
    const origin = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.MANUAL_ASSIGNMENT;
    const supplierId =
      dataToUpdate.businessPartnerId || (isSupplierSelected ? payload.businessPartnerId : null);
    const legalEntityId =
      dataToUpdate.legalEntityId || (isLegalEntitySelected ? payload.legalEntityId : null);
    const supplierCopy = supplierId
      ? await this.masterDataCopyService.supplier({
          invoice: {
            id: payload.id,
            supplierLegalName: invoice.supplierLegalName,
            supplierTin: invoice.supplierTin,
            // The invoice's resulting position: a payload that sets one keeps it.
            fiscalPositionId:
              dataToUpdate.fiscalPositionId === undefined
                ? invoice.fiscalPositionId
                : dataToUpdate.fiscalPositionId,
          },
          businessPartnerId: supplierId,
          origin,
          accountId,
        })
      : null;
    const legalEntityCopy = legalEntityId
      ? await this.masterDataCopyService.legalEntity({
          invoice: {
            id: payload.id,
            legalEntityLegalName: invoice.legalEntityLegalName,
            legalEntityTin: invoice.legalEntityTin,
          },
          legalEntityId,
          origin,
          accountId,
        })
      : null;

    return {
      delta: {
        ...dataToUpdate,
        ...supplierCopy?.changes,
        ...legalEntityCopy?.changes,
        id: payload.id,
      },
      traces: [supplierCopy?.trace, legalEntityCopy?.trace].filter(
        (trace): trace is BusinessPartnerPortalPurchaseInvoiceMasterDataCopyTrace => !!trace,
      ),
      isSupplierAssigned: !!supplierId,
      wasBlockedWithoutSupplier:
        invoice.state?.code ===
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.BLOCKED_WITHOUT_SUPPLIER,
    };
  }

  /**
   * Writes the row, the copy trace lines and the header custom-field values inside the caller's
   * transaction, so the rules evaluation after the commit sees the values this edition wrote.
   */
  async persist(
    prepared: BusinessPartnerPortalPurchaseInvoiceHeaderPreparedEdition,
    {
      customFieldValues,
      constraint,
      handlerMeta,
      tx,
    }: {
      customFieldValues?: BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput[] | null;
      constraint?: QueryStatement;
      handlerMeta?: BusinessPartnerPortalPurchaseInvoiceHeaderEditionMeta;
      tx: DrizzleDatabaseLike;
    },
  ): Promise<void> {
    const txHandlerMeta: HandlerMeta = {
      ...handlerMeta,
      repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
    };

    await this.updateByIdService.main(prepared.delta, constraint, txHandlerMeta);

    for (const trace of prepared.traces) {
      await this.createTraceService.main(trace, txHandlerMeta);
    }

    await this.customFieldValueService.save(prepared.delta.id, customFieldValues, 'update', {
      transaction: tx,
    });
  }

  /**
   * What follows the commit. The saved invoice is read before any rule can delete it: it is what a
   * deleting rule leaves to return. A supplier is what a blocked invoice was waiting for: it
   * re-enters the flow through the automatic edge, which skips the role check of the manual
   * transition (owner decision), and the identification includes both rules evaluations, so that
   * path does not run them a second time. Every other save sends the invoice back to the engine
   * alone: the supplier-identification table first, then the business table.
   */
  async afterCommit(
    prepared: BusinessPartnerPortalPurchaseInvoiceHeaderPreparedEdition,
    {
      constraint,
      handlerMeta,
    }: {
      constraint?: QueryStatement;
      handlerMeta?: BusinessPartnerPortalPurchaseInvoiceHeaderEditionMeta;
    },
  ): Promise<{ isDeleted: boolean; invoice: BusinessPartnerPortalPurchaseInvoiceHeader }> {
    const invoiceId = prepared.delta.id;
    const saved = await this.findByIdService.main(invoiceId, constraint, handlerMeta);
    let isDeleted: boolean;

    if (prepared.isSupplierAssigned && prepared.wasBlockedWithoutSupplier) {
      await this.stateMover.moveTo(
        invoiceId,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.EXTRACTED,
      );
      ({ isDeleted } = await this.identificationService.main(
        invoiceId,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RE_IDENTIFICATION,
        handlerMeta?.currentAccount,
      ));
    } else {
      // Same order as the pipeline: identification first, so the business rules see its supplier.
      await this.rulesEvaluationService.identifySupplier({ invoiceId, handlerMeta });
      ({ isDeleted } = await this.rulesEvaluationService.main({ invoiceId, handlerMeta }));
    }

    if (isDeleted) return { isDeleted, invoice: saved };

    return {
      isDeleted,
      invoice: await this.findByIdService.main(invoiceId, constraint, handlerMeta),
    };
  }
}
