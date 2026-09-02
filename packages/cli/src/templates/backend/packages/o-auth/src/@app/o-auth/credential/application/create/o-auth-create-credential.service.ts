/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { type OAuthCreateCredentialInput } from '@api/graphql';
import { OAuthDrizzleCredentialRepository } from '@app/o-auth/credential';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCreateCredentialService {
  constructor(private readonly repository: OAuthDrizzleCredentialRepository) {}

  async main(payload: OAuthCreateCredentialInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
