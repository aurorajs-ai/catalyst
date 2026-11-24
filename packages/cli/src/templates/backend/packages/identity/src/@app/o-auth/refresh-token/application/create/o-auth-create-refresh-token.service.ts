/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { OAuthCreateRefreshTokenInput } from '@api/graphql.js';
import { OAuthDrizzleRefreshTokenRepository } from '@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCreateRefreshTokenService {
  constructor(private readonly repository: OAuthDrizzleRefreshTokenRepository) {}

  async main(payload: OAuthCreateRefreshTokenInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
