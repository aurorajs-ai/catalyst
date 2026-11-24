/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureFindCustomFieldParentByIdService } from '@app/fixture/custom-field-parent/application/find/fixture-find-custom-field-parent-by-id.service.js';
import { FixtureCustomFieldParentFieldSchema } from '@app/fixture/custom-field-parent/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindCustomFieldParentByIdHandler {
  constructor(
    private readonly findByIdService: FixtureFindCustomFieldParentByIdService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(FixtureCustomFieldParentFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldParent> {
    // read locale: no header required — an absent/unknown Content-Language falls
    // back server-side to APP_FALLBACK_LANG inside coreAddI18nConstraintService.add()
    // (and '*' selects every translation); an explicit header overrides the default.
    const contentLanguage = handlerMeta?.meta?.contentLanguage as string;

    constraint = await this.coreAddI18nConstraintService.add(
      constraint,
      'customFieldParentI18n',
      contentLanguage,
    );

    const customFieldParent = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldParent) {
      throw new NotFoundException(`FixtureCustomFieldParent with id: ${id}, not found`);
    }

    return customFieldParent;
  }
}
