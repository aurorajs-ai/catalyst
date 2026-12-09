/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureFindCustomFieldChildService } from '@app/fixture/custom-field-child/application/find/fixture-find-custom-field-child.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindCustomFieldChildHandler {
  constructor(
    private readonly findService: FixtureFindCustomFieldChildService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(FixtureCustomFieldChildFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild> {
    // read locale: no header required — an absent/unknown Content-Language falls
    // back server-side to APP_FALLBACK_LANG inside coreAddI18nConstraintService.add()
    // (and '*' selects every translation); an explicit header overrides the default.
    const contentLanguage = handlerMeta?.meta?.contentLanguage as string;

    if (queryStatement?.relations?.parent || constraint?.relations?.parent) {
      constraint = await this.coreAddI18nConstraintService.add(
        constraint,
        'parent.customFieldParentI18n',
        contentLanguage,
      );
    }

    ({ queryStatement, constraint } =
      await this.coreAddI18nConstraintService.rewriteI18nFieldReferences(
        { queryStatement, constraint },
        'parent.customFieldParentI18n',
        ['name'],
        contentLanguage,
      ));

    const customFieldChild = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!customFieldChild) {
      throw new NotFoundException(`FixtureCustomFieldChild not found`);
    }

    return customFieldChild;
  }
}
