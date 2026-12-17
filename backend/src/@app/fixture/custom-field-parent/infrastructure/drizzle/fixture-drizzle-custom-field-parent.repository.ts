/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import {
  FixtureCreateCustomFieldParentInput,
  FixtureCustomFieldParent,
  FixtureUpdateCustomFieldParentByIdInput,
  FixtureUpdateCustomFieldParentsInput,
} from '@api/graphql.js';
import { fixtureCustomFieldParentCustomFieldValueTable } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent-custom-field-value.schema.js';
import { fixtureCustomFieldParentTable } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent.schema.js';
import {
  AuditingSideEffectEvent,
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { getColumns } from 'drizzle-orm';

@Injectable()
export class FixtureDrizzleCustomFieldParentRepository extends DrizzleCatalystRepository<
  typeof fixtureCustomFieldParentTable.$inferSelect,
  FixtureCustomFieldParent,
  Omit<FixtureCreateCustomFieldParentInput, 'name'> & { translatedLocales: string[] },
  Omit<FixtureUpdateCustomFieldParentByIdInput, 'name'> & { translatedLocales?: string[] },
  FixtureUpdateCustomFieldParentsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureCustomFieldParentTable;
    this.queryKey = 'fixtureCustomFieldParent';
    this.aggregateName = 'FixtureCustomFieldParent';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }

  private customFieldValueAudit() {
    return {
      aggregateName: 'FixtureCustomFieldParentCustomFieldValue',
      columns: Object.keys(getColumns(fixtureCustomFieldParentCustomFieldValueTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: ['valueEncrypted'],
      },
    };
  }

  // hook called before delete aggregates — records the audited rows the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof fixtureCustomFieldParentTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const customFieldValues =
      await connection.query.fixtureCustomFieldParentCustomFieldValue.findMany({
        where: { customFieldParentId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.customFieldValueAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      customFieldValues,
      deleteOptions,
    );
  }
}
