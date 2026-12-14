/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView, FixtureUpdateRelationHostViewByIdInput } from '@api/graphql.js';
import { FixtureFindRelationHostViewByIdService } from '@app/fixture/relation-host-view/application/find/fixture-find-relation-host-view-by-id.service.js';
import { FixtureUpdateRelationHostViewByIdService } from '@app/fixture/relation-host-view/application/update/fixture-update-relation-host-view-by-id.service.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateRelationHostViewByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FixtureUpdateRelationHostViewByIdService,
    private readonly findByIdService: FixtureFindRelationHostViewByIdService,
  ) {}

  @EmitEvent('fixture.relationHostView.updated')
  @ApplySchema({ schema: FixtureRelationHostViewFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateRelationHostViewByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostView> {
    const relationHostView = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!relationHostView) {
      throw new NotFoundException(`FixtureRelationHostView with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, relationHostView);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
