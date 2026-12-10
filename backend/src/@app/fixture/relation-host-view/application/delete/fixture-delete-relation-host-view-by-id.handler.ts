/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView } from '@api/graphql.js';
import { FixtureDeleteRelationHostViewByIdService } from '@app/fixture/relation-host-view/application/delete/fixture-delete-relation-host-view-by-id.service.js';
import { FixtureFindRelationHostViewByIdService } from '@app/fixture/relation-host-view/application/find/fixture-find-relation-host-view-by-id.service.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteRelationHostViewByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FixtureDeleteRelationHostViewByIdService,
    private readonly findByIdService: FixtureFindRelationHostViewByIdService,
  ) {}

  @EmitEvent('fixture.relationHostView.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return relationHostView;
  }
}
