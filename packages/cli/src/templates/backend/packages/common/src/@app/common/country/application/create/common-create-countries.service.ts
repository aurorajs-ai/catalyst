/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry, CommonCreateCountryInput } from '@api/graphql.js';
import { CommonDrizzleCountryI18nRepository } from '@app/common/country/infrastructure/drizzle/common-drizzle-country-i18n.repository.js';
import { CommonDrizzleCountryRepository } from '@app/common/country/infrastructure/drizzle/common-drizzle-country.repository.js';
import { HandlerMeta, Uuid } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';

@Injectable()
export class CommonCreateCountriesService {
  constructor(
    private readonly repository: CommonDrizzleCountryRepository,
    private readonly repositoryI18n: CommonDrizzleCountryI18nRepository,
  ) {}

  async main(
    payload: CommonCreateCountryInput[],
    lang: { id: string; iso6392: string },
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // one (parent, language) pair per batch item — same base/companion split
    // as the singular create service, applied per row (design.md D3/D6).
    for (const item of payload) {
      // split base <-> companion: the i18n fields are companion-only columns
      const {
        name,
        slug,
        administrativeAreaLevel1,
        administrativeAreaLevel2,
        administrativeAreaLevel3,
        ...baseData
      } = item;

      // check if the base row already exists to decide create-base vs add-translation
      const country = (await this.repository.findById(item.id, { handlerMeta })) as
        | (CommonCountry & { translatedLocales?: string[] })
        | null;

      if (country) {
        if ((country.translatedLocales ?? []).includes(lang.iso6392))
          throw new ConflictException(
            `Error to create CommonCountry, the id ${item.id} is already translated to ${lang.iso6392}`,
          );

        // base row exists: just union the new locale into translated_locales
        await this.repository.updateById(
          {
            id: item.id,
            translatedLocales: [...new Set([...(country.translatedLocales ?? []), lang.iso6392])],
          },
          {
            handlerMeta,
            updateByIdOptions: handlerMeta?.repositoryOptions,
          },
        );
      } else {
        // first translation: create the base row seeded with this locale
        await this.repository.create(
          {
            ...baseData,
            translatedLocales: [lang.iso6392],
          },
          {
            createOptions: handlerMeta?.repositoryOptions,
          },
        );
      }

      // create the companion row for this (parent, language) pair
      await this.repositoryI18n.create(
        {
          id: Uuid.generate(),
          countryId: item.id,
          langId: lang.id,
          name,
          slug,
          administrativeAreaLevel1,
          administrativeAreaLevel2,
          administrativeAreaLevel3,
        },
        {
          createOptions: handlerMeta?.repositoryOptions,
          finderQueryStatement: () => ({
            where: {
              countryId: { eq: item.id },
              langId: { eq: lang.id },
            },
          }),
        },
      );
    }
  }
}
