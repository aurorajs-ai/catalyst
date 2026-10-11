/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
// #region customizations
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
  BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
  businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable,
} from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
// Leaf imports, not the `shared` barrels: the identification services reach the transition handler's
// dependencies, and a barrel import would close the require cycle documented in
// shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
// #endregion
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService } from '../custom-field-value/business-partner-portal-purchase-invoice-header-custom-field-value.service.js';

@Injectable()
export class BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    // #region customizations
    private readonly customFieldValueService: BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService,
    private readonly paymentMethodService: BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly masterDataCopyService: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly identificationService: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    private readonly rulesEvaluationService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
    // #endregion
  ) {}

  /**
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-007
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-016
   */
  @EmitEvent('businessPartnerPortal.purchaseInvoiceHeader.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
    constraint?: QueryStatement,
    // #region customizations
    // `currentAccount` is the user of a manual assignment, recorded in its copy trace line.
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
    // #endregion
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const { customFieldValues, ...basePayload } = payload;
    const purchaseInvoiceHeader = await this.findByIdService.main(
      payload.id,
      // #region customizations
      // The edition lock reads the category of the current state, so the read asks for it.
      {
        ...constraint,
        relations: { ...constraint?.relations, state: { relations: { category: true } } },
      },
      // #endregion
      handlerMeta,
    );

    if (!purchaseInvoiceHeader) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id}, not found`,
      );
    }

    // #region customizations
    // An invoice sent to SAP or archived is no longer editable.
    businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable(purchaseInvoiceHeader);

    // Only when the payload carries paymentMethodId: an update without it does not re-check.
    if (payload.paymentMethodId !== undefined) {
      await this.paymentMethodService.assertPaymentMethodIsOutgoing(
        payload.paymentMethodId,
        handlerMeta,
      );
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    // basePayload (customFieldValues already stripped) — the relation is
    // never a column the parent's own diff/update path should ever see.
    const dataToUpdate = Obj.diffAtomic(basePayload, purchaseInvoiceHeader);

    // #region customizations
    // A supplier or legal entity that changes to a non-null id copies the master's fiscal data,
    // which wins over the values of the same payload; delta and trace lines commit together.
    const accountId = handlerMeta?.currentAccount?.id ?? null;
    const origin = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.MANUAL_ASSIGNMENT;
    const isSupplierAssigned = !!dataToUpdate.businessPartnerId;
    const isLegalEntityAssigned = !!dataToUpdate.legalEntityId;
    const supplierCopy = isSupplierAssigned
      ? await this.masterDataCopyService.supplier({
          invoice: {
            id: payload.id,
            supplierLegalName: purchaseInvoiceHeader.supplierLegalName,
            supplierTin: purchaseInvoiceHeader.supplierTin,
            // The invoice's resulting position: a payload that sets one keeps it.
            fiscalPositionId:
              dataToUpdate.fiscalPositionId === undefined
                ? purchaseInvoiceHeader.fiscalPositionId
                : dataToUpdate.fiscalPositionId,
          },
          businessPartnerId: dataToUpdate.businessPartnerId!,
          origin,
          accountId,
        })
      : null;
    const legalEntityCopy = isLegalEntityAssigned
      ? await this.masterDataCopyService.legalEntity({
          invoice: {
            id: payload.id,
            legalEntityLegalName: purchaseInvoiceHeader.legalEntityLegalName,
            legalEntityTin: purchaseInvoiceHeader.legalEntityTin,
          },
          legalEntityId: dataToUpdate.legalEntityId!,
          origin,
          accountId,
        })
      : null;
    // #endregion

    const delta = {
      ...dataToUpdate,
      // #region customizations
      ...supplierCopy?.changes,
      ...legalEntityCopy?.changes,
      // #endregion
      id: payload.id,
    };

    // #region customizations
    // One transaction: the row, the copy trace lines and the custom field values commit together,
    // so the rules evaluation below sees the values this save wrote.
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };

      await this.updateByIdService.main(delta, constraint, txHandlerMeta);

      for (const copy of [supplierCopy, legalEntityCopy]) {
        if (copy) await this.createTraceService.main(copy.trace, txHandlerMeta);
      }

      await this.customFieldValueService.save(payload.id, customFieldValues, 'update', {
        transaction: tx,
      });
    });
    // #endregion

    // The saved invoice, read before any rule can delete it: it is what a deleting rule leaves to return.
    const saved = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    // A supplier is what the blocked invoice was waiting for: it re-enters the flow through the
    // automatic edge, which skips the role check of the manual transition (owner decision). The
    // identification includes the rules evaluation, so this path does not run it a second time.
    let isDeleted: boolean;

    if (
      isSupplierAssigned &&
      purchaseInvoiceHeader.state?.code ===
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.BLOCKED_WITHOUT_SUPPLIER
    ) {
      await this.stateMover.moveTo(
        payload.id,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.EXTRACTED,
      );
      ({ isDeleted } = await this.identificationService.main(
        payload.id,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RE_IDENTIFICATION,
        handlerMeta?.currentAccount,
      ));
    } else {
      // Every other save sends the invoice back to the engine, whose actions run again (PRD F8).
      ({ isDeleted } = await this.rulesEvaluationService.main({
        invoiceId: payload.id,
        handlerMeta,
      }));
    }

    if (isDeleted) return saved;
    // #endregion

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
