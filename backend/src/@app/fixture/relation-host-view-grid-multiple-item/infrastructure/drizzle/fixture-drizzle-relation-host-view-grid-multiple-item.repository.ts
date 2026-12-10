/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import {
  FixtureCreateRelationHostViewGridMultipleItemInput,
  FixtureRelationHostViewGridMultipleItem,
  FixtureUpdateRelationHostViewGridMultipleItemByIdInput,
  FixtureUpdateRelationHostViewGridMultipleItemsInput,
} from '@api/graphql.js';
import { fixtureRelationHostViewGridMultipleItemTable } from '@app/fixture/relation-host-view-grid-multiple-item/infrastructure/drizzle/fixture-drizzle-relation-host-view-grid-multiple-item.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleRelationHostViewGridMultipleItemRepository extends DrizzleCatalystRepository<
  typeof fixtureRelationHostViewGridMultipleItemTable.$inferSelect,
  FixtureRelationHostViewGridMultipleItem,
  FixtureCreateRelationHostViewGridMultipleItemInput,
  FixtureUpdateRelationHostViewGridMultipleItemByIdInput,
  FixtureUpdateRelationHostViewGridMultipleItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = fixtureRelationHostViewGridMultipleItemTable;
    this.queryKey = 'fixtureRelationHostViewGridMultipleItem';
    this.aggregateName = 'FixtureRelationHostViewGridMultipleItem';
  }
}
