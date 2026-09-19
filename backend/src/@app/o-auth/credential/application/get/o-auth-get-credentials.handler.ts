/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { OAuthCredential } from '@api/graphql.js';
import { OAuthGetCredentialsService } from '@app/o-auth/credential/application/get/o-auth-get-credentials.service.js';
import { OAuthCredentialFieldSchema } from '@app/o-auth/credential/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthGetCredentialsHandler {
  constructor(private readonly getService: OAuthGetCredentialsService) {}

  @Format(OAuthCredentialFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthCredential[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
