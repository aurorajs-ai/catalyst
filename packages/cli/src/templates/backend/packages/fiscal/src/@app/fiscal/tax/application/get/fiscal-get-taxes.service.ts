/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { CommonCountry, FiscalTax } from '@api/graphql.js';
import { FiscalDrizzleTaxRepository } from '@app/fiscal/tax/infrastructure/drizzle/fiscal-drizzle-tax.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalGetTaxesService {
  constructor(private readonly repository: FiscalDrizzleTaxRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTax[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows.map((row) => {
      let flattened = row;
      flattened = this.flattenCountryI18n(flattened);

      return flattened;
    });
  }

  // Flattens the joined `countryI18n` companion row of the `country`
  // relation — the related sub-record exposes the translated fields as top-level scalars, not
  // nested under the companion relation.
  private flattenCountryI18n(
    row: FiscalTax & {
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
  ): FiscalTax {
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
