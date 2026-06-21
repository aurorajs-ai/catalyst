/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { OAuthRefreshToken } from '@api/graphql';
import { OAuthSequelizeRefreshTokenRepository } from '@app/o-auth/refresh-token';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindRefreshTokenByIdService {
  constructor(private readonly repository: OAuthSequelizeRefreshTokenRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthRefreshToken> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
