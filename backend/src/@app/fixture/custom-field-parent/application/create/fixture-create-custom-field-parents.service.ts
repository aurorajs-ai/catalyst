/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCreateCustomFieldParentInput, FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldParentI18nRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent-i18n.repository.js';
import { FixtureDrizzleCustomFieldParentRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent.repository.js';
import { HandlerMeta, Uuid } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureCreateCustomFieldParentsService {
  constructor(
    private readonly repository: FixtureDrizzleCustomFieldParentRepository,
    private readonly repositoryI18n: FixtureDrizzleCustomFieldParentI18nRepository,
  ) {}

  async main(
    payload: FixtureCreateCustomFieldParentInput[],
    lang: { id: string; iso6392: string },
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // one (parent, language) pair per batch item — same base/companion split
    // as the singular create service, applied per row (design.md D3/D6).
    for (const item of payload) {
      // split base <-> companion: the i18n fields are companion-only columns
      const { name, ...baseData } = item;

      // check if the base row already exists to decide create-base vs add-translation
      const customFieldParent = (await this.repository.findById(item.id, { handlerMeta })) as
        (FixtureCustomFieldParent & { translatedLocales?: string[] }) | null;

      if (customFieldParent) {
        if ((customFieldParent.translatedLocales ?? []).includes(lang.iso6392))
          throw new ConflictException(
            `Error to create FixtureCustomFieldParent, the id ${item.id} is already translated to ${lang.iso6392}`,
          );

        // base row exists: just union the new locale into translated_locales
        await this.repository.updateById(
          {
            id: item.id,
            translatedLocales: [
              ...new Set([...(customFieldParent.translatedLocales ?? []), lang.iso6392]),
            ],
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
          customFieldParentId: item.id,
          langId: lang.id,
          name,
        },
        {
          createOptions: handlerMeta?.repositoryOptions,
          finderQueryStatement: () => ({
            where: {
              customFieldParentId: { eq: item.id },
              langId: { eq: lang.id },
            },
          }),
        },
      );
    }
  }
}
