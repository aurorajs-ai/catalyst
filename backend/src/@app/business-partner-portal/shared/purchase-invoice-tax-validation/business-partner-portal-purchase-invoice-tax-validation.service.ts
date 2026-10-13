import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/get/business-partner-portal-get-purchase-invoice-position-taxes.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/update/business-partner-portal-update-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/get/business-partner-portal-get-purchase-invoice-tax-breakdowns.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/update/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  uuid,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER,
  type IBusinessPartnerPortalPurchaseTaxReader,
} from '@bridges/business-partner-portal/purchase-tax/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { businessPartnerPortalValidatePurchaseInvoiceTaxes } from './business-partner-portal-purchase-invoice-tax-rules.function.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

/** Drizzle returns numeric columns as strings. */
const toNumber = (value: unknown): number => Number(value);
const toNullableNumber = (value: unknown): number | null =>
  value === null || value === undefined ? null : Number(value);

/**
 * Step four of the identification: matches the taxes read from the invoice with the fiscal
 * catalog and checks its arithmetic (`businessPartnerPortalValidatePurchaseInvoiceTaxes`). It applies only to an invoice still in `EXTRACTED`: an
 * earlier step that moved it (blocked, review, duplicate) leaves it alone.
 *
 * It stores the `taxId` of every row whose match changed and the trace rows of all findings in one
 * transaction, then moves the invoice to `IN_REVIEW` when any finding requires it. Entering
 * `IN_REVIEW` sends the review notice. The move is a separate transaction of the state mover, as
 * in the verdict step. It reads data already stored and calls no provider, so re-running it is safe.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-019
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceTaxValidationService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly findLegalEntityService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly getPositionsService: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
    private readonly getPositionTaxesService: BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService,
    private readonly getBreakdownsService: BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService,
    private readonly updatePositionTaxService: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService,
    private readonly updateBreakdownService: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER)
    private readonly taxReader: IBusinessPartnerPortalPurchaseTaxReader,
  ) {}

  async main(invoiceId: string): Promise<void> {
    const invoice = await this.findInvoiceService.main(invoiceId);
    const extracted = await this.stateReader.findStateByCode(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
      STATE.EXTRACTED,
    );

    if (invoice.stateId !== extracted?.id) return;

    // An EXTRACTED invoice always has one: without it the verdict step sent it to review.
    if (!invoice.legalEntityId) {
      throw new Error(`Invoice ${invoiceId} is EXTRACTED without a legal entity`);
    }

    const legalEntityId = invoice.legalEntityId;
    const [{ legalEntity, catalog }, { positions, positionTaxes }, breakdowns] = await Promise.all([
      (async () => {
        const legalEntity = await this.findLegalEntityService.main(legalEntityId);

        return {
          legalEntity,
          catalog: await this.taxReader.findActivePurchaseTaxesByCountry(legalEntity.countryId),
        };
      })(),
      (async () => {
        const positions = await this.getPositionsService.main({
          where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
        });

        return {
          positions,
          positionTaxes:
            positions.length > 0
              ? await this.getPositionTaxesService.main({
                  where: { purchaseInvoicePositionId: { in: positions.map(({ id }) => id) } },
                })
              : [],
        };
      })(),
      this.getBreakdownsService.main({
        where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
      }),
    ]);

    const result = businessPartnerPortalValidatePurchaseInvoiceTaxes({
      header: {
        subtotal: toNumber(invoice.subtotal),
        totalAmount: toNumber(invoice.totalAmount),
        taxAmount: toNumber(invoice.taxAmount),
        fiscalPositionId: invoice.fiscalPositionId ?? null,
      },
      positions: positions.map((position) => ({
        id: position.id,
        positionTotal: toNumber(position.positionTotal),
        taxes: positionTaxes
          .filter((tax) => tax.purchaseInvoicePositionId === position.id)
          .map((tax) => ({
            id: tax.id,
            taxId: tax.taxId ?? null,
            percentage: toNullableNumber(tax.percentage),
            amount: toNullableNumber(tax.amount),
          })),
      })),
      breakdowns: breakdowns.map((row) => ({
        id: row.id,
        taxId: row.taxId ?? null,
        percentage: toNullableNumber(row.percentage),
        base: toNullableNumber(row.base),
        amount: toNullableNumber(row.amount),
      })),
      legalEntity: {
        administrativeAreaLevel1Id: legalEntity.administrativeAreaLevel1Id ?? null,
        sendWithUnmatchedTaxes: legalEntity.sendWithUnmatchedTaxes,
        rowAmountTolerance: toNumber(legalEntity.rowAmountTolerance),
        totalAmountTolerance: toNumber(legalEntity.totalAmountTolerance),
      },
      catalog,
    });

    const storedTaxIds = new Map<string, string | null>([
      ...positionTaxes.map((tax) => [`POSITION_TAX:${tax.id}`, tax.taxId ?? null] as const),
      ...breakdowns.map((row) => [`TAX_BREAKDOWN:${row.id}`, row.taxId ?? null] as const),
    ]);
    const changedMatches = result.matches.filter(
      ({ rowKind, rowId, taxId }) => storedTaxIds.get(`${rowKind}:${rowId}`) !== taxId,
    );

    if (changedMatches.length > 0 || result.traces.length > 0) {
      await this.db.transaction(async (tx) => {
        const txHandlerMeta: HandlerMeta = { repositoryOptions: { transaction: tx } };

        for (const { rowKind, rowId, taxId } of changedMatches) {
          const service =
            rowKind === 'POSITION_TAX'
              ? this.updatePositionTaxService
              : this.updateBreakdownService;

          await service.main({ id: rowId, taxId }, undefined, txHandlerMeta);
        }
        for (const trace of result.traces) {
          await this.createTraceService.main(
            { id: uuid(), purchaseInvoiceHeaderId: invoiceId, accountId: null, ...trace },
            txHandlerMeta,
          );
        }
      });
    }

    if (result.requiresReview) {
      await this.stateMover.moveTo(invoiceId, STATE.IN_REVIEW);
    }
  }
}
