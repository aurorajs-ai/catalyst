/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */

import { fixtureCustomFieldParentI18nTable } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent-i18n.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

/**
 * i18n `table`-strategy companion repository for FixtureCustomFieldParent
 * (design.md D3, add-i18n-table-codegen). Persists one row per (parent,
 * language) pair in the `fixture_custom_field_parent_i18n` companion table. The
 * create/update/delete services inject this repository alongside the parent
 * `FixtureDrizzleCustomFieldParentRepository` and split the write between the base row and
 * the companion row, keyed by the `Content-Language` header.
 *
 * PROVIDER REGISTRATION: the CLI auto-registers this companion in the BC
 * repositories aggregation `@app/fixture/index.ts` (`FixtureRepositories`),
 * right next to the parent `FixtureDrizzleCustomFieldParentRepository`. The
 * `fixture.module.ts` providers array spreads `...FixtureRepositories`, so both
 * repositories are available for injection after a regen with no manual step.
 */
@Injectable()
export class FixtureDrizzleCustomFieldParentI18nRepository extends DrizzleCatalystRepository<
  typeof fixtureCustomFieldParentI18nTable.$inferSelect
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureCustomFieldParentI18nTable;
    this.queryKey = 'fixtureCustomFieldParentI18n';
    this.aggregateName = 'FixtureCustomFieldParentI18n';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
