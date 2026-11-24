/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureFindCustomFieldChildByIdService } from '@app/fixture/custom-field-child/application/find/fixture-find-custom-field-child-by-id.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindCustomFieldChildByIdHandler {
  constructor(
    private readonly findByIdService: FixtureFindCustomFieldChildByIdService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(FixtureCustomFieldChildFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild> {
    // read locale: no header required — an absent/unknown Content-Language falls
    // back server-side to APP_FALLBACK_LANG inside coreAddI18nConstraintService.add()
    // (and '*' selects every translation); an explicit header overrides the default.
    const contentLanguage = handlerMeta?.meta?.contentLanguage as string;

    if (constraint?.relations?.parent) {
      constraint = await this.coreAddI18nConstraintService.add(
        constraint,
        'parent.customFieldParentI18n',
        contentLanguage,
      );
    }

    const customFieldChild = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldChild) {
      throw new NotFoundException(`FixtureCustomFieldChild with id: ${id}, not found`);
    }

    return customFieldChild;
  }
}
