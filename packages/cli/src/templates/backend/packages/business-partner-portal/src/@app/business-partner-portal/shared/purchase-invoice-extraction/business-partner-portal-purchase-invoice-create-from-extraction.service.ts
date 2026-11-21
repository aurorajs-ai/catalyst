import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
  ToolsCustomFieldDefinitionTypeEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/index.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceHeaderService } from '@app/business-partner-portal/purchase-invoice-header/application/create/business-partner-portal-create-purchase-invoice-header.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/create/business-partner-portal-create-purchase-invoice-position-tax.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionService } from '@app/business-partner-portal/purchase-invoice-position/application/create/business-partner-portal-create-purchase-invoice-position.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/create/business-partner-portal-create-purchase-invoice-tax-breakdown.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
import { type BusinessPartnerPortalUpdateSupplierDocumentByIdPayload } from '@app/business-partner-portal/supplier-document/application/business-partner-portal-supplier-document.payload-types.js';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.service.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  uuid,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER,
  type IBusinessPartnerPortalPurchaseTaxReader,
} from '@bridges/business-partner-portal/purchase-tax/index.js';
import {
  IToolsCustomFieldDefinitionReader,
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalDoubtReason } from '../extraction-step-two/business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import {
  businessPartnerPortalDeduceBreakdownTaxRate,
  businessPartnerPortalReadDeducibleBreakdown,
} from './business-partner-portal-deduce-breakdown-tax-rate.function.js';
import { businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice } from './business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from './business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';

/** Largest difference between two sums that counts as equal when the invoice has no legal entity. */
const DEFAULT_TOTAL_AMOUNT_TOLERANCE = 0.01;

export interface BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionInput {
  documentId: string;
  /** The legal entity the document was received for; copied to the invoice when it has one. */
  legalEntityId: string | null;
  /**
   * What the extraction decided about the document, written together with the invoice link. Its
   * `status` is superseded by `LINKED`: the document has an invoice from this write on.
   */
  documentOutcome: Omit<BusinessPartnerPortalUpdateSupplierDocumentByIdPayload, 'id'>;
  result: BusinessPartnerPortalInvoiceOcrResult;
  /** Why the extraction found the invoice doubtful (empty when it did not); kept in `extractedData.doubt`. */
  doubtReasons: BusinessPartnerPortalDoubtReason[];
}

