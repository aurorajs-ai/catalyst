/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureCreateRelationHostDialogInput, FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureCreateRelationHostDialogService } from '@app/fixture/relation-host-dialog/application/create/fixture-create-relation-host-dialog.service.js';
import { FixtureFindRelationHostDialogByIdService } from '@app/fixture/relation-host-dialog/application/find/fixture-find-relation-host-dialog-by-id.service.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateRelationHostDialogHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateRelationHostDialogService,
    private readonly findByIdService: FixtureFindRelationHostDialogByIdService,
  ) {}

  @EmitEvent('fixture.relationHostDialog.created')
  @ApplySchema({ schema: FixtureRelationHostDialogFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateRelationHostDialogInput,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostDialog> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
