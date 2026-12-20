/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonDrizzleCountryI18nRepository } from '@app/common/country/infrastructure/drizzle/common-drizzle-country-i18n.repository.js';
import { CommonDrizzleCountryRepository } from '@app/common/country/infrastructure/drizzle/common-drizzle-country.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonDeleteCountriesService {
  constructor(
    private readonly repository: CommonDrizzleCountryRepository,
    private readonly repositoryI18n: CommonDrizzleCountryI18nRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // Only `where` selects the rows read: the ids below feed the companion cascade, and a client
    // `aggregation` would replace the SELECT list and so choose which ids that cascade deletes.
    const countries = await this.repository.get({
      queryStatement: { where: queryStatement?.where },
      constraint: { where: constraint?.where },
      handlerMeta,
    });

    if (countries.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });

    // application-level cascade: bulk delete has no DB constraint on the companion
    // FK (design.md D1/D7) — without this, deleting the base rows in bulk orphans
    // every companion row instead of cascading like delete-by-id already does
    await this.repositoryI18n.delete({
      queryStatement: {
        where: {
          countryId: { in: countries.map((row) => row.id) },
        },
      },
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
