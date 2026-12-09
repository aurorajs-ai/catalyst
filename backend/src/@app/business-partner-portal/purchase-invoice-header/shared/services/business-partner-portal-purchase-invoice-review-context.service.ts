import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/get/business-partner-portal-get-purchase-invoice-position-taxes.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/get/business-partner-portal-get-purchase-invoice-tax-breakdowns.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTracesService } from '@app/business-partner-portal/purchase-invoice-trace/application/get/business-partner-portal-get-purchase-invoice-traces.service.js';
import type { BusinessPartnerPortalExtractedDoubt } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalPurchaseInvoiceExtractedData } from '@app/business-partner-portal/shared/purchase-invoice-extraction/index.js';
import { BusinessPartnerPortalSupplierFiscalLocationService } from '@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-supplier-fiscal-location.service.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER,
  type BusinessPartnerPortalPurchaseTax,
  type IBusinessPartnerPortalPurchaseTaxReader,
} from '@bridges/business-partner-portal/purchase-tax/index.js';
import { Inject, Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalPurchaseInvoiceReviewStoredRows } from '../functions/business-partner-portal-build-purchase-invoice-review-write-plan.function.js';
import type { BusinessPartnerPortalDerivePurchaseInvoiceReviewInput } from '../functions/business-partner-portal-derive-purchase-invoice-review.function.js';

/** Drizzle returns numeric columns as strings. */
const toNumber = (value: unknown): number => Number(value);
const toNullableNumber = (value: unknown): number | null =>
  value === null || value === undefined ? null : Number(value);

/** What preview and save need to derive one invoice: everything read, nothing derived. */
export interface BusinessPartnerPortalPurchaseInvoiceReviewContext {
  invoice: BusinessPartnerPortalPurchaseInvoiceHeader;
  /** The total read from the document. */
  /** The total the document read, from `extractedData.header`; null without snapshot. */
  readTotalAmount: number | null;
  legalEntity: BusinessPartnerPortalDerivePurchaseInvoiceReviewInput['legalEntity'];
  /** The territory of the effective supplier; null without one, and then the tax control does not run. */
  supplier: BusinessPartnerPortalDerivePurchaseInvoiceReviewInput['supplier'];
  /** Active purchase taxes of the supplier country. */
  catalog: BusinessPartnerPortalPurchaseTax[];
  stored: BusinessPartnerPortalPurchaseInvoiceReviewStoredRows;
  /** The breakdown rows the document read: the extraction snapshot, else the stored rows. */
  readBreakdowns: BusinessPartnerPortalDerivePurchaseInvoiceReviewInput['readBreakdowns'];
  supplierTin: BusinessPartnerPortalDerivePurchaseInvoiceReviewInput['supplierTin'];
  customerTin: BusinessPartnerPortalDerivePurchaseInvoiceReviewInput['customerTin'];
  doubt: BusinessPartnerPortalExtractedDoubt;
}

