/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-multiple-search-item.module.yaml
 */
import {
  FixtureCreateRelationHostDialogMultipleSearchItemInput,
  FixtureRelationHostDialogMultipleSearchItem,
  FixtureUpdateRelationHostDialogMultipleSearchItemByIdInput,
  FixtureUpdateRelationHostDialogMultipleSearchItemsInput,
} from '@api/graphql.js';
import { fixtureRelationHostDialogMultipleSearchItemTable } from '@app/fixture/relation-host-dialog-multiple-search-item/infrastructure/drizzle/fixture-drizzle-relation-host-dialog-multiple-search-item.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleRelationHostDialogMultipleSearchItemRepository extends DrizzleCatalystRepository<
  typeof fixtureRelationHostDialogMultipleSearchItemTable.$inferSelect,
  FixtureRelationHostDialogMultipleSearchItem,
  FixtureCreateRelationHostDialogMultipleSearchItemInput,
  FixtureUpdateRelationHostDialogMultipleSearchItemByIdInput,
  FixtureUpdateRelationHostDialogMultipleSearchItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureRelationHostDialogMultipleSearchItemTable;
    this.queryKey = 'fixtureRelationHostDialogMultipleSearchItem';
    this.aggregateName = 'FixtureRelationHostDialogMultipleSearchItem';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
