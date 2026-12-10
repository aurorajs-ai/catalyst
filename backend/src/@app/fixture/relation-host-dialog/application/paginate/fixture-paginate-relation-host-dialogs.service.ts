/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureDrizzleRelationHostDialogRepository } from '@app/fixture/relation-host-dialog/infrastructure/drizzle/fixture-drizzle-relation-host-dialog.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateRelationHostDialogsService {
  constructor(private readonly repository: FixtureDrizzleRelationHostDialogRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<FixtureRelationHostDialog>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
