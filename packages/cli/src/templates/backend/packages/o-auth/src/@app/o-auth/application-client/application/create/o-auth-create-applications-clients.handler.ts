/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthCreateApplicationClientInput } from '@api/graphql.js';
import { OAuthCreateApplicationsClientsService } from '@app/o-auth/application-client/application/create/o-auth-create-applications-clients.service.js';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthCreateApplicationsClientsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: OAuthCreateApplicationsClientsService,
  ) {}

  @EmitEvent('oAuth.applicationClient.created', { returnInputPayload: true })
  @ApplySchema({ schema: OAuthApplicationClientFieldSchema, operation: 'create' })
  async main(
    payload: OAuthCreateApplicationClientInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
