/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { OAuthCredential } from '@api/graphql.js';
import { OAuthDrizzleCredentialRepository } from '@app/o-auth/credential/infrastructure/drizzle/o-auth-drizzle-credential.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindCredentialService {
  constructor(private readonly repository: OAuthDrizzleCredentialRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthCredential> {
    const credential = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return credential;
  }
}
