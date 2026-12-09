/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { OAuthAccessToken } from '@api/graphql.js';
import { OAuthGetAccessTokensService } from '@app/o-auth/access-token/application/get/o-auth-get-access-tokens.service.js';
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthGetAccessTokensHandler {
  constructor(private readonly getService: OAuthGetAccessTokensService) {}

  @Format(OAuthAccessTokenFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAccessToken[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
