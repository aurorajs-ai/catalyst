/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-async-multiple-item.module.yaml
 */
import {
  FixtureCreateRelationHostViewAsyncMultipleItemInput,
  FixtureRelationHostViewAsyncMultipleItem,
  FixtureUpdateRelationHostViewAsyncMultipleItemByIdInput,
  FixtureUpdateRelationHostViewAsyncMultipleItemsInput,
} from '@api/graphql.js';
import { fixtureRelationHostViewAsyncMultipleItemTable } from '@app/fixture/relation-host-view-async-multiple-item/infrastructure/drizzle/fixture-drizzle-relation-host-view-async-multiple-item.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleRelationHostViewAsyncMultipleItemRepository extends DrizzleCatalystRepository<
  typeof fixtureRelationHostViewAsyncMultipleItemTable.$inferSelect,
  FixtureRelationHostViewAsyncMultipleItem,
  FixtureCreateRelationHostViewAsyncMultipleItemInput,
  FixtureUpdateRelationHostViewAsyncMultipleItemByIdInput,
  FixtureUpdateRelationHostViewAsyncMultipleItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureRelationHostViewAsyncMultipleItemTable;
    this.queryKey = 'fixtureRelationHostViewAsyncMultipleItem';
    this.aggregateName = 'FixtureRelationHostViewAsyncMultipleItem';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