/**
 * The reads behind the review derivation, shared by the preview and the save so both derive from
 * the same context (design D2): the invoice with the category of its state, the tolerances and
 * flags of its legal entity, the territory and the active purchase catalog of the country of the
 * EFFECTIVE supplier (its billing address; through the purchase-tax port), the stored lines, line
 * taxes and breakdown, and the tax ids of the supplier verdict. It writes nothing.
 *
 * The master tin is the one of the supplier SELECTED in the edit (`businessPartnerId`, the stored
 * one when the edit omits it), not always the stored one. The tin read from the document comes from `extractedData.header`; only an invoice
 * without that snapshot falls back to the `readTin` of its latest `SUPPLIER_TIN_MISMATCH` trace
 * and then to its own `supplierTin` while no supplier is assigned; otherwise there is no verdict.
 * The customer tin is read the same way (`extractedData.header.legalEntityTin`, else the
 * `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` trace) and compared with the master tin of the legal entity.
 *
 * The legal entity is the one of the payload (`legalEntityId`, the stored one when it carries none),
 * so an invoice that reached review without one gets its tolerances and verdict as soon as the
 * reviewer selects one; while there is none the tolerances are zero and the tax control does not run.
 * The catalog is the one of the country of the effective supplier, with or without a legal entity.
 * Without an effective supplier there is no country to look the catalog up in: the tax control does
 * not run (`supplier` null).
 *
 * `doubt` is the reasons the invoice is doubtful and the step 2 review of it, read from the snapshot.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-003
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-082
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-079
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceReviewContextService {
  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly findLegalEntityService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly findBusinessPartnerService: BusinessPartnerPortalFindBusinessPartnerByIdService,
    private readonly fiscalLocationService: BusinessPartnerPortalSupplierFiscalLocationService,
    private readonly getPositionsService: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
    private readonly getPositionTaxesService: BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService,
    private readonly getBreakdownsService: BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService,
    private readonly getTracesService: BusinessPartnerPortalGetPurchaseInvoiceTracesService,
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER)
    private readonly taxReader: IBusinessPartnerPortalPurchaseTaxReader,
  ) {}

  async load(
    invoiceId: string,
    {
      businessPartnerId,
      legalEntityId,
    }: { businessPartnerId?: string | null; legalEntityId?: string | null },
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceReviewContext> {
    const invoice = await this.findInvoiceService.main(
      invoiceId,
      { relations: { state: { relations: { category: true } } } },
      handlerMeta,
    );

    // An omitted supplier keeps the stored one (the edit delta ignores an absent key); null clears it.
    const effectiveBusinessPartnerId =
      businessPartnerId === undefined ? invoice.businessPartnerId : businessPartnerId;
    // The legal entity of the edit decides: the reviewer may assign one to an invoice without it.
    const effectiveLegalEntityId = legalEntityId ?? invoice.legalEntityId;

    const [
      { legalEntity, masterTin: legalEntityTin },
      { supplier, catalog },
      stored,
      masterTin,
      readTin,
      customerReadTin,
    ] = await Promise.all([
      this.loadLegalEntity(effectiveLegalEntityId, handlerMeta),
      this.loadSupplierTaxScope(effectiveBusinessPartnerId, handlerMeta),
      this.loadStoredRows(invoiceId, handlerMeta),
      effectiveBusinessPartnerId
        ? this.findBusinessPartnerService
            .main(effectiveBusinessPartnerId, undefined, handlerMeta)
            .then((partner) => partner.tin ?? null)
        : null,
      this.readSupplierTin(invoice, handlerMeta),
      this.readCustomerTin(invoice, handlerMeta),
    ]);

    return {
      invoice,
      readTotalAmount: this.readTotalAmount(invoice),
      legalEntity,
      supplier,
      catalog,
      stored,
      readBreakdowns: this.readBreakdowns(invoice, stored),
      supplierTin: { read: readTin, master: masterTin },
      customerTin: {
        hasLegalEntity: !!effectiveLegalEntityId,
        read: customerReadTin,
        master: legalEntityTin,
      },
      doubt: this.readDoubt(invoice),
    };
  }

  /**
   * Why the invoice is doubtful and what the step 2 review did, from `extractedData.doubt` (the
   * snapshot, never the trace). An invoice without a snapshot, or with one written before the doubt
   * existed, has neither.
   */
  private readDoubt(
    invoice: BusinessPartnerPortalPurchaseInvoiceHeader,
  ): BusinessPartnerPortalExtractedDoubt {
    const snapshot =
      invoice.extractedData as Partial<BusinessPartnerPortalPurchaseInvoiceExtractedData> | null;
    const doubt = snapshot?.doubt;

    if (!doubt || typeof doubt !== 'object' || !Array.isArray(doubt.reasons)) {
      return { reasons: [], review: null };
    }

    return { reasons: doubt.reasons, review: doubt.review ?? null };
  }

  /** Never the stored `totalAmount`: a save overwrites it with the derived one. */
  private readTotalAmount(invoice: BusinessPartnerPortalPurchaseInvoiceHeader): number | null {
    const snapshot =
      invoice.extractedData as Partial<BusinessPartnerPortalPurchaseInvoiceExtractedData> | null;

    return toNullableNumber(snapshot?.header?.totalAmount);
  }

  /**
   * The rows the extraction read, kept in `extractedData.taxBreakdowns` (the stored rows are what
   * the reviewer may have edited since); an invoice extracted before the snapshot existed has only
   * its stored rows.
   */
  private readBreakdowns(
    invoice: BusinessPartnerPortalPurchaseInvoiceHeader,
    stored: BusinessPartnerPortalPurchaseInvoiceReviewStoredRows,
  ): BusinessPartnerPortalPurchaseInvoiceReviewContext['readBreakdowns'] {
    const snapshot =
      invoice.extractedData as Partial<BusinessPartnerPortalPurchaseInvoiceExtractedData> | null;

    if (snapshot) {
      return (snapshot.taxBreakdowns ?? []).map((row) => ({
        taxId: row.taxId ?? null,
        label: row.label ?? null,
        percentage: toNullableNumber(row.percentage),
        base: toNullableNumber(row.base),
        amount: toNullableNumber(row.amount),
      }));
    }

    return stored.breakdowns.map(({ taxId, label, percentage, base, amount }) => ({
      taxId,
      label,
      percentage,
      base,
      amount,
    }));
  }

  /**
   * The territory and catalog the tax matching uses: the ones of the billing address of the
   * effective supplier, the country the invoice taxes belong to. No supplier means the control does
   * not run (`supplier` null); a supplier without billing address matches against an empty catalog.
   * The catalog does not depend on the legal entity: the picker offers the supplier country taxes
   * either way, so a picked tax must derive its percentage.
   */
  private async loadSupplierTaxScope(
    businessPartnerId: string | null | undefined,
    handlerMeta?: HandlerMeta,
  ): Promise<{
    supplier: BusinessPartnerPortalPurchaseInvoiceReviewContext['supplier'];
    catalog: BusinessPartnerPortalPurchaseTax[];
  }> {
    if (!businessPartnerId) return { supplier: null, catalog: [] };

    const location = await this.fiscalLocationService.main(businessPartnerId, handlerMeta);

    return {
      supplier: { administrativeAreaLevel1Id: location?.administrativeAreaLevel1Id ?? null },
      catalog: location
        ? await this.taxReader.findActivePurchaseTaxesByCountry(location.countryId)
        : [],
    };
  }

  private async loadLegalEntity(
    legalEntityId: string | null | undefined,
    handlerMeta?: HandlerMeta,
  ): Promise<{
    legalEntity: BusinessPartnerPortalPurchaseInvoiceReviewContext['legalEntity'];
    masterTin: string | null;
  }> {
    if (!legalEntityId) {
      return {
        legalEntity: {
          sendWithUnmatchedTaxes: false,
          sendWithAmbiguousTaxes: false,
          rowAmountTolerance: 0,
          totalAmountTolerance: 0,
        },
        masterTin: null,
      };
    }

    const legalEntity = await this.findLegalEntityService.main(
      legalEntityId,
      undefined,
      handlerMeta,
    );

    return {
      legalEntity: {
        sendWithUnmatchedTaxes: legalEntity.sendWithUnmatchedTaxes,
        sendWithAmbiguousTaxes: legalEntity.sendWithAmbiguousTaxes,
        rowAmountTolerance: toNumber(legalEntity.rowAmountTolerance),
        totalAmountTolerance: toNumber(legalEntity.totalAmountTolerance),
      },
      masterTin: legalEntity.tin ?? null,
    };
  }

  private async loadStoredRows(
    invoiceId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceReviewStoredRows> {
    const [positions, breakdowns] = await Promise.all([
      this.getPositionsService.main(
        { where: { purchaseInvoiceHeaderId: { eq: invoiceId } } },
        undefined,
        handlerMeta,
      ),
      this.getBreakdownsService.main(
        { where: { purchaseInvoiceHeaderId: { eq: invoiceId } } },
        undefined,
        handlerMeta,
      ),
    ]);
    const positionTaxes =
      positions.length > 0
        ? await this.getPositionTaxesService.main(
            { where: { purchaseInvoicePositionId: { in: positions.map(({ id }) => id) } } },
            undefined,
            handlerMeta,
          )
        : [];

    return {
      positions: positions.map((position) => ({
        id: position.id,
        positionNumber: position.positionNumber,
        description: position.description,
        quantity: toNumber(position.quantity),
        unitPrice: toNumber(position.unitPrice),
        subtotal: toNumber(position.subtotal),
        discountPercent: toNumber(position.discountPercent),
        discountAmount: toNumber(position.discountAmount),
        positionTotal: toNumber(position.positionTotal),
      })),
      positionTaxes: positionTaxes.map((tax) => ({
        id: tax.id,
        purchaseInvoicePositionId: tax.purchaseInvoicePositionId,
        taxId: tax.taxId ?? null,
        label: tax.label ?? null,
        percentage: toNullableNumber(tax.percentage),
        amount: toNullableNumber(tax.amount),
      })),
      breakdowns: breakdowns.map((row) => ({
        id: row.id,
        taxId: row.taxId ?? null,
        label: row.label ?? null,
        percentage: toNullableNumber(row.percentage),
        base: toNullableNumber(row.base),
        amount: toNullableNumber(row.amount),
      })),
    };
  }

  private async readSupplierTin(
    invoice: BusinessPartnerPortalPurchaseInvoiceHeader,
    handlerMeta?: HandlerMeta,
  ): Promise<string | null> {
    const snapshot =
      invoice.extractedData as Partial<BusinessPartnerPortalPurchaseInvoiceExtractedData> | null;

    if (snapshot) return snapshot.header?.supplierTin ?? null;

    const [trace] = await this.getTracesService.main(
      {
        where: {
          purchaseInvoiceHeaderId: { eq: invoice.id },
          eventType: {
            eq: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.SUPPLIER_TIN_MISMATCH,
          },
        },
        order: [{ field: 'rowId', dir: 'desc' }],
        limit: 1,
      },
      undefined,
      handlerMeta,
    );
    const traceReadTin = (trace?.detail as { readTin?: string | null } | undefined)?.readTin;

    if (traceReadTin) return traceReadTin;

    return invoice.businessPartnerId ? null : (invoice.supplierTin ?? null);
  }

  /** The customer tin read from the document: the snapshot first, else the identification trace. */
  private async readCustomerTin(
    invoice: BusinessPartnerPortalPurchaseInvoiceHeader,
    handlerMeta?: HandlerMeta,
  ): Promise<string | null> {
    const snapshot =
      invoice.extractedData as Partial<BusinessPartnerPortalPurchaseInvoiceExtractedData> | null;

    if (snapshot) return snapshot.header?.legalEntityTin ?? null;

    const [trace] = await this.getTracesService.main(
      {
        where: {
          purchaseInvoiceHeaderId: { eq: invoice.id },
          eventType: {
            eq: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY,
          },
        },
        order: [{ field: 'rowId', dir: 'desc' }],
        limit: 1,
      },
      undefined,
      handlerMeta,
    );

    return (trace?.detail as { readTin?: string | null } | undefined)?.readTin ?? null;
  }
}
