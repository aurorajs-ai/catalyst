/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { OAuthAccessToken } from '@api/graphql';
import { OAuthSequelizeAccessTokenRepository } from '@app/o-auth/access-token';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthPaginateAccessTokensService {
  constructor(private readonly repository: OAuthSequelizeAccessTokenRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<OAuthAccessToken>> {
    return await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
