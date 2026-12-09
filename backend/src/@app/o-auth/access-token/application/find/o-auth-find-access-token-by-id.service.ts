/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { OAuthAccessToken } from '@api/graphql.js';
import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/infrastructure/drizzle/o-auth-drizzle-access-token.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindAccessTokenByIdService {
  constructor(private readonly repository: OAuthDrizzleAccessTokenRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAccessToken> {
    const accessToken = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return accessToken;
  }
}
