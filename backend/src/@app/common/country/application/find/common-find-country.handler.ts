/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { CommonCountry } from '@api/graphql';
import { CommonFindCountryService } from '@app/common/country';
import { CommonCountryFieldSchema } from '@app/common/country/domain';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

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
    // resolve the operation language from the Content-Language header (never the payload)
    const contentLanguage = handlerMeta?.meta?.contentLanguage as string;

    if (!contentLanguage)
      throw new BadRequestException(
        'The Content-Language header is required to find a CommonCountry translation',
      );

    constraint = await this.coreAddI18nConstraintService.add(
      constraint,
      'countryI18n',
      contentLanguage,
    );

    const country = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!country) {
      throw new NotFoundException(`CommonCountry not found`);
    }

    return country;
  }
}
