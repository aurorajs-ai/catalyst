/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-2.aurora.yaml
 */
import { CommonAdministrativeAreaLevel2, CommonCountry } from '@api/graphql.js';
import { CommonDrizzleAdministrativeAreaLevel2Repository } from '@app/common/administrative-area-level-2/infrastructure/drizzle/common-drizzle-administrative-area-level-2.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonPaginateAdministrativeAreasLevel2Service {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel2Repository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<CommonAdministrativeAreaLevel2>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return {
      total: pagination.total,
      count: pagination.count,
      rows: pagination.rows.map((row) => {
        let flattened = row;
        flattened = this.flattenCountryI18n(flattened);

        return flattened;
      }),
    };
  }

  // Flattens the joined `countryI18n` companion row of the `country`
  // relation (i18n-table-through-relations, T-182, design.md D3) — the related sub-record exposes
  // the translated fields as top-level scalars, not nested under the companion relation.
  private flattenCountryI18n(
    row: CommonAdministrativeAreaLevel2 & {
      country?:
        | (CommonCountry & {
            countryI18n?: Pick<
              CommonCountry,
              | 'name'
              | 'slug'
              | 'administrativeAreaLevel1'
              | 'administrativeAreaLevel2'
              | 'administrativeAreaLevel3'
            >[];
          })
        | null;
    },
  ): CommonAdministrativeAreaLevel2 {
    if (!row.country) return row;

    const { countryI18n, ...country } = row.country;
    const {
      name,
      slug,
      administrativeAreaLevel1,
      administrativeAreaLevel2,
      administrativeAreaLevel3,
    } = countryI18n?.[0] ?? {};

    return {
      ...row,
      country: {
        ...country,
        name,
        slug,
        administrativeAreaLevel1,
        administrativeAreaLevel2,
        administrativeAreaLevel3,
      },
    };
  }
}
