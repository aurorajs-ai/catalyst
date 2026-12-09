/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthApplication, OAuthCreateApplicationInput } from '@api/graphql.js';
import { OAuthCreateApplicationService } from '@app/o-auth/application/application/create/o-auth-create-application.service.js';
import { OAuthFindApplicationByIdService } from '@app/o-auth/application/application/find/o-auth-find-application-by-id.service.js';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain/index.js';
import { assertConfidentialApplicationHasSecret } from '@app/o-auth/application/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthCreateApplicationHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: OAuthCreateApplicationService,
    private readonly findByIdService: OAuthFindApplicationByIdService,
  ) {}

  @EmitEvent('oAuth.application.created')
  @ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' })
  async main(
    payload: OAuthCreateApplicationInput,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplication> {
    // Edited by hand: a confidential application with no secret could never authenticate.
    assertConfidentialApplicationHasSecret(payload);

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
