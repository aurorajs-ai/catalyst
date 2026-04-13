/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { OAuthAccessToken } from '@api/graphql';
import {
  OAuthDeleteAccessTokensService,
  OAuthGetAccessTokensService,
} from '@app/o-auth/access-token';
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token/domain';
import { EmitEvent, Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthDeleteAccessTokensHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: OAuthDeleteAccessTokensService,
    private readonly getService: OAuthGetAccessTokensService,
  ) {}

  @EmitEvent('oAuth.accessToken.deleted')
  @Format(OAuthAccessTokenFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAccessToken[]> {
    const accessTokens = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return accessTokens;
  }
}
