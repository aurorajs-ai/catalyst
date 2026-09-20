/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { OAuthCredential } from '@api/graphql.js';
import { OAuthDrizzleCredentialRepository } from '@app/o-auth/credential/infrastructure/drizzle/o-auth-drizzle-credential.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindCredentialByIdService {
  constructor(private readonly repository: OAuthDrizzleCredentialRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthCredential> {
    const credential = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return credential;
  }
}
