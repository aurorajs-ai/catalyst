/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { OAuthAccessToken, OAuthCreateAccessTokenInput } from '@api/graphql.js';
import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token/application/create/o-auth-create-access-token.service.js';
import { OAuthFindAccessTokenByIdService } from '@app/o-auth/access-token/application/find/o-auth-find-access-token-by-id.service.js';
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthCreateAccessTokenHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: OAuthCreateAccessTokenService,
    private readonly findByIdService: OAuthFindAccessTokenByIdService,
  ) {}

  @EmitEvent('oAuth.accessToken.created')
  @ApplySchema({ schema: OAuthAccessTokenFieldSchema, operation: 'create' })
  async main(
    payload: OAuthCreateAccessTokenInput,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAccessToken> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
