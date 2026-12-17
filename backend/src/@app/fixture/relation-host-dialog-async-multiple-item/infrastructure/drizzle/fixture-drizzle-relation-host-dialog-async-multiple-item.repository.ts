/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-async-multiple-item.module.yaml
 */
import {
  FixtureCreateRelationHostDialogAsyncMultipleItemInput,
  FixtureRelationHostDialogAsyncMultipleItem,
  FixtureUpdateRelationHostDialogAsyncMultipleItemByIdInput,
  FixtureUpdateRelationHostDialogAsyncMultipleItemsInput,
} from '@api/graphql.js';
import { fixtureRelationHostDialogAsyncMultipleItemTable } from '@app/fixture/relation-host-dialog-async-multiple-item/infrastructure/drizzle/fixture-drizzle-relation-host-dialog-async-multiple-item.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleRelationHostDialogAsyncMultipleItemRepository extends DrizzleCatalystRepository<
  typeof fixtureRelationHostDialogAsyncMultipleItemTable.$inferSelect,
  FixtureRelationHostDialogAsyncMultipleItem,
  FixtureCreateRelationHostDialogAsyncMultipleItemInput,
  FixtureUpdateRelationHostDialogAsyncMultipleItemByIdInput,
  FixtureUpdateRelationHostDialogAsyncMultipleItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureRelationHostDialogAsyncMultipleItemTable;
    this.queryKey = 'fixtureRelationHostDialogAsyncMultipleItem';
    this.aggregateName = 'FixtureRelationHostDialogAsyncMultipleItem';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
