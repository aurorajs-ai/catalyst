/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-select-item.module.yaml
 */
import {
  FixtureCreateRelationHostViewMultipleSelectItemInput,
  FixtureRelationHostViewMultipleSelectItem,
  FixtureUpdateRelationHostViewMultipleSelectItemByIdInput,
  FixtureUpdateRelationHostViewMultipleSelectItemsInput,
} from '@api/graphql.js';
import { fixtureRelationHostViewMultipleSelectItemTable } from '@app/fixture/relation-host-view-multiple-select-item/infrastructure/drizzle/fixture-drizzle-relation-host-view-multiple-select-item.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleRelationHostViewMultipleSelectItemRepository extends DrizzleCatalystRepository<
  typeof fixtureRelationHostViewMultipleSelectItemTable.$inferSelect,
  FixtureRelationHostViewMultipleSelectItem,
  FixtureCreateRelationHostViewMultipleSelectItemInput,
  FixtureUpdateRelationHostViewMultipleSelectItemByIdInput,
  FixtureUpdateRelationHostViewMultipleSelectItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = fixtureRelationHostViewMultipleSelectItemTable;
    this.queryKey = 'fixtureRelationHostViewMultipleSelectItem';
    this.aggregateName = 'FixtureRelationHostViewMultipleSelectItem';
  }
}
