/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-multiple-select-item.module.yaml
 */
import {
  FixtureCreateRelationHostDialogMultipleSelectItemInput,
  FixtureRelationHostDialogMultipleSelectItem,
  FixtureUpdateRelationHostDialogMultipleSelectItemByIdInput,
  FixtureUpdateRelationHostDialogMultipleSelectItemsInput,
} from '@api/graphql.js';
import { fixtureRelationHostDialogMultipleSelectItemTable } from '@app/fixture/relation-host-dialog-multiple-select-item/infrastructure/drizzle/fixture-drizzle-relation-host-dialog-multiple-select-item.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleRelationHostDialogMultipleSelectItemRepository extends DrizzleCatalystRepository<
  typeof fixtureRelationHostDialogMultipleSelectItemTable.$inferSelect,
  FixtureRelationHostDialogMultipleSelectItem,
  FixtureCreateRelationHostDialogMultipleSelectItemInput,
  FixtureUpdateRelationHostDialogMultipleSelectItemByIdInput,
  FixtureUpdateRelationHostDialogMultipleSelectItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureRelationHostDialogMultipleSelectItemTable;
    this.queryKey = 'fixtureRelationHostDialogMultipleSelectItem';
    this.aggregateName = 'FixtureRelationHostDialogMultipleSelectItem';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
