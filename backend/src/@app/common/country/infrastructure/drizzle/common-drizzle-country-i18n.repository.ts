/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */

import { commonCountryI18nTable } from '@app/common/country';
import {
  AuditingRunner,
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
 * MANUAL WIRING REQUIRED: like every generated Drizzle repository, this class
 * is NOT auto-registered as a NestJS provider — `@app/common/index.ts`
 * (`CommonRepositories`) and the `common.module.ts` providers array are
 * hand-maintained scaffolds. Add `CommonDrizzleCountryI18nRepository` to the
 * `CommonRepositories` array (next to `CommonDrizzleCountryRepository`) so it can be
 * injected, exactly as the parent repository already requires.
 */
@Injectable()
export class CommonDrizzleCountryI18nRepository extends DrizzleCatalystRepository<
  typeof commonCountryI18nTable.$inferSelect
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = commonCountryI18nTable;
    this.queryKey = 'commonCountryI18n';
    this.aggregateName = 'CommonCountryI18n';
  }
}
