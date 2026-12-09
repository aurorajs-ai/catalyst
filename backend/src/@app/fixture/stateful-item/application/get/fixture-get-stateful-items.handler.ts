/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem } from '@api/graphql.js';
import { FixtureGetStatefulItemsService } from '@app/fixture/stateful-item/application/get/fixture-get-stateful-items.service.js';
import { FixtureStatefulItemFieldSchema } from '@app/fixture/stateful-item/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureGetStatefulItemsHandler {
  constructor(private readonly getService: FixtureGetStatefulItemsService) {}

  @Format(FixtureStatefulItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureStatefulItem[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
