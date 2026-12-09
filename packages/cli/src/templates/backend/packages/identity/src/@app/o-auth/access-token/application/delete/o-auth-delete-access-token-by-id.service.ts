/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/infrastructure/drizzle/o-auth-drizzle-access-token.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthDeleteAccessTokenByIdService {
  constructor(private readonly repository: OAuthDrizzleAccessTokenRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const accessToken = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(accessToken.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
