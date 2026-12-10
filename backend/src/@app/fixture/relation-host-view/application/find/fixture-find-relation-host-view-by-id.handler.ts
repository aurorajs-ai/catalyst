/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView } from '@api/graphql.js';
import { FixtureFindRelationHostViewByIdService } from '@app/fixture/relation-host-view/application/find/fixture-find-relation-host-view-by-id.service.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindRelationHostViewByIdHandler {
  constructor(private readonly findByIdService: FixtureFindRelationHostViewByIdService) {}

  @Format(FixtureRelationHostViewFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostView> {
    const relationHostView = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!relationHostView) {
      throw new NotFoundException(`FixtureRelationHostView with id: ${id}, not found`);
    }

    return relationHostView;
  }
}
