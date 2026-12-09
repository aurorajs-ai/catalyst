/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 *
 * Binds this module's entityType ("BusinessPartnerPortalPurchaseInvoicePosition") to `tools`' custom-field value
 * store. Validation lives in `tools`, behind the port, so the form path and any other bounded
 * context writing values programmatically run the same rules.
 */
import { type RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  IToolsCustomFieldValueStore,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
  type ToolsCustomFieldValueSaveMode,
  type ToolsCustomFieldValueSubmission,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueService {
  constructor(
    @Inject(TOOLS_CUSTOM_FIELD_VALUE_STORE)
    private readonly valueStore: IToolsCustomFieldValueStore,
  ) {}

  /** Validates and writes the item's values; pass the parent's transaction in `repositoryOptions`. */
  async save(
    itemId: string,
    submissions: readonly ToolsCustomFieldValueSubmission[] | null | undefined,
    mode: ToolsCustomFieldValueSaveMode,
    repositoryOptions: RepositoryOptions,
  ): Promise<void> {
    await this.valueStore.saveByDefinitionId(
      'BusinessPartnerPortalPurchaseInvoicePosition',
      itemId,
      submissions,
      mode,
      repositoryOptions,
    );
  }
}
