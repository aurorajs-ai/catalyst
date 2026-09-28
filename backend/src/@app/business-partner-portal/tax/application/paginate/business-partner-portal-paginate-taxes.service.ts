/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalTax, CommonCountry } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleTaxRepository } from '@app/business-partner-portal/tax/infrastructure/drizzle/business-partner-portal-drizzle-tax.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateTaxesService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleTaxRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<BusinessPartnerPortalTax>> {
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
  // relation — the related sub-record exposes the translated fields as top-level scalars, not
  // nested under the companion relation.
  private flattenCountryI18n(
    row: BusinessPartnerPortalTax & {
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
  ): BusinessPartnerPortalTax {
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
