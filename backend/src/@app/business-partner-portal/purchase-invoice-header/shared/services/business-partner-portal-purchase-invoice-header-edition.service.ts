import type {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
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

/** `currentAccount` is the user of a manual assignment, recorded in its copy trace line. */
export type BusinessPartnerPortalPurchaseInvoiceHeaderEditionMeta = HandlerMeta & {
  currentAccount?: AuthenticatedAccount;
};

/** The columns an edition writes: the payload minus the custom-field values, which have their own writer. */
export type BusinessPartnerPortalPurchaseInvoiceHeaderEditionPayload = Omit<
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
  'customFieldValues'
>;

/** What `prepare` decided, to be persisted in the caller's transaction. */
export interface BusinessPartnerPortalPurchaseInvoiceHeaderPreparedEdition {
  delta: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput;
  traces: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyTrace[];
}

/**
 * The edition of one purchase invoice header shared by update-by-id and the review save: the lock,
 * the OUTGOING payment-method check, the delta, the master-data copy, the persistence of the row
 * with its copy traces and custom-field values in the caller's transaction, and the re-read after the
 * commit. A save only saves: it changes neither the state nor the issues and evaluates no rules
 * table; reprocessing is the manual transition. The callers differ in everything around it; they
 * must not differ here.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-057
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-063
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
  ) {}

  /** Reads the invoice with the category of its state and rejects one outside review and error (409). */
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

    // Only an invoice in review or in error is editable.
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
    // blueprint/harness-rules/persistence-integrity.md.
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
            supplierAddressLine1: invoice.supplierAddressLine1,
            supplierAddressLine2: invoice.supplierAddressLine2,
            supplierCity: invoice.supplierCity,
            supplierPostalCode: invoice.supplierPostalCode,
            supplierProvince: invoice.supplierProvince,
            supplierCountryCode: invoice.supplierCountryCode,
            // The invoice's resulting position: a payload that sets one keeps it.
            fiscalPositionId:
              dataToUpdate.fiscalPositionId === undefined
                ? invoice.fiscalPositionId
                : dataToUpdate.fiscalPositionId,
          },
          businessPartnerId: supplierId,
          origin,
          accountId,
          handlerMeta,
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
          handlerMeta,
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
    };
  }

  /**
   * Writes the row, the copy trace lines and the header custom-field values inside the caller's
   * transaction, so they commit or roll back as one unit.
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

  /** What follows the commit: the saved invoice as stored, nothing else. */
  async afterCommit(
    prepared: BusinessPartnerPortalPurchaseInvoiceHeaderPreparedEdition,
    {
      constraint,
      handlerMeta,
    }: {
      constraint?: QueryStatement;
      handlerMeta?: BusinessPartnerPortalPurchaseInvoiceHeaderEditionMeta;
    },
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    return await this.findByIdService.main(prepared.delta.id, constraint, handlerMeta);
  }
}
