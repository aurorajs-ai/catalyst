/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { OAuthRefreshToken } from '@api/graphql';
import { OAuthDrizzleRefreshTokenRepository } from '@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindRefreshTokenByIdService {
  constructor(private readonly repository: OAuthDrizzleRefreshTokenRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthRefreshToken> {
    const refreshToken = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return refreshToken;
  }
}
