import { randomUUID } from 'node:crypto';

import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
  type BusinessPartnerPortalCreateExtractionFieldInput,
} from '@api/graphql.js';
import {
  BusinessPartnerPortalCreateExtractionFieldsHandler,
  BusinessPartnerPortalDeleteExtractionFieldsHandler,
  BusinessPartnerPortalGetExtractionFieldsHandler,
} from '@app/business-partner-portal/extraction-field/index.js';
import { BusinessPartnerPortalDeleteExtractionTemplateFieldsHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { BusinessPartnerPortalDeleteLegalEntityExtractionFieldsHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { BusinessPartnerPortalDeletePartnerExtractionFieldsHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from '@app/business-partner-portal/shared/purchase-invoice-extraction/index.js';
import {
  DRIZZLE_CONNECTION,
  WithSystemContext,
  type HandlerMeta,
  type QueryStatement,
} from '@aurorajs.dev/core-back';
import {
  IToolsCustomFieldDefinitionReader,
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

/** Structural transaction-opening surface of the Drizzle connection (see the payment-method seeder). */
interface BusinessPartnerPortalTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

const SCOPE = BusinessPartnerPortalExtractionFieldScopeEnum;

/**
 * Makes the `CUSTOM` rows of the extraction field dictionary match the ACTIVE custom field
 * definitions of the purchase invoice header and position: it creates each missing row with an
 * empty context and deletes each row whose definition is no longer active. FIXED rows are never
 * read nor touched. A run that finds both sets equal writes nothing.
 *
 * The code of a row is the immutable `key` of its definition, and a definition applies to the
 * header or the line only through its group's `entityTypes`, which `listActiveDefinitions` already
 * resolves. A key active on both entity types yields one row per scope.
 *
 * Before a stale row is deleted, the extraction configuration rows (global template, legal-entity
 * template and supplier profile) that reference it are deleted in the same transaction, so either
 * all of them go or none does. Rows of fields that stay are never touched.
 *
 * Runs at bootstrap and on every custom field definition or group event (see the listener). Writes
 * go through the generated handlers in ONE transaction. No lock, no retry: overlapping runs are
 * settled by the unique `(scope, origin, code)` index, and a run that loses rolls back and is logged by
 * the event loader; the next trigger completes the set. A custom key equal to a FIXED code of the
 * same scope is a different field (another origin), so it creates its own CUSTOM row.
 *
 * @rule BR-TOOLS-CUSTOM-FIELD-001
 * @rule BR-TOOLS-CUSTOM-FIELD-004
 * @rule BR-BPP-EXTRACTION-FIELD-001
 * @rule BR-BPP-EXTRACTION-FIELD-002
 * @rule BR-BPP-EXTRACTION-FIELD-004
 */
@Injectable()
export class BusinessPartnerPortalExtractionFieldCustomReconcilerService implements OnApplicationBootstrap {
  constructor(
    @Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)
    private readonly customFieldDefinitions: IToolsCustomFieldDefinitionReader,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BusinessPartnerPortalTransactionalConnection,
    private readonly getExtractionFieldsHandler: BusinessPartnerPortalGetExtractionFieldsHandler,
    private readonly createExtractionFieldsHandler: BusinessPartnerPortalCreateExtractionFieldsHandler,
    private readonly deleteExtractionFieldsHandler: BusinessPartnerPortalDeleteExtractionFieldsHandler,
    private readonly deleteExtractionTemplateFieldsHandler: BusinessPartnerPortalDeleteExtractionTemplateFieldsHandler,
    private readonly deleteLegalEntityExtractionFieldsHandler: BusinessPartnerPortalDeleteLegalEntityExtractionFieldsHandler,
    private readonly deletePartnerExtractionFieldsHandler: BusinessPartnerPortalDeletePartnerExtractionFieldsHandler,
  ) {}

  @WithSystemContext('business-partner-portal.seeder')
  async onApplicationBootstrap(): Promise<void> {
    await this.main();
  }

  async main(): Promise<void> {
    const { HEADER, POSITION } = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE;
    const headerDefinitions = await this.customFieldDefinitions.listActiveDefinitions(HEADER);
    const positionDefinitions = await this.customFieldDefinitions.listActiveDefinitions(POSITION);

    const wanted = new Map<string, BusinessPartnerPortalCreateExtractionFieldInput>();
    for (const [scope, definitions] of [
      [SCOPE.HEADER, headerDefinitions],
      [SCOPE.LINE, positionDefinitions],
    ] as const) {
      for (const { key } of definitions) {
        wanted.set(`${scope}:${key}`, {
          id: randomUUID(),
          scope,
          code: key,
          origin: BusinessPartnerPortalExtractionFieldOriginEnum.CUSTOM,
          context: null,
        });
      }
    }

    const existing = await this.getExtractionFieldsHandler.main({
      where: { origin: { eq: 'CUSTOM' } },
    } satisfies QueryStatement);
    const existingKeys = new Set(existing.map(({ scope, code }) => `${scope}:${code}`));

    const missing = [...wanted].filter(([key]) => !existingKeys.has(key)).map(([, row]) => row);
    const staleIds = existing
      .filter(({ scope, code }) => !wanted.has(`${scope}:${code}`))
      .map(({ id }) => id);

    if (missing.length === 0 && staleIds.length === 0) return;

    await this.db.transaction(async (tx) => {
      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { transaction: tx },
      };

      if (missing.length > 0) {
        await this.createExtractionFieldsHandler.main(missing, handlerMeta);
      }

      if (staleIds.length > 0) {
        // The configuration rows reference the dictionary row without a database constraint
        // (`avoidConstraint`), so they leave first, in this same transaction: an orphan is a bug.
        const configurationRowsOfStaleFields = {
          where: { extractionFieldId: { in: staleIds } },
        } satisfies QueryStatement;
        for (const deleteConfigurationRows of [
          this.deleteExtractionTemplateFieldsHandler,
          this.deleteLegalEntityExtractionFieldsHandler,
          this.deletePartnerExtractionFieldsHandler,
        ]) {
          await deleteConfigurationRows.main(
            configurationRowsOfStaleFields,
            undefined,
            handlerMeta,
          );
        }

        await this.deleteExtractionFieldsHandler.main(
          { where: { id: { in: staleIds } } } satisfies QueryStatement,
          undefined,
          handlerMeta,
        );
      }
    });
  }
}
