/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { OAuthRefreshToken } from '@api/graphql.js';
import { OAuthDrizzleRefreshTokenRepository } from '@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthPaginateRefreshTokensService {
  constructor(private readonly repository: OAuthDrizzleRefreshTokenRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<OAuthRefreshToken>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
