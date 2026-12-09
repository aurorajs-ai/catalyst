/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry } from '@api/graphql.js';
import { CommonFindCountryService } from '@app/common/country/application/find/common-find-country.service.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonFindCountryHandler {
  constructor(
    private readonly findService: CommonFindCountryService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(CommonCountryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonCountry> {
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

    const country = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!country) {
      throw new NotFoundException(`CommonCountry not found`);
    }

    return country;
  }
}
