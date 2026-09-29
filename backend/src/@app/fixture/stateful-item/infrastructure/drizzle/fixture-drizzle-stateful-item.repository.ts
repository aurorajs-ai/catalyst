/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/stateful-item.aurora.yaml
 */
import {
  FixtureCreateStatefulItemInput,
  FixtureStatefulItem,
  FixtureUpdateStatefulItemByIdInput,
  FixtureUpdateStatefulItemsInput,
} from '@api/graphql.js';
import { fixtureStatefulItemTable } from '@app/fixture/stateful-item/infrastructure/drizzle/fixture-drizzle-stateful-item.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleStatefulItemRepository extends DrizzleCatalystRepository<
  typeof fixtureStatefulItemTable.$inferSelect,
  FixtureStatefulItem,
  FixtureCreateStatefulItemInput,
  FixtureUpdateStatefulItemByIdInput,
  FixtureUpdateStatefulItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = fixtureStatefulItemTable;
    this.queryKey = 'fixtureStatefulItem';
    this.aggregateName = 'FixtureStatefulItem';
  }
}
