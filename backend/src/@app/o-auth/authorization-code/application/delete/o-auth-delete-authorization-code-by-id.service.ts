/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import { OAuthDrizzleAuthorizationCodeRepository } from '@app/o-auth/authorization-code/infrastructure/drizzle/o-auth-drizzle-authorization-code.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthDeleteAuthorizationCodeByIdService {
  constructor(private readonly repository: OAuthDrizzleAuthorizationCodeRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const authorizationCode = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(authorizationCode.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
