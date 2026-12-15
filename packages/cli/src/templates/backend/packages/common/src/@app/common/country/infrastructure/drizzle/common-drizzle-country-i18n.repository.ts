/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */

import { commonCountryI18nTable } from '@app/common/country/infrastructure/drizzle/common-drizzle-country-i18n.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

/**
 * i18n `table`-strategy companion repository for CommonCountry
 * (design.md D3, add-i18n-table-codegen). Persists one row per (parent,
 * language) pair in the `common_country_i18n` companion table. The
 * create/update/delete services inject this repository alongside the parent
 * `CommonDrizzleCountryRepository` and split the write between the base row and
 * the companion row, keyed by the `Content-Language` header.
 *
 * PROVIDER REGISTRATION: the CLI auto-registers this companion in the BC
 * repositories aggregation `@app/common/index.ts` (`CommonRepositories`),
 * right next to the parent `CommonDrizzleCountryRepository`. The
 * `common.module.ts` providers array spreads `...CommonRepositories`, so both
 * repositories are available for injection after a regen with no manual step.
 */
@Injectable()
export class CommonDrizzleCountryI18nRepository extends DrizzleCatalystRepository<
  typeof commonCountryI18nTable.$inferSelect
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = commonCountryI18nTable;
    this.queryKey = 'commonCountryI18n';
    this.aggregateName = 'CommonCountryI18n';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
