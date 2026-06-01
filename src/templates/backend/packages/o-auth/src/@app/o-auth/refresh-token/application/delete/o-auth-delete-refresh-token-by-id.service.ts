/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { OAuthSequelizeRefreshTokenRepository } from '@app/o-auth/refresh-token';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthDeleteRefreshTokenByIdService {
  constructor(private readonly repository: OAuthSequelizeRefreshTokenRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const refreshToken = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(refreshToken.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
