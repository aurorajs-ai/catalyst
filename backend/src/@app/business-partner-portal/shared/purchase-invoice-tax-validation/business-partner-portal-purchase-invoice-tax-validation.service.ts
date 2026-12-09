import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import type { BusinessPartnerPortalPurchaseInvoiceIssueChange } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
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
  BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER,
  type IBusinessPartnerPortalPurchaseTaxReader,
} from '@bridges/business-partner-portal/purchase-tax/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { businessPartnerPortalValidatePurchaseInvoiceTaxes } from './business-partner-portal-purchase-invoice-tax-rules.function.js';
import { BusinessPartnerPortalSupplierFiscalLocationService } from './business-partner-portal-supplier-fiscal-location.service.js';

/** Drizzle returns numeric columns as strings. */
const toNumber = (value: unknown): number => Number(value);
const toNullableNumber = (value: unknown): number | null =>
  value === null || value === undefined ? null : Number(value);

/**
 * The tax validation of `PROCESSING`: matches the taxes read from the invoice with the fiscal
 * catalog and checks its arithmetic (`businessPartnerPortalValidatePurchaseInvoiceTaxes`). It owns
 * `TAX_ERROR`: found when any finding requires review, cleared otherwise. It moves nothing.
 *
 * It stores the `taxId` of every row whose match changed and the trace rows of all findings in one
 * transaction. The catalog is the one of the country and territory of the SUPPLIER (its billing
 * address), because the invoice carries the taxes of that country; the legal entity only gives the
 * tolerances and the send flags. Without a legal entity it cannot run (no tolerances) and leaves
 * `TAX_ERROR` as it is: the invoice already holds `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`. Without a
 * supplier it does not run either, and clears `TAX_ERROR`. A supplier without billing address gets
 * an empty catalog, so every row is unmatched. It reads data already stored and calls no provider,
 * so re-running it is safe.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-079
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceTaxValidationService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly findLegalEntityService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly fiscalLocationService: BusinessPartnerPortalSupplierFiscalLocationService,
    private readonly getPositionsService: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
    private readonly getPositionTaxesService: BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService,
    private readonly getBreakdownsService: BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService,
    private readonly updatePositionTaxService: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService,
    private readonly updateBreakdownService: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER)
    private readonly taxReader: IBusinessPartnerPortalPurchaseTaxReader,
  ) {}

  async main(invoiceId: string): Promise<BusinessPartnerPortalPurchaseInvoiceIssueChange> {
    const invoice = await this.findInvoiceService.main(invoiceId);

    if (!invoice.legalEntityId) return { set: [], clear: [] };

    // Without a supplier there is no country to match against: the control does not run, and a
    // TAX_ERROR of an earlier run is removed.
    if (!invoice.businessPartnerId) return { set: [], clear: [ISSUE.TAX_ERROR] };

    const legalEntityId = invoice.legalEntityId;
    const businessPartnerId = invoice.businessPartnerId;
    const [legalEntity, { location, catalog }, { positions, positionTaxes }, breakdowns] =
      await Promise.all([
        this.findLegalEntityService.main(legalEntityId),
        (async () => {
          const location = await this.fiscalLocationService.main(businessPartnerId);

          return {
            location,
            // No billing address: nothing to match against, so every row ends up unmatched.
            catalog: location
              ? await this.taxReader.findActivePurchaseTaxesByCountry(location.countryId)
              : [],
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
      supplier: { administrativeAreaLevel1Id: location?.administrativeAreaLevel1Id ?? null },
      legalEntity: {
        sendWithUnmatchedTaxes: legalEntity.sendWithUnmatchedTaxes,
        sendWithAmbiguousTaxes: legalEntity.sendWithAmbiguousTaxes,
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

    return result.requiresReview
      ? { set: [ISSUE.TAX_ERROR], clear: [] }
      : { set: [], clear: [ISSUE.TAX_ERROR] };
  }
}
