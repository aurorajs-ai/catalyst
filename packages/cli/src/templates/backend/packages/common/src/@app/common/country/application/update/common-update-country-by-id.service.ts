/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonUpdateCountryByIdInput } from '@api/graphql.js';
import { CommonDrizzleCountryI18nRepository } from '@app/common/country/infrastructure/drizzle/common-drizzle-country-i18n.repository.js';
import { CommonDrizzleCountryRepository } from '@app/common/country/infrastructure/drizzle/common-drizzle-country.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonUpdateCountryByIdService {
  constructor(
    private readonly repository: CommonDrizzleCountryRepository,
    private readonly repositoryI18n: CommonDrizzleCountryI18nRepository,
  ) {}

  async main(
    payload: CommonUpdateCountryByIdInput,
    lang: { id: string; iso6392: string },
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // split base <-> companion: the i18n fields are companion-only columns
    const {
      name,
      slug,
      administrativeAreaLevel1,
      administrativeAreaLevel2,
      administrativeAreaLevel3,
      ...baseData
    } = payload;

    // update the base row (non-translatable columns)
    await this.repository.updateById(baseData, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });

    // update the companion row identified by (countryId, langId)
    await this.repositoryI18n.updateById(
      {
        countryId: payload.id,
        langId: lang.id,
        name,
        slug,
        administrativeAreaLevel1,
        administrativeAreaLevel2,
        administrativeAreaLevel3,
      },
      {
        handlerMeta,
        updateByIdOptions: handlerMeta?.repositoryOptions,
        findArguments: {
          countryId: payload.id,
          langId: lang.id,
        },
      },
    );
  }
}
