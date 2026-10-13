/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the whole body. The scaffold takes an update-by-id
 * payload and returns a boolean; this operation takes the whole edited invoice (design D3), returns
 * it saved, and is the single write door of lines, line taxes and breakdown rows (design D4).
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalSavePurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/create/business-partner-portal-create-purchase-invoice-position-tax.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/delete/business-partner-portal-delete-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/update/business-partner-portal-update-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionService } from '@app/business-partner-portal/purchase-invoice-position/application/create/business-partner-portal-create-purchase-invoice-position.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueService } from '@app/business-partner-portal/purchase-invoice-position/application/custom-field-value/business-partner-portal-purchase-invoice-position-custom-field-value.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/delete/business-partner-portal-delete-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/update/business-partner-portal-update-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/create/business-partner-portal-create-purchase-invoice-tax-breakdown.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/delete/business-partner-portal-delete-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/update/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.service.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput } from '../../shared/functions/business-partner-portal-build-purchase-invoice-review-derive-input.function.js';
import {
  businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan,
  type BusinessPartnerPortalPurchaseInvoiceReviewWritePlan,
} from '../../shared/functions/business-partner-portal-build-purchase-invoice-review-write-plan.function.js';
import { businessPartnerPortalDerivePurchaseInvoiceReview } from '../../shared/functions/business-partner-portal-derive-purchase-invoice-review.function.js';
// Leaf imports, not the `shared` barrel: the edition service reaches the identification services, and
// a barrel import would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderEditionMeta,
  type BusinessPartnerPortalPurchaseInvoiceHeaderEditionPayload,
} from '../../shared/services/business-partner-portal-purchase-invoice-header-edition.service.js';
import { BusinessPartnerPortalPurchaseInvoiceReviewContextService } from '../../shared/services/business-partner-portal-purchase-invoice-review-context.service.js';

