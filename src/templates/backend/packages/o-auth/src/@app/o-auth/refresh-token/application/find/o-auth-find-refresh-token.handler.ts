/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { OAuthRefreshToken } from '@api/graphql';
import { OAuthFindRefreshTokenService } from '@app/o-auth/refresh-token';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindRefreshTokenHandler {
  constructor(private readonly findService: OAuthFindRefreshTokenService) {}

  @Format(OAuthRefreshTokenFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthRefreshToken> {
    const refreshToken = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!refreshToken) {
      throw new NotFoundException(`OAuthRefreshToken not found`);
    }

    return refreshToken;
  }
}
