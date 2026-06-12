/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubApp, HubUpdateAppByIdInput } from '@api/graphql';
import { HubFindAppByIdService, HubUpdateAppByIdService } from '@app/hub/app';
import { HubAppFieldSchema } from '@app/hub/app/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Obj, QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class HubUpdateAppByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: HubUpdateAppByIdService,
    private readonly findByIdService: HubFindAppByIdService,
  ) {}

  @EmitEvent('hub.app.updated')
  @ApplySchema(HubAppFieldSchema)
  async main(
    payload: HubUpdateAppByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubApp> {
    const app = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!app) {
      throw new NotFoundException(`HubApp with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diff(payload, app);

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
