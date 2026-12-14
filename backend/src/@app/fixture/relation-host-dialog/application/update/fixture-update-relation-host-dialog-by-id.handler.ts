/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import {
  FixtureRelationHostDialog,
  FixtureUpdateRelationHostDialogByIdInput,
} from '@api/graphql.js';
import { FixtureFindRelationHostDialogByIdService } from '@app/fixture/relation-host-dialog/application/find/fixture-find-relation-host-dialog-by-id.service.js';
import { FixtureUpdateRelationHostDialogByIdService } from '@app/fixture/relation-host-dialog/application/update/fixture-update-relation-host-dialog-by-id.service.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateRelationHostDialogByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FixtureUpdateRelationHostDialogByIdService,
    private readonly findByIdService: FixtureFindRelationHostDialogByIdService,
  ) {}

  @EmitEvent('fixture.relationHostDialog.updated')
  @ApplySchema({ schema: FixtureRelationHostDialogFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateRelationHostDialogByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostDialog> {
    const relationHostDialog = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!relationHostDialog) {
      throw new NotFoundException(`FixtureRelationHostDialog with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, relationHostDialog);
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
