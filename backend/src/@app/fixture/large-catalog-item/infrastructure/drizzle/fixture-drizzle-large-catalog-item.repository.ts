/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import {
  FixtureCreateLargeCatalogItemInput,
  FixtureLargeCatalogItem,
  FixtureUpdateLargeCatalogItemByIdInput,
  FixtureUpdateLargeCatalogItemsInput,
} from '@api/graphql.js';
import { fixtureLargeCatalogItemTable } from '@app/fixture/large-catalog-item/infrastructure/drizzle/fixture-drizzle-large-catalog-item.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleLargeCatalogItemRepository extends DrizzleCatalystRepository<
  typeof fixtureLargeCatalogItemTable.$inferSelect,
  FixtureLargeCatalogItem,
  FixtureCreateLargeCatalogItemInput,
  FixtureUpdateLargeCatalogItemByIdInput,
  FixtureUpdateLargeCatalogItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = fixtureLargeCatalogItemTable;
    this.queryKey = 'fixtureLargeCatalogItem';
    this.aggregateName = 'FixtureLargeCatalogItem';
  }
}
