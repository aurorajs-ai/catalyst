/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FixturePaginateCustomFieldChildrenService } from '@app/fixture/custom-field-child/application/paginate/fixture-paginate-custom-field-children.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateCustomFieldChildrenHandler {
  constructor(
    private readonly paginateService: FixturePaginateCustomFieldChildrenService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(FixtureCustomFieldChildFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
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

    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
