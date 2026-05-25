/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { OAuthPaginateCredentialsService } from '@app/o-auth/credential';
import { OAuthCredentialFieldSchema } from '@app/o-auth/credential/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
