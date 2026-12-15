/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import {
  FixtureCreateSmallCatalogItemInput,
  FixtureSmallCatalogItem,
  FixtureUpdateSmallCatalogItemByIdInput,
  FixtureUpdateSmallCatalogItemsInput,
} from '@api/graphql.js';
import { fixtureSmallCatalogItemTable } from '@app/fixture/small-catalog-item/infrastructure/drizzle/fixture-drizzle-small-catalog-item.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleSmallCatalogItemRepository extends DrizzleCatalystRepository<
  typeof fixtureSmallCatalogItemTable.$inferSelect,
  FixtureSmallCatalogItem,
  FixtureCreateSmallCatalogItemInput,
  FixtureUpdateSmallCatalogItemByIdInput,
  FixtureUpdateSmallCatalogItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureSmallCatalogItemTable;
    this.queryKey = 'fixtureSmallCatalogItem';
    this.aggregateName = 'FixtureSmallCatalogItem';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
