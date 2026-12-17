/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import {
  FixtureCreateCustomFieldChildInput,
  FixtureCustomFieldChild,
  FixtureUpdateCustomFieldChildByIdInput,
  FixtureUpdateCustomFieldChildrenInput,
} from '@api/graphql.js';
import { fixtureCustomFieldChildCustomFieldValueTable } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child-custom-field-value.schema.js';
import { fixtureCustomFieldChildTable } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child.schema.js';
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
export class FixtureDrizzleCustomFieldChildRepository extends DrizzleCatalystRepository<
  typeof fixtureCustomFieldChildTable.$inferSelect,
  FixtureCustomFieldChild,
  FixtureCreateCustomFieldChildInput,
  FixtureUpdateCustomFieldChildByIdInput,
  FixtureUpdateCustomFieldChildrenInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureCustomFieldChildTable;
    this.queryKey = 'fixtureCustomFieldChild';
    this.aggregateName = 'FixtureCustomFieldChild';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }

  private customFieldValueAudit() {
    return {
      aggregateName: 'FixtureCustomFieldChildCustomFieldValue',
      columns: Object.keys(getColumns(fixtureCustomFieldChildCustomFieldValueTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: ['valueEncrypted'],
      },
    };
  }

  // hook called before delete aggregates — records the audited rows the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof fixtureCustomFieldChildTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const customFieldValues =
      await connection.query.fixtureCustomFieldChildCustomFieldValue.findMany({
        where: { customFieldChildId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.customFieldValueAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      customFieldValues,
      deleteOptions,
    );
  }
}
