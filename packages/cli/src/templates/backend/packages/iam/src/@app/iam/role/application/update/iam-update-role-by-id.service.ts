/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamUpdateRoleByIdInput } from '@api/graphql';
import { IamDrizzleRoleRepository } from '@app/iam/role';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateRoleByIdService {
  constructor(private readonly repository: IamDrizzleRoleRepository) {}

  async main(
    payload: IamUpdateRoleByIdInput,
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
