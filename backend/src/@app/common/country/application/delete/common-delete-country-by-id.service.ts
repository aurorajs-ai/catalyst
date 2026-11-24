/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry } from '@api/graphql.js';
import { CommonDrizzleCountryI18nRepository } from '@app/common/country/infrastructure/drizzle/common-drizzle-country-i18n.repository.js';
import { CommonDrizzleCountryRepository } from '@app/common/country/infrastructure/drizzle/common-drizzle-country.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonDeleteCountryByIdService {
  constructor(
    private readonly repository: CommonDrizzleCountryRepository,
    private readonly repositoryI18n: CommonDrizzleCountryI18nRepository,
  ) {}

  async main(
    id: string,
    lang: { id: string; iso6392: string },
    isFallbackLang: boolean,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    if (isFallbackLang) {
      // deleting the base language deletes the whole aggregate: the base row and
      // every companion row by countryId (application-level cascade, no DB constraint)
      await this.repository.deleteById(id, {
        deleteOptions: handlerMeta?.repositoryOptions,
        handlerMeta,
      });

      await this.repositoryI18n.delete({
        queryStatement: {
          where: {
            countryId: { eq: id },
          },
        },
        deleteOptions: handlerMeta?.repositoryOptions,
      });
    } else {
      // deleting a non-base language removes only that companion row
      await this.repositoryI18n.delete({
        queryStatement: {
          where: {
            countryId: { eq: id },
            langId: { eq: lang.id },
          },
        },
        deleteOptions: handlerMeta?.repositoryOptions,
      });

      // and drops the locale from the base row's translated_locales — server-managed
      // field (design.md D6: write-only, excluded from the @api/graphql contract), read
      // here through a narrow, honest widening of the aggregate type
      const country = (await this.repository.findById(id, { constraint, handlerMeta })) as
        | (CommonCountry & { translatedLocales?: string[] })
        | null;

      // the repository's own UpdateByIdInput generic already narrows to the base-row
      // shape (Omit the companion-only i18n fields, add translatedLocales), so this
      // plain literal typechecks with no cast needed
      await this.repository.updateById(
        {
          id,
          translatedLocales: (country?.translatedLocales ?? []).filter(
            (locale: string) => locale !== lang.iso6392,
          ),
        },
        {
          handlerMeta,
          updateByIdOptions: handlerMeta?.repositoryOptions,
        },
      );
    }
  }
}
