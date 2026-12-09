/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureUpdateCustomFieldParentByIdInput } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldParentI18nRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent-i18n.repository.js';
import { FixtureDrizzleCustomFieldParentRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureUpdateCustomFieldParentByIdService {
  constructor(
    private readonly repository: FixtureDrizzleCustomFieldParentRepository,
    private readonly repositoryI18n: FixtureDrizzleCustomFieldParentI18nRepository,
  ) {}

  async main(
    payload: FixtureUpdateCustomFieldParentByIdInput,
    lang: { id: string; iso6392: string },
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // split base <-> companion: the i18n fields are companion-only columns
    const { name, ...baseData } = payload;

    // update the base row (non-translatable columns)
    await this.repository.updateById(baseData, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });

    // update the companion row identified by (customFieldParentId, langId)
    await this.repositoryI18n.updateById(
      {
        customFieldParentId: payload.id,
        langId: lang.id,
        name,
      },
      {
        handlerMeta,
        updateByIdOptions: handlerMeta?.repositoryOptions,
        findArguments: {
          customFieldParentId: payload.id,
          langId: lang.id,
        },
      },
    );
  }
}
