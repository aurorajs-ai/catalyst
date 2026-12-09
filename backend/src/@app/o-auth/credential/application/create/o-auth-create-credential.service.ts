/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/credential.module.yaml
 */
import { type OAuthCreateCredentialInput } from '@api/graphql.js';
import { OAuthDrizzleCredentialRepository } from '@app/o-auth/credential/infrastructure/drizzle/o-auth-drizzle-credential.repository.js';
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
