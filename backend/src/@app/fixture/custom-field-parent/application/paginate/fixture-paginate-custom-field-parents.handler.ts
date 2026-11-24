/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FixturePaginateCustomFieldParentsService } from '@app/fixture/custom-field-parent/application/paginate/fixture-paginate-custom-field-parents.service.js';
import { FixtureCustomFieldParentFieldSchema } from '@app/fixture/custom-field-parent/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateCustomFieldParentsHandler {
  constructor(
    private readonly paginateService: FixturePaginateCustomFieldParentsService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(FixtureCustomFieldParentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    // read locale: no header required — an absent/unknown Content-Language falls
    // back server-side to APP_FALLBACK_LANG inside coreAddI18nConstraintService.add()
    // (and '*' selects every translation); an explicit header overrides the default.
    const contentLanguage = handlerMeta?.meta?.contentLanguage as string;

    constraint = await this.coreAddI18nConstraintService.add(
      constraint,
      'customFieldParentI18n',
      contentLanguage,
    );

    ({ queryStatement, constraint } =
      await this.coreAddI18nConstraintService.rewriteI18nFieldReferences(
        { queryStatement, constraint },
        'customFieldParentI18n',
        ['name'],
        contentLanguage,
      ));

    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
