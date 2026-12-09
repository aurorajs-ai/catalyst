/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import { OAuthAuthorizationCode, OAuthCreateAuthorizationCodeInput } from '@api/graphql.js';
import { OAuthCreateAuthorizationCodeService } from '@app/o-auth/authorization-code/application/create/o-auth-create-authorization-code.service.js';
import { OAuthFindAuthorizationCodeByIdService } from '@app/o-auth/authorization-code/application/find/o-auth-find-authorization-code-by-id.service.js';
import { OAuthAuthorizationCodeFieldSchema } from '@app/o-auth/authorization-code/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthCreateAuthorizationCodeHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: OAuthCreateAuthorizationCodeService,
    private readonly findByIdService: OAuthFindAuthorizationCodeByIdService,
  ) {}

  @EmitEvent('oAuth.authorizationCode.created')
  @ApplySchema({ schema: OAuthAuthorizationCodeFieldSchema, operation: 'create' })
  async main(
    payload: OAuthCreateAuthorizationCodeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAuthorizationCode> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
