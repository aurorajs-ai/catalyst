/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureDrizzleCustomFieldParentI18nRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent-i18n.repository.js';
import { FixtureDrizzleCustomFieldParentRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDeleteCustomFieldParentsService {
  constructor(
    private readonly repository: FixtureDrizzleCustomFieldParentRepository,
    private readonly repositoryI18n: FixtureDrizzleCustomFieldParentI18nRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const customFieldParents = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (customFieldParents.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });

    // application-level cascade: bulk delete has no DB constraint on the companion
    // FK (design.md D1/D7) — without this, deleting the base rows in bulk orphans
    // every companion row instead of cascading like delete-by-id already does
    await this.repositoryI18n.delete({
      queryStatement: {
        where: {
          customFieldParentId: { in: customFieldParents.map((row) => row.id) },
        },
      },
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
