/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { OAuthPaginateRefreshTokensService } from '@app/o-auth/refresh-token';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthPaginateRefreshTokensHandler {
  constructor(private readonly paginateService: OAuthPaginateRefreshTokensService) {}

  @Format(OAuthRefreshTokenFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
