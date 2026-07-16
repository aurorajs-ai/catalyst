/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { CommonPaginateCountriesService } from '@app/common/country';
import { CommonCountryFieldSchema } from '@app/common/country/domain';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';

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
    // resolve the operation language from the Content-Language header (never the payload)
    const contentLanguage = handlerMeta?.meta?.contentLanguage as string;

    if (!contentLanguage)
      throw new BadRequestException(
        'The Content-Language header is required to paginate CommonCountry translations',
      );

    constraint = await this.coreAddI18nConstraintService.add(
      constraint,
      'countryI18n',
      contentLanguage,
    );

    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
