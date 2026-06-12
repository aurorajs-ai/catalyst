/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED: strip of immutable fields before Obj.diff.
 *   - `code` is the OAuth client_id of the satellite — immutable after registration.
 *     Implements BR-HUB-APP-012: code uniqueness and namespace integrity must not be
 *     broken by an update payload.
 *   - `applicationId` is the 1:1 link to OAuthApplication — immutable after registration.
 *     Implements BR-HUB-APP-006 (unique owner) and BR-HUB-APP-009 (no re-linking).
 *
 * @rule BR-HUB-APP-006 BR-HUB-APP-009 BR-HUB-APP-012
 * (New rule — immutability of code/applicationId in HubApp update — will be promoted to
 * the catalog after /opsx:archive of change add-hub-app-edit.)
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

    // Strip immutable fields before delta computation so they are never persisted,
    // regardless of what the client sends. See JSDoc above for business-rule citations.
    delete (payload as Partial<HubUpdateAppByIdInput>).code;
    delete (payload as Partial<HubUpdateAppByIdInput>).applicationId;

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
