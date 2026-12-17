/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 *
 * The module's custom-field value repository: a thin wrapper over `DrizzleRepositoryBase`'s
 * protected primitives (a satellite table, not a first-class module). It implements `tools`'
 * neutral `IToolsCustomFieldValueRepository`, mapping the item id to this table's
 * `legalEntityId` column; the registration provider hands it to `tools` at boot.
 */
import {
  AuditingSideEffectEvent,
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCriteria,
  DrizzleRepositoryBase,
  type DrizzleDatabaseLike,
  type RepositoryOptions,
} from '@aurorajs.dev/core-back';
import {
  IToolsCustomFieldValueRepository,
  type ToolsCustomFieldValueRow,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { businessPartnerPortalLegalEntityCustomFieldValueTable } from './business-partner-portal-drizzle-legal-entity-custom-field-value.schema.js';

@Injectable()
export class BusinessPartnerPortalDrizzleLegalEntityCustomFieldValueRepository
  extends DrizzleRepositoryBase
  implements IToolsCustomFieldValueRepository
{
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalLegalEntityCustomFieldValueTable;
    this.queryKey = 'businessPartnerPortalLegalEntityCustomFieldValue';
    this.aggregateName = 'BusinessPartnerPortalLegalEntityCustomFieldValue';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: ['valueEncrypted'],
    };
  }

  async findByItemId(
    itemId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldValueRow[]> {
    return (await this.executeFindMany(
      { where: { legalEntityId: { eq: itemId } } },
      { repositoryOptions },
    )) as ToolsCustomFieldValueRow[];
  }

  /** Insert-or-update keyed by the (legalEntityId, definitionId) UNIQUE pair. */
  async upsert(
    itemId: string,
    row: ToolsCustomFieldValueRow,
    repositoryOptions?: RepositoryOptions,
  ): Promise<void> {
    await this.runAuditedWrite(repositoryOptions, async (options, audit) => {
      const rows = await this.executeUpsert(
        { ...row, legalEntityId: itemId },
        {
          ...options,
          conflictTarget: [
            businessPartnerPortalLegalEntityCustomFieldValueTable.legalEntityId,
            businessPartnerPortalLegalEntityCustomFieldValueTable.definitionId,
          ],
          conflictUpdateFields: [
            'valueText',
            'valueNumber',
            'valueDate',
            'valueBoolean',
            'valueOptionId',
            'valueOptionIds',
            'valueEncrypted',
            'updatedAt',
          ],
        },
      );
      await audit(AuditingSideEffectEvent.UPSERTED, rows);
    });
  }

  async deleteByDefinitionId(
    itemId: string,
    definitionId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<void> {
    const translation = this.translateStatement({
      where: {
        legalEntityId: { eq: itemId },
        definitionId: { eq: definitionId },
      },
    });
    await this.runAuditedWrite(repositoryOptions, async (options, audit) => {
      const rows = await this.executeDelete(this.compileWhereSql(translation), options);
      await audit(AuditingSideEffectEvent.BULK_DELETED, rows);
    });
  }
}
