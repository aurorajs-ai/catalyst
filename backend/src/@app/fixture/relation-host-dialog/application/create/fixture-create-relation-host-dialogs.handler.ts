/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureCreateRelationHostDialogInput } from '@api/graphql.js';
import { FixtureCreateRelationHostDialogsService } from '@app/fixture/relation-host-dialog/application/create/fixture-create-relation-host-dialogs.service.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateRelationHostDialogsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateRelationHostDialogsService,
  ) {}

  @EmitEvent('fixture.relationHostDialog.created', { returnInputPayload: true })
  @ApplySchema({ schema: FixtureRelationHostDialogFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateRelationHostDialogInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
