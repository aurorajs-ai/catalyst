/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView } from '@api/graphql.js';
import { FixtureFindRelationHostViewService } from '@app/fixture/relation-host-view/application/find/fixture-find-relation-host-view.service.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindRelationHostViewHandler {
  constructor(private readonly findService: FixtureFindRelationHostViewService) {}

  @Format(FixtureRelationHostViewFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostView> {
    const relationHostView = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!relationHostView) {
      throw new NotFoundException(`FixtureRelationHostView not found`);
    }

    return relationHostView;
  }
}
