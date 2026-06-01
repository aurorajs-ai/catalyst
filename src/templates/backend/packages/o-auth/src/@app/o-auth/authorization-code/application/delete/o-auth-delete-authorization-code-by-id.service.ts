/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthSequelizeAuthorizationCodeRepository } from '@app/o-auth/authorization-code';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthDeleteAuthorizationCodeByIdService {
  constructor(private readonly repository: OAuthSequelizeAuthorizationCodeRepository) {}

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
