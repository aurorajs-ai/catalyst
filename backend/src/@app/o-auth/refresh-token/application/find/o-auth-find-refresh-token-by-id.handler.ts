/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { OAuthRefreshToken } from '@api/graphql.js';
import { OAuthFindRefreshTokenByIdService } from '@app/o-auth/refresh-token/application/find/o-auth-find-refresh-token-by-id.service.js';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindRefreshTokenByIdHandler {
  constructor(private readonly findByIdService: OAuthFindRefreshTokenByIdService) {}

  @Format(OAuthRefreshTokenFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthRefreshToken> {
    const refreshToken = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!refreshToken) {
      throw new NotFoundException(`OAuthRefreshToken with id: ${id}, not found`);
    }

    return refreshToken;
  }
}
