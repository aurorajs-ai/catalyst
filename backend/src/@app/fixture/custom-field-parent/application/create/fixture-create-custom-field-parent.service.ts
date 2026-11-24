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
export class FixtureCreateCustomFieldParentService {
  constructor(
    private readonly repository: FixtureDrizzleCustomFieldParentRepository,
    private readonly repositoryI18n: FixtureDrizzleCustomFieldParentI18nRepository,
  ) {}

  async main(
    payload: FixtureCreateCustomFieldParentInput,
    lang: { id: string; iso6392: string },
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // split base <-> companion: the i18n fields are companion-only columns
    const { name, ...baseData } = payload;

    // check if the base row already exists to decide create-base vs add-translation
    // `translatedLocales` is server-managed (design.md D6: write-only, excluded from the
    // @api/graphql contract) — the base row's real Drizzle column is read here through a
    // narrow, honest widening of the aggregate type, never `as any`/`as unknown as`.
    const customFieldParent = (await this.repository.findById(payload.id, { handlerMeta })) as
      (FixtureCustomFieldParent & { translatedLocales?: string[] }) | null;

    if (customFieldParent) {
      if ((customFieldParent.translatedLocales ?? []).includes(lang.iso6392))
        throw new ConflictException(
          `Error to create FixtureCustomFieldParent, the id ${payload.id} is already translated to ${lang.iso6392}`,
        );

      // base row exists: just union the new locale into translated_locales — the
      // repository's own UpdateByIdInput generic already narrows to the base-row shape
      // (Omit the companion-only i18n fields, add translatedLocales), so this plain
      // literal typechecks with no cast needed
      await this.repository.updateById(
        {
          id: payload.id,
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
        customFieldParentId: payload.id,
        langId: lang.id,
        name,
      },
      {
        createOptions: handlerMeta?.repositoryOptions,
        finderQueryStatement: () => ({
          where: {
            customFieldParentId: { eq: payload.id },
            langId: { eq: lang.id },
          },
        }),
      },
    );
  }
}
