/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry } from '@api/graphql.js';
import { CommonDrizzleCountryRepository } from '@app/common/country/infrastructure/drizzle/common-drizzle-country.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonFindCountryService {
  constructor(private readonly repository: CommonDrizzleCountryRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonCountry> {
    const country = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return country ? this.flattenI18n(country) : country;
  }

  // Flattens the joined `countryI18n` companion row (design.md D5) — the
  // DTO/GraphQL contract (design.md D6) exposes the translated fields as
  // top-level scalars, not nested under the relation.
  private flattenI18n(
    row: CommonCountry & {
      countryI18n?: Pick<
        CommonCountry,
        | 'name'
        | 'slug'
        | 'administrativeAreaLevel1'
        | 'administrativeAreaLevel2'
        | 'administrativeAreaLevel3'
      >[];
    },
  ): CommonCountry {
    const { countryI18n, ...base } = row;
    const {
      name,
      slug,
      administrativeAreaLevel1,
      administrativeAreaLevel2,
      administrativeAreaLevel3,
    } = countryI18n?.[0] ?? {};

    return {
      ...base,
      name,
      slug,
      administrativeAreaLevel1,
      administrativeAreaLevel2,
      administrativeAreaLevel3,
    };
  }
}
