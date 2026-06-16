/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthUpdateAuthorizationCodeByIdInput } from '@api/graphql';
import { OAuthSequelizeAuthorizationCodeRepository } from '@app/o-auth/authorization-code';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthUpdateAuthorizationCodeByIdService {
  constructor(private readonly repository: OAuthSequelizeAuthorizationCodeRepository) {}

  async main(
    payload: OAuthUpdateAuthorizationCodeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // update by id
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
