/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import {
  FixtureCreateCustomFieldParentInput,
  FixtureCustomFieldParent,
  FixtureUpdateCustomFieldParentByIdInput,
  FixtureUpdateCustomFieldParentsInput,
} from '@api/graphql.js';
import { fixtureCustomFieldParentTable } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDrizzleCustomFieldParentRepository extends DrizzleCatalystRepository<
  typeof fixtureCustomFieldParentTable.$inferSelect,
  FixtureCustomFieldParent,
  Omit<FixtureCreateCustomFieldParentInput, 'name'> & { translatedLocales: string[] },
  Omit<FixtureUpdateCustomFieldParentByIdInput, 'name'> & { translatedLocales?: string[] },
  FixtureUpdateCustomFieldParentsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureCustomFieldParentTable;
    this.queryKey = 'fixtureCustomFieldParent';
    this.aggregateName = 'FixtureCustomFieldParent';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
