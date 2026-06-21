/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { OAuthAccessToken } from '@api/graphql';
import { OAuthSequelizeAccessTokenRepository } from '@app/o-auth/access-token';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindAccessTokenService {
  constructor(private readonly repository: OAuthSequelizeAccessTokenRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAccessToken> {
    return await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
