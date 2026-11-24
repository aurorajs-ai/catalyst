/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem } from '@api/graphql.js';
import { FixtureDrizzleStatefulItemRepository } from '@app/fixture/stateful-item/infrastructure/drizzle/fixture-drizzle-stateful-item.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateStatefulItemsService {
  constructor(private readonly repository: FixtureDrizzleStatefulItemRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<FixtureStatefulItem>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
