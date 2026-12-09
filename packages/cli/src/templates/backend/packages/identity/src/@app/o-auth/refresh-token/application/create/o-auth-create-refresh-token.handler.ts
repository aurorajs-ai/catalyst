/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { OAuthCreateRefreshTokenInput, OAuthRefreshToken } from '@api/graphql.js';
import { OAuthCreateRefreshTokenService } from '@app/o-auth/refresh-token/application/create/o-auth-create-refresh-token.service.js';
import { OAuthFindRefreshTokenByIdService } from '@app/o-auth/refresh-token/application/find/o-auth-find-refresh-token-by-id.service.js';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthCreateRefreshTokenHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: OAuthCreateRefreshTokenService,
    private readonly findByIdService: OAuthFindRefreshTokenByIdService,
  ) {}

  @EmitEvent('oAuth.refreshToken.created')
  @ApplySchema({ schema: OAuthRefreshTokenFieldSchema, operation: 'create' })
  async main(
    payload: OAuthCreateRefreshTokenInput,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthRefreshToken> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
