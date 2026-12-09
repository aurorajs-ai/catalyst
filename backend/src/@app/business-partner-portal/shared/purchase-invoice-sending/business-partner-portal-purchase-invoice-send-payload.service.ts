// Leaf paths, like the other invoice services of `shared/`: a module barrel here risks the require
// cycles documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/get/business-partner-portal-get-purchase-invoice-position-taxes.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/get/business-partner-portal-get-purchase-invoice-tax-breakdowns.service.js';
import {
  BusinessPartnerPortalPurchaseInvoiceSendError,
  type BusinessPartnerPortalPurchaseInvoiceSendPayload,
  type BusinessPartnerPortalPurchaseInvoiceSendPosition,
  type BusinessPartnerPortalPurchaseInvoiceSendTax,
  type BusinessPartnerPortalPurchaseInvoiceSendTaxBreakdown,
} from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER,
  type IBusinessPartnerPortalPurchaseTaxReader,
} from '@bridges/business-partner-portal/purchase-tax/index.js';
import {
  IToolsCustomFieldValueStore,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from '../purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import { WITHHOLDING_CATEGORIES } from '../purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.js';
import { businessPartnerPortalRoundAmount as round } from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';

/** Drizzle returns numeric columns as strings. */
const toNumber = (value: unknown): number => Number(value);

interface TaxRow {
  taxId?: string | null;
  percentage?: unknown;
  amount?: unknown;
}

/**
 * Builds the neutral snapshot the send port receives, from persisted data, on every attempt. The
 * portal resolves here what needs its fiscal catalog (`isWithholding`), so the adapter only maps and
 * transports and knows nothing of the portal's persistence.
 *
 * Each tax row travels with its percentage, amount and `isWithholding`, never with a tax code: the
 * ERP derives its own indicator. `isWithholding`: a row whose `taxId` is an active purchase tax
 * (read by id, so of any country) of category `WITHHOLDING` or `RENTAL_WITHHOLDING` is a
 * withholding. A row with no catalog tax
 * (unmatched, ambiguous and sent anyway, or a stored tax the catalog no longer lists) is a
 * withholding exactly when its stored amount has the sign opposite to its base (the line net amount,
 * or the breakdown base), the same filter the tax validation uses to pick candidates. Any other row
 * is an ordinary tax.
 *
 * An invoice without `supplierInvoiceNumber` or `invoiceDate` cannot form the key of the target
 * system, so the build fails with a non-retryable failure before anything else is read.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-074
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-078
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceSendPayloadService {
  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly findLegalEntityService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly findPartnerService: BusinessPartnerPortalFindBusinessPartnerByIdService,
    private readonly getPositionsService: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
    private readonly getPositionTaxesService: BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService,
    private readonly getBreakdownsService: BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService,
    @Inject(TOOLS_CUSTOM_FIELD_VALUE_STORE)
    private readonly customFieldValues: IToolsCustomFieldValueStore,
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER)
    private readonly taxReader: IBusinessPartnerPortalPurchaseTaxReader,
  ) {}

  async main(invoiceId: string): Promise<BusinessPartnerPortalPurchaseInvoiceSendPayload> {
    const invoice = await this.findInvoiceService.main(invoiceId);

    const supplierInvoiceNumber = invoice.supplierInvoiceNumber?.trim();
    if (!supplierInvoiceNumber) throw this.cannotFormKey(invoiceId, 'supplierInvoiceNumber');
    if (!invoice.invoiceDate) throw this.cannotFormKey(invoiceId, 'invoiceDate');

    if (!invoice.legalEntityId) {
      throw new BusinessPartnerPortalPurchaseInvoiceSendError(
        `Purchase invoice ${invoiceId} has no legal entity, so it cannot be sent`,
        { kind: 'REJECTED' },
      );
    }

    const legalEntity = await this.findLegalEntityService.main(invoice.legalEntityId);
    const partner = invoice.businessPartnerId
      ? await this.findPartnerService.main(invoice.businessPartnerId)
      : null;
    const positionRows = await this.getPositionsService.main({
      where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
      order: [{ field: 'positionNumber', dir: 'asc' }],
    });
    const positionTaxRows =
      positionRows.length > 0
        ? await this.getPositionTaxesService.main({
            where: { purchaseInvoicePositionId: { in: positionRows.map(({ id }) => id) } },
          })
        : [];
    const breakdownRows = await this.getBreakdownsService.main({
      where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
    });

    // Read by the stored ids, whatever their country: the invoice carries the taxes of its
    // supplier, not necessarily those of the legal entity.
    const storedTaxIds = [
      ...new Set(
        [...positionTaxRows, ...breakdownRows].flatMap(({ taxId }) => (taxId ? [taxId] : [])),
      ),
    ];
    const catalog = await this.taxReader.findActivePurchaseTaxesByIds(storedTaxIds);
    const withholdingTaxIds = new Set(
      catalog.filter(({ category }) => WITHHOLDING_CATEGORIES.has(category)).map(({ id }) => id),
    );
    const catalogTaxIds = new Set(catalog.map(({ id }) => id));

    const isWithholding = (row: TaxRow, base: number): boolean => {
      if (row.taxId && catalogTaxIds.has(row.taxId)) return withholdingTaxIds.has(row.taxId);

      return Math.sign(round(toNumber(row.amount ?? 0))) * Math.sign(round(base)) < 0;
    };
    const toTax = (row: TaxRow, base: number): BusinessPartnerPortalPurchaseInvoiceSendTax => ({
      percentage: toNumber(row.percentage ?? 0),
      amount: toNumber(row.amount ?? 0),
      isWithholding: isWithholding(row, base),
    });

    const positions: BusinessPartnerPortalPurchaseInvoiceSendPosition[] = [];
    for (const row of positionRows) {
      const positionTotal = toNumber(row.positionTotal);

      positions.push({
        quantity: toNumber(row.quantity),
        description: row.description,
        positionTotal,
        customValues: await this.customFieldValues.readByKey(
          BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE.POSITION,
          row.id,
        ),
        taxes: positionTaxRows
          .filter(({ purchaseInvoicePositionId }) => purchaseInvoicePositionId === row.id)
          .map((tax) => toTax(tax, positionTotal)),
      });
    }

    const taxBreakdowns: BusinessPartnerPortalPurchaseInvoiceSendTaxBreakdown[] = breakdownRows.map(
      (row) => {
        const base = toNumber(row.base ?? 0);

        return { ...toTax(row, base), base };
      },
    );

    return {
      id: invoice.id,
      supplierInvoiceNumber,
      originalSupplierInvoiceNumber: invoice.originalSupplierInvoiceNumber ?? null,
      invoiceDate: invoice.invoiceDate,
      totalAmount: toNumber(invoice.totalAmount),
      supplierTin: invoice.supplierTin ?? null,
      supplierLegalName: invoice.supplierLegalName ?? null,
      legalEntityLegalName: invoice.legalEntityLegalName ?? null,
      legalEntityTin: invoice.legalEntityTin ?? null,
      supplier: { externalId: partner?.externalId ?? null },
      legalEntity: {
        externalId: legalEntity.externalId ?? null,
        addressLine1: legalEntity.addressLine1 ?? null,
        city: legalEntity.city ?? null,
      },
      positions,
      taxBreakdowns,
    };
  }

  private cannotFormKey(
    invoiceId: string,
    field: string,
  ): BusinessPartnerPortalPurchaseInvoiceSendError {
    return new BusinessPartnerPortalPurchaseInvoiceSendError(
      `Purchase invoice ${invoiceId} has no ${field}, so the key of the target system cannot be formed`,
      { kind: 'REJECTED' },
    );
  }
}
