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
import { sql, type SQL } from 'drizzle-orm';

/** Structural surface of the Drizzle connection: open a transaction, run raw SQL on its `tx`. */
interface BusinessPartnerPortalTransactionalConnection {
  transaction<T>(
    callback: (tx: { execute(query: SQL): Promise<unknown> }) => Promise<T>,
  ): Promise<T>;
}

/** Serializes concurrent runs (several instances at boot, custom field events) over the dictionary. */
const BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_CUSTOM_RECONCILER_LOCK_ID = 604815274;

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
 * Runs at bootstrap and on every custom field definition or group event (see the listener). Reads
 * and writes go through the generated handlers in ONE transaction. Overlapping runs (several
 * instances booting, or events) are serialized by a transaction-scoped advisory lock, and the rows
 * and the definitions are read AFTER it, so a later run sees what the earlier one committed and the unique
 * `(scope, origin, code)` index is never hit. A custom key equal to a FIXED code of the
 * same scope is a different field (another origin), so it creates its own CUSTOM row.
 *
 * @rule BR-TOOLS-CUSTOM-FIELD-001
 * @rule BR-TOOLS-CUSTOM-FIELD-004
 * @rule BR-BPP-EXTRACTION-FIELD-001
 * @rule BR-BPP-EXTRACTION-FIELD-005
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
    await this.db.transaction(async (tx) => {
      // Blocking (not `try`): a concurrent run waits, then reads and completes on fresh data.
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(${BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_CUSTOM_RECONCILER_LOCK_ID})`,
      );

      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { transaction: tx },
      };

      // The definitions are read here too: a run that waited must not act on a set that an
      // earlier run already superseded, or it would delete the rows that run created.
      const { HEADER, POSITION } =
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE;
      const headerDefinitions = await this.customFieldDefinitions.listActiveDefinitions(
        HEADER,
        handlerMeta.repositoryOptions,
      );
      const positionDefinitions = await this.customFieldDefinitions.listActiveDefinitions(
        POSITION,
        handlerMeta.repositoryOptions,
      );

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

      const existing = await this.getExtractionFieldsHandler.main(
        { where: { origin: { eq: 'CUSTOM' } } } satisfies QueryStatement,
        undefined,
        handlerMeta,
      );
      const existingKeys = new Set(existing.map(({ scope, code }) => `${scope}:${code}`));

      const missing = [...wanted].filter(([key]) => !existingKeys.has(key)).map(([, row]) => row);
      const staleIds = existing
        .filter(({ scope, code }) => !wanted.has(`${scope}:${code}`))
        .map(({ id }) => id);

      if (missing.length === 0 && staleIds.length === 0) return;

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
