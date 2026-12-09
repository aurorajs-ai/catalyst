/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { OAuthCreateAccessTokenInput } from '@api/graphql.js';
import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/infrastructure/drizzle/o-auth-drizzle-access-token.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCreateAccessTokenService {
  constructor(private readonly repository: OAuthDrizzleAccessTokenRepository) {}

  async main(payload: OAuthCreateAccessTokenInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
