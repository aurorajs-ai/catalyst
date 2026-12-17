/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import {
  CommonCountry,
  CommonCreateCountryInput,
  CommonUpdateCountriesInput,
  CommonUpdateCountryByIdInput,
} from '@api/graphql.js';
import { commonCountryTable } from '@app/common/country/infrastructure/drizzle/common-drizzle-country.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class CommonDrizzleCountryRepository extends DrizzleCatalystRepository<
  typeof commonCountryTable.$inferSelect,
  CommonCountry,
  Omit<
    CommonCreateCountryInput,
    | 'name'
    | 'slug'
    | 'administrativeAreaLevel1'
    | 'administrativeAreaLevel2'
    | 'administrativeAreaLevel3'
  > & { translatedLocales: string[] },
  Omit<
    CommonUpdateCountryByIdInput,
    | 'name'
    | 'slug'
    | 'administrativeAreaLevel1'
    | 'administrativeAreaLevel2'
    | 'administrativeAreaLevel3'
  > & { translatedLocales?: string[] },
  CommonUpdateCountriesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = commonCountryTable;
    this.queryKey = 'commonCountry';
    this.aggregateName = 'CommonCountry';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
