/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthCreateAuthorizationCodeInput } from '@api/graphql';
import { OAuthDrizzleAuthorizationCodeRepository } from '@app/o-auth/authorization-code/infrastructure/drizzle/o-auth-drizzle-authorization-code.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCreateAuthorizationCodeService {
  constructor(private readonly repository: OAuthDrizzleAuthorizationCodeRepository) {}

  async main(payload: OAuthCreateAuthorizationCodeInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
