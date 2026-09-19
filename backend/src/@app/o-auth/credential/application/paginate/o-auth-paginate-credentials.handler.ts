/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { OAuthPaginateCredentialsService } from '@app/o-auth/credential/application/paginate/o-auth-paginate-credentials.service.js';
import { OAuthCredentialFieldSchema } from '@app/o-auth/credential/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthPaginateCredentialsHandler {
  constructor(private readonly paginateService: OAuthPaginateCredentialsService) {}

  @Format(OAuthCredentialFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
