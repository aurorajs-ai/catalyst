/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { OAuthPaginateRefreshTokensService } from '@app/o-auth/refresh-token/application/paginate/o-auth-paginate-refresh-tokens.service.js';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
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
