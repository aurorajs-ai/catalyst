/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql.js';
import { OAuthDrizzleAuthorizationCodeRepository } from '@app/o-auth/authorization-code/infrastructure/drizzle/o-auth-drizzle-authorization-code.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthPaginateAuthorizationCodesService {
  constructor(private readonly repository: OAuthDrizzleAuthorizationCodeRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<OAuthAuthorizationCode>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
