/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import {
  FixtureCreateCustomFieldChildInput,
  FixtureCustomFieldChild,
  FixtureUpdateCustomFieldChildByIdInput,
  FixtureUpdateCustomFieldChildrenInput,
} from '@api/graphql.js';
import { fixtureCustomFieldChildTable } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleCustomFieldChildRepository extends DrizzleCatalystRepository<
  typeof fixtureCustomFieldChildTable.$inferSelect,
  FixtureCustomFieldChild,
  FixtureCreateCustomFieldChildInput,
  FixtureUpdateCustomFieldChildByIdInput,
  FixtureUpdateCustomFieldChildrenInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = fixtureCustomFieldChildTable;
    this.queryKey = 'fixtureCustomFieldChild';
    this.aggregateName = 'FixtureCustomFieldChild';
  }
}
