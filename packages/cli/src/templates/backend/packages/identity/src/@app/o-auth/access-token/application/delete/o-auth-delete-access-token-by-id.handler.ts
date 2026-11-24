/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { OAuthAccessToken } from '@api/graphql.js';
import { OAuthDeleteAccessTokenByIdService } from '@app/o-auth/access-token/application/delete/o-auth-delete-access-token-by-id.service.js';
import { OAuthFindAccessTokenByIdService } from '@app/o-auth/access-token/application/find/o-auth-find-access-token-by-id.service.js';
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthDeleteAccessTokenByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: OAuthDeleteAccessTokenByIdService,
    private readonly findByIdService: OAuthFindAccessTokenByIdService,
  ) {}

  @EmitEvent('oAuth.accessToken.deleted')
  @Format(OAuthAccessTokenFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAccessToken> {
    const accessToken = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!accessToken) {
      throw new NotFoundException(`OAuthAccessToken with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return accessToken;
  }
}
