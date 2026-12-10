/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureCountLargeCatalogItemService } from '@app/fixture/large-catalog-item/application/count/fixture-count-large-catalog-item.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureCountLargeCatalogItemHandler {
  constructor(private readonly countService: FixtureCountLargeCatalogItemService) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.countService.main(queryStatement, constraint, handlerMeta);
  }
}
