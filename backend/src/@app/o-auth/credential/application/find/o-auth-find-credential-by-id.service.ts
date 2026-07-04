/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { OAuthCredential } from '@api/graphql';
import { OAuthDrizzleCredentialRepository } from '@app/o-auth/credential';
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
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
