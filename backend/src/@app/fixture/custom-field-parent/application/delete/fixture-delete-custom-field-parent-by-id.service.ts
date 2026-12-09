/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldParentI18nRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent-i18n.repository.js';
import { FixtureDrizzleCustomFieldParentRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDeleteCustomFieldParentByIdService {
  constructor(
    private readonly repository: FixtureDrizzleCustomFieldParentRepository,
    private readonly repositoryI18n: FixtureDrizzleCustomFieldParentI18nRepository,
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
      // every companion row by customFieldParentId (application-level cascade, no DB constraint)
      await this.repository.deleteById(id, {
        deleteOptions: handlerMeta?.repositoryOptions,
        handlerMeta,
      });

      await this.repositoryI18n.delete({
        queryStatement: {
          where: {
            customFieldParentId: { eq: id },
          },
        },
        deleteOptions: handlerMeta?.repositoryOptions,
      });
    } else {
      // deleting a non-base language removes only that companion row
      await this.repositoryI18n.delete({
        queryStatement: {
          where: {
            customFieldParentId: { eq: id },
            langId: { eq: lang.id },
          },
        },
        deleteOptions: handlerMeta?.repositoryOptions,
      });

      // and drops the locale from the base row's translated_locales — server-managed
      // field (design.md D6: write-only, excluded from the @api/graphql contract), read
      // here through a narrow, honest widening of the aggregate type
      const customFieldParent = (await this.repository.findById(id, {
        constraint,
        handlerMeta,
      })) as (FixtureCustomFieldParent & { translatedLocales?: string[] }) | null;

      // the repository's own UpdateByIdInput generic already narrows to the base-row
      // shape (Omit the companion-only i18n fields, add translatedLocales), so this
      // plain literal typechecks with no cast needed
      await this.repository.updateById(
        {
          id,
          translatedLocales: (customFieldParent?.translatedLocales ?? []).filter(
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
