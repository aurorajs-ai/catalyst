/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-search-item.module.yaml
 */
import {
  FixtureCreateRelationHostViewMultipleSearchItemInput,
  FixtureRelationHostViewMultipleSearchItem,
  FixtureUpdateRelationHostViewMultipleSearchItemByIdInput,
  FixtureUpdateRelationHostViewMultipleSearchItemsInput,
} from '@api/graphql.js';
import { fixtureRelationHostViewMultipleSearchItemTable } from '@app/fixture/relation-host-view-multiple-search-item/infrastructure/drizzle/fixture-drizzle-relation-host-view-multiple-search-item.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleRelationHostViewMultipleSearchItemRepository extends DrizzleCatalystRepository<
  typeof fixtureRelationHostViewMultipleSearchItemTable.$inferSelect,
  FixtureRelationHostViewMultipleSearchItem,
  FixtureCreateRelationHostViewMultipleSearchItemInput,
  FixtureUpdateRelationHostViewMultipleSearchItemByIdInput,
  FixtureUpdateRelationHostViewMultipleSearchItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = fixtureRelationHostViewMultipleSearchItemTable;
    this.queryKey = 'fixtureRelationHostViewMultipleSearchItem';
    this.aggregateName = 'FixtureRelationHostViewMultipleSearchItem';
  }
}
