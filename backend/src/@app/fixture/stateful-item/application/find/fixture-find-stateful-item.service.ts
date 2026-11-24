/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem } from '@api/graphql.js';
import { FixtureDrizzleStatefulItemRepository } from '@app/fixture/stateful-item/infrastructure/drizzle/fixture-drizzle-stateful-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureFindStatefulItemService {
  constructor(private readonly repository: FixtureDrizzleStatefulItemRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureStatefulItem> {
    const statefulItem = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return statefulItem;
  }
}
