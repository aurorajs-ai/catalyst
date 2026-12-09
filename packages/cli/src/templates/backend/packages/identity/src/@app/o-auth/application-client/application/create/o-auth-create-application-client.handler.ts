/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application-client.module.yaml
 */
import { OAuthApplicationClient, OAuthCreateApplicationClientInput } from '@api/graphql.js';
import { OAuthCreateApplicationClientService } from '@app/o-auth/application-client/application/create/o-auth-create-application-client.service.js';
import { OAuthFindApplicationClientByIdService } from '@app/o-auth/application-client/application/find/o-auth-find-application-client-by-id.service.js';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthCreateApplicationClientHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: OAuthCreateApplicationClientService,
    private readonly findByIdService: OAuthFindApplicationClientByIdService,
  ) {}

  @EmitEvent('oAuth.applicationClient.created')
  @ApplySchema({ schema: OAuthApplicationClientFieldSchema, operation: 'create' })
  async main(
    payload: OAuthCreateApplicationClientInput,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplicationClient> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(
      payload.applicationId,
      payload.clientId,
      {},
      handlerMeta,
    );
  }
}
