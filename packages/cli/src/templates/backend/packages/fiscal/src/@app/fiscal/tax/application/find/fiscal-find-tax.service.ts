/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { CommonCountry, FiscalTax } from '@api/graphql.js';
import { FiscalDrizzleTaxRepository } from '@app/fiscal/tax/infrastructure/drizzle/fiscal-drizzle-tax.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalFindTaxService {
  constructor(private readonly repository: FiscalDrizzleTaxRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTax> {
    const tax = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (!tax) return tax;

    let flattened = tax;
    flattened = this.flattenCountryI18n(flattened);

    return flattened;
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
