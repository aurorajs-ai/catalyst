/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { CommonPaginateCountriesService } from '@app/common/country/application/paginate/common-paginate-countries.service.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonPaginateCountriesHandler {
  constructor(
    private readonly paginateService: CommonPaginateCountriesService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(CommonCountryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    // read locale: no header required — an absent/unknown Content-Language falls
    // back server-side to APP_FALLBACK_LANG inside coreAddI18nConstraintService.add()
    // (and '*' selects every translation); an explicit header overrides the default.
    const contentLanguage = handlerMeta?.meta?.contentLanguage as string;

    constraint = await this.coreAddI18nConstraintService.add(
      constraint,
      'countryI18n',
      contentLanguage,
    );

    ({ queryStatement, constraint } =
      await this.coreAddI18nConstraintService.rewriteI18nFieldReferences(
        { queryStatement, constraint },
        'countryI18n',
        [
          'name',
          'slug',
          'administrativeAreaLevel1',
          'administrativeAreaLevel2',
          'administrativeAreaLevel3',
        ],
        contentLanguage,
      ));

    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