/**
 * Creates the purchase invoice of an extracted supplier document: header, positions with their
 * read taxes, tax breakdown and the 1:1 link on the document, in ONE database transaction together
 * with the outcome of the document itself. When any write fails nothing is kept, the error reaches
 * the extraction job and its retry repeats the OCR.
 *
 * The invoice is born in the initial state of its state machine (`RECEIVED`), entered as the
 * system. The internal `invoiceNumber` is not set here: a database trigger generates it
 * (BR-BPP-PURCHASE-INVOICE-HEADER-001).
 *
 * The line amounts of an invoice that prints them with the tax included are stored as net
 * amounts (`businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice`); the conversion is traced
 * in the same transaction. The tolerance of that comparison is the `totalAmountTolerance` of the
 * legal entity, read before the transaction opens, or one cent when the document has none.
 *
 * The same write that links the document moves it to `LINKED` and stamps `linkedAt`, so a
 * document with an invoice never shows as pending (BR-BPP-SUPPLIER-DOCUMENT-023).
 *
 * A breakdown the OCR read with only the tax amount gets its percentage deduced before the mapping
 * (`businessPartnerPortalDeduceBreakdownTaxRate`): the decision needs the read figures and the
 * purchase tax catalog of the country of the legal entity, both known before the transaction
 * opens, and the mapper then completes the breakdown row and, after its own line reconciliation,
 * the line taxes. A deduction is traced in the same transaction. Without a legal entity there is
 * no country, so nothing is deduced.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-023
 * @rule BR-BPP-SUPPLIER-DOCUMENT-016
 * @rule BR-BPP-SUPPLIER-DOCUMENT-017
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-068
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    private readonly createHeaderService: BusinessPartnerPortalCreatePurchaseInvoiceHeaderService,
    private readonly createPositionService: BusinessPartnerPortalCreatePurchaseInvoicePositionService,
    private readonly createPositionTaxService: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService,
    private readonly createTaxBreakdownService: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService,
    private readonly updateDocumentService: BusinessPartnerPortalUpdateSupplierDocumentByIdService,
    private readonly findLegalEntityService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER)
    private readonly taxReader: IBusinessPartnerPortalPurchaseTaxReader,
    @Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)
    private readonly customFieldDefinitions: IToolsCustomFieldDefinitionReader,
  ) {}

  /** Returns the id of the invoice that was created and committed. */
  async main({
    documentId,
    legalEntityId,
    documentOutcome,
    result,
    doubtReasons,
  }: BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionInput): Promise<string> {
    const invoiceId = uuid();
    const legalEntity = legalEntityId
      ? await this.findLegalEntityService.main(legalEntityId)
      : null;
    const totalAmountTolerance = legalEntity
      ? Number(legalEntity.totalAmountTolerance)
      : DEFAULT_TOTAL_AMOUNT_TOLERANCE;
    const deducible = businessPartnerPortalReadDeducibleBreakdown({
      taxes: result.taxes,
      subtotal: result.header.subtotal,
      total: result.header.total,
      tolerance: totalAmountTolerance,
    });
    // The catalog is read only when the read figures allow a deduction.
    const taxRateDeduction =
      legalEntity && deducible
        ? businessPartnerPortalDeduceBreakdownTaxRate(deducible, {
            catalog: await this.taxReader.findActivePurchaseTaxesByCountry(legalEntity.countryId),
            administrativeAreaLevel1Id: legalEntity.administrativeAreaLevel1Id ?? null,
            rowTolerance: Number(legalEntity.rowAmountTolerance),
          })
        : null;
    // The snapshot keeps the extra fields in plaintext, so the ENCRYPTED ones stay out of it. The
    // definitions are read only when there is an extra field to place.
    const encryptedFieldKeys =
      result.extraFields.length > 0
        ? (
            await this.customFieldDefinitions.listActiveDefinitions(
              BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE.HEADER,
            )
          )
            .filter(
              (definition) => definition.type === ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED,
            )
            .map((definition) => definition.key)
        : [];
    const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(result, {
      legalEntityId,
      totalAmountTolerance,
      taxRateDeduction,
      encryptedFieldKeys,
      doubtReasons,
    });

    await this.db.transaction(async (tx) => {
      const txMeta: HandlerMeta = { repositoryOptions: { transaction: tx } };

      // `enter` runs first, so a rejected entry leaves no invoice row behind.
      const initialState = await this.transitioner.enter(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
        invoiceId,
        null,
        txMeta.repositoryOptions!,
      );

      await this.createHeaderService.main(
        { ...mapped.header, id: invoiceId, stateId: initialState.id },
        txMeta,
      );

      // Sequential: the insert order is the position order.
      for (const { position, taxes } of mapped.positions) {
        const positionId = uuid();
        await this.createPositionService.main(
          { ...position, id: positionId, purchaseInvoiceHeaderId: invoiceId },
          txMeta,
        );

        for (const tax of taxes) {
          await this.createPositionTaxService.main(
            { ...tax, id: uuid(), purchaseInvoicePositionId: positionId },
            txMeta,
          );
        }
      }

      for (const breakdown of mapped.taxBreakdowns) {
        await this.createTaxBreakdownService.main(
          { ...breakdown, id: uuid(), purchaseInvoiceHeaderId: invoiceId },
          txMeta,
        );
      }

      if (mapped.lineAmountsConversion) {
        await this.createTraceService.main(
          {
            id: uuid(),
            purchaseInvoiceHeaderId: invoiceId,
            eventType:
              BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED,
            accountId: null,
            detail: mapped.lineAmountsConversion,
          },
          txMeta,
        );
      }

      if (taxRateDeduction) {
        await this.createTraceService.main(
          {
            id: uuid(),
            purchaseInvoiceHeaderId: invoiceId,
            eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.TAX_RATE_DEDUCED,
            accountId: null,
            detail: taxRateDeduction,
          },
          txMeta,
        );
      }

      await this.updateDocumentService.main(
        {
          ...documentOutcome,
          id: documentId,
          purchaseInvoiceHeaderId: invoiceId,
          status: BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED,
          linkedAt: new Date(),
        },
        undefined,
        txMeta,
      );
    });

    return invoiceId;
  }
}
