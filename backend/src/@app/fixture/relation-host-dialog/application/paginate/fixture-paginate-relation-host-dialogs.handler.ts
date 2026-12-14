/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FixturePaginateRelationHostDialogsService } from '@app/fixture/relation-host-dialog/application/paginate/fixture-paginate-relation-host-dialogs.service.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateRelationHostDialogsHandler {
  constructor(private readonly paginateService: FixturePaginateRelationHostDialogsService) {}

  @Format(FixtureRelationHostDialogFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
