/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { OAuthSequelizeRefreshTokenRepository } from '@app/o-auth/refresh-token';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthDeleteRefreshTokensService {
  constructor(private readonly repository: OAuthSequelizeRefreshTokenRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const refreshTokens = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (refreshTokens.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