@Injectable()
export class BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly editionService: BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
    private readonly contextService: BusinessPartnerPortalPurchaseInvoiceReviewContextService,
    private readonly createPositionService: BusinessPartnerPortalCreatePurchaseInvoicePositionService,
    private readonly updatePositionService: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService,
    private readonly deletePositionService: BusinessPartnerPortalDeletePurchaseInvoicePositionByIdService,
    private readonly createPositionTaxService: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService,
    private readonly updatePositionTaxService: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService,
    private readonly deletePositionTaxService: BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService,
    private readonly createBreakdownService: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService,
    private readonly updateBreakdownService: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService,
    private readonly deleteBreakdownService: BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService,
    private readonly positionCustomFieldValueService: BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueService,
  ) {}

  /**
   * The order matters. `@ApplySchema` validates the payload, lines and custom-field values against
   * the FieldSchemas first (400, nothing read or written). Then the lock (409), the reads, the
   * derivation (the SAME call as the preview) and the payment-method check, all before the
   * transaction. Inside it, one commit-or-rollback unit: the header delta with the derived
   * `subtotal`, `taxAmount` and `totalAmount`, the copy traces, the custom-field values and the line plan. After
   * the commit only the rules evaluation runs (or the release of a blocked invoice): the save never
   * moves the invoice back to EXTRACTED and never re-runs the tax validation. Reads that depend on
   * the stored rows happen before the transaction because the purchase-tax port takes no
   * transaction handle: reading it inside would take a second pooled connection.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-006
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-007
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-016
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-011
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-020
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-018
   */
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalSavePurchaseInvoiceHeaderInput,
    handlerMeta?: BusinessPartnerPortalPurchaseInvoiceHeaderEditionMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const {
      positions,
      taxBreakdownAmounts,
      isSupplierSelected,
      isLegalEntitySelected,
      customFieldValues,
      ...headerFields
    } = payload;

    const invoice = await this.editionService.loadEditable(payload.id, undefined, handlerMeta);
    const context = await this.contextService.load(
      payload.id,
      { businessPartnerId: payload.businessPartnerId, legalEntityId: payload.legalEntityId },
      handlerMeta,
    );
    const derived = businessPartnerPortalDerivePurchaseInvoiceReview(
      businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({ payload, context }),
    );

    const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan({
      invoiceId: payload.id,
      stored: context.stored,
      desired: {
        positions: positions.map(({ id, description, positionTotal }) => ({
          id,
          description,
          positionTotal,
          taxes: derived.positions.find((position) => position.id === id)?.taxes ?? [],
        })),
        taxBreakdowns: derived.taxBreakdowns,
      },
      newId: randomUUID,
    });

    // The delta takes only what changed. Drizzle hands numeric columns back as strings, so the
    // derived amounts are compared as numbers; an absent key is never written (a null
    // `legalEntityId` is "no selection" here: the review assigns or keeps, it never unassigns).
    const editionPayload = Object.fromEntries(
      Object.entries({
        ...headerFields,
        legalEntityId: headerFields.legalEntityId ?? undefined,
        subtotal: Number(invoice.subtotal) === derived.subtotal ? undefined : derived.subtotal,
        taxAmount: Number(invoice.taxAmount) === derived.taxAmount ? undefined : derived.taxAmount,
        totalAmount:
          Number(invoice.totalAmount) === derived.totalAmount ? undefined : derived.totalAmount,
      }).filter(([, value]) => value !== undefined),
    ) as BusinessPartnerPortalPurchaseInvoiceHeaderEditionPayload;

    const prepared = await this.editionService.prepare({
      invoice,
      payload: editionPayload,
      isSupplierSelected,
      isLegalEntitySelected,
      handlerMeta,
    });

    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };

      await this.editionService.persist(prepared, { customFieldValues, handlerMeta, tx });
      await this.executePlan(plan, txHandlerMeta);

      // After the plan, so the line of a new position exists; a removed line takes its values with
      // it through the cascade of the satellite table.
      for (const { id, customFieldValues: lineCustomFieldValues } of positions) {
        await this.positionCustomFieldValueService.save(id, lineCustomFieldValues, 'update', {
          transaction: tx,
        });
      }
    });

    return (await this.editionService.afterCommit(prepared, { handlerMeta })).invoice;
  }

  /**
   * Children before parents on deletion (breakdown, taxes, lines), parents before children on
   * creation (lines, taxes, breakdown), then the updates. Sequential: the insert order of the lines
   * is their stored order.
   */
  private async executePlan(
    plan: BusinessPartnerPortalPurchaseInvoiceReviewWritePlan,
    txHandlerMeta: HandlerMeta,
  ): Promise<void> {
    for (const id of plan.deleteBreakdownIds) {
      await this.deleteBreakdownService.main(id, undefined, txHandlerMeta);
    }
    for (const id of plan.deletePositionTaxIds) {
      await this.deletePositionTaxService.main(id, undefined, txHandlerMeta);
    }
    for (const id of plan.deletePositionIds) {
      await this.deletePositionService.main(id, undefined, txHandlerMeta);
    }

    for (const position of plan.createPositions) {
      await this.createPositionService.main(position, txHandlerMeta);
    }
    for (const tax of plan.createPositionTaxes) {
      await this.createPositionTaxService.main(tax, txHandlerMeta);
    }
    for (const breakdown of plan.createBreakdowns) {
      await this.createBreakdownService.main(breakdown, txHandlerMeta);
    }

    for (const position of plan.updatePositions) {
      await this.updatePositionService.main(position, undefined, txHandlerMeta);
    }
    for (const tax of plan.updatePositionTaxes) {
      await this.updatePositionTaxService.main(tax, undefined, txHandlerMeta);
    }
    for (const breakdown of plan.updateBreakdowns) {
      await this.updateBreakdownService.main(breakdown, undefined, txHandlerMeta);
    }
  }
}
