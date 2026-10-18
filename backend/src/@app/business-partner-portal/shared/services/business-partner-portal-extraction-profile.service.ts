// Deep imports, NOT the module barrels: the BC `shared` barrel re-exports this file and the
// invoice-header barrel loads `shared`, so a barrel import closes a cycle that leaves a handler
// undefined in DI.
import { BusinessPartnerPortalGetExtractionTemplateFieldsHandler } from '@app/business-partner-portal/extraction-template-field/application/get/business-partner-portal-get-extraction-template-fields.handler.js';
import { BusinessPartnerPortalGetLegalEntityExtractionFieldsHandler } from '@app/business-partner-portal/legal-entity-extraction-field/application/get/business-partner-portal-get-legal-entity-extraction-fields.handler.js';
import { BusinessPartnerPortalGetPartnerExtractionFieldsHandler } from '@app/business-partner-portal/partner-extraction-field/application/get/business-partner-portal-get-partner-extraction-fields.handler.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdHandler } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.handler.js';
import type { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

import {
  type BusinessPartnerPortalEffectiveExtractionField,
  type BusinessPartnerPortalExtractionProfileField,
  type BusinessPartnerPortalExtractionProfileRow,
  mergeExtractionProfile,
} from './business-partner-portal-extraction-profile.merge.js';

/** A configuration row as the generated `get` handlers return it, before the dictionary field is required. */
interface BusinessPartnerPortalLoadedConfigurationRow {
  extractionFieldId: string;
  extractionField?: BusinessPartnerPortalExtractionProfileField | null;
  isRequired: boolean;
  context?: string | null;
  admittedValues?: string[] | null;
}

const WITH_DICTIONARY_FIELD = { extractionField: true } as const;

/** The dictionary row is eager-loaded in the same read; a row without it is an orphan to see, not to hide. */
function withDictionaryField(
  configurationRow: BusinessPartnerPortalLoadedConfigurationRow,
): BusinessPartnerPortalExtractionProfileRow {
  const { extractionField, ...rest } = configurationRow;

  if (!extractionField) {
    throw new Error(
      `Extraction configuration row references dictionary field ${configurationRow.extractionFieldId}, which does not exist`,
    );
  }

  return { ...rest, extractionField };
}

/**
 * Computes the effective extraction profile of an invoice at read time: the global template, the
 * template of the invoice's legal entity and the profile of its supplier, merged field by field
 * with the most concrete row winning whole (see `mergeExtractionProfile`). Reads only, through the
 * generated handlers; nothing is copied between levels, so a template change is visible in the next
 * call. The supplier and legal-entity levels are skipped while the invoice does not name them
 * (both are NULL until the resolver step assigns them). An unknown invoice id propagates the
 * not-found error of the find-by-id handler.
 *
 * The caller may pass its `handlerMeta` (a transaction) so every read shares one connection.
 */
@Injectable()
export class BusinessPartnerPortalExtractionProfileService {
  constructor(
    private readonly findPurchaseInvoiceHeaderByIdHandler: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdHandler,
    private readonly getExtractionTemplateFieldsHandler: BusinessPartnerPortalGetExtractionTemplateFieldsHandler,
    private readonly getLegalEntityExtractionFieldsHandler: BusinessPartnerPortalGetLegalEntityExtractionFieldsHandler,
    private readonly getPartnerExtractionFieldsHandler: BusinessPartnerPortalGetPartnerExtractionFieldsHandler,
  ) {}

  /**
   * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
   */
  async main(
    invoiceId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalEffectiveExtractionField[]> {
    const { legalEntityId, businessPartnerId } =
      await this.findPurchaseInvoiceHeaderByIdHandler.main(invoiceId, undefined, handlerMeta);

    const globalRows = await this.getExtractionTemplateFieldsHandler.main(
      { relations: WITH_DICTIONARY_FIELD } satisfies QueryStatement,
      undefined,
      handlerMeta,
    );

    const legalEntityRows = legalEntityId
      ? await this.getLegalEntityExtractionFieldsHandler.main(
          {
            where: { legalEntityId: { eq: legalEntityId } },
            relations: WITH_DICTIONARY_FIELD,
          } satisfies QueryStatement,
          undefined,
          handlerMeta,
        )
      : [];

    const partnerRows = businessPartnerId
      ? await this.getPartnerExtractionFieldsHandler.main(
          {
            where: { businessPartnerId: { eq: businessPartnerId } },
            relations: WITH_DICTIONARY_FIELD,
          } satisfies QueryStatement,
          undefined,
          handlerMeta,
        )
      : [];

    return mergeExtractionProfile({
      globalRows: globalRows.map(withDictionaryField),
      legalEntityRows: legalEntityRows.map(withDictionaryField),
      partnerRows: partnerRows.map(withDictionaryField),
    });
  }
}
